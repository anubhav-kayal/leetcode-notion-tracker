import { useMemo } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Submission } from '../lib/types'

// SVG attributes can't resolve the RGB-triplet tokens, so charts use the
// full-color aliases from globals.css (var(--accent) etc.).

const WEEKS = 8
const DAY = 86_400_000

/** Accepted vs. not-accepted submissions per week for the last 8 weeks. */
export function TrendChart({ submissions, now }: { submissions: Submission[]; now: number }) {
  const data = useMemo(() => {
    const rows = []
    for (let i = WEEKS - 1; i >= 0; i--) {
      const end = now - i * 7 * DAY
      const start = end - 7 * DAY
      const week = submissions.filter(s => s.timestamp > start && s.timestamp <= end)
      rows.push({
        label: new Date(start + DAY).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        Accepted: week.filter(s => s.result === 'Accepted').length,
        'Not accepted': week.filter(s => s.result !== 'Accepted').length,
      })
    }
    return rows
  }, [submissions, now])

  return (
    <div className="h-[160px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barCategoryGap="28%">
          <XAxis dataKey="label" tick={{ fill: 'var(--text-tertiary)', fontSize: 11 }} axisLine={{ stroke: 'var(--border-subtle)' }} tickLine={false} interval={1} />
          <YAxis hide allowDecimals={false} />
          <Tooltip
            cursor={{ fill: 'var(--surface-input)' }}
            contentStyle={{
              background: 'var(--surface-card)',
              border: '1px solid var(--border-default)',
              borderRadius: 6,
              fontSize: 12,
              color: 'var(--text-primary)',
            }}
          />
          <Bar dataKey="Accepted" stackId="w" fill="var(--accent)" animationDuration={400} />
          <Bar dataKey="Not accepted" stackId="w" fill="var(--border-default)" radius={[2, 2, 0, 0]} animationDuration={400} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
