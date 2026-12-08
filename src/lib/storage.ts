import type { Settings, StorageData } from './types'
import { TOP_COMPANIES } from './types'

/**
 * Single source of truth for persisted state: storage keys, defaults,
 * schema migration and serialized writes. Used by the service worker,
 * the dashboard/popup hooks and import/reset flows.
 */

export const DATA_KEY = 'leetrackData'
export const SETTINGS_KEY = 'leetrackSettings'
/** API tokens live in storage.local so they never roam via Chrome Sync. */
export const SECRETS_KEY = 'leetrackSecrets'

const SECRET_FIELDS = ['notionApiKey', 'notionDatabaseId', 'claudeApiKey'] as const
type SecretField = (typeof SECRET_FIELDS)[number]

/** Bump when StorageData changes shape and add a step to migrateData(). */
export const SCHEMA_VERSION = 2

export function createDefaultData(): StorageData {
  return {
    schemaVersion: SCHEMA_VERSION,
    submissions: [],
    problems: {},
    streak: 0,
    lastSubmissionDate: '',
    totalSolved: 0,
    insight: null,
    pendingQueue: [],
    companyList: [...TOP_COMPANIES],
    interviews: [],
    syncError: null,
    lastSyncedAt: null,
  }
}

export const DEFAULT_SETTINGS: Settings = {
  notionApiKey: '',
  notionDatabaseId: '',
  claudeApiKey: '',
  theme: 'system',
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/**
 * Normalizes anything read from storage (or imported from a backup) into a
 * valid StorageData of the current schema version. Never throws: unknown or
 * malformed fields fall back to defaults.
 */
export function migrateData(raw: unknown): StorageData {
  const defaults = createDefaultData()
  if (!isRecord(raw)) return defaults

  const data: StorageData = {
    ...defaults,
    ...(raw as Partial<StorageData>),
    schemaVersion: SCHEMA_VERSION,
  }

  if (!Array.isArray(data.submissions)) data.submissions = []
  if (!isRecord(data.problems)) data.problems = {}
  if (!Array.isArray(data.pendingQueue)) data.pendingQueue = []
  if (!Array.isArray(data.companyList)) data.companyList = [...TOP_COMPANIES]
  if (!Array.isArray(data.interviews)) data.interviews = []

  const version = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1

  if (version < 2) {
    // v1 counted every newly seen problem as "solved", including failed attempts.
    data.totalSolved = Object.values(data.problems).filter(p => p.status === 'Solved').length
    // v1 kept an unused review queue.
    delete (data as unknown as Record<string, unknown>).reviewQueue
  }

  return data
}

export function mergeSettings(raw: unknown): Settings {
  return { ...DEFAULT_SETTINGS, ...(isRecord(raw) ? (raw as Partial<Settings>) : {}) }
}

export async function readData(): Promise<StorageData> {
  const result = await chrome.storage.local.get(DATA_KEY)
  return migrateData(result[DATA_KEY])
}

export async function writeData(data: StorageData): Promise<void> {
  await chrome.storage.local.set({ [DATA_KEY]: data })
}

let writeChain: Promise<unknown> = Promise.resolve()

/**
 * Read-modify-write that is serialized within this JS context, so two
 * concurrent handlers (e.g. a submission and a note save) can't overwrite
 * each other's changes. Keep the mutator synchronous and fast: never await
 * network calls inside it.
 */
export function mutateData<T = void>(mutator: (data: StorageData) => T): Promise<T> {
  const run = writeChain.then(async () => {
    const data = await readData()
    const result = mutator(data)
    await writeData(data)
    return result
  })
  writeChain = run.catch(() => undefined)
  return run
}

function splitSettings(settings: Settings) {
  const secrets: Partial<Pick<Settings, SecretField>> = {}
  const prefs: Record<string, unknown> = { ...settings }
  for (const field of SECRET_FIELDS) {
    secrets[field] = settings[field]
    delete prefs[field]
  }
  return { prefs, secrets }
}

/**
 * Settings = preferences (storage.sync) + secrets (storage.local).
 * Moves secrets saved by v1 (which kept them in sync storage) on first read.
 */
export async function readSettings(): Promise<Settings> {
  const [syncResult, localResult] = await Promise.all([
    chrome.storage.sync.get(SETTINGS_KEY),
    chrome.storage.local.get(SECRETS_KEY),
  ])
  const prefs = isRecord(syncResult[SETTINGS_KEY]) ? syncResult[SETTINGS_KEY] : {}
  const secrets = isRecord(localResult[SECRETS_KEY]) ? localResult[SECRETS_KEY] : {}

  const legacy = SECRET_FIELDS.some(f => f in prefs)
  const settings = mergeSettings({ ...prefs, ...secrets })
  if (legacy) {
    const migrated = mergeSettings({ ...prefs, ...secrets, ...pick(prefs, secrets) })
    await writeSettings(migrated)
    return migrated
  }
  return settings
}

/** Legacy values win only where no local secret exists yet. */
function pick(prefs: Record<string, unknown>, secrets: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const f of SECRET_FIELDS) {
    if (!secrets[f] && prefs[f]) out[f] = prefs[f]
  }
  return out
}

export async function writeSettings(settings: Settings): Promise<void> {
  const { prefs, secrets } = splitSettings(settings)
  await chrome.storage.local.set({ [SECRETS_KEY]: secrets })
  await chrome.storage.sync.set({ [SETTINGS_KEY]: prefs })
}
