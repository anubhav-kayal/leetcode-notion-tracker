import { useRef, useState } from 'react'
import { ArchiveIcon, DownloadIcon, UploadIcon } from 'lucide-react'
import { BackupFormatError, createBackup, mergeData, parseBackup, problemsToCsv } from '../lib/backup'
import { localDateKey } from '../lib/streak'
import type { StorageData } from '../lib/types'

interface BackupPanelProps {
  data: StorageData
  updateData: (updater: (prev: StorageData) => StorageData) => Promise<void>
}

function download(filename: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const rowClass = 'px-5 py-4 flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] last:border-0'
const buttonClass =
  'flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] border border-[var(--border-default)] rounded-lg px-3 py-1.5 hover:bg-[var(--surface-input)] transition-colors cursor-pointer'

export function BackupPanel({ data, updateData }: BackupPanelProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)

  async function handleImport(file: File) {
    try {
      const incoming = parseBackup(await file.text())
      await updateData(current => mergeData(current, incoming))
      setStatus({
        ok: true,
        text: `Imported ${incoming.submissions.length} submissions across ${Object.keys(incoming.problems).length} problems.`,
      })
    } catch (err) {
      const text = err instanceof BackupFormatError ? err.message : 'Import failed. The file may be damaged.'
      setStatus({ ok: false, text })
    }
  }

  const problemCount = Object.keys(data.problems).length

  return (
    <div className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-xl mb-4">
      <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center gap-3">
        <ArchiveIcon size={18} className="text-[var(--text-tertiary)]" />
        <h2 className="text-sm font-medium text-[var(--text-primary)]">Backup & Export</h2>
      </div>

      <div className={rowClass}>
        <div>
          <div className="text-sm text-[var(--text-primary)]">Download backup</div>
          <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
            Everything LeetTrack has stored, as a JSON file. API keys are not included.
          </div>
        </div>
        <button
          className={buttonClass}
          onClick={() => download(`leettrack-backup-${localDateKey()}.json`, createBackup(data), 'application/json')}
        >
          <DownloadIcon size={14} /> JSON
        </button>
      </div>

      <div className={rowClass}>
        <div>
          <div className="text-sm text-[var(--text-primary)]">Export problems</div>
          <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
            {problemCount} problems as CSV, for Excel or Google Sheets
          </div>
        </div>
        <button
          className={buttonClass}
          disabled={problemCount === 0}
          onClick={() => download(`leettrack-problems-${localDateKey()}.csv`, problemsToCsv(data), 'text/csv')}
        >
          <DownloadIcon size={14} /> CSV
        </button>
      </div>

      <div className={rowClass}>
        <div>
          <div className="text-sm text-[var(--text-primary)]">Restore from backup</div>
          <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
            Merges a LeetTrack backup into your current data. Nothing is deleted.
          </div>
          {status && (
            <div role="status" className={`text-xs mt-2 ${status.ok ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
              {status.text}
            </div>
          )}
        </div>
        <button className={buttonClass} onClick={() => fileInput.current?.click()}>
          <UploadIcon size={14} /> Import
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={e => {
            const file = e.target.files?.[0]
            if (file) handleImport(file)
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}
