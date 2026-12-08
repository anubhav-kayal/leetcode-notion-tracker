import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useSettings, useStorageData } from '../../hooks/useStorage'
import { EmptyState, Meter, PageHeader, Panel, Skeleton } from '../../components/ui'
import { inputClass } from '../../components/cx'

interface CompanyStat {
  name: string
  tagged: number
  solved: number
}

export function Companies() {
  const { data, loading } = useStorageData()
  const { settings, updateSettings } = useSettings()

  const stats = useMemo<CompanyStat[]>(() => {
    const byName: Record<string, CompanyStat> = {}
    for (const p of Object.values(data.problems)) {
      for (const c of p.companies ?? []) {
        const s = (byName[c] ??= { name: c, tagged: 0, solved: 0 })
        s.tagged++
        if (p.status === 'Solved') s.solved++
      }
    }
    return Object.values(byName).sort((a, b) => b.tagged - a.tagged || a.name.localeCompare(b.name))
  }, [data.problems])

  const target = settings.targetCompany ?? ''
  const targetStat = stats.find(s => s.name === target)
  const companyOptions = [...new Set([...data.companyList, ...stats.map(s => s.name)])].sort()

  return (
    <div className="pb-10 space-y-5">
      <PageHeader
        title="Companies"
        description="Tag problems with the companies that ask them (from the LeetTrack widget on any LeetCode problem) to see how prepared you are for each one."
      />

      <Panel title="Target company">
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex flex-col gap-1.5">
            <span className="text-caption text-graphite">Preparing for</span>
            <select
              value={target}
              onChange={e => updateSettings(prev => ({ ...prev, targetCompany: e.target.value || undefined }))}
              className={`${inputClass} w-56`}
            >
              <option value="">Not set</option>
              {companyOptions.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          {target && (
            <div className="flex-1 min-w-60">
              {targetStat ? (
                <>
                  <p className="text-body text-ink tabular-nums">
                    <span className="text-title font-semibold">{targetStat.solved}</span> of {targetStat.tagged} tagged{' '}
                    {target} problem{targetStat.tagged === 1 ? '' : 's'} solved
                  </p>
                  <div className="mt-2">
                    <Meter value={(targetStat.solved / targetStat.tagged) * 100} label={`${target} problems solved`} />
                  </div>
                </>
              ) : (
                <p className="text-body text-graphite">
                  No problems tagged with {target} yet. Open a problem on LeetCode and add {target} in the widget.
                </p>
              )}
            </div>
          )}
        </div>
      </Panel>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : stats.length === 0 ? (
        <EmptyState title="No companies tagged yet">
          On a LeetCode problem, open the LeetTrack widget and add the companies known to ask it.
        </EmptyState>
      ) : (
        <Panel title="Tagged companies" action={<span className="text-caption text-pencil">Solved / tagged</span>}>
          <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {stats.map(s => (
              <li key={s.name}>
                <Link to={`/history?company=${encodeURIComponent(s.name)}`} className="group block">
                  <span className="flex items-baseline justify-between text-body">
                    <span className="text-ink group-hover:text-pen group-hover:underline">{s.name}</span>
                    <span className="text-graphite tabular-nums">
                      {s.solved} / {s.tagged}
                    </span>
                  </span>
                  <div className="mt-1.5">
                    <Meter value={(s.solved / s.tagged) * 100} tone={s.solved === s.tagged ? 'ok' : 'pen'} label={`${s.name} problems solved`} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}
