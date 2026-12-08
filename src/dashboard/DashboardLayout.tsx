import { NavLink, Outlet } from 'react-router-dom'
import { BookOpenIcon, BuildingIcon, CalendarIcon, HistoryIcon, LayoutGridIcon, RotateCcwIcon, SettingsIcon } from 'lucide-react'
import { useThemeMode } from '../hooks/useThemeMode'
import { useSettings, useStorageData } from '../hooks/useStorage'
import { getReviewQueue } from '../lib/spaced-repetition'
import { timeAgo } from '../lib/stats'
import { GUIDE_URL } from '../lib/links'
import { Logo } from '../components/Logo'
import { cx } from '../components/cx'

const NAV_ITEMS = [
  { to: '/', icon: LayoutGridIcon, label: 'Overview' },
  { to: '/review', icon: RotateCcwIcon, label: 'Review' },
  { to: '/history', icon: HistoryIcon, label: 'Problems' },
  { to: '/companies', icon: BuildingIcon, label: 'Companies' },
  { to: '/interviews', icon: CalendarIcon, label: 'Interviews' },
  { to: '/settings', icon: SettingsIcon, label: 'Settings' },
]

function SyncStatus() {
  const { data } = useStorageData()
  const { settings } = useSettings()
  const notionOn = Boolean(settings.notionApiKey && settings.notionDatabaseId)

  if (!notionOn) return <span>Saved in this browser</span>
  if (data.syncError) return <span className="text-warn">Notion sync paused</span>
  if (data.pendingQueue.length) return <span>Syncing {data.pendingQueue.length} to Notion…</span>
  return <span>Synced to Notion{data.lastSyncedAt ? ` ${timeAgo(data.lastSyncedAt)}` : ''}</span>
}

export function DashboardLayout() {
  useThemeMode()
  const { data } = useStorageData()
  const dueCount = getReviewQueue(data.problems).length
  const version = chrome.runtime.getManifest?.().version

  return (
    <div className="bg-paper min-h-screen grid grid-cols-[220px_1fr]">
      <nav aria-label="Main" className="h-screen sticky top-0 flex flex-col border-r border-rule">
        <div className="px-5 pt-6 pb-6 flex items-center gap-2.5">
          <Logo />
          <span className="text-lead font-semibold text-ink">LeetTrack</span>
        </div>

        <ul className="flex-1 px-3 space-y-0.5">
          {NAV_ITEMS.map(item => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-3 px-3 py-2 rounded-control text-body transition-colors',
                    isActive ? 'bg-card text-ink font-medium border border-rule' : 'text-graphite hover:text-ink border border-transparent'
                  )
                }
              >
                <item.icon size={16} strokeWidth={1.75} />
                <span className="flex-1">{item.label}</span>
                {item.to === '/review' && dueCount > 0 && (
                  <span className="text-caption font-medium tabular-nums text-ink bg-highlight/70 rounded px-1.5">{dueCount}</span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="px-5 py-4 border-t border-rule text-caption text-pencil space-y-2">
          <a href={GUIDE_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-graphite hover:text-ink">
            <BookOpenIcon size={14} /> User guide
          </a>
          <div><SyncStatus /></div>
          {version && <div>Version {version}</div>}
        </div>
      </nav>

      <main className="px-10 py-8 min-w-0">
        <div className="max-w-5xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
