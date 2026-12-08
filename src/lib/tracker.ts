import type { ProblemRecord, StorageData, Submission } from './types'
import { calculateSM2 } from './spaced-repetition'
import { localDateKey, updateStreak } from './streak'

/**
 * Two detection paths (fetch interception and the DOM observer) can report
 * the same submit. Treat same problem + same verdict within this window as
 * one submission.
 */
export const DUPLICATE_WINDOW_MS = 10_000

export function isDuplicate(data: StorageData, submission: Submission): boolean {
  return data.submissions.some(
    s =>
      s.id === submission.id ||
      (s.problemSlug === submission.problemSlug &&
        s.result === submission.result &&
        Math.abs(s.timestamp - submission.timestamp) < DUPLICATE_WINDOW_MS)
  )
}

/** Creates or updates the per-problem record for one new submission. */
export function upsertProblem(
  existing: ProblemRecord | undefined,
  submission: Submission
): ProblemRecord {
  const record: ProblemRecord = existing
    ? { ...existing }
    : {
        slug: submission.problemSlug,
        title: submission.problemTitle,
        difficulty: submission.difficulty,
        leetcodeUrl: submission.leetcodeUrl,
        status: 'Attempted',
        attemptCount: 0,
        lastAttempted: submission.timestamp,
      }

  record.attemptCount += 1
  record.lastAttempted = Math.max(record.lastAttempted, submission.timestamp)
  if (submission.topics?.length) record.topics = submission.topics

  if (submission.result === 'Accepted') {
    record.status = 'Solved'
    if (!record.firstSolved) {
      record.firstSolved = submission.timestamp
      record.sm2 = calculateSM2(4) // first solve counts as a "Good" recall
    }
  }

  return record
}

/**
 * Records a submission locally, whether or not Notion is configured.
 * Mutates `data`; returns false when the submission was a duplicate.
 */
export function recordSubmission(
  data: StorageData,
  submission: Submission,
  { queueForSync }: { queueForSync: boolean }
): boolean {
  if (isDuplicate(data, submission)) return false

  const wasSolved = data.problems[submission.problemSlug]?.status === 'Solved'
  const record = upsertProblem(data.problems[submission.problemSlug], submission)
  data.problems[submission.problemSlug] = record

  if (!wasSolved && record.status === 'Solved') data.totalSolved += 1

  data.submissions.push({ ...submission, synced: false })
  if (queueForSync) data.pendingQueue.push({ ...submission, synced: false })

  updateStreak(data, localDateKey(submission.timestamp))
  return true
}

/** Applies a successful Notion sync back onto local state. */
export function markSynced(
  data: StorageData,
  submissionId: string,
  page: { pageId: string; pageUrl: string },
  now = Date.now()
): void {
  const pending = data.pendingQueue.find(s => s.id === submissionId)
  data.pendingQueue = data.pendingQueue.filter(s => s.id !== submissionId)

  const stored = data.submissions.find(s => s.id === submissionId)
  if (stored) {
    stored.synced = true
    stored.notionPageId = page.pageId
    stored.notionPageUrl = page.pageUrl
  }

  const slug = stored?.problemSlug ?? pending?.problemSlug
  const problem = slug ? data.problems[slug] : undefined
  if (problem) {
    problem.notionPageId = page.pageId
    problem.notionPageUrl = page.pageUrl
  }

  data.lastSyncedAt = now
  data.syncError = null
}

/** Queues every local submission that hasn't reached Notion yet. Returns how many were added. */
export function enqueueUnsynced(data: StorageData): number {
  const queued = new Set(data.pendingQueue.map(s => s.id))
  const toAdd = data.submissions.filter(s => !s.synced && !queued.has(s.id))
  data.pendingQueue.push(...toAdd.map(s => ({ ...s })))
  data.pendingQueue.sort((a, b) => a.timestamp - b.timestamp)
  data.syncError = null
  return toAdd.length
}
