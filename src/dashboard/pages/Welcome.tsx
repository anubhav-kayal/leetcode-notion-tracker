import { Link } from 'react-router-dom'
import { ExternalLinkIcon, PuzzleIcon } from 'lucide-react'
import { useSettings } from '../../hooks/useStorage'
import { useThemeMode } from '../../hooks/useThemeMode'
import { DEFAULT_DAILY_GOAL } from '../../lib/stats'
import { GUIDE_URL } from '../../lib/links'
import { Logo } from '../../components/Logo'
import { Button } from '../../components/ui'
import { inputClass } from '../../components/cx'

const FIRST_PROBLEM_URL = 'https://leetcode.com/problems/two-sum/'

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2rem_1fr] gap-x-4 py-5 border-t border-rule first:border-0">
      <span className="text-title font-semibold text-pen tabular-nums">{n}</span>
      <div>
        <h2 className="text-lead font-semibold text-ink">{title}</h2>
        <div className="mt-1 text-body text-graphite">{children}</div>
      </div>
    </li>
  )
}

/** First-run page, opened once when the extension is installed. */
export function Welcome() {
  useThemeMode()
  const { settings, updateSettings } = useSettings()

  return (
    <div className="min-h-screen bg-paper text-ink font-sans">
      <header className="graph-paper border-b border-rule">
        <div className="mx-auto max-w-3xl px-6 py-14">
          <span className="flex items-center gap-2 text-body font-semibold">
            <Logo size={28} /> LeetTrack
          </span>
          <h1 className="mt-8 text-hero font-bold leading-tight max-w-xl">
            Every LeetCode submission, logged and remembered.
          </h1>
          <p className="mt-4 text-lead text-graphite max-w-xl">
            LeetTrack records what you solve, keeps your streak, and brings problems back for review before you forget
            them. It all stays in this browser. Nothing to sign up for.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10">
        <ol>
          <Step n={1} title="Pin LeetTrack to your toolbar">
            Click the <PuzzleIcon size={14} className="inline align-[-2px]" aria-label="Extensions" /> icon at the top
            right of Chrome, then the pin next to LeetTrack. The popup shows your streak and today's progress at a glance.
          </Step>
          <Step n={2} title="Set a daily goal">
            <span className="flex flex-wrap items-center gap-3">
              How many problems do you want to solve each day?
              <select
                aria-label="Daily goal"
                value={settings.dailyGoal ?? DEFAULT_DAILY_GOAL}
                onChange={e => updateSettings(prev => ({ ...prev, dailyGoal: Number(e.target.value) }))}
                className={inputClass}
              >
                {[1, 2, 3, 4, 5, 6, 8, 10].map(n => (
                  <option key={n} value={n}>{n} a day</option>
                ))}
              </select>
            </span>
          </Step>
          <Step n={3} title="Solve a problem on LeetCode">
            Submit as usual. LeetTrack logs the verdict, language and runtime, then offers a box for companies and a note
            to future you.
            <div className="mt-3">
              <a href={FIRST_PROBLEM_URL} target="_blank" rel="noreferrer">
                <Button variant="primary">
                  Try it on Two Sum <ExternalLinkIcon size={14} />
                </Button>
              </a>
            </div>
          </Step>
        </ol>

        <section className="mt-6 rounded-panel border border-rule bg-card p-5">
          <h2 className="text-body font-semibold">Optional extras</h2>
          <p className="mt-1 text-body text-graphite">
            Copy every problem, with your code and notes, into a Notion database, or add an AI coach with your own
            Anthropic key. Both are off until you turn them on in{' '}
            <Link to="/settings" className="text-pen hover:underline">Settings</Link>.
          </p>
        </section>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link to="/">
            <Button>Go to the dashboard</Button>
          </Link>
          <a href={GUIDE_URL} target="_blank" rel="noreferrer" className="text-body text-pen hover:underline">
            Read the user guide
          </a>
          <span className="text-caption text-pencil ml-auto">Shortcut: Alt+Shift+L opens the dashboard</span>
        </div>
      </main>
    </div>
  )
}
