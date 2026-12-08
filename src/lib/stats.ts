import type { Difficulty, ProblemRecord, Submission } from './types'
import { localDateKey } from './streak'

export const DEFAULT_DAILY_GOAL = 3

export interface DifficultySplit {
  Easy: number
  Medium: number
  Hard: number
}

export function solvedProblems(problems: Record<string, ProblemRecord>): ProblemRecord[] {
  return Object.values(problems).filter(p => p.status === 'Solved')
}

export function difficultySplit(problems: ProblemRecord[]): DifficultySplit {
  const split: DifficultySplit = { Easy: 0, Medium: 0, Hard: 0 }
  for (const p of problems) split[p.difficulty as Difficulty]++
  return split
}

/** Share of submissions that were Accepted, 0–100 (0 when there are none). */
export function acceptanceRate(submissions: Submission[]): number {
  if (submissions.length === 0) return 0
  return Math.round((submissions.filter(s => s.result === 'Accepted').length / submissions.length) * 100)
}

/** Distinct problems solved (Accepted) on the local day of `now`. */
export function solvedToday(submissions: Submission[], now = Date.now()): number {
  const today = localDateKey(now)
  return new Set(
    submissions.filter(s => s.result === 'Accepted' && localDateKey(s.timestamp) === today).map(s => s.problemSlug)
  ).size
}

export interface TopicStat {
  name: string
  attempted: number
  solved: number
  /** solved / attempted, 0–100 */
  rate: number
}

/** Topics with at least `min` problems, weakest (lowest solve rate) first. */
export function topicStats(problems: ProblemRecord[], min = 1): TopicStat[] {
  const map = new Map<string, TopicStat>()
  for (const p of problems) {
    for (const name of p.topics ?? []) {
      const t = map.get(name) ?? { name, attempted: 0, solved: 0, rate: 0 }
      t.attempted++
      if (p.status === 'Solved') t.solved++
      map.set(name, t)
    }
  }
  return [...map.values()]
    .filter(t => t.attempted >= min)
    .map(t => ({ ...t, rate: Math.round((t.solved / t.attempted) * 100) }))
    .sort((a, b) => a.rate - b.rate || b.attempted - a.attempted)
}

export function timeAgo(timestamp: number, now = Date.now()): string {
  const minutes = Math.floor((now - timestamp) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function daysUntil(timestamp: number, now = Date.now()): number {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const end = new Date(timestamp)
  end.setHours(0, 0, 0, 0)
  return Math.round((end.getTime() - start.getTime()) / 86_400_000)
}
