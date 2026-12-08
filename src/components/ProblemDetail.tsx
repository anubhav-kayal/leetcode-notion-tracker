import { useState } from 'react'
import { ExternalLinkIcon } from 'lucide-react'
import type { ProblemRecord, Submission } from '../lib/types'
import { Button, VerdictMark } from './ui'
import { inputClass } from './cx'

/** Expanded row in the Problems table: attempts plus editable notes. */
export function ProblemDetail({ problem, attempts }: { problem: ProblemRecord; attempts: Submission[] }) {
  const [notes, setNotes] = useState(problem.notes ?? '')
  const [saved, setSaved] = useState(false)
  const dirty = notes !== (problem.notes ?? '')

  async function save() {
    // The service worker saves locally and mirrors the note to Notion if connected.
    await chrome.runtime.sendMessage({
      type: 'TAG_PROBLEM',
      data: { slug: problem.slug, companies: problem.companies ?? [], notes: notes.trim() },
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="grid grid-cols-[1fr_1fr] gap-6 px-5 py-4 bg-paper border-t border-rule">
      <div>
        <h3 className="text-caption font-semibold text-graphite mb-2">Attempts</h3>
        <ol className="space-y-1.5">
          {[...attempts].reverse().map(s => (
            <li key={s.id} className="flex items-center gap-2 text-caption text-graphite">
              <VerdictMark result={s.result} />
              <span className="w-40 text-ink">{s.result}</span>
              <span className="w-20">{s.language || '—'}</span>
              <span className="w-16 tabular-nums">{s.runtime || '—'}</span>
              <span className="ml-auto tabular-nums">
                {new Date(s.timestamp).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
              </span>
            </li>
          ))}
        </ol>
        {problem.notionPageUrl && (
          <a href={problem.notionPageUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 mt-3 text-caption text-pen hover:underline">
            Open in Notion <ExternalLinkIcon size={12} />
          </a>
        )}
      </div>
      <div>
        <label htmlFor={`notes-${problem.slug}`} className="text-caption font-semibold text-graphite">
          My notes
        </label>
        <textarea
          id={`notes-${problem.slug}`}
          value={notes}
          onChange={e => setNotes(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="The key idea, the edge case that got you, the pattern to remember…"
          className={`${inputClass} w-full mt-2 resize-y`}
        />
        <div className="flex items-center justify-end gap-3 mt-2">
          {saved && <span role="status" className="text-caption text-ok">Notes saved</span>}
          <Button size="sm" variant="primary" disabled={!dirty} onClick={save}>
            Save notes
          </Button>
        </div>
      </div>
    </div>
  )
}
