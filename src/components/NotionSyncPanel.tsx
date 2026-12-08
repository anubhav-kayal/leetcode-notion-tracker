import { useState } from 'react'
import { CheckCircle2Icon, ExternalLinkIcon, Loader2Icon, RefreshCwIcon, XCircleIcon } from 'lucide-react'
import { useSettings } from '../hooks/useStorage'
import { NotionAuthError, type StorageData } from '../lib/types'
import {
  createTrackerDatabase,
  extractNotionId,
  listSharedPages,
  validateDatabase,
  verifyToken,
  type NotionPageOption,
} from '../lib/notion-setup'
import { Panel } from './ui'
import { inputClass } from './cx'

const INTEGRATIONS_URL = 'https://www.notion.so/profile/integrations'

const input = `${inputClass} w-full`
const primary =
  'inline-flex items-center gap-1.5 rounded-control bg-pen px-3 py-1.5 text-body font-medium text-white hover:bg-pen/90 disabled:opacity-50 cursor-pointer whitespace-nowrap'
const secondary =
  'inline-flex items-center gap-1.5 rounded-control border border-rule-strong bg-card px-3 py-1 text-caption font-medium text-ink hover:bg-well disabled:opacity-50 cursor-pointer whitespace-nowrap'

function describeError(err: unknown): string {
  if (err instanceof NotionAuthError) return 'Notion rejected this token. Copy the "Internal Integration Secret" again.'
  return err instanceof Error ? err.message : 'Something went wrong talking to Notion.'
}

function notionUrl(id: string) {
  return `https://www.notion.so/${id.replace(/-/g, '')}`
}

interface Props {
  data: StorageData
  updateData: (updater: (prev: StorageData) => StorageData) => Promise<void>
}

export function NotionSyncPanel({ data, updateData }: Props) {
  const { settings, updateSettings } = useSettings()
  const connected = Boolean(settings.notionApiKey && settings.notionDatabaseId)

  return (
    <Panel title="Sync to Notion (optional)">
      {connected ? (
        <ConnectedView
          data={data}
          databaseId={settings.notionDatabaseId}
          onDisconnect={async () => {
            await updateSettings(prev => ({ ...prev, notionApiKey: '', notionDatabaseId: '' }))
            await updateData(prev => ({ ...prev, pendingQueue: [], syncError: null }))
          }}
        />
      ) : (
        <SetupWizard
          onConnected={(token, databaseId) =>
            updateSettings(prev => ({ ...prev, notionApiKey: token, notionDatabaseId: databaseId }))
          }
        />
      )}
    </Panel>
  )
}

function ConnectedView({ data, databaseId, onDisconnect }: { data: StorageData; databaseId: string; onDisconnect: () => void }) {
  const [syncing, setSyncing] = useState(false)
  const unsynced = data.submissions.filter(s => !s.synced).length
  const pending = data.pendingQueue.length
  const error = data.syncError

  async function syncAll() {
    setSyncing(true)
    try {
      await chrome.runtime.sendMessage({ type: 'SYNC_ALL' })
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        {error ? (
          <XCircleIcon size={18} className="text-bad shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2Icon size={18} className="text-ok shrink-0 mt-0.5" />
        )}
        <div className="text-body">
          <div className="text-ink font-medium">
            {error ? 'Sync paused' : pending > 0 ? `Syncing, ${pending} left` : 'Connected'}
          </div>
          <div className="text-caption text-graphite mt-0.5">
            {error
              ? error.message
              : data.lastSyncedAt
                ? `Last synced ${new Date(data.lastSyncedAt).toLocaleString()}`
                : 'New submissions are copied to your Notion database automatically.'}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {(unsynced > 0 || error) && (
          <button className={primary} onClick={syncAll} disabled={syncing}>
            <RefreshCwIcon size={14} className={syncing ? 'animate-spin' : ''} />
            {error ? 'Retry sync' : `Sync ${unsynced} past submission${unsynced === 1 ? '' : 's'}`}
          </button>
        )}
        <a className={secondary} href={notionUrl(databaseId)} target="_blank" rel="noreferrer">
          <ExternalLinkIcon size={14} /> Open database
        </a>
        <button className={secondary} onClick={onDisconnect}>
          Disconnect
        </button>
      </div>
    </div>
  )
}

type Step = 'token' | 'page'

function SetupWizard({ onConnected }: { onConnected: (token: string, databaseId: string) => Promise<void> }) {
  const [step, setStep] = useState<Step>('token')
  const [token, setToken] = useState('')
  const [pages, setPages] = useState<NotionPageOption[]>([])
  const [existing, setExisting] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(task: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await task()
    } catch (err) {
      setError(describeError(err))
    } finally {
      setBusy(false)
    }
  }

  const loadPages = () =>
    run(async () => {
      await verifyToken(token.trim())
      setPages(await listSharedPages(token.trim()))
      setStep('page')
    })

  const createIn = (pageId: string) =>
    run(async () => {
      const { databaseId } = await createTrackerDatabase(token.trim(), pageId)
      await onConnected(token.trim(), databaseId)
    })

  const useExisting = () =>
    run(async () => {
      const id = extractNotionId(existing)
      if (!id) throw new Error('Paste the database link or its 32-character ID.')
      const problems = await validateDatabase(token.trim(), id)
      if (problems.length) throw new Error(`This database can't be used yet: ${problems.join('; ')}.`)
      await onConnected(token.trim(), id)
    })

  return (
    <div className="space-y-4 text-body">
      <p className="text-graphite">
        Everything is already saved in your browser. Connect Notion to also keep a copy of each problem, with your code
        and notes, in a Notion database.
      </p>

      {step === 'token' && (
        <ol className="space-y-3 list-decimal list-inside text-ink">
          <li>
            <a className="text-pen hover:underline" href={INTEGRATIONS_URL} target="_blank" rel="noreferrer">
              Open Notion integrations
            </a>
            , choose <b>New integration</b>, name it "LeetTrack" and save.
          </li>
          <li>
            Open the Notion page that should hold your tracker, click <b>•••</b>, then <b>Connections</b>, and add "LeetTrack".
          </li>
          <li>
            Copy the <b>Internal Integration Secret</b> and paste it here:
            <div className="flex gap-2 mt-2">
              <input
                className={input}
                type="password"
                value={token}
                onChange={e => setToken(e.target.value)}
                placeholder="ntn_…"
                autoComplete="off"
              />
              <button className={primary} disabled={!token.trim() || busy} onClick={loadPages}>
                {busy ? <Loader2Icon size={14} className="animate-spin" /> : null} Continue
              </button>
            </div>
          </li>
        </ol>
      )}

      {step === 'page' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-medium text-ink">Where should we create the database?</div>
            <button className={secondary} onClick={loadPages} disabled={busy}>
              <RefreshCwIcon size={14} /> Refresh
            </button>
          </div>
          {pages.length === 0 ? (
            <p className="text-caption text-graphite">
              No pages are shared with your integration yet. In Notion, open a page, click <b>•••</b>, then{' '}
              <b>Connections</b>, add your integration, and press Refresh.
            </p>
          ) : (
            <ul className="max-h-56 overflow-auto border border-rule rounded-control divide-y divide-rule">
              {pages.map(p => (
                <li key={p.id} className="flex items-center justify-between px-3 py-2">
                  <span className="truncate text-ink">
                    {p.icon ? `${p.icon} ` : ''}{p.title}
                  </span>
                  <button className={secondary} disabled={busy} onClick={() => createIn(p.id)}>
                    Create database here
                  </button>
                </li>
              ))}
            </ul>
          )}
          <details className="text-caption text-graphite">
            <summary className="cursor-pointer">Use a database I already have</summary>
            <div className="flex gap-2 mt-2">
              <input
                className={input}
                value={existing}
                onChange={e => setExisting(e.target.value)}
                placeholder="https://www.notion.so/…"
              />
              <button className={secondary} disabled={!existing.trim() || busy} onClick={useExisting}>
                Use it
              </button>
            </div>
          </details>
          <button className="text-caption text-graphite hover:underline" onClick={() => setStep('token')}>
            Use a different token
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="text-caption text-bad">
          {error}
        </div>
      )}
    </div>
  )
}
