import type { Submission, StorageData } from './types'


export interface StreakInfo {
  currentStreak: number
  longestStreak: number
  lastSubmissionDate: string | null
  todaySubmitted: boolean
  totalActiveDays: number
}

/** YYYY-MM-DD in the user's local timezone (not UTC). */
export function localDateKey(ts: number | Date = Date.now()): string {
  const d = new Date(ts)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

/** Shifts a YYYY-MM-DD key by whole days, DST-safe. */
export function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return localDateKey(new Date(y, m - 1, d + days))
}

/** Submission count per local day (YYYY-MM-DD). */
export function getDailyCounts(submissions: Submission[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const s of submissions) {
    const date = localDateKey(s.timestamp)
    counts[date] = (counts[date] || 0) + 1
  }
  return counts
}

export function updateStreak(data: StorageData, submissionDate: string): StorageData {
  const last = data.lastSubmissionDate
  // Same day, or an older submission arriving late: streak is unchanged.
  if (last && submissionDate <= last) return data

  data.streak = last === addDays(submissionDate, -1) ? data.streak + 1 : 1
  data.lastSubmissionDate = submissionDate
  return data
}

export function streakFromSubmissions(submissions: Submission[], now: number = Date.now()): StreakInfo {
  return calculateStreak(submissions.map(s => localDateKey(s.timestamp)), now)
}

/**
 * Current and longest streak from local date keys. The current streak stays
 * alive until the end of today if yesterday had activity.
 */
export function calculateStreak(submissionDates: string[], now: number = Date.now()): StreakInfo {
  const unique = [...new Set(submissionDates)].sort()
  if (unique.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastSubmissionDate: null, todaySubmitted: false, totalActiveDays: 0 }
  }

  const today = localDateKey(now)
  const last = unique[unique.length - 1]
  const todaySubmitted = last === today

  let longestStreak = 1
  let run = 1
  for (let i = 1; i < unique.length; i++) {
    run = unique[i] === addDays(unique[i - 1], 1) ? run + 1 : 1
    longestStreak = Math.max(longestStreak, run)
  }

  let currentStreak = 0
  if (todaySubmitted || last === addDays(today, -1)) {
    // `run` is the length of the streak ending at `last`.
    currentStreak = run
  }

  return { currentStreak, longestStreak, lastSubmissionDate: last, todaySubmitted, totalActiveDays: unique.length }
}
