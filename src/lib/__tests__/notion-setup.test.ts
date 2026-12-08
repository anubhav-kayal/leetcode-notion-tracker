import { describe, expect, it } from 'vitest'
import { TRACKER_SCHEMA, buildDatabaseSchema, extractNotionId, findSchemaProblems, pageTitle } from '../notion-setup'

const ID = '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d'

describe('extractNotionId', () => {
  it('accepts raw and dashed ids', () => {
    expect(extractNotionId(ID)).toBe(ID)
    expect(extractNotionId('1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d')).toBe(ID)
  })

  it('takes the database id from a URL, not the view id', () => {
    const view = 'ffffffffffffffffffffffffffffffff'
    expect(extractNotionId(`https://www.notion.so/me/LeetCode-Tracker-${ID}?v=${view}`)).toBe(ID)
  })

  it('returns null for garbage', () => {
    expect(extractNotionId('not an id')).toBeNull()
  })
})

describe('schema', () => {
  it('builds a property for every tracker column, with select options', () => {
    const schema = buildDatabaseSchema() as Record<string, Record<string, { options?: unknown[] }>>
    expect(Object.keys(schema)).toEqual(Object.keys(TRACKER_SCHEMA))
    expect(schema.Difficulty.select.options).toHaveLength(3)
    expect(schema.Name).toEqual({ title: {} })
  })

  it('reports missing required columns and wrong types, ignoring optional ones', () => {
    const props = Object.fromEntries(Object.entries(TRACKER_SCHEMA).map(([k, v]) => [k, { type: v.type }]))
    expect(findSchemaProblems(props)).toEqual([])

    delete props.Topics
    delete props.Slug
    props['Attempt Count'] = { type: 'rich_text' }
    expect(findSchemaProblems(props)).toEqual([
      'Missing column "Slug" (rich_text)',
      'Column "Attempt Count" should be number, not rich_text',
    ])
  })
})

describe('pageTitle', () => {
  it('reads the title property whatever it is named', () => {
    expect(pageTitle({ id: 'x', properties: { Name: { type: 'title', title: [{ plain_text: 'DSA ' }, { plain_text: 'Prep' }] } } })).toBe('DSA Prep')
    expect(pageTitle({ id: 'x', properties: {} })).toBe('Untitled')
  })
})
