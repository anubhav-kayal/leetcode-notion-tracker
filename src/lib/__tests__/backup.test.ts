import { describe, expect, it } from 'vitest'
import { BackupFormatError, createBackup, mergeData, parseBackup, problemsToCsv } from '../backup'
import { createDefaultData } from '../storage'
import type { ProblemRecord, StorageData, Submission } from '../types'

function problem(slug: string, over: Partial<ProblemRecord> = {}): ProblemRecord {
  return { slug, title: slug, difficulty: 'Easy', leetcodeUrl: `u/${slug}`, status: 'Attempted', attemptCount: 1, lastAttempted: 1, ...over }
}
function sub(id: string, timestamp: number): Submission {
  return { id, timestamp, problemSlug: 'a' } as Submission
}

describe('backup round trip', () => {
  it('parses what it exports', () => {
    const data: StorageData = { ...createDefaultData(), problems: { a: problem('a') }, submissions: [sub('1', 5)] }
    expect(parseBackup(createBackup(data))).toEqual(data)
  })

  it('rejects files that are not LeetTrack backups', () => {
    expect(() => parseBackup('nope')).toThrow(BackupFormatError)
    expect(() => parseBackup('{"foo":1}')).toThrow(/not a LeetTrack backup/)
    expect(() => parseBackup(JSON.stringify({ app: 'leettrack', schemaVersion: 999, data: {} }))).toThrow(/newer version/)
  })
})

describe('mergeData', () => {
  it('unions submissions by id and combines problem progress', () => {
    const current = { ...createDefaultData(), submissions: [sub('1', 1), sub('2', 3)], problems: { a: problem('a', { attemptCount: 2, notes: 'old', notesUpdatedAt: 1 }) } }
    const incoming = {
      ...createDefaultData(),
      submissions: [sub('2', 3), sub('3', 2)],
      problems: {
        a: problem('a', { status: 'Solved', attemptCount: 3, firstSolved: 2, notes: 'new', notesUpdatedAt: 5 }),
        b: problem('b'),
      },
    }
    const merged = mergeData(current, incoming)
    expect(merged.submissions.map(s => s.id)).toEqual(['1', '3', '2'])
    expect(merged.problems.a).toMatchObject({ status: 'Solved', attemptCount: 3, notes: 'new' })
    expect(Object.keys(merged.problems)).toEqual(['a', 'b'])
    expect(merged.totalSolved).toBe(1)
  })
})

describe('problemsToCsv', () => {
  it('escapes commas, quotes and newlines', () => {
    const data = { ...createDefaultData(), problems: { a: problem('a', { notes: 'use "two pointers",\nthen sort' }) } }
    const [header, row] = problemsToCsv(data).split('\n', 2)
    expect(header.startsWith('Title,Slug')).toBe(true)
    expect(problemsToCsv(data)).toContain('"use ""two pointers"",\nthen sort"')
    expect(row.startsWith('a,a,Easy,Attempted,1')).toBe(true)
  })
})
