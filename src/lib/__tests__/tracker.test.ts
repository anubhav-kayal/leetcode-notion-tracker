import { describe, expect, it } from 'vitest'
import { createDefaultData } from '../storage'
import { enqueueUnsynced, markSynced, recordSubmission } from '../tracker'
import type { Submission, SubmissionResult } from '../types'

let seq = 0
function sub(result: SubmissionResult, timestamp: number, slug = 'two-sum'): Submission {
  return {
    id: `s${++seq}`,
    problemSlug: slug,
    problemTitle: 'Two Sum',
    difficulty: 'Easy',
    result,
    language: 'python3',
    code: 'pass',
    runtime: '1 ms',
    memory: '1 MB',
    timestamp,
    leetcodeUrl: `https://leetcode.com/problems/${slug}/`,
    synced: false,
  }
}

const T0 = new Date(2026, 0, 10, 12).getTime()
const MIN = 60_000

describe('recordSubmission', () => {
  it('records locally without Notion and does not queue a sync', () => {
    const data = createDefaultData()
    expect(recordSubmission(data, sub('Wrong Answer', T0), { queueForSync: false })).toBe(true)
    expect(data.submissions).toHaveLength(1)
    expect(data.pendingQueue).toHaveLength(0)
    expect(data.problems['two-sum']).toMatchObject({ status: 'Attempted', attemptCount: 1 })
    expect(data.totalSolved).toBe(0)
  })

  it('counts a problem as solved once, on its first Accepted', () => {
    const data = createDefaultData()
    recordSubmission(data, sub('Wrong Answer', T0), { queueForSync: true })
    recordSubmission(data, sub('Accepted', T0 + MIN), { queueForSync: true })
    recordSubmission(data, sub('Accepted', T0 + 2 * MIN), { queueForSync: true })
    const p = data.problems['two-sum']
    expect(p.attemptCount).toBe(3)
    expect(p.status).toBe('Solved')
    expect(p.firstSolved).toBe(T0 + MIN)
    expect(p.sm2?.repetition).toBe(1)
    expect(data.totalSolved).toBe(1)
    expect(data.pendingQueue).toHaveLength(3)
  })

  it('ignores the same verdict reported twice within the duplicate window', () => {
    const data = createDefaultData()
    recordSubmission(data, sub('Accepted', T0), { queueForSync: false })
    expect(recordSubmission(data, sub('Accepted', T0 + 3000), { queueForSync: false })).toBe(false)
    expect(recordSubmission(data, sub('Wrong Answer', T0 + 3000), { queueForSync: false })).toBe(true)
    expect(data.submissions).toHaveLength(2)
  })

  it('updates the streak by local day', () => {
    const data = createDefaultData()
    const DAY = 86_400_000
    recordSubmission(data, sub('Accepted', T0, 'a'), { queueForSync: false })
    recordSubmission(data, sub('Accepted', T0 + DAY, 'b'), { queueForSync: false })
    expect(data.streak).toBe(2)
    recordSubmission(data, sub('Accepted', T0 + 3 * DAY, 'c'), { queueForSync: false })
    expect(data.streak).toBe(1)
  })
})

describe('markSynced', () => {
  it('updates the stored submission and problem and clears the error', () => {
    const data = createDefaultData()
    const s = sub('Accepted', T0)
    recordSubmission(data, s, { queueForSync: true })
    data.syncError = { kind: 'other', message: 'x', at: 1 }
    markSynced(data, s.id, { pageId: 'p1', pageUrl: 'https://notion.so/p1' }, 99)
    expect(data.pendingQueue).toHaveLength(0)
    expect(data.submissions[0]).toMatchObject({ synced: true, notionPageId: 'p1' })
    expect(data.problems['two-sum'].notionPageUrl).toBe('https://notion.so/p1')
    expect(data.syncError).toBeNull()
    expect(data.lastSyncedAt).toBe(99)
  })
})

describe('enqueueUnsynced', () => {
  it('queues unsynced history once, oldest first', () => {
    const data = createDefaultData()
    recordSubmission(data, sub('Accepted', T0 + MIN, 'b'), { queueForSync: false })
    recordSubmission(data, sub('Accepted', T0, 'a'), { queueForSync: false })
    data.submissions[0].synced = true
    expect(enqueueUnsynced(data)).toBe(1)
    expect(enqueueUnsynced(data)).toBe(0)
    expect(data.pendingQueue.map(s => s.problemSlug)).toEqual(['a'])
  })
})
