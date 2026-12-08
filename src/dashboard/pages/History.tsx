import { Fragment, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDownIcon, ExternalLinkIcon, SearchIcon, XIcon } from 'lucide-react'
import { useStorageData } from '../../hooks/useStorage'
import { useNow } from '../../hooks/useNow'
import { timeAgo } from '../../lib/stats'
import type { Difficulty, ProblemRecord, Submission } from '../../lib/types'
import { ProblemDetail } from '../../components/ProblemDetail'
import { DifficultyLabel, EmptyState, PageHeader, Segmented, Skeleton } from '../../components/ui'
import { cx, inputClass } from '../../components/cx'

type StatusFilter = 'all' | 'Solved' | 'Attempted'
type DifficultyFilter = 'all' | Difficulty
type Sort = 'recent' | 'oldest' | 'hardest' | 'attempts' | 'title'

const DIFFICULTY_ORDER: Record<Difficulty, number> = { Easy: 0, Medium: 1, Hard: 2 }

const SORTERS: Record<Sort, (a: ProblemRecord, b: ProblemRecord) => number> = {
  recent: (a, b) => b.lastAttempted - a.lastAttempted,
  oldest: (a, b) => a.lastAttempted - b.lastAttempted,
  hardest: (a, b) => DIFFICULTY_ORDER[b.difficulty] - DIFFICULTY_ORDER[a.difficulty] || b.lastAttempted - a.lastAttempted,
  attempts: (a, b) => b.attemptCount - a.attemptCount,
  title: (a, b) => a.title.localeCompare(b.title),
}

export function History() {
  const { data, loading } = useStorageData()
  const now = useNow()
  const [params, setParams] = useSearchParams()
  const company = params.get('company')
  const [search, setSearch] = useState('')
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [topic, setTopic] = useState('')
  const [sort, setSort] = useState<Sort>('recent')
  const [expanded, setExpanded] = useState<string | null>(null)

  const attemptsBySlug = useMemo(() => {
    const map: Record<string, Submission[]> = {}
    for (const s of data.submissions) (map[s.problemSlug] ??= []).push(s)
    return map
  }, [data.submissions])

  const allTopics = useMemo(
    () => [...new Set(Object.values(data.problems).flatMap(p => p.topics ?? []))].sort(),
    [data.problems]
  )

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return Object.values(data.problems)
      .filter(p => !q || p.title.toLowerCase().includes(q) || p.slug.includes(q))
      .filter(p => difficulty === 'all' || p.difficulty === difficulty)
      .filter(p => status === 'all' || p.status === status)
      .filter(p => !topic || p.topics?.includes(topic))
      .filter(p => !company || p.companies?.includes(company))
      .sort(SORTERS[sort])
  }, [data.problems, search, difficulty, status, topic, company, sort])

  const total = Object.keys(data.problems).length

  return (
    <div className="pb-10">
      <PageHeader
        title="Problems"
        description={`${total} problem${total === 1 ? '' : 's'} you've attempted. Click a row to see every attempt and edit your notes.`}
        actions={
          total > 0 && (
          <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value as Sort)} className={inputClass}>
            <option value="recent">Recently attempted</option>
            <option value="oldest">Least recently attempted</option>
            <option value="hardest">Hardest first</option>
            <option value="attempts">Most attempts</option>
            <option value="title">Title A–Z</option>
          </select>
          )
        }
      />

      {loading ? (
        <Skeleton className="h-80 w-full" />
      ) : total === 0 ? (
        <EmptyState title="No problems yet">Problems appear here after your first submission on LeetCode.</EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <label className="relative">
              <span className="sr-only">Search problems</span>
              <SearchIcon size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-pencil" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by title" className={cx(inputClass, 'pl-8 w-56')} />
            </label>
            <Segmented
              label="Difficulty"
              value={difficulty}
              onChange={setDifficulty}
              options={[{ value: 'all', label: 'All' }, { value: 'Easy', label: 'Easy' }, { value: 'Medium', label: 'Medium' }, { value: 'Hard', label: 'Hard' }]}
            />
            <Segmented
              label="Status"
              value={status}
              onChange={setStatus}
              options={[{ value: 'all', label: 'Any status' }, { value: 'Solved', label: 'Solved' }, { value: 'Attempted', label: 'Unsolved' }]}
            />
            <select aria-label="Topic" value={topic} onChange={e => setTopic(e.target.value)} className={inputClass}>
              <option value="">All topics</option>
              {allTopics.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>

          {company && (
            <p className="flex items-center gap-2 text-body text-graphite mb-3">
              Tagged with <span className="font-semibold text-ink">{company}</span>
              <button
                type="button"
                aria-label="Clear company filter"
                onClick={() => { params.delete('company'); setParams(params) }}
                className="rounded p-0.5 hover:bg-well cursor-pointer"
              >
                <XIcon size={14} />
              </button>
            </p>
          )}

          <div className="rounded-panel border border-rule bg-card overflow-hidden">
            <table className="w-full text-body">
              <thead>
                <tr className="text-left text-caption text-graphite border-b border-rule">
                  <th className="font-medium px-5 py-2.5">Problem</th>
                  <th className="font-medium px-3 py-2.5 w-24">Difficulty</th>
                  <th className="font-medium px-3 py-2.5 w-24">Status</th>
                  <th className="font-medium px-3 py-2.5 w-20 text-right">Attempts</th>
                  <th className="font-medium px-3 py-2.5 w-28 text-right">Last attempt</th>
                  <th className="w-20" aria-label="Actions" />
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {rows.map(p => (
                  <Fragment key={p.slug}>
                    <tr
                      className={cx('cursor-pointer hover:bg-paper', expanded === p.slug && 'bg-paper')}
                      onClick={() => setExpanded(expanded === p.slug ? null : p.slug)}
                    >
                      <td className="px-5 py-2.5">
                        <button type="button" aria-expanded={expanded === p.slug} className="flex items-center gap-2 text-left text-ink cursor-pointer">
                          <ChevronDownIcon size={14} className={cx('text-pencil transition-transform', expanded !== p.slug && '-rotate-90')} />
                          {p.title}
                          {p.notes && <span className="text-caption text-pencil">has notes</span>}
                        </button>
                      </td>
                      <td className="px-3"><DifficultyLabel difficulty={p.difficulty} /></td>
                      <td className={cx('px-3 text-caption', p.status === 'Solved' ? 'text-ok' : 'text-graphite')}>
                        {p.status === 'Solved' ? 'Solved' : 'Unsolved'}
                      </td>
                      <td className="px-3 text-right tabular-nums text-graphite">{p.attemptCount}</td>
                      <td className="px-3 text-right text-caption text-graphite">{timeAgo(p.lastAttempted, now)}</td>
                      <td className="px-5 text-right">
                        <a
                          href={p.leetcodeUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${p.title} on LeetCode`}
                          onClick={e => e.stopPropagation()}
                          className="inline-flex p-1 text-pencil hover:text-pen"
                        >
                          <ExternalLinkIcon size={14} />
                        </a>
                      </td>
                    </tr>
                    {expanded === p.slug && (
                      <tr>
                        <td colSpan={6} className="p-0">
                          <ProblemDetail problem={p} attempts={attemptsBySlug[p.slug] ?? []} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className="px-5 py-10 text-center text-body text-graphite">No problems match these filters.</p>}
          </div>
        </>
      )}
    </div>
  )
}
