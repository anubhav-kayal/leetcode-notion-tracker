import { useCallback, useMemo } from 'react'
import { useStorageData } from '../../hooks/useStorage'
import { useNow } from '../../hooks/useNow'
import { calculateSM2, getReviewQueue } from '../../lib/spaced-repetition'
import { ReviewCard } from '../../components/ReviewCard'
import { DifficultyLabel, EmptyState, PageHeader, Panel, Skeleton } from '../../components/ui'

export function Review() {
  const { data, loading, updateData } = useStorageData()
  const now = useNow()
  const queue = useMemo(() => getReviewQueue(data.problems), [data.problems])

  const nextDue = useMemo(() => {
    const future = Object.values(data.problems)
      .map(p => p.sm2?.nextReviewDate)
      .filter((t): t is number => t != null && t > now)
    return future.length ? Math.min(...future) : null
  }, [data.problems, now])

  const rate = useCallback(
    (slug: string, quality: number) =>
      updateData(prev => {
        const p = prev.problems[slug]
        if (!p) return prev
        return {
          ...prev,
          problems: { ...prev.problems, [slug]: { ...p, sm2: calculateSM2(quality, p.sm2), lastReviewed: Date.now() } },
        }
      }),
    [updateData]
  )

  const header = (
    <PageHeader
      title="Review"
      description="Spaced repetition brings each solved problem back just before you'd forget it. Recall it, then rate how it went."
    />
  )

  if (loading) {
    return (
      <div>
        {header}
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }

  if (queue.length === 0) {
    return (
      <div>
        {header}
        <EmptyState title="Nothing to review right now">
          {nextDue
            ? `Your next review is due ${new Date(nextDue).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}.`
            : 'Solve a problem on LeetCode and it will come back here for review tomorrow.'}
        </EmptyState>
      </div>
    )
  }

  const [current, ...rest] = queue

  return (
    <div className="pb-10 space-y-5">
      {header}
      <p className="text-body text-graphite tabular-nums">
        <span className="font-semibold text-ink">{queue.length}</span> due. Keys 1 to 4 rate the current problem.
      </p>
      <ReviewCard key={current.slug} item={current} onRate={rate} />
      {rest.length > 0 && (
        <Panel title="Up next" padded={false}>
          <ul className="divide-y divide-rule border-t border-rule">
            {rest.slice(0, 10).map(item => (
              <li key={item.slug} className="flex items-center justify-between px-5 py-2.5 text-body">
                <span className="text-ink truncate">{item.title}</span>
                <DifficultyLabel difficulty={item.difficulty} />
              </li>
            ))}
          </ul>
          {rest.length > 10 && <p className="px-5 py-3 text-caption text-pencil border-t border-rule">and {rest.length - 10} more</p>}
        </Panel>
      )}
    </div>
  )
}
