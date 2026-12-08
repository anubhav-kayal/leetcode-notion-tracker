import type { Settings, StorageData, Submission, SyncError } from '../lib/types'
import { NotionAuthError, NotionNotFoundError } from '../lib/types'
import { findProblemBySlug, syncSubmission, updateCompanies, updateNote } from '../lib/notion'
import { SECRETS_KEY, mutateData, readData, readSettings } from '../lib/storage'
import { enqueueUnsynced, markSynced, recordSubmission } from '../lib/tracker'

const RETRY_ALARM = 'retry-pending'
const RETRY_INTERVAL_MINUTES = 3

type IncomingMessage =
  | { type: 'SUBMISSION'; data: Submission }
  | { type: 'TAG_PROBLEM'; data: { slug: string; companies: string[]; notes: string } }
  | { type: 'SYNC_ALL' }

/** Notion allows ~3 requests/second; each submission takes up to 3. */
const SYNC_SPACING_MS = 400

function notionEnabled(settings: Settings): boolean {
  return Boolean(settings.notionApiKey && settings.notionDatabaseId)
}

function toSyncError(err: unknown): SyncError {
  if (err instanceof NotionAuthError) {
    return { kind: 'auth', message: 'Notion rejected the integration token. Reconnect Notion in Settings.', at: Date.now() }
  }
  if (err instanceof NotionNotFoundError) {
    return { kind: 'not_found', message: 'Notion database not found. Make sure it is shared with your integration.', at: Date.now() }
  }
  const message = err instanceof Error ? err.message : String(err)
  return { kind: 'other', message, at: Date.now() }
}

function scheduleRetry(): void {
  chrome.alarms.create(RETRY_ALARM, { delayInMinutes: RETRY_INTERVAL_MINUTES })
}

/** Saves locally first; Notion sync is a best-effort follow-up. */
async function processSubmission(submission: Submission): Promise<void> {
  const settings = await readSettings()
  const added = await mutateData(data =>
    recordSubmission(data, submission, { queueForSync: notionEnabled(settings) })
  )
  if (added && notionEnabled(settings)) await syncPending()
}

let syncInFlight: Promise<void> | null = null

/** Drains the pending queue. Only one drain runs at a time. */
function syncPending(): Promise<void> {
  syncInFlight ??= drainQueue().finally(() => {
    syncInFlight = null
  })
  return syncInFlight
}

async function drainQueue(): Promise<void> {
  const settings = await readSettings()
  if (!notionEnabled(settings)) return

  let data: StorageData = await readData()
  for (const pending of [...data.pendingQueue]) {
    const problem = data.problems[pending.problemSlug]
    if (!problem) {
      await mutateData(d => { d.pendingQueue = d.pendingQueue.filter(s => s.id !== pending.id) })
      continue
    }
    try {
      // Network call stays outside mutateData so writes are never blocked on Notion.
      const page = await syncSubmission(settings.notionApiKey, settings.notionDatabaseId, pending, problem)
      data = await mutateData(d => { markSynced(d, pending.id, page); return d })
      await new Promise(resolve => setTimeout(resolve, SYNC_SPACING_MS))
    } catch (err) {
      const syncError = toSyncError(err)
      await mutateData(d => { d.syncError = syncError })
      console.error('LeetTrack: Notion sync failed', err)
      // Auth/not-found won't fix themselves on retry; wait for the user to reconnect.
      if (syncError.kind !== 'other') return
      break
    }
  }

  const remaining = (await readData()).pendingQueue.length
  if (remaining > 0) scheduleRetry()
}

async function handleTagProblem({ slug, companies, notes }: { slug: string; companies: string[]; notes: string }) {
  const found = await mutateData(data => {
    const problem = data.problems[slug]
    if (!problem) return false
    problem.companies = companies
    problem.notes = notes
    problem.notesUpdatedAt = Date.now()
    for (const c of companies) {
      if (!data.companyList.includes(c)) data.companyList.push(c)
    }
    return true
  })
  if (!found) return

  const settings = await readSettings()
  if (!notionEnabled(settings)) return

  try {
    const page = await findProblemBySlug(settings.notionApiKey, settings.notionDatabaseId, slug)
    if (!page) return
    if (notes) await updateNote(settings.notionApiKey, page.pageId, notes)
    await updateCompanies(settings.notionApiKey, page.pageId, companies)
  } catch (err) {
    const syncError = toSyncError(err)
    await mutateData(d => { d.syncError = syncError })
    console.error('LeetTrack: Failed to update Notion with tags/notes', err)
  }
}

chrome.runtime.onMessage.addListener((message: IncomingMessage, _sender, sendResponse) => {
  if (message.type === 'SUBMISSION') {
    processSubmission(message.data).catch(console.error)
  } else if (message.type === 'TAG_PROBLEM') {
    handleTagProblem(message.data).catch(console.error)
  } else if (message.type === 'SYNC_ALL') {
    mutateData(enqueueUnsynced)
      .then(queued => {
        sendResponse({ queued })
        return syncPending()
      })
      .catch(console.error)
    return true // keep the channel open for the async response
  }
  sendResponse({ received: true })
})

chrome.runtime.onInstalled.addListener(details => {
  syncPending().catch(console.error)
  if (details.reason === 'install') {
    chrome.runtime.openOptionsPage()
  }
})

chrome.runtime.onStartup.addListener(() => {
  syncPending().catch(console.error)
})

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === RETRY_ALARM) syncPending().catch(console.error)
})

// Settings saved in the dashboard (e.g. Notion just connected) → try syncing now.
chrome.storage.local.onChanged.addListener(changes => {
  if (changes[SECRETS_KEY]) syncPending().catch(console.error)
})
