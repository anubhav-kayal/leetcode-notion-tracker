import { BookOpenIcon, SettingsIcon } from 'lucide-react'
import { useSettings, useStorageData } from '../hooks/useStorage'
import { useThemeMode } from '../hooks/useThemeMode'
import { useNow } from '../hooks/useNow'
import { streakFromSubmissions } from '../lib/streak'
import { getReviewQueue } from '../lib/spaced-repetition'
import { DEFAULT_DAILY_GOAL, solvedToday, timeAgo } from '../lib/stats'
import { GUIDE_URL, LEETCODE_PROBLEMS_URL } from '../lib/links'
import { Logo } from '../components/Logo'
import { Button, Meter, VerdictMark } from '../components/ui'

/** Opens a dashboard route in a tab (reusing the options page tab when possible). */
function openDashboard(route = '') {
  const url = chrome.runtime.getURL(`src/dashboard/index.html${route ? `#/${route}` : ''}`)
  chrome.tabs.create({ url })
  window.close()
}

export function Popup() {
  useThemeMode()
  const { data, loading } = useStorageData()
  const { settings } = useSettings()
  const now = useNow()

  const streak = streakFromSubmissions(data.submissions, now)
  const due = getReviewQueue(data.problems).length
  const goal = settings.dailyGoal ?? DEFAULT_DAILY_GOAL
  const today = solvedToday(data.submissions, now)
  const recent = [...data.submissions].reverse().slice(0, 4)

  return (
    <div className="w-[360px] bg-paper text-ink font-sans">
      <header className="flex items-center justify-between px-4 py-3 border-b border-rule bg-card">
        <span className="flex items-center gap-2 text-body font-semibold">
          <Logo size={22} /> LeetTrack
        </span>
        <span className="flex gap-1">
          <a href={GUIDE_URL} target="_blank" rel="noreferrer" aria-label="User guide" className="p-1.5 rounded-control text-graphite hover:bg-well hover:text-ink">
            <BookOpenIcon size={16} />
          </a>
          <button type="button" aria-label="Settings" onClick={() => openDashboard('settings')} className="p-1.5 rounded-control text-graphite hover:bg-well hover:text-ink cursor-pointer">
            <SettingsIcon size={16} />
          </button>
        </span>
      </header>

      {loading ? (
        <div className="h-64" />
      ) : (
        <main className="p-4 space-y-4">
          {data.syncError && (
            <button type="button" onClick={() => openDashboard('settings')} className="w-full text-left rounded-control border border-warn/40 bg-warn/10 px-3 py-2 cursor-pointer">
              <span className="block text-caption font-semibold text-ink">Notion sync paused</span>
              <span className="block text-caption text-graphite">Your progress is saved. Open Settings to reconnect.</span>
            </button>
          )}

          <section className="graph-paper rounded-panel border border-rule bg-card p-4">
            <p className="flex items-baseline gap-2">
              <span className="highlighter text-display font-bold tabular-nums">{streak.currentStreak}</span>
              <span className="text-lead text-graphite">day streak</span>
            </p>
            <div className="mt-3 flex items-baseline justify-between text-caption">
              <span className="text-graphite">Solved today</span>
              <span className="font-semibold tabular-nums">{today} / {goal}</span>
            </div>
            <div className="mt-1.5">
              <Meter value={(today / goal) * 100} tone={today >= goal ? 'ok' : 'pen'} label="Daily goal progress" />
            </div>
          </section>

          {due > 0 ? (
            <Button variant="primary" className="w-full justify-center" onClick={() => openDashboard('review')}>
              Review {due} due problem{due === 1 ? '' : 's'}
            </Button>
          ) : (
            <p className="text-caption text-graphite text-center">No reviews due. Nice.</p>
          )}

          <section>
            <h2 className="text-caption font-semibold text-graphite mb-1.5">Recent submissions</h2>
            {recent.length > 0 ? (
              <ul className="rounded-panel border border-rule bg-card divide-y divide-rule">
                {recent.map(s => (
                  <li key={s.id} className="flex items-center gap-2 px-3 py-2 text-body">
                    <VerdictMark result={s.result} />
                    <span className="flex-1 truncate">{s.problemTitle}</span>
                    <span className="text-caption text-pencil whitespace-nowrap">{timeAgo(s.timestamp, now)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-panel border border-dashed border-rule-strong px-3 py-4 text-caption text-graphite text-center">
                Submit a solution on{' '}
                <a href={LEETCODE_PROBLEMS_URL} target="_blank" rel="noreferrer" className="text-pen hover:underline">LeetCode</a>{' '}
                and it shows up here.
              </p>
            )}
          </section>
        </main>
      )}

      <footer className="px-4 pb-4">
        <Button className="w-full justify-center" onClick={() => openDashboard()}>
          Open dashboard
        </Button>
      </footer>
    </div>
  )
}
