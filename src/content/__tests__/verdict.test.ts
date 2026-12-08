import { describe, expect, it } from 'vitest'
import { isSubmitUrl, submissionIdFromCheckUrl, verdictFromCode, verdictFromText } from '../verdict'

describe('verdict parsing', () => {
  it('maps LeetCode status codes', () => {
    expect(verdictFromCode(10)).toBe('Accepted')
    expect(verdictFromCode(14)).toBe('Time Limit Exceeded')
    expect(verdictFromCode(13)).toBe('Wrong Answer')
    expect(verdictFromCode(999)).toBeNull()
    expect(verdictFromCode('10')).toBeNull()
  })

  it('reads the verdict from panel text without mistaking failures for Accepted', () => {
    expect(verdictFromText('Wrong Answer\n12 / 63 testcases passed')).toBe('Wrong Answer')
    expect(verdictFromText('  Accepted  ')).toBe('Accepted')
    expect(verdictFromText('Output Limit Exceeded')).toBe('Wrong Answer')
    expect(verdictFromText('Pending')).toBeNull()
    expect(verdictFromText(undefined)).toBeNull()
  })
})

describe('URL matching', () => {
  it('recognizes submit requests but not run requests', () => {
    expect(isSubmitUrl('https://leetcode.com/problems/two-sum/submit/')).toBe(true)
    expect(isSubmitUrl('https://leetcode.com/problems/two-sum/interpret_solution/')).toBe(false)
  })

  it('extracts numeric submission ids from check URLs only', () => {
    expect(submissionIdFromCheckUrl('https://leetcode.com/submissions/detail/1234567/check/')).toBe('1234567')
    expect(submissionIdFromCheckUrl('https://leetcode.com/submissions/detail/runcode_1_abc/check/')).toBeNull()
  })
})
