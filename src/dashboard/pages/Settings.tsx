import { useState, type ReactNode } from 'react'
import { useSettings, useStorageData } from '../../hooks/useStorage'
import { createDefaultData } from '../../lib/storage'
import { DEFAULT_DAILY_GOAL } from '../../lib/stats'
import { PRIVACY_URL } from '../../lib/links'
import type { Settings as SettingsType } from '../../lib/types'
import { BackupPanel } from '../../components/BackupPanel'
import { NotionSyncPanel } from '../../components/NotionSyncPanel'
import { Button, PageHeader, Panel, Segmented } from '../../components/ui'
import { cx, inputClass } from '../../components/cx'

function Row({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-3 first:pt-0 last:pb-0 border-b border-rule last:border-0">
      <div className="min-w-0 max-w-md">
        <p className="text-body text-ink">{label}</p>
        {hint && <p className="text-caption text-graphite mt-0.5">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

/** Keeps its own draft so typing doesn't write the key on every keystroke. */
function ClaudeKeyField({ initial, onSave }: { initial: string; onSave: (key: string) => Promise<void> }) {
  const [draft, setDraft] = useState(initial)
  const [visible, setVisible] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  async function save() {
    await onSave(draft.trim())
    setStatus(draft.trim() ? 'Key saved' : 'Key removed')
    setTimeout(() => setStatus(null), 2000)
  }

  return (
    <div className="flex items-center gap-2">
      {status && <span role="status" className="text-caption text-ok">{status}</span>}
      <input
        type={visible ? 'text' : 'password'}
        value={draft}
        onChange={e => setDraft(e.target.value)}
        placeholder="sk-ant-…"
        aria-label="Anthropic API key"
        autoComplete="off"
        spellCheck={false}
        className={cx(inputClass, 'w-56 font-mono text-caption')}
      />
      <Button size="sm" variant="ghost" onClick={() => setVisible(v => !v)}>
        {visible ? 'Hide' : 'Show'}
      </Button>
      <Button size="sm" variant="primary" disabled={draft.trim() === initial} onClick={save}>
        Save key
      </Button>
    </div>
  )
}

export function Settings() {
  const { settings, loading, updateSettings } = useSettings()
  const { data, updateData } = useStorageData()

  const set = (patch: Partial<SettingsType>) => updateSettings(prev => ({ ...prev, ...patch }))

  async function resetAll() {
    if (window.confirm('Delete every submission, problem, streak and review from this browser? This cannot be undone. Export a backup first if you might want it.')) {
      await updateData(() => createDefaultData())
    }
  }

  return (
    <div className="max-w-3xl pb-10 space-y-5">
      <PageHeader title="Settings" description="Changes save as you make them. Everything is stored in this browser." />

      <Panel title="Practice">
        <Row label="Daily goal" hint="Problems to solve each day. Shown on the Overview and in the popup.">
          <select
            aria-label="Daily goal"
            value={settings.dailyGoal ?? DEFAULT_DAILY_GOAL}
            onChange={e => set({ dailyGoal: Number(e.target.value) })}
            className={inputClass}
          >
            {[1, 2, 3, 4, 5, 6, 8, 10].map(n => (
              <option key={n} value={n}>{n} a day</option>
            ))}
          </select>
        </Row>
        <Row label="Theme">
          <Segmented
            label="Theme"
            value={settings.theme}
            onChange={theme => set({ theme })}
            options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
          />
        </Row>
      </Panel>

      <NotionSyncPanel data={data} updateData={updateData} />

      <Panel title="AI coach (optional)">
        <Row
          label="Anthropic API key"
          hint={
            <>
              Adds a weekly review and practice suggestions to the Overview. Only your stats (counts, topics,
              difficulties and recent problem titles) are sent, never your code or notes.{' '}
              <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="text-pen hover:underline">Privacy details</a>
            </>
          }
        >
          {!loading && <ClaudeKeyField key={settings.claudeApiKey} initial={settings.claudeApiKey} onSave={key => set({ claudeApiKey: key })} />}
        </Row>
      </Panel>

      <BackupPanel data={data} updateData={updateData} />

      <Panel title="Delete data">
        <Row label="Delete all LeetTrack data" hint="Removes submissions, problems, streaks and reviews from this browser. Your Notion database is not touched.">
          <Button variant="danger" onClick={resetAll}>Delete all data</Button>
        </Row>
      </Panel>
    </div>
  )
}
