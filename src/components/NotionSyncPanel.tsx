import { useState } from 'react'
import { CheckCircle2Icon, DatabaseIcon, ExternalLinkIcon, Loader2Icon, RefreshCwIcon, XCircleIcon } from 'lucide-react'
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

const INTEGRATIONS_URL = 'https://www.notion.so/profile/integrations'

const card = 'bg-[var(--surface-card)] border border-[var(--border-default)] rounded-xl mb-4'
const input =
  'text-sm bg-[var(--surface-input)] border border-[var(--border-default)] rounded-lg px-3 py-2 text-[var(--text-primary)] w-full outline-none focus:border-[var(--accent)] placeholder:text-[var(--text-tertiary)]'
const primary =
  'inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[var(--accent)] rounded-lg px-3 py-2 hover:opacity-90 disabled:opacity-50 cursor-pointer'
const secondary =
  'inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] border border-[var(--border-default)] rounded-lg px-3 py-1.5 hover:bg-[var(--surface-input)] cursor-pointer disabled:opacity-50'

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
    <div className={card}>
      <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center gap-3">
        <DatabaseIcon size={18} className="text-[var(--text-tertiary)]" />
        <h2 className="text-sm font-medium text-[var(--text-primary)]">Sync to Notion</h2>
        <span className="text-xs text-[var(--text-tertiary)]">Optional</span>
      </div>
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
    </div>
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
    <div className="px-5 py-4 space-y-4">
      <div className="flex items-start gap-3">
        {error ? (
          <XCircleIcon size={18} className="text-[var(--danger)] shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2Icon size={18} className="text-[var(--success)] shrink-0 mt-0.5" />
        )}
        <div className="text-sm">
          <div className="text-[var(--text-primary)] font-medium">
            {error ? 'Sync paused' : pending > 0 ? `Syncing — ${pending} left` : 'Connected'}
          </div>
          <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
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
    <div className="px-5 py-4 space-y-4 text-sm">
      <p className="text-[var(--text-secondary)]">
        Everything is already saved in your browser. Connect Notion to also keep a copy of each problem, with your code
        and notes, in a Notion database.
      </p>

      {step === 'token' && (
        <ol className="space-y-3 list-decimal list-inside text-[var(--text-primary)]">
          <li>
            <a className="text-[var(--accent)] hover:underline" href={INTEGRATIONS_URL} target="_blank" rel="noreferrer">
              Open Notion integrations
            </a>{' '}
            → <b>New integration</b> → name it "LeetTrack" → <b>Save</b>.
          </li>
          <li>
            Open a Notion page for your tracker, click <b>•••</b> → <b>Connections</b> → add "LeetTrack".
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
            <div className="font-medium text-[var(--text-primary)]">Where should we create the database?</div>
            <button className={secondary} onClick={loadPages} disabled={busy}>
              <RefreshCwIcon size={14} /> Refresh
            </button>
          </div>
          {pages.length === 0 ? (
            <p className="text-xs text-[var(--text-tertiary)]">
              No pages are shared with your integration yet. In Notion, open a page → <b>•••</b> → <b>Connections</b>
              → add your integration, then press Refresh.
            </p>
          ) : (
            <ul className="max-h-56 overflow-auto border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)]">
              {pages.map(p => (
                <li key={p.id} className="flex items-center justify-between px-3 py-2">
                  <span className="truncate text-[var(--text-primary)]">
                    {p.icon ?? '📄'} {p.title}
                  </span>
                  <button className={secondary} disabled={busy} onClick={() => createIn(p.id)}>
                    Create database here
                  </button>
                </li>
              ))}
            </ul>
          )}
          <details className="text-xs text-[var(--text-secondary)]">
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
          <button className="text-xs text-[var(--text-tertiary)] hover:underline" onClick={() => setStep('token')}>
            ← Use a different token
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="text-xs text-[var(--danger)]">
          {error}
        </div>
      )}
    </div>
  )
}
