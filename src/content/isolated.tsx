import { createRoot } from 'react-dom/client'
import { FloatingWidget } from './FloatingWidget'
import styles from '../styles/globals.css?inline'
import type { Difficulty, Submission, SubmissionResult } from '../lib/types'
import { verdictFromText } from './verdict'

const pageLoadTime = Date.now()
/** Fallback: if the verdict response is never observed, read it from the page. */
const DOM_FALLBACK_DELAY_MS = 20_000
const fallbackTimers = new Map<string, number>()
const sentIds = new Set<string>()

/** Shadow-DOM styles: tokens defined on :root must also apply to the shadow host. */
const shadowStyles = styles.replace(/:root\b/g, ':root, :host')

function injectWidget(slug: string, title: string, result: SubmissionResult) {
  if (document.getElementById('leettrack-widget-root')) return

  const container = document.createElement('div')
  container.id = 'leettrack-widget-root'
  document.body.appendChild(container)

  const shadow = container.attachShadow({ mode: 'open' })
  const styleEl = document.createElement('style')
  styleEl.textContent = shadowStyles
  shadow.appendChild(styleEl)

  // Follow LeetCode's own light/dark theme.
  const rootEl = document.createElement('div')
  if (document.documentElement.classList.contains('dark')) rootEl.className = 'dark'
  shadow.appendChild(rootEl)

  const root = createRoot(rootEl)
  const close = () => {
    root.unmount()
    container.remove()
  }
  root.render(<FloatingWidget slug={slug} title={title} result={result} onClose={close} />)
}

interface ParsedSubmission {
  submissionId: string
  result: SubmissionResult
  language: string
  runtime: string
  memory: string
  code: string
}

interface ScrapedProblem {
  title: string
  slug: string
  difficulty: Difficulty
  topics: string[]
}

function scrapeProblemInfo(): ScrapedProblem | null {
  try {
    const pathParts = window.location.pathname.split('/')
    const slugIdx = pathParts.indexOf('problems')
    const slug = slugIdx >= 0 ? pathParts[slugIdx + 1] || '' : ''

    let title = slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

    const selectors = [
      '[data-cy="question-title"]',
      '.css-v3d350',
      '.mr-2.text-label-1',
      'div[class*="title"]',
    ]
    for (const sel of selectors) {
      const el = document.querySelector(sel)
      if (el?.textContent?.trim()) {
        title = el.textContent.trim()
        break
      }
    }

    let difficulty: Difficulty = 'Medium'
    const diffEl = document.querySelector('[diff]')
    if (diffEl) {
      const d = diffEl.getAttribute('diff')
      if (d === 'Easy' || d === 'Medium' || d === 'Hard') {
        difficulty = d as Difficulty
      }
    } else {
      const candidates = Array.from(document.querySelectorAll('span, div'))
      for (const el of candidates) {
        const text = el.textContent?.trim()
        if (text === 'Easy' || text === 'Medium' || text === 'Hard') {
          const parent = el.closest('[class*="diff"], [class*="difficulty"]')
          if (parent) {
            difficulty = text as Difficulty
            break
          }
        }
      }
    }

    const topics: string[] = []
    const topicLinks = Array.from(document.querySelectorAll('a[href^="/tag/"]'))
    for (const a of topicLinks) {
      if (a.textContent) topics.push(a.textContent.trim())
    }

    // Deduplicate topics
    const uniqueTopics = Array.from(new Set(topics))

    return { title, slug, difficulty, topics: uniqueTopics }
  } catch {
    return null
  }
}

function sendSubmission(parsed: ParsedSubmission): void {
  if (sentIds.has(parsed.submissionId)) return
  sentIds.add(parsed.submissionId)
  window.clearTimeout(fallbackTimers.get(parsed.submissionId))
  fallbackTimers.delete(parsed.submissionId)

  const problem = scrapeProblemInfo()
  if (!problem) return

  const ts = Date.now()
  const submission: Submission = {
    id: `lc-${parsed.submissionId}`,
    problemSlug: problem.slug,
    problemTitle: problem.title,
    difficulty: problem.difficulty,
    result: parsed.result,
    language: parsed.language,
    code: parsed.code,
    runtime: parsed.runtime,
    memory: parsed.memory,
    timestamp: ts,
    timeSeconds: Math.round((ts - pageLoadTime) / 1000),
    leetcodeUrl: `https://leetcode.com/problems/${problem.slug}/`,
    topics: problem.topics,
    synced: false,
  }

  try {
    chrome.runtime.sendMessage({ type: 'SUBMISSION', data: submission }).catch(err => {
      console.error('LeetTrack: sendMessage failed', err)
    })
  } catch (err) {
    // Happens after the extension is updated/reloaded while this tab stays open.
    console.warn('LeetTrack: extension was updated — refresh this page to keep tracking.', err)
    return
  }

  injectWidget(problem.slug, problem.title, parsed.result)
}

function readVerdictFromPage(): SubmissionResult | null {
  const el = document.querySelector('[data-e2e-locator="submission-result"]')
  return verdictFromText(el?.textContent)
}

window.addEventListener('message', event => {
  if (event.source !== window || event.data?.source !== 'leettrack') return
  const { type, data } = event.data as { type: string; data: Record<string, string> }

  if (type === 'LEETTRACK_FETCH_SUBMISSION') {
    sendSubmission(data as unknown as ParsedSubmission)
  } else if (type === 'LEETTRACK_SUBMIT_STARTED') {
    const id = data.submissionId
    const timer = window.setTimeout(() => {
      const result = readVerdictFromPage()
      if (result) sendSubmission({ submissionId: id, result, language: '', runtime: '', memory: '', code: '' })
    }, DOM_FALLBACK_DELAY_MS)
    fallbackTimers.set(id, timer)
  }
})
