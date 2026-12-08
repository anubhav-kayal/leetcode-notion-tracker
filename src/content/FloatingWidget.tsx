import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { DATA_KEY } from '../lib/storage'
import type { StorageData, SubmissionResult } from '../lib/types'
import { Logo } from '../components/Logo'

/** Closes on its own after this long, unless the user starts using it. */
const AUTO_DISMISS_MS = 30_000
const NOTES_MAX = 2000

interface Props {
  slug: string
  title: string
  result: SubmissionResult
  onClose: () => void
}

/** Shown on LeetCode after a submission is logged: tag companies, jot a note. */
export function FloatingWidget({ slug, title, result, onClose }: Props) {
  const [notes, setNotes] = useState('')
  const [companies, setCompanies] = useState<string[]>([])
  const [companyInput, setCompanyInput] = useState('')
  const [companyList, setCompanyList] = useState<string[]>([])
  const [engaged, setEngaged] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    chrome.storage.local.get(DATA_KEY).then(res => {
      const data = res[DATA_KEY] as Partial<StorageData> | undefined
      setCompanyList(data?.companyList ?? [])
      const existing = data?.problems?.[slug]
      setCompanies(existing?.companies ?? [])
      setNotes(existing?.notes ?? '')
    })
  }, [slug])

  useEffect(() => {
    if (engaged) return
    const timer = window.setTimeout(onClose, AUTO_DISMISS_MS)
    return () => window.clearTimeout(timer)
  }, [engaged, onClose])

  const query = companyInput.trim().toLowerCase()
  const suggestions = query
    ? companyList.filter(c => c.toLowerCase().includes(query) && !companies.includes(c)).slice(0, 6)
    : []

  function save() {
    chrome.runtime.sendMessage({ type: 'TAG_PROBLEM', data: { slug, companies, notes: notes.trim() } })
    onClose()
  }

  function addCompany(name: string) {
    const clean = name.trim()
    if (clean && !companies.includes(clean)) setCompanies([...companies, clean])
    setCompanyInput('')
    inputRef.current?.focus()
  }

  function onKeyDown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') save()
    if (e.key === 'Escape') onClose()
  }

  const accepted = result === 'Accepted'
  const field =
    'w-full rounded-control border border-rule-strong bg-well px-2.5 py-1.5 text-body text-ink placeholder:text-pencil outline-none focus:border-pen'

  return (
    <div
      role="dialog"
      aria-label="LeetTrack: add companies and notes"
      onKeyDown={onKeyDown}
      onPointerDown={() => setEngaged(true)}
      onFocus={() => setEngaged(true)}
      className="fixed bottom-20 right-6 z-[99999] w-[320px] rounded-panel border border-rule-strong bg-card p-4 text-ink font-sans shadow-[0_12px_32px_rgb(0_0_0/0.25)]"
    >
      <div className="flex items-start gap-2.5 mb-3">
        <Logo size={22} />
        <div className="flex-1 min-w-0">
          <p className="text-body font-semibold truncate">{title}</p>
          <p className={`text-caption ${accepted ? 'text-ok' : 'text-bad'}`}>
            {result}, saved to LeetTrack
          </p>
        </div>
        <button type="button" aria-label="Close" onClick={onClose} className="p-1 rounded text-pencil hover:text-ink cursor-pointer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <label className="block text-caption text-graphite mb-1" htmlFor="lt-company">Companies that ask this</label>
      <div className="relative mb-2">
        <input
          id="lt-company"
          ref={inputRef}
          value={companyInput}
          onChange={e => setCompanyInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && companyInput.trim()) {
              e.preventDefault()
              addCompany(suggestions[0] ?? companyInput)
            }
          }}
          placeholder="Type and press Enter, e.g. Amazon"
          className={field}
        />
        {suggestions.length > 0 && (
          <ul className="absolute left-0 right-0 top-full mt-1 z-10 rounded-control border border-rule-strong bg-card py-1 shadow-lg">
            {suggestions.map(s => (
              <li key={s}>
                <button type="button" onMouseDown={e => { e.preventDefault(); addCompany(s) }} className="w-full px-2.5 py-1 text-left text-body hover:bg-well cursor-pointer">
                  {s}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {companies.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 mb-3">
          {companies.map(c => (
            <li key={c} className="inline-flex items-center gap-1 rounded-full bg-pen-soft px-2 py-0.5 text-caption text-pen">
              {c}
              <button type="button" aria-label={`Remove ${c}`} onClick={() => setCompanies(companies.filter(x => x !== c))} className="cursor-pointer hover:text-ink">
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <label className="block text-caption text-graphite mb-1" htmlFor="lt-notes">Note to future you</label>
      <textarea
        id="lt-notes"
        value={notes}
        onChange={e => setNotes(e.target.value.slice(0, NOTES_MAX))}
        rows={3}
        placeholder="The key idea, or the edge case that got you"
        className={`${field} resize-none`}
      />

      <div className="flex items-center justify-between mt-3">
        <span className="text-caption text-pencil">Ctrl/⌘ + Enter saves</span>
        <span className="flex gap-2">
          <button type="button" onClick={onClose} className="px-3 py-1.5 text-caption text-graphite hover:text-ink cursor-pointer">
            Skip
          </button>
          <button type="button" onClick={save} className="rounded-control bg-pen px-3 py-1.5 text-caption font-semibold text-white hover:bg-pen/90 cursor-pointer">
            Save
          </button>
        </span>
      </div>
    </div>
  )
}
