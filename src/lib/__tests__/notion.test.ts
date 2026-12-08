import { describe, expect, it } from 'vitest'
import { richText } from '../notion'

describe('richText', () => {
  it('splits long code into 2000-char items so Notion accepts it', () => {
    const items = richText('x'.repeat(4500))
    expect(items.map(i => i.text.content.length)).toEqual([2000, 2000, 500])
  })

  it('never sends empty content', () => {
    expect(richText('')).toEqual([{ type: 'text', text: { content: ' ' } }])
  })

  it('caps at 100 items', () => {
    expect(richText('x'.repeat(2000 * 150))).toHaveLength(100)
  })
})
