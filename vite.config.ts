import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin'
import pkg from './package.json' with { type: 'json' }

// package.json is the single source of the version (see scripts/release.mjs).
const manifest = {
  manifest_version: 3,
  name: 'LeetTrack — LeetCode Progress Tracker & Spaced Repetition',
  short_name: 'LeetTrack',
  version: pkg.version,
  description:
    'Logs every LeetCode submission, keeps your daily streak and schedules reviews. Private by default; optional Notion sync.',
  homepage_url: 'https://anubhav-kayal.github.io/leetcode-notion-tracker/',
  // Content scripts are granted leetcode.com via their matches. Anthropic's API
  // allows browser CORS, so only Notion (no CORS) needs a host permission.
  permissions: ['storage', 'alarms'],
  host_permissions: ['https://api.notion.com/*'],
  background: {
    service_worker: 'src/background/service-worker.ts',
    type: 'module',
  },
  content_scripts: [
    {
      matches: ['https://leetcode.com/problems/*'],
      js: ['src/content/isolated.tsx'],
      run_at: 'document_start',
    },
    {
      matches: ['https://leetcode.com/problems/*'],
      js: ['src/content/main-world.ts'],
      run_at: 'document_start',
      world: 'MAIN',
    },
  ],
  commands: {
    'open-dashboard': {
      suggested_key: { default: 'Alt+Shift+L' },
      description: 'Open the LeetTrack dashboard',
    },
  },
  options_ui: {
    page: 'src/dashboard/index.html',
    open_in_tab: true,
  },
  action: {
    default_popup: 'src/popup/index.html',
    default_icon: {
      '16': 'public/icons/icon16.png',
      '32': 'public/icons/icon32.png',
      '48': 'public/icons/icon48.png',
      '128': 'public/icons/icon128.png',
    },
  },
  icons: {
    '16': 'public/icons/icon16.png',
    '32': 'public/icons/icon32.png',
    '48': 'public/icons/icon48.png',
    '128': 'public/icons/icon128.png',
  },
}

export default defineConfig({
  plugins: [react(), crx({ manifest })],
})
