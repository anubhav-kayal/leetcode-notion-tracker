import type { ProblemRecord, StorageData } from './types'
import { SCHEMA_VERSION, migrateData } from './storage'

/**
 * Backups are plain JSON so students can keep them in Drive/GitHub and
 * move between browsers. API keys are never included.
 */
export interface BackupFile {
  app: 'leettrack'
  schemaVersion: number
  exportedAt: string
  data: StorageData
}

export class BackupFormatError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupFormatError'
  }
}

export function createBackup(data: StorageData, now = new Date()): string {
  const file: BackupFile = { app: 'leettrack', schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(), data }
  return JSON.stringify(file, null, 2)
}

export function parseBackup(text: string): StorageData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new BackupFormatError('This file is not valid JSON.')
  }
  const file = parsed as Partial<BackupFile>
  if (file?.app !== 'leettrack' || typeof file.data !== 'object' || file.data === null) {
    throw new BackupFormatError('This is not a LeetTrack backup file.')
  }
  if (typeof file.schemaVersion === 'number' && file.schemaVersion > SCHEMA_VERSION) {
    throw new BackupFormatError('This backup is from a newer version of LeetTrack. Update the extension first.')
  }
  return migrateData({ ...file.data, schemaVersion: file.schemaVersion ?? 1 })
}

function mergeProblem(a: ProblemRecord, b: ProblemRecord): ProblemRecord {
  const newerNotes = (b.notesUpdatedAt ?? 0) > (a.notesUpdatedAt ?? 0) ? b : a
  const firstSolved = [a.firstSolved, b.firstSolved].filter((t): t is number => t != null)
  return {
    ...a,
    ...b,
    status: a.status === 'Solved' || b.status === 'Solved' ? 'Solved' : 'Attempted',
    attemptCount: Math.max(a.attemptCount, b.attemptCount),
    lastAttempted: Math.max(a.lastAttempted, b.lastAttempted),
    firstSolved: firstSolved.length ? Math.min(...firstSolved) : undefined,
    companies: [...new Set([...(a.companies ?? []), ...(b.companies ?? [])])],
    notes: newerNotes.notes,
    notesUpdatedAt: newerNotes.notesUpdatedAt,
    sm2: b.sm2 ?? a.sm2,
  }
}

/** Merges an imported backup into current data without losing either side. */
export function mergeData(current: StorageData, incoming: StorageData): StorageData {
  const merged = migrateData(current)

  const seen = new Set(merged.submissions.map(s => s.id))
  for (const s of incoming.submissions) {
    if (!seen.has(s.id)) {
      merged.submissions.push(s)
      seen.add(s.id)
    }
  }
  merged.submissions.sort((a, b) => a.timestamp - b.timestamp)

  for (const [slug, p] of Object.entries(incoming.problems)) {
    const existing = merged.problems[slug]
    merged.problems[slug] = existing ? mergeProblem(existing, p) : p
  }

  const interviewIds = new Set(merged.interviews.map(i => i.id))
  merged.interviews.push(...incoming.interviews.filter(i => !interviewIds.has(i.id)))
  merged.companyList = [...new Set([...merged.companyList, ...incoming.companyList])]

  merged.totalSolved = Object.values(merged.problems).filter(p => p.status === 'Solved').length
  const lastDates = [merged.lastSubmissionDate, incoming.lastSubmissionDate].filter(Boolean).sort()
  merged.lastSubmissionDate = lastDates[lastDates.length - 1] ?? ''
  return merged
}

function csvCell(value: unknown): string {
  const s = value == null ? '' : String(value)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function problemsToCsv(data: StorageData): string {
  const header = ['Title', 'Slug', 'Difficulty', 'Status', 'Attempts', 'First Solved', 'Last Attempted', 'Topics', 'Companies', 'Notes', 'URL']
  const date = (t?: number) => (t ? new Date(t).toISOString() : '')
  const rows = Object.values(data.problems)
    .sort((a, b) => b.lastAttempted - a.lastAttempted)
    .map(p => [
      p.title, p.slug, p.difficulty, p.status, p.attemptCount, date(p.firstSolved), date(p.lastAttempted),
      (p.topics ?? []).join('; '), (p.companies ?? []).join('; '), p.notes ?? '', p.leetcodeUrl,
    ])
  return [header, ...rows].map(r => r.map(csvCell).join(',')).join('\n')
}
