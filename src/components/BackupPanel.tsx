import { useRef, useState } from 'react'
import { DownloadIcon, UploadIcon } from 'lucide-react'
import { BackupFormatError, createBackup, mergeData, parseBackup, problemsToCsv } from '../lib/backup'
import { localDateKey } from '../lib/streak'
import type { StorageData } from '../lib/types'
import { Panel } from './ui'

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

const rowClass = 'flex flex-wrap items-center justify-between gap-4 py-3 first:pt-0 last:pb-0 border-b border-rule last:border-0'
const buttonClass =
  'inline-flex items-center gap-1.5 rounded-control border border-rule-strong bg-card px-3 py-1 text-caption font-medium text-ink hover:bg-well disabled:opacity-50 cursor-pointer'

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
    <Panel title="Backup and export">
      <div className={rowClass}>
        <div>
          <div className="text-body text-ink">Download backup</div>
          <div className="text-caption text-graphite mt-0.5">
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
          <div className="text-body text-ink">Export problems</div>
          <div className="text-caption text-graphite mt-0.5">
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
          <div className="text-body text-ink">Restore from backup</div>
          <div className="text-caption text-graphite mt-0.5">
            Merges a LeetTrack backup into your current data. Nothing is deleted.
          </div>
          {status && (
            <div role="status" className={`text-caption mt-2 ${status.ok ? 'text-ok' : 'text-bad'}`}>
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
    </Panel>
  )
}
