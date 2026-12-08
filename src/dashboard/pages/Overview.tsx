import { Link, useNavigate } from 'react-router-dom'
import { CalendarIcon, ExternalLinkIcon } from 'lucide-react'
import { useSettings, useStorageData } from '../../hooks/useStorage'
import { useNow } from '../../hooks/useNow'
import { streakFromSubmissions } from '../../lib/streak'
import { getReviewQueue } from '../../lib/spaced-repetition'
import {
  DEFAULT_DAILY_GOAL,
  acceptanceRate,
  daysUntil,
  difficultySplit,
  solvedProblems,
  solvedToday,
  timeAgo,
  topicStats,
} from '../../lib/stats'
import { LEETCODE_PROBLEMS_URL } from '../../lib/links'
import { Heatmap } from '../../components/Heatmap'
import { TrendChart } from '../../components/TrendChart'
import { HeaderActions } from '../../components/HeaderActions'
import { CoachPanel } from '../../components/CoachPanel'
import { Button, DifficultyLabel, EmptyState, Meter, PageHeader, Panel, Skeleton, VerdictMark } from '../../components/ui'

function streakLine(current: number, today: boolean): string {
  if (current === 0) return 'Solve one problem today to start a streak.'
  if (!today) return `Solve one problem today to make it ${current + 1}.`
  return 'Done for today. Come back tomorrow to keep it going.'
}

export function Overview() {
  const { data, loading } = useStorageData()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const now = useNow()

  if (loading) {
    return (
      <div className="space-y-4" aria-busy>
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    )
  }

  const problems = Object.values(data.problems)
  const solved = solvedProblems(data.problems)
  const split = difficultySplit(solved)
  const streak = streakFromSubmissions(data.submissions, now)
  const reviewDue = getReviewQueue(data.problems).length
  const goal = settings.dailyGoal ?? DEFAULT_DAILY_GOAL
  const doneToday = solvedToday(data.submissions, now)
  const weakTopics = topicStats(problems, 2).filter(t => t.rate < 100).slice(0, 5)
  const recent = [...data.submissions].reverse().slice(0, 6)
  const interviews = data.interviews
    .filter(i => i.status === 'Upcoming' && daysUntil(i.date, now) >= 0)
    .sort((a, b) => a.date - b.date)

  const header = (
    <PageHeader
      title="Overview"
      description={new Date(now).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
      actions={<HeaderActions />}
    />
  )

  if (data.submissions.length === 0) {
    return (
      <div className="pb-10">
        {header}
        <EmptyState
          title="Your practice log is empty"
          action={
            <a href={LEETCODE_PROBLEMS_URL} target="_blank" rel="noreferrer">
              <Button variant="primary">
                Open LeetCode problems <ExternalLinkIcon size={14} />
              </Button>
            </a>
          }
        >
          Submit a solution on LeetCode and it appears here within a second, with your streak, heatmap and review
          schedule.
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="pb-10 space-y-5">
      {header}

      {data.syncError && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-panel border border-warn/30 bg-warn/10 px-5 py-3">
          <p className="text-body text-ink">
            <span className="font-semibold">Notion sync paused.</span> {data.syncError.message} Your progress is still
            saved here.
          </p>
          <Button size="sm" onClick={() => navigate('/settings')}>
            Fix in Settings
          </Button>
        </div>
      )}

      <section className="graph-paper rounded-panel border border-rule bg-card grid grid-cols-[1fr_auto] gap-8 px-8 py-7">
        <div>
          <p className="text-hero font-semibold text-ink tabular-nums">
            <span className="highlighter">{streak.currentStreak}</span>
            <span className="text-display text-graphite font-medium ml-3">day streak</span>
          </p>
          <p className="text-lead text-graphite mt-3">{streakLine(streak.currentStreak, streak.todaySubmitted)}</p>
          <p className="text-caption text-pencil mt-1 tabular-nums">Longest streak: {streak.longestStreak} days</p>
        </div>
        <div className="w-64 self-center space-y-4">
          <div>
            <div className="flex items-baseline justify-between text-body mb-1.5">
              <span className="text-graphite">Solved today</span>
              <span className="font-semibold tabular-nums text-ink">
                {doneToday} / {goal}
              </span>
            </div>
            <Meter value={(doneToday / goal) * 100} tone={doneToday >= goal ? 'ok' : 'pen'} label="Today's goal" />
          </div>
          <Button variant={reviewDue ? 'primary' : 'secondary'} className="w-full" onClick={() => navigate('/review')}>
            {reviewDue ? `Review ${reviewDue} due problem${reviewDue === 1 ? '' : 's'}` : 'No reviews due'}
          </Button>
        </div>
      </section>

      {interviews.length > 0 && (
        <Link to="/interviews" className="flex items-center gap-3 rounded-panel border border-rule bg-card px-5 py-3 hover:border-rule-strong">
          <CalendarIcon size={16} className="text-graphite" />
          <span className="text-body text-ink">
            <span className="font-semibold">{interviews[0].company}</span> interview{' '}
            {daysUntil(interviews[0].date, now) === 0 ? 'today' : `in ${daysUntil(interviews[0].date, now)} days`}
          </span>
          {interviews.length > 1 && <span className="text-caption text-pencil">+{interviews.length - 1} more</span>}
        </Link>
      )}

      <dl className="grid grid-cols-4 divide-x divide-rule rounded-panel border border-rule bg-card">
        {[
          { label: 'Problems solved', value: solved.length, detail: `${split.Easy} easy, ${split.Medium} medium, ${split.Hard} hard` },
          { label: 'Acceptance rate', value: `${acceptanceRate(data.submissions)}%`, detail: `${data.submissions.length} submissions` },
          { label: 'Still unsolved', value: problems.length - solved.length, detail: 'Attempted, not accepted yet' },
          { label: 'Active days', value: streak.totalActiveDays, detail: 'Days with a submission' },
        ].map(s => (
          <div key={s.label} className="px-5 py-4">
            <dt className="text-caption text-graphite">{s.label}</dt>
            <dd className="text-display font-semibold text-ink tabular-nums mt-1">{s.value}</dd>
            <dd className="text-caption text-pencil mt-0.5">{s.detail}</dd>
          </div>
        ))}
      </dl>

      <Panel title="Activity">
        <Heatmap submissions={data.submissions} now={now} />
      </Panel>

      <div className="grid grid-cols-2 gap-5">
        <Panel title="Topics to work on" action={<span className="text-caption text-pencil">Solved / attempted</span>}>
          {weakTopics.length ? (
            <ul className="space-y-3">
              {weakTopics.map(t => (
                <li key={t.name}>
                  <div className="flex justify-between text-body mb-1">
                    <span className="text-ink">{t.name}</span>
                    <span className="tabular-nums text-graphite">
                      {t.solved} / {t.attempted}
                    </span>
                  </div>
                  <Meter value={t.rate} tone={t.rate < 50 ? 'bad' : 'warn'} label={`${t.name} solve rate`} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body text-graphite">
              Every topic you've tried twice or more is fully solved. Pick a new topic on LeetCode to keep growing.
            </p>
          )}
        </Panel>
        <Panel title="Weekly submissions" action={<span className="text-caption text-pencil">Last 8 weeks</span>}>
          <TrendChart submissions={data.submissions} now={now} />
        </Panel>
      </div>

      <Panel title="Recent submissions" action={<Link to="/history" className="text-caption text-pen hover:underline">All problems</Link>} padded={false}>
        <ul className="divide-y divide-rule border-t border-rule">
          {recent.map(s => (
            <li key={s.id} className="flex items-center gap-3 px-5 py-2.5 text-body">
              <VerdictMark result={s.result} />
              <a href={s.leetcodeUrl} target="_blank" rel="noreferrer" className="flex-1 truncate text-ink hover:underline">
                {s.problemTitle}
              </a>
              <span className="w-36 text-caption text-graphite truncate">{s.result}</span>
              <span className="w-16"><DifficultyLabel difficulty={s.difficulty} /></span>
              <span className="w-20 text-right text-caption text-pencil">{timeAgo(s.timestamp, now)}</span>
            </li>
          ))}
        </ul>
      </Panel>

      {settings.claudeApiKey && <CoachPanel />}
    </div>
  )
}
