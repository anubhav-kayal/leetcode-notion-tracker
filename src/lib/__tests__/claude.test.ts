import { describe, expect, it } from 'vitest'
import { ClaudeError, generateInsight, summarizeForCoach } from '../claude'
import type { ProblemRecord, Submission } from '../types'

const problems: ProblemRecord[] = [
  { slug: 'a', title: 'Two Sum', difficulty: 'Easy', leetcodeUrl: '', status: 'Solved', attemptCount: 1, lastAttempted: 1, topics: ['Array'], notes: 'SECRET NOTE' },
  { slug: 'b', title: 'LRU Cache', difficulty: 'Medium', leetcodeUrl: '', status: 'Attempted', attemptCount: 2, lastAttempted: 2, topics: ['Array', 'Design'] },
]
const submissions = [
  { problemTitle: 'Two Sum', difficulty: 'Easy', result: 'Accepted', language: 'python3', code: 'SECRET CODE', timestamp: 10 },
  { problemTitle: 'LRU Cache', difficulty: 'Medium', result: 'Wrong Answer', language: 'cpp', code: 'SECRET CODE', timestamp: 20 },
] as Submission[]

describe('summarizeForCoach', () => {
  it('includes progress stats and topics', () => {
    const text = summarizeForCoach({ submissions, problems, streak: 3 })
    expect(text).toContain('Submissions: 2 (1 accepted)')
    expect(text).toContain('Easy 1, Medium 0, Hard 0')
    expect(text).toContain('Array 1/2')
    expect(text).toContain('LRU Cache (Medium): Wrong Answer, cpp')
  })

  it('never includes code or personal notes', () => {
    const text = summarizeForCoach({ submissions, problems, streak: 3 })
    expect(text).not.toContain('SECRET')
  })

  it('can limit to a time window', () => {
    expect(summarizeForCoach({ submissions, problems, streak: 0 }, 15)).toContain('Submissions this week: 1')
  })
})

describe('generateInsight', () => {
  it('asks for a key instead of calling the API without one', async () => {
    await expect(generateInsight({ submissions, problems, streak: 0 }, '')).rejects.toBeInstanceOf(ClaudeError)
  })
})
