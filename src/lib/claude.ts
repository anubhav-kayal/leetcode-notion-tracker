import Anthropic from '@anthropic-ai/sdk'
import type { ProblemRecord, Submission } from './types'

/**
 * Optional AI coaching with the user's own Anthropic API key.
 * Only aggregate stats and recent problem titles/verdicts are sent;
 * code and personal notes never leave the browser through this path.
 */

export const CLAUDE_MODEL = 'claude-opus-5-5'

export interface InsightResult {
  text: string
  generatedAt: number
}

export interface CoachInput {
  submissions: Submission[]
  problems: ProblemRecord[]
  streak: number
}

/** A user-facing failure (bad key, rate limit, refusal…). */
export class ClaudeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ClaudeError'
  }
}

const SYSTEM_PROMPT = `You are a friendly DSA coach for a student practising on LeetCode.
Reply in 2-4 short sentences of plain text (no markdown, no lists).
Be specific to the numbers you are given, encouraging but honest, and end with one concrete thing to practise next.`

function summarize({ submissions, problems, streak }: CoachInput, since?: number): string {
  const subs = since ? submissions.filter(s => s.timestamp >= since) : submissions
  const solved = problems.filter(p => p.status === 'Solved')
  const byDifficulty = (d: string) => solved.filter(p => p.difficulty === d).length
  const accepted = subs.filter(s => s.result === 'Accepted').length

  const topicTotals = new Map<string, { solved: number; attempted: number }>()
  for (const p of problems) {
    for (const t of p.topics ?? []) {
      const entry = topicTotals.get(t) ?? { solved: 0, attempted: 0 }
      entry.attempted++
      if (p.status === 'Solved') entry.solved++
      topicTotals.set(t, entry)
    }
  }
  const topics = [...topicTotals.entries()]
    .sort((a, b) => b[1].attempted - a[1].attempted)
    .slice(0, 8)
    .map(([t, v]) => `${t} ${v.solved}/${v.attempted}`)
    .join(', ')

  return [
    `Submissions${since ? ' this week' : ''}: ${subs.length} (${accepted} accepted)`,
    `Problems solved overall: ${solved.length} (Easy ${byDifficulty('Easy')}, Medium ${byDifficulty('Medium')}, Hard ${byDifficulty('Hard')})`,
    `Still unsolved: ${problems.length - solved.length}`,
    `Current streak: ${streak} days`,
    `Topics solved/attempted: ${topics || 'none recorded'}`,
    'Recent submissions:',
    ...subs.slice(-10).map(s => `- ${s.problemTitle} (${s.difficulty}): ${s.result}${s.language ? `, ${s.language}` : ''}`),
  ].join('\n')
}

async function ask(apiKey: string, prompt: string): Promise<string> {
  if (!apiKey) throw new ClaudeError('Add your Anthropic API key in Settings to use AI insights.')

  // The key belongs to the user and is only ever sent to api.anthropic.com.
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })

  let response: Anthropic.Beta.BetaMessage
  try {
    response = await client.beta.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 4000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: prompt }],
    })
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) throw new ClaudeError('Anthropic rejected this API key. Check it in Settings.')
    if (err instanceof Anthropic.PermissionDeniedError) throw new ClaudeError('This API key cannot use the model. Check your Anthropic Console plan.')
    if (err instanceof Anthropic.RateLimitError) throw new ClaudeError('Rate limited by Anthropic. Try again in a minute.')
    if (err instanceof Anthropic.APIConnectionError) throw new ClaudeError('Could not reach Anthropic. Check your connection.')
    if (err instanceof Anthropic.APIError) throw new ClaudeError(`Anthropic API error (${err.status}). Try again later.`)
    throw err
  }

  if (response.stop_reason === 'refusal') {
    throw new ClaudeError('Claude declined to answer this request.')
  }

  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map(b => b.text)
    .join('')
    .trim()
  if (!text) throw new ClaudeError('Claude returned an empty answer. Try again.')
  return text
}

export async function generateInsight(input: CoachInput, apiKey: string): Promise<InsightResult> {
  const text = await ask(apiKey, `Here is my LeetCode progress:\n${summarize(input)}\n\nWhat should I focus on?`)
  return { text, generatedAt: Date.now() }
}

export async function generateWeeklyReport(input: CoachInput, apiKey: string, now = Date.now()): Promise<InsightResult> {
  const text = await ask(
    apiKey,
    `Here is my LeetCode activity for the last 7 days:\n${summarize(input, now - 7 * 86_400_000)}\n\nGive me a short weekly review.`
  )
  return { text, generatedAt: now }
}

export { summarize as summarizeForCoach }
