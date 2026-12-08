import { useEffect, useState } from 'react'
import { CopyIcon, DownloadIcon, XIcon } from 'lucide-react'
import { useStorageData } from '../hooks/useStorage'
import { localDateKey, streakFromSubmissions } from '../lib/streak'
import { difficultySplit, solvedProblems, topicStats } from '../lib/stats'
import { drawShareCard } from '../lib/share-card'
import { Button } from './ui'

/** Builds a 1200×630 progress card (the size LinkedIn and WhatsApp preview well). */
export function ShareModal({ onClose }: { onClose: () => void }) {
  const { data, loading } = useStorageData()
  const [image, setImage] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  const solved = solvedProblems(data.problems)
  const split = difficultySplit(solved)
  const streak = streakFromSubmissions(data.submissions)
  const topTopics = topicStats(Object.values(data.problems))
    .sort((a, b) => b.solved - a.solved)
    .slice(0, 3)
    .map(t => t.name)

  useEffect(() => {
    if (loading) return
    let cancelled = false
    const canvas = document.createElement('canvas')
    drawShareCard(canvas, { streak: streak.currentStreak, solved: solved.length, split, topTopics, date: new Date() })
      .then(() => !cancelled && setImage(canvas.toDataURL('image/png')))
      .catch(() => !cancelled && setStatus('Could not draw the image. Try again.'))
    return () => {
      cancelled = true
    }
    // Draw once, when the data has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function download() {
    if (!image) return
    const a = document.createElement('a')
    a.href = image
    a.download = `leettrack-progress-${localDateKey()}.png`
    a.click()
  }

  async function copy() {
    if (!image) return
    try {
      const blob = await (await fetch(image)).blob()
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      setStatus('Image copied. Paste it into LinkedIn, WhatsApp or Discord.')
    } catch {
      setStatus('Copying is blocked here. Use Download instead.')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        className="w-full max-w-2xl rounded-panel border border-rule bg-card shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-rule">
          <h2 id="share-title" className="text-lead font-semibold text-ink">Share your progress</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="p-1.5 rounded-control text-graphite hover:bg-well cursor-pointer">
            <XIcon size={18} />
          </button>
        </div>

        <div className="p-5 bg-paper">
          <div className="relative aspect-[1200/630] w-full overflow-hidden rounded-control border border-rule">
            {image ? (
              <img src={image} alt="Your LeetTrack progress card" className="w-full h-full" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-body text-graphite">Drawing your card…</div>
            )}
          </div>
          {status && <p role="status" className="mt-3 text-caption text-graphite">{status}</p>}
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 border-t border-rule">
          <Button onClick={copy} disabled={!image}>
            <CopyIcon size={14} /> Copy image
          </Button>
          <Button variant="primary" onClick={download} disabled={!image}>
            <DownloadIcon size={14} /> Download PNG
          </Button>
        </div>
      </div>

    </div>
  )
}
