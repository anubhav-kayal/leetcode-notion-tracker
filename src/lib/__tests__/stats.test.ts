import { describe, expect, it } from 'vitest'
import { acceptanceRate, daysUntil, difficultySplit, solvedToday, timeAgo, topicStats } from '../stats'
import type { ProblemRecord, Submission } from '../types'

const NOW = new Date(2026, 5, 15, 18).getTime()
const H = 3_600_000
const sub = (slug: string, result: Submission['result'], timestamp: number) => ({ problemSlug: slug, result, timestamp }) as Submission
const prob = (slug: string, status: ProblemRecord['status'], topics: string[], difficulty: ProblemRecord['difficulty'] = 'Easy') =>
  ({ slug, status, topics, difficulty }) as ProblemRecord

describe('stats', () => {
  it('computes acceptance rate', () => {
    expect(acceptanceRate([])).toBe(0)
    expect(acceptanceRate([sub('a', 'Accepted', 1), sub('a', 'Wrong Answer', 2), sub('b', 'Accepted', 3)])).toBe(67)
  })

  it('counts distinct problems accepted today only', () => {
    const subs = [sub('a', 'Accepted', NOW - H), sub('a', 'Accepted', NOW - 2 * H), sub('b', 'Wrong Answer', NOW), sub('c', 'Accepted', NOW - 30 * H)]
    expect(solvedToday(subs, NOW)).toBe(1)
  })

  it('splits by difficulty', () => {
    expect(difficultySplit([prob('a', 'Solved', [], 'Hard'), prob('b', 'Solved', [], 'Easy')])).toEqual({ Easy: 1, Medium: 0, Hard: 1 })
  })

  it('orders topics weakest first', () => {
    const stats = topicStats([prob('a', 'Solved', ['Array', 'DP']), prob('b', 'Attempted', ['DP']), prob('c', 'Solved', ['Array'])])
    expect(stats.map(t => [t.name, t.rate])).toEqual([['DP', 50], ['Array', 100]])
  })

  it('formats relative time and calendar days', () => {
    expect(timeAgo(NOW - 5 * 60_000, NOW)).toBe('5m ago')
    expect(timeAgo(NOW - 3 * 24 * H, NOW)).toBe('3d ago')
    expect(daysUntil(NOW + 10 * H, NOW)).toBe(1) // tomorrow morning
    expect(daysUntil(NOW + H, NOW)).toBe(0)
  })
})
