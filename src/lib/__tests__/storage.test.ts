import { describe, expect, it } from 'vitest'
import { SCHEMA_VERSION, createDefaultData, mergeSettings, migrateData } from '../storage'

describe('migrateData', () => {
  it('returns defaults for missing or malformed input', () => {
    for (const raw of [undefined, null, 42, 'x', []]) {
      expect(migrateData(raw)).toEqual(createDefaultData())
    }
  })

  it('repairs fields with the wrong type', () => {
    const data = migrateData({ submissions: 'oops', problems: [], interviews: null })
    expect(data.submissions).toEqual([])
    expect(data.problems).toEqual({})
    expect(data.interviews).toEqual([])
  })

  it('upgrades v1 data: recounts solved problems and drops reviewQueue', () => {
    const v1 = {
      totalSolved: 3, // v1 counted attempted problems too
      reviewQueue: ['a'],
      problems: {
        a: { slug: 'a', status: 'Solved' },
        b: { slug: 'b', status: 'Attempted' },
        c: { slug: 'c', status: 'Attempted' },
      },
    }
    const data = migrateData(v1)
    expect(data.schemaVersion).toBe(SCHEMA_VERSION)
    expect(data.totalSolved).toBe(1)
    expect('reviewQueue' in data).toBe(false)
  })

  it('leaves current-version data untouched', () => {
    const current = { ...createDefaultData(), totalSolved: 7 }
    expect(migrateData(current).totalSolved).toBe(7)
  })
})

describe('mergeSettings', () => {
  it('fills missing settings with defaults', () => {
    expect(mergeSettings({ theme: 'dark' })).toMatchObject({ theme: 'dark', notionApiKey: '' })
    expect(mergeSettings(undefined).theme).toBe('system')
  })
})
