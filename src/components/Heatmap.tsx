import { useMemo } from 'react'
import type { Submission } from '../lib/types'
import { getDailyCounts, localDateKey } from '../lib/streak'
import { cx } from './cx'

const CELL = 12
const GAP = 3
const WEEKS = 53

/** Intensity classes by submissions per day: 0, 1, 2–3, 4–5, 6+. */
const LEVELS = ['bg-well', 'bg-pen/25', 'bg-pen/50', 'bg-pen/75', 'bg-pen']

function level(count: number): number {
  if (count === 0) return 0
  if (count === 1) return 1
  if (count <= 3) return 2
  if (count <= 5) return 3
  return 4
}

interface Cell {
  key: string
  date: Date
  count: number
  future: boolean
}

export function Heatmap({ submissions, now }: { submissions: Submission[]; now: number }) {
  const { weeks, months, total, activeDays } = useMemo(() => {
    const counts = getDailyCounts(submissions)
    const today = new Date(now)
    today.setHours(0, 0, 0, 0)
    const start = new Date(today)
    start.setDate(start.getDate() - (WEEKS - 1) * 7 - start.getDay())

    const weeks: Cell[][] = []
    const months: Array<{ label: string; week: number }> = []
    let total = 0
    let activeDays = 0
    const cursor = new Date(start)
    for (let w = 0; w < WEEKS; w++) {
      const week: Cell[] = []
      for (let d = 0; d < 7; d++) {
        const key = localDateKey(cursor)
        const future = cursor > today
        const count = future ? 0 : counts[key] ?? 0
        total += count
        if (count) activeDays++
        if (cursor.getDate() === 1 || (w === 0 && d === 0)) {
          months.push({ label: cursor.toLocaleString(undefined, { month: 'short' }), week: w })
        }
        week.push({ key, date: new Date(cursor), count, future })
        cursor.setDate(cursor.getDate() + 1)
      }
      weeks.push(week)
    }
    return { weeks, months: months.filter((m, i) => i === 0 || m.week - months[i - 1].week > 2), total, activeDays }
  }, [submissions, now])

  const todayKey = localDateKey(now)

  return (
    <div>
      <div className="overflow-x-auto">
        <div className="relative pt-5" style={{ minWidth: WEEKS * (CELL + GAP) }}>
          {months.map(m => (
            <span key={`${m.label}-${m.week}`} className="absolute top-0 text-caption text-pencil" style={{ left: `${(m.week / WEEKS) * 100}%` }}>
              {m.label}
            </span>
          ))}
          <div
            className="grid"
            style={{ gap: GAP, gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}
            role="img"
            aria-label={`${total} submissions on ${activeDays} days in the last year`}
          >
            {weeks.map((week, wi) => (
              <div key={wi} className="grid" style={{ gap: GAP }}>
                {week.map(cell => (
                  <div
                    key={cell.key}
                    title={cell.future ? undefined : `${cell.count} submission${cell.count === 1 ? '' : 's'} on ${cell.date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}`}
                    className={cx(
                      'rounded-[2px]',
                      cell.future ? 'bg-transparent' : LEVELS[level(cell.count)],
                      'aspect-square',
                      cell.key === todayKey && 'ring-2 ring-highlight ring-offset-1 ring-offset-card'
                    )}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between mt-3 text-caption text-graphite">
        <span className="tabular-nums">
          {total} submissions on {activeDays} days in the last year
        </span>
        <span className="flex items-center gap-1 text-pencil" aria-hidden>
          Less
          {LEVELS.map(c => (
            <span key={c} className={cx('inline-block rounded-[2px]', c)} style={{ width: CELL, height: CELL }} />
          ))}
          More
        </span>
      </div>
    </div>
  )
}
