import { useState, type FormEvent } from 'react'
import { Trash2Icon } from 'lucide-react'
import { useStorageData } from '../../hooks/useStorage'
import { useNow } from '../../hooks/useNow'
import { daysUntil } from '../../lib/stats'
import type { Interview } from '../../lib/types'
import { Button, EmptyState, PageHeader, Panel } from '../../components/ui'
import { cx, inputClass } from '../../components/cx'

function countdown(days: number): string {
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${days} days`
}

export function Interviews() {
  const { data, updateData } = useStorageData()
  const now = useNow()
  const [company, setCompany] = useState('')
  const [date, setDate] = useState('')

  const interviews = data.interviews ?? []
  const isUpcoming = (i: Interview) => i.status === 'Upcoming' && daysUntil(i.date, now) >= 0
  const upcoming = interviews.filter(isUpcoming).sort((a, b) => a.date - b.date)
  const past = interviews.filter(i => !isUpcoming(i)).sort((a, b) => b.date - a.date)

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!company.trim() || !date) return
    // Parse yyyy-mm-dd as a local date, not UTC midnight.
    const [y, m, d] = date.split('-').map(Number)
    const interview: Interview = { id: crypto.randomUUID(), company: company.trim(), date: new Date(y, m - 1, d).getTime(), status: 'Upcoming' }
    await updateData(prev => ({ ...prev, interviews: [...(prev.interviews ?? []), interview] }))
    setCompany('')
    setDate('')
  }

  const update = (id: string, change: (i: Interview) => Interview | null) =>
    updateData(prev => ({
      ...prev,
      interviews: (prev.interviews ?? []).flatMap(i => (i.id === id ? (change(i) ?? []) : [i])),
    }))

  return (
    <div className="pb-10 space-y-5">
      <PageHeader title="Interviews" description="Add upcoming interviews to see a countdown on your Overview and keep your practice pointed at a date." />

      <Panel title="Add an interview">
        <form onSubmit={add} className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-caption text-graphite">Company</span>
            <input
              required
              list="company-options"
              value={company}
              onChange={e => setCompany(e.target.value)}
              placeholder="e.g. Amazon"
              className={cx(inputClass, 'w-56')}
            />
            <datalist id="company-options">
              {data.companyList.map(c => <option key={c} value={c} />)}
            </datalist>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-caption text-graphite">Date</span>
            <input required type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClass} />
          </label>
          <Button type="submit" variant="primary">Add interview</Button>
        </form>
      </Panel>

      {upcoming.length === 0 ? (
        <EmptyState title="No upcoming interviews">Add one above when you have a date. Past interviews stay listed below.</EmptyState>
      ) : (
        <Panel title="Upcoming" padded={false}>
          <ul className="divide-y divide-rule border-t border-rule">
            {upcoming.map(i => {
              const days = daysUntil(i.date, now)
              return (
                <li key={i.id} className="flex items-center gap-4 px-5 py-3">
                  <span className={cx('w-24 text-body font-semibold tabular-nums', days <= 3 ? 'text-bad' : days <= 7 ? 'text-warn' : 'text-pen')}>
                    {countdown(days)}
                  </span>
                  <span className="flex-1 text-body text-ink">{i.company}</span>
                  <span className="text-caption text-graphite">
                    {new Date(i.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </span>
                  <Button size="sm" variant="ghost" onClick={() => update(i.id, x => ({ ...x, status: 'Completed' }))}>
                    Mark done
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={`Delete ${i.company} interview`} onClick={() => update(i.id, () => null)}>
                    <Trash2Icon size={14} />
                  </Button>
                </li>
              )
            })}
          </ul>
        </Panel>
      )}

      {past.length > 0 && (
        <Panel title="Past" padded={false}>
          <ul className="divide-y divide-rule border-t border-rule">
            {past.map(i => (
              <li key={i.id} className="flex items-center gap-4 px-5 py-2.5 text-graphite">
                <span className="flex-1 text-body">{i.company}</span>
                <span className="text-caption">{new Date(i.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                <Button size="sm" variant="ghost" aria-label={`Delete ${i.company} interview`} onClick={() => update(i.id, () => null)}>
                  <Trash2Icon size={14} />
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}
