import { describe, expect, it } from 'vitest'
import { addDays, calculateStreak, getDailyCounts, localDateKey } from '../streak'

const NOON = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime()

describe('localDateKey / addDays', () => {
  it('uses the local calendar day, not UTC', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(localDateKey(new Date(2026, 0, 6, 0, 1))).toBe('2026-01-06')
  })

  it('crosses month and year boundaries', () => {
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
  })
})

describe('calculateStreak', () => {
  const now = NOON(2026, 3, 10)

  it('is zero with no activity', () => {
    expect(calculateStreak([], now)).toMatchObject({ currentStreak: 0, longestStreak: 0 })
  })

  it('counts consecutive days ending today', () => {
    const s = calculateStreak(['2026-03-08', '2026-03-09', '2026-03-10', '2026-03-10'], now)
    expect(s).toMatchObject({ currentStreak: 3, longestStreak: 3, todaySubmitted: true, totalActiveDays: 3 })
  })

  it('keeps the streak alive through today if yesterday had activity', () => {
    expect(calculateStreak(['2026-03-08', '2026-03-09'], now).currentStreak).toBe(2)
  })

  it('breaks after a missed day but remembers the longest run', () => {
    const s = calculateStreak(['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-05', '2026-03-08'], now)
    expect(s.currentStreak).toBe(0)
    expect(s.longestStreak).toBe(3)
  })
})

describe('getDailyCounts', () => {
  it('groups submissions by local day', () => {
    const subs = [NOON(2026, 1, 1), NOON(2026, 1, 1) + 1000, NOON(2026, 1, 2)].map(timestamp => ({ timestamp }))
    expect(getDailyCounts(subs as never)).toEqual({ '2026-01-01': 2, '2026-01-02': 1 })
  })
})
