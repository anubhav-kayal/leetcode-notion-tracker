// Minimal chrome.* stand-in so extension pages render in a normal browser tab.
// Served only by scripts/preview/server.mjs — never bundled into the extension.
;(() => {
  if (window.chrome?.storage) return
  const listeners = []
  const area = name => ({
    async get(key) {
      const raw = localStorage.getItem(`${name}:${key}`)
      return raw ? { [key]: JSON.parse(raw) } : {}
    },
    async set(items) {
      const changes = {}
      for (const [k, v] of Object.entries(items)) {
        localStorage.setItem(`${name}:${k}`, JSON.stringify(v))
        changes[k] = { newValue: v }
      }
      listeners.forEach(l => l(changes, name))
    },
    onChanged: { addListener() {}, removeListener() {} },
  })
  window.chrome = {
    storage: { local: area('local'), sync: area('sync'), onChanged: { addListener: l => listeners.push(l), removeListener() {} } },
    runtime: {
      sendMessage: async () => ({}),
      openOptionsPage() { location.href = '/src/dashboard/index.html' },
      getURL: p => `/${p.replace(/^\//, '')}`,
      getManifest: () => ({ version: '1.0.0' }),
    },
    tabs: { create: ({ url }) => window.open(url) },
  }
  if (window.__LEETTRACK_DEMO__ && !localStorage.getItem('local:leetrackData')) {
    localStorage.setItem('local:leetrackData', JSON.stringify(window.__LEETTRACK_DEMO__))
  }
})()
