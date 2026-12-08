import { describe, expect, it } from 'vitest'
import { calculateSM2, getReviewQueue } from '../spaced-repetition'
import type { ProblemRecord } from '../types'

const DAY = 86_400_000

describe('calculateSM2', () => {
  it('schedules the first successful review one day out', () => {
    const s = calculateSM2(4)
    expect(s.repetition).toBe(1)
    expect(s.interval).toBe(1)
  })

  it('grows the interval 1 → 6 → interval × EF on repeated success', () => {
    const a = calculateSM2(4)
    const b = calculateSM2(4, a)
    const c = calculateSM2(4, b)
    expect(b.interval).toBe(6)
    expect(c.interval).toBe(Math.round(6 * b.easinessFactor))
  })

  it('schedules Hard sooner and Easy later than Good', () => {
    const base = calculateSM2(4, calculateSM2(4))
    const [hard, good, easy] = [3, 4, 5].map(q => calculateSM2(q, base).interval)
    expect(hard).toBeLessThan(good)
    expect(good).toBeLessThan(easy)
    expect(hard).toBeGreaterThan(base.interval)
  })

  it('resets on a failed recall and never drops EF below 1.3', () => {
    let s = calculateSM2(5)
    for (let i = 0; i < 10; i++) s = calculateSM2(0, s)
    expect(s.repetition).toBe(0)
    expect(s.interval).toBe(1)
    expect(s.easinessFactor).toBe(1.3)
  })
})

describe('getReviewQueue', () => {
  const base: ProblemRecord = {
    slug: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    leetcodeUrl: 'https://leetcode.com/problems/two-sum/',
    status: 'Solved',
    attemptCount: 1,
    lastAttempted: Date.now() - 3 * DAY,
  }

  it('includes due problems and skips ones not yet due', () => {
    const due = { ...base, sm2: { interval: 1, repetition: 1, easinessFactor: 2.5, nextReviewDate: Date.now() - DAY } }
    const notDue = { ...base, slug: 'b', sm2: { ...due.sm2, nextReviewDate: Date.now() + DAY } }
    const queue = getReviewQueue({ a: due, b: notDue })
    expect(queue.map(q => q.slug)).toEqual(['two-sum'])
  })

  it('queues legacy problems without SM-2 state after a day', () => {
    expect(getReviewQueue({ a: base })).toHaveLength(1)
    expect(getReviewQueue({ a: { ...base, lastAttempted: Date.now() } })).toHaveLength(0)
  })
})
