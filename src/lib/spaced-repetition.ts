import type { ProblemRecord, SM2State } from './types'

export interface ReviewItem {
  slug: string
  title: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  status: 'Attempted' | 'Solved'
  lastAttempted: number
  daysSinceLastAttempt: number
  dueDate: number
  notes?: string
  sm2?: SM2State
}

/** Interval multiplier per recall quality (3 = hard, 4 = good, 5 = easy). */
const QUALITY_FACTOR: Record<number, number> = { 3: 0.6, 4: 1, 5: 1.3 }

export function calculateSM2(quality: number, previousState?: SM2State): SM2State {
  let { interval, repetition, easinessFactor } = previousState ?? { interval: 0, repetition: 0, easinessFactor: 2.5 }

  if (quality >= 3) {
    // SM-2 intervals, stretched or shrunk by how the recall felt so that
    // Hard/Good/Easy actually schedule differently (as in Anki-style SRS).
    const factor = QUALITY_FACTOR[quality] ?? 1
    if (repetition === 0) {
      interval = 1
    } else if (repetition === 1) {
      interval = Math.max(2, Math.round(6 * factor))
    } else {
      interval = Math.max(interval + 1, Math.round(interval * easinessFactor * factor))
    }
    repetition++
  } else {
    repetition = 0
    interval = 1
  }

  easinessFactor = easinessFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  if (easinessFactor < 1.3) easinessFactor = 1.3

  return {
    interval,
    repetition,
    easinessFactor,
    nextReviewDate: Date.now() + interval * 86400000
  }
}

export function getReviewQueue(
  problems: Record<string, ProblemRecord>
): ReviewItem[] {
  const now = Date.now()
  const items: ReviewItem[] = []

  for (const problem of Object.values(problems)) {
    const daysSince = Math.floor((now - problem.lastAttempted) / 86400000)
    
    if (problem.sm2) {
      if (now >= problem.sm2.nextReviewDate) {
        items.push({
          slug: problem.slug,
          title: problem.title,
          difficulty: problem.difficulty,
          status: problem.status,
          lastAttempted: problem.lastAttempted,
          daysSinceLastAttempt: daysSince,
          dueDate: problem.sm2.nextReviewDate,
          notes: problem.notes,
          sm2: problem.sm2
        })
      }
    } else {
      // Un-initialized problems (legacy support or just newly scraped)
      // If it's been at least 1 day since last attempt, put it in review queue
      if (daysSince >= 1) {
        items.push({
          slug: problem.slug,
          title: problem.title,
          difficulty: problem.difficulty,
          status: problem.status,
          lastAttempted: problem.lastAttempted,
          daysSinceLastAttempt: daysSince,
          dueDate: problem.lastAttempted + 86400000,
          notes: problem.notes,
          sm2: undefined
        })
      }
    }
  }

  // Sort by most overdue first
  return items.sort((a, b) => a.dueDate - b.dueDate)
}
