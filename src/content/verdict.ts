import type { SubmissionResult } from '../lib/types'

/** LeetCode numeric status codes → our verdicts. */
const STATUS_CODES: Record<number, SubmissionResult> = {
  10: 'Accepted',
  11: 'Wrong Answer',
  12: 'Memory Limit Exceeded',
  13: 'Wrong Answer', // Output Limit Exceeded
  14: 'Time Limit Exceeded',
  15: 'Runtime Error',
  20: 'Compile Error',
}

/** Verdict strings as LeetCode displays them, longest first for prefix matching. */
const STATUS_MESSAGES: Array<[string, SubmissionResult]> = [
  ['Memory Limit Exceeded', 'Memory Limit Exceeded'],
  ['Output Limit Exceeded', 'Wrong Answer'],
  ['Time Limit Exceeded', 'Time Limit Exceeded'],
  ['Compile Error', 'Compile Error'],
  ['Runtime Error', 'Runtime Error'],
  ['Wrong Answer', 'Wrong Answer'],
  ['Accepted', 'Accepted'],
]

export function verdictFromCode(code: unknown): SubmissionResult | null {
  return typeof code === 'number' ? STATUS_CODES[code] ?? null : null
}

/** Matches a verdict at the start of a status message or result-panel text. */
export function verdictFromText(text: string | null | undefined): SubmissionResult | null {
  const t = (text ?? '').trim()
  for (const [label, verdict] of STATUS_MESSAGES) {
    if (t.startsWith(label)) return verdict
  }
  return null
}

/** Extracts the submission id from a `/submissions/detail/<id>/check/` URL. */
export function submissionIdFromCheckUrl(url: string): string | null {
  const m = url.match(/\/submissions\/detail\/(\d+)\/check\/?/)
  return m ? m[1] : null
}

export function isSubmitUrl(url: string): boolean {
  return /\/problems\/[^/]+\/submit\/?(\?|$)/.test(url)
}
