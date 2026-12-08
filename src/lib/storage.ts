import type { Settings, StorageData } from './types'
import { TOP_COMPANIES } from './types'

/**
 * Single source of truth for persisted state: storage keys, defaults,
 * schema migration and serialized writes. Used by the service worker,
 * the dashboard/popup hooks and import/reset flows.
 */

export const DATA_KEY = 'leetrackData'
export const SETTINGS_KEY = 'leetrackSettings'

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

export async function readSettings(): Promise<Settings> {
  const result = await chrome.storage.sync.get(SETTINGS_KEY)
  return mergeSettings(result[SETTINGS_KEY])
}
