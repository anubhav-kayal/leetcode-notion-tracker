import { notionFetch } from './notion'

/**
 * One-time setup helpers for the "Sync to Notion" wizard: verify a token,
 * list pages shared with the integration, create or validate the database.
 * Uses the same pinned Notion-Version (2022-06-28) as the sync code.
 */

export interface NotionPageOption {
  id: string
  title: string
  icon: string | null
}

type PropertyType = 'title' | 'rich_text' | 'select' | 'url' | 'date' | 'number' | 'multi_select'

/** The schema LeetTrack writes to. Optional columns are skipped if missing. */
export const TRACKER_SCHEMA: Record<string, { type: PropertyType; required: boolean }> = {
  Name: { type: 'title', required: true },
  Slug: { type: 'rich_text', required: true },
  Difficulty: { type: 'select', required: true },
  Status: { type: 'select', required: true },
  URL: { type: 'url', required: true },
  'Last Attempted': { type: 'date', required: true },
  'Attempt Count': { type: 'number', required: true },
  Companies: { type: 'multi_select', required: false },
  Topics: { type: 'multi_select', required: false },
  'Time to Solve': { type: 'number', required: false },
}

const SELECT_OPTIONS: Record<string, Array<{ name: string; color: string }>> = {
  Difficulty: [
    { name: 'Easy', color: 'green' },
    { name: 'Medium', color: 'yellow' },
    { name: 'Hard', color: 'red' },
  ],
  Status: [
    { name: 'Solved', color: 'green' },
    { name: 'Attempted', color: 'orange' },
  ],
}

const API = 'https://api.notion.com/v1'

/** Resolves to the integration's name; throws NotionAuthError for a bad token. */
export async function verifyToken(token: string): Promise<string> {
  const res = await notionFetch(`${API}/users/me`, token, undefined, 'GET')
  const me = (await res.json()) as { name?: string | null }
  return me.name ?? 'Notion integration'
}

interface RawPage {
  id: string
  parent?: { type?: string }
  icon?: { type?: string; emoji?: string } | null
  properties?: Record<string, { type?: string; title?: Array<{ plain_text?: string }> }>
}

export function pageTitle(page: RawPage): string {
  const titleProp = Object.values(page.properties ?? {}).find(p => p.type === 'title')
  const text = titleProp?.title?.map(t => t.plain_text ?? '').join('').trim()
  return text || 'Untitled'
}

/** Pages the user has shared with the integration (database rows excluded). */
export async function listSharedPages(token: string): Promise<NotionPageOption[]> {
  const res = await notionFetch(`${API}/search`, token, {
    filter: { property: 'object', value: 'page' },
    sort: { direction: 'descending', timestamp: 'last_edited_time' },
    page_size: 50,
  })
  const body = (await res.json()) as { results?: RawPage[] }
  return (body.results ?? [])
    .filter(p => p.parent?.type !== 'database_id')
    .map(p => ({ id: p.id, title: pageTitle(p), icon: p.icon?.type === 'emoji' ? p.icon.emoji ?? null : null }))
}

export function buildDatabaseSchema(): Record<string, unknown> {
  const schema: Record<string, unknown> = {}
  for (const [name, { type }] of Object.entries(TRACKER_SCHEMA)) {
    schema[name] = type === 'select' ? { select: { options: SELECT_OPTIONS[name] ?? [] } } : { [type]: {} }
  }
  return schema
}

/** Creates the tracker database inside `parentPageId`; returns its id and URL. */
export async function createTrackerDatabase(
  token: string,
  parentPageId: string
): Promise<{ databaseId: string; url: string }> {
  const res = await notionFetch(`${API}/databases`, token, {
    parent: { type: 'page_id', page_id: parentPageId },
    icon: { type: 'emoji', emoji: '🧠' },
    title: [{ type: 'text', text: { content: 'LeetCode Tracker' } }],
    properties: buildDatabaseSchema(),
  })
  const db = (await res.json()) as { id: string; url?: string }
  return { databaseId: db.id, url: db.url ?? '' }
}

/** Lists problems with an existing database: missing or mistyped required columns. */
export function findSchemaProblems(properties: Record<string, { type?: string }>): string[] {
  const problems: string[] = []
  for (const [name, { type, required }] of Object.entries(TRACKER_SCHEMA)) {
    const actual = properties[name]?.type
    if (!actual && required) problems.push(`Missing column "${name}" (${type})`)
    else if (actual && actual !== type) problems.push(`Column "${name}" should be ${type}, not ${actual}`)
  }
  return problems
}

export async function validateDatabase(token: string, databaseId: string): Promise<string[]> {
  const res = await notionFetch(`${API}/databases/${databaseId}`, token, undefined, 'GET')
  const db = (await res.json()) as { properties?: Record<string, { type?: string }> }
  return findSchemaProblems(db.properties ?? {})
}

/** Accepts a raw 32-hex id or a Notion URL and returns the id, or null. */
export function extractNotionId(input: string): string | null {
  const compact = input.replace(/-/g, '')
  const m = compact.match(/([0-9a-f]{32})(?:\?|$|#)/i) ?? compact.match(/([0-9a-f]{32})/i)
  return m ? m[1].toLowerCase() : null
}
