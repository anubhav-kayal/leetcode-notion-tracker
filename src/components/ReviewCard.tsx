import { useEffect, useState } from 'react'
import { ExternalLinkIcon } from 'lucide-react'
import { calculateSM2, type ReviewItem } from '../lib/spaced-repetition'
import { Button, DifficultyLabel } from './ui'

const RATINGS = [
  { quality: 0, label: 'Forgot', hint: "Couldn't solve it again", key: '1' },
  { quality: 3, label: 'Hard', hint: 'Solved with real effort', key: '2' },
  { quality: 4, label: 'Good', hint: 'Solved after a little thought', key: '3' },
  { quality: 5, label: 'Easy', hint: 'Knew it immediately', key: '4' },
] as const

function intervalLabel(days: number): string {
  if (days <= 1) return 'tomorrow'
  if (days < 30) return `in ${days} days`
  const months = Math.round(days / 30)
  return `in ${months} month${months === 1 ? '' : 's'}`
}

/** One problem to recall. Ratings 1–4 can also be chosen from the keyboard. */
export function ReviewCard({ item, onRate }: { item: ReviewItem; onRate: (slug: string, quality: number) => void }) {
  const [showNotes, setShowNotes] = useState(false)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const rating = RATINGS.find(r => r.key === e.key)
      if (rating) onRate(item.slug, rating.quality)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item.slug, onRate])

  return (
    <article className="rounded-panel border border-rule bg-card">
      <div className="px-7 pt-7 pb-6">
        <div className="flex items-center gap-3 text-caption text-graphite">
          <DifficultyLabel difficulty={item.difficulty} />
          <span>
            Last attempted {item.daysSinceLastAttempt === 0 ? 'today' : `${item.daysSinceLastAttempt} days ago`}
          </span>
          {item.status === 'Attempted' && <span className="text-bad">Not solved yet</span>}
        </div>
        <h2 className="text-display font-semibold text-ink mt-2">{item.title}</h2>
        <p className="text-body text-graphite mt-2 max-w-prose">
          Recall the approach before looking at anything. If you can't, solve it again on LeetCode.
        </p>
        <div className="flex flex-wrap items-center gap-2 mt-5">
          <a href={`https://leetcode.com/problems/${item.slug}/`} target="_blank" rel="noreferrer">
            <Button>
              Open on LeetCode <ExternalLinkIcon size={14} />
            </Button>
          </a>
          {item.notes && (
            <Button variant="ghost" onClick={() => setShowNotes(v => !v)} aria-expanded={showNotes}>
              {showNotes ? 'Hide my notes' : 'Show my notes'}
            </Button>
          )}
        </div>
        {showNotes && item.notes && (
          <p className="mt-4 whitespace-pre-wrap rounded-control border-l-4 border-highlight bg-highlight/10 px-4 py-3 text-body text-ink">
            {item.notes}
          </p>
        )}
      </div>

      <div className="border-t border-rule px-7 py-5">
        <p className="text-caption text-graphite mb-3">How well did you remember it?</p>
        <div className="grid grid-cols-4 gap-2">
          {RATINGS.map(r => {
            const next = calculateSM2(r.quality, item.sm2)
            return (
              <button
                key={r.quality}
                type="button"
                onClick={() => onRate(item.slug, r.quality)}
                className="rounded-control border border-rule-strong px-3 py-2.5 text-left hover:border-pen hover:bg-pen-soft transition-colors cursor-pointer"
              >
                <span className="flex items-baseline justify-between">
                  <span className="text-body font-semibold text-ink">{r.label}</span>
                  <kbd className="text-caption text-pencil font-sans">{r.key}</kbd>
                </span>
                <span className="block text-caption text-graphite mt-0.5">{r.hint}</span>
                <span className="block text-caption text-pen mt-1">See again {intervalLabel(next.interval)}</span>
              </button>
            )
          })}
        </div>
      </div>
    </article>
  )
}
