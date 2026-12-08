import { useState } from 'react'
import { SparklesIcon } from 'lucide-react'
import { useSettings, useStorageData } from '../hooks/useStorage'
import { timeAgo } from '../lib/stats'
import { Button, Panel } from './ui'

/** Optional AI coach (user's own Anthropic key). Hidden when no key is set. */
export function CoachPanel() {
  const { data, updateData } = useStorageData()
  const { settings } = useSettings()
  const [busy, setBusy] = useState<'insight' | 'weekly' | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(kind: 'insight' | 'weekly') {
    setBusy(kind)
    setError(null)
    // The Anthropic SDK is loaded only when the coach is used.
    const { ClaudeError, generateInsight, generateWeeklyReport } = await import('../lib/claude')
    try {
      const input = { submissions: data.submissions, problems: Object.values(data.problems), streak: data.streak }
      const result = kind === 'weekly' ? await generateWeeklyReport(input, settings.claudeApiKey) : await generateInsight(input, settings.claudeApiKey)
      await updateData(prev => ({ ...prev, insight: result }))
    } catch (err) {
      setError(err instanceof ClaudeError ? err.message : 'Could not reach the AI coach. Try again.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          <SparklesIcon size={15} className="text-pen" /> AI coach
        </span>
      }
      action={
        <div className="flex gap-2">
          <Button size="sm" onClick={() => run('weekly')} disabled={busy !== null}>
            {busy === 'weekly' ? 'Writing…' : 'Weekly review'}
          </Button>
          <Button size="sm" onClick={() => run('insight')} disabled={busy !== null}>
            {busy === 'insight' ? 'Thinking…' : 'What should I practise?'}
          </Button>
        </div>
      }
    >
      {error ? (
        <p role="alert" className="text-body text-bad">{error}</p>
      ) : data.insight ? (
        <>
          <p className="text-lead text-ink max-w-prose">{data.insight.text}</p>
          <p className="text-caption text-pencil mt-2">Generated {timeAgo(data.insight.generatedAt)}</p>
        </>
      ) : (
        <p className="text-body text-graphite">Ask for a weekly review or a suggestion on what to practise next.</p>
      )}
    </Panel>
  )
}
