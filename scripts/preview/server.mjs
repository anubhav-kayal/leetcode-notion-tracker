// Serves dist/ with a chrome.* shim and demo data: `npm run preview:ui`
// Add ?empty to a page URL to start with no data (first-run state).
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildDemoData } from './demo-data.mjs'

const root = fileURLToPath(new URL('../../dist/', import.meta.url))
const shim = await readFile(new URL('./chrome-shim.js', import.meta.url), 'utf8')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' }
const port = Number(process.env.PORT ?? 4321)

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  const path = normalize(join(root, decodeURIComponent(url.pathname)))
  if (!path.startsWith(root)) return res.writeHead(403).end()
  try {
    let body = await readFile(path.endsWith('/') ? join(path, 'index.html') : path)
    if (extname(path) === '.html') {
      const demo = url.searchParams.has('empty') ? 'null' : JSON.stringify(buildDemoData())
      body = String(body).replace('<head>', `<head><script>window.__LEETTRACK_DEMO__=${demo}</script><script>${shim}</script>`)
    }
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body)
  } catch {
    res.writeHead(404).end('not found')
  }
}).listen(port, () => console.log(`Preview: http://localhost:${port}/src/dashboard/index.html`))
