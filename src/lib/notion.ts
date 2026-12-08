import { toNotionLanguage } from './language-map'
import { localDateKey } from './streak'
import { NotionAuthError, NotionNotFoundError } from './types'
import type { Submission, ProblemRecord } from './types'

const NOTION_VERSION = '2022-06-28'

interface NotionText {
  type: 'text'
  text: { content: string }
}

interface NotionRichText {
  rich_text: NotionText[]
}

interface NotionTitle {
  title: NotionText[]
}

interface NotionSelect {
  select: { name: string } | null
}

interface NotionUrl {
  url: string
}

interface NotionNumber {
  number: number
}

interface NotionDate {
  date: { start: string } | null
}

interface NotionMultiSelect {
  multi_select: Array<{ name: string }>
}

interface NotionProperties {
  Name: NotionTitle
  Slug: NotionRichText
  Difficulty: NotionSelect
  Status: NotionSelect
  URL: NotionUrl
  'Last Attempted': NotionDate
  'Attempt Count': NotionNumber
  Companies?: NotionMultiSelect
  Topics?: NotionMultiSelect
  'Time to Solve'?: NotionNumber
}

const DIFFICULTY_MAP: Record<string, string> = {
  Easy: 'Easy',
  Medium: 'Medium',
  Hard: 'Hard',
}

function toDateString(ts: number): string {
  return localDateKey(ts)
}

/** Notion caps each rich_text item at 2000 chars and 100 items per array. */
const RICH_TEXT_LIMIT = 2000
const RICH_TEXT_MAX_ITEMS = 100

export function richText(content: string): NotionText[] {
  const text = content || ' '
  const chunks: NotionText[] = []
  for (let i = 0; i < text.length && chunks.length < RICH_TEXT_MAX_ITEMS; i += RICH_TEXT_LIMIT) {
    chunks.push({ type: 'text', text: { content: text.slice(i, i + RICH_TEXT_LIMIT) } })
  }
  return chunks
}

const RESULT_ICON: Record<string, string> = { Accepted: '✅' }

function attemptBlocks(submission: Submission): Array<Record<string, unknown>> {
  const meta = [submission.result, submission.language, submission.runtime, submission.memory, toDateString(submission.timestamp)]
    .filter(Boolean)
    .join(' · ')
  return [
    {
      object: 'block',
      type: 'heading_3',
      heading_3: { rich_text: richText(`${RESULT_ICON[submission.result] ?? '❌'} ${meta}`) },
    },
    {
      object: 'block',
      type: 'code',
      code: { language: toNotionLanguage(submission.language), rich_text: richText(submission.code) },
    },
  ]
}

function isMissingPropertyError(err: unknown): boolean {
  return err instanceof Error && err.message.includes('is not a property that exists')
}

function buildHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Notion-Version': NOTION_VERSION,
    'Content-Type': 'application/json',
  }
}

export async function notionFetch(
  url: string,
  apiKey: string,
  body?: Record<string, unknown>,
  method: 'GET' | 'POST' | 'PATCH' = 'POST'
): Promise<Response> {
  const options: RequestInit = {
    method,
    headers: buildHeaders(apiKey),
  }
  if (body) {
    options.body = JSON.stringify(body)
  }

  const res = await fetch(url, options)

  if (res.status === 401) throw new NotionAuthError()
  if (res.status === 404) throw new NotionNotFoundError()
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(`Notion API error ${res.status}: ${JSON.stringify(err)}`)
  }

  return res
}

export async function findProblemBySlug(
  apiKey: string,
  databaseId: string,
  slug: string
): Promise<{ pageId: string; pageUrl: string; properties: NotionProperties } | null> {
  const res = await notionFetch(
    `https://api.notion.com/v1/databases/${databaseId}/query`,
    apiKey,
    {
      filter: {
        property: 'Slug',
        rich_text: { equals: slug },
      },
      page_size: 1,
    }
  )

  const body = await res.json()
  const results: Array<{ id: string; url: string; properties: NotionProperties }> = body.results ?? []

  if (results.length === 0) return null

  return { pageId: results[0].id, pageUrl: results[0].url, properties: results[0].properties }
}

function buildProperties(
  submission: Submission,
  attemptCount: number,
  companies?: string[],
  topics?: string[],
  timeSeconds?: number
): NotionProperties {
  const props: NotionProperties = {
    Name: { title: [{ type: 'text', text: { content: submission.problemTitle } }] },
    Slug: { rich_text: [{ type: 'text', text: { content: submission.problemSlug } }] },
    Difficulty: { select: { name: DIFFICULTY_MAP[submission.difficulty] ?? 'Medium' } },
    Status: {
      select: {
        name: submission.result === 'Accepted' ? 'Solved' : 'Attempted',
      },
    },
    URL: { url: submission.leetcodeUrl },
    'Last Attempted': { date: { start: toDateString(submission.timestamp) } },
    'Attempt Count': { number: attemptCount },
  }

  if (companies && companies.length > 0) {
    props.Companies = { multi_select: companies.map(c => ({ name: c })) }
  }
  if (topics && topics.length > 0) {
    props.Topics = { multi_select: topics.map(t => ({ name: t })) }
  }
  if (timeSeconds !== undefined) {
    props['Time to Solve'] = { number: timeSeconds }
  }

  return props
}

export async function createProblemPage(
  apiKey: string,
  databaseId: string,
  submission: Submission,
  existingProblem?: ProblemRecord
): Promise<{ pageId: string; pageUrl: string }> {
  const properties: Partial<NotionProperties> = buildProperties(
    submission,
    existingProblem?.attemptCount ?? 1,
    existingProblem?.companies,
    submission.topics ?? existingProblem?.topics,
    submission.timeSeconds
  )

  const payload = {
    parent: { database_id: databaseId },
    properties,
    children: attemptBlocks(submission),
  }

  let res: Response
  try {
    res = await notionFetch('https://api.notion.com/v1/pages', apiKey, payload)
  } catch (err) {
    if (!isMissingPropertyError(err)) throw err
    // Older/hand-made databases may lack the optional columns.
    delete properties.Topics
    delete properties.Companies
    delete properties['Time to Solve']
    res = await notionFetch('https://api.notion.com/v1/pages', apiKey, payload)
  }

  const body = (await res.json()) as { id: string; url?: string }
  return { pageId: body.id, pageUrl: body.url ?? '' }
}

export async function updateProblemPage(
  apiKey: string,
  pageId: string,
  submission: Submission,
  currentProperties: NotionProperties,
  attemptCount: number
): Promise<void> {
  const wasSolved = currentProperties.Status?.select?.name === 'Solved'
  const newStatus = submission.result === 'Accepted' || wasSolved ? 'Solved' : 'Attempted'

  const properties: Record<string, unknown> = {
    Status: { select: { name: newStatus } },
    'Attempt Count': { number: attemptCount },
    'Last Attempted': { date: { start: toDateString(submission.timestamp) } },
  }
  if (submission.topics?.length) {
    properties.Topics = { multi_select: submission.topics.map(t => ({ name: t })) }
  }

  const pageUrl = `https://api.notion.com/v1/pages/${pageId}`
  try {
    await notionFetch(pageUrl, apiKey, { properties }, 'PATCH')
  } catch (err) {
    if (!isMissingPropertyError(err)) throw err
    delete properties.Topics
    await notionFetch(pageUrl, apiKey, { properties }, 'PATCH')
  }

  await notionFetch(
    `https://api.notion.com/v1/blocks/${pageId}/children`,
    apiKey,
    { children: attemptBlocks(submission) },
    'PATCH'
  )
}

/**
 * Pushes one submission to Notion. `problem` is the local record that already
 * includes this attempt, so its attemptCount is the source of truth.
 */
export async function syncSubmission(
  apiKey: string,
  databaseId: string,
  submission: Submission,
  problem: ProblemRecord
): Promise<{ pageId: string; pageUrl: string }> {
  const found = await findProblemBySlug(apiKey, databaseId, submission.problemSlug)
  if (found) {
    await updateProblemPage(apiKey, found.pageId, submission, found.properties, problem.attemptCount)
    return { pageId: found.pageId, pageUrl: found.pageUrl }
  }
  return createProblemPage(apiKey, databaseId, submission, problem)
}

interface NotionBlock {
  id: string
  type: string
  callout?: { icon?: { type?: string; emoji?: string } }
}

const NOTE_EMOJI = '📝'

async function findNoteBlock(apiKey: string, pageId: string): Promise<NotionBlock | null> {
  let cursor: string | null = null
  // Pages gain two blocks per attempt; cap at 1000 blocks to bound requests.
  for (let i = 0; i < 10; i++) {
    const qs: string = `page_size=100${cursor ? `&start_cursor=${cursor}` : ''}`
    const res = await notionFetch(`https://api.notion.com/v1/blocks/${pageId}/children?${qs}`, apiKey, undefined, 'GET')
    const body = (await res.json()) as { results?: NotionBlock[]; has_more?: boolean; next_cursor?: string | null }
    const note = body.results?.find(
      b => b.type === 'callout' && b.callout?.icon?.type === 'emoji' && b.callout.icon.emoji === NOTE_EMOJI
    )
    if (note) return note
    if (!body.has_more || !body.next_cursor) return null
    cursor = body.next_cursor
  }
  return null
}

/** Creates or updates the single 📝 notes callout on a problem page. */
export async function updateNote(apiKey: string, pageId: string, text: string): Promise<void> {
  const existing = await findNoteBlock(apiKey, pageId)
  if (existing) {
    await notionFetch(
      `https://api.notion.com/v1/blocks/${existing.id}`,
      apiKey,
      { callout: { rich_text: richText(text) } },
      'PATCH'
    )
    return
  }
  // The API can only append, so a new note lands after existing attempts.
  await notionFetch(
    `https://api.notion.com/v1/blocks/${pageId}/children`,
    apiKey,
    {
      children: [
        {
          object: 'block',
          type: 'callout',
          callout: { rich_text: richText(text), icon: { type: 'emoji', emoji: NOTE_EMOJI } },
        },
      ],
    },
    'PATCH'
  )
}

export async function updateCompanies(apiKey: string, pageId: string, companies: string[]): Promise<void> {
  await notionFetch(
    `https://api.notion.com/v1/pages/${pageId}`,
    apiKey,
    { properties: { Companies: { multi_select: companies.map(name => ({ name })) } } },
    'PATCH'
  )
}
