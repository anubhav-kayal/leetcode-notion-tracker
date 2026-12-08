// Serves dist/ with a chrome.* shim and demo data: `npm run preview:ui`
// Add ?empty to a page URL to start with no data (first-run state).
//   /problems/<slug>/  a stand-in problem page running the real content script
//                      (add ?verdict=Wrong%20Answer to change the logged result)
//   /store/<file>      framing pages used to render store screenshots
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildDemoData } from './demo-data.mjs'

const root = fileURLToPath(new URL('../../dist/', import.meta.url))
const storeDir = fileURLToPath(new URL('../store/', import.meta.url))
const problemPage = new URL('./problem.html', import.meta.url)
const shim = await readFile(new URL('./chrome-shim.js', import.meta.url), 'utf8')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' }
const port = Number(process.env.PORT ?? 4321)

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  let path = normalize(join(root, decodeURIComponent(url.pathname)))
  if (url.pathname.startsWith('/store/')) path = normalize(join(storeDir, url.pathname.slice('/store/'.length)))
  if (!path.startsWith(root) && !path.startsWith(storeDir)) return res.writeHead(403).end()
  try {
    let body
    if (/^\/problems\/[\w-]+\/$/.test(url.pathname)) {
      const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'))
      body = (await readFile(problemPage, 'utf8')).replace('{{CONTENT_SCRIPT}}', `/${manifest.content_scripts[0].js[0]}`)
      path = 'problem.html'
    } else {
      body = await readFile(path.endsWith('/') ? join(path, 'index.html') : path)
    }
    if (extname(path) === '.html') {
      const demo = url.searchParams.has('empty') ? 'null' : JSON.stringify(buildDemoData())
      body = String(body).replace('<head>', `<head><script>window.__LEETTRACK_DEMO__=${demo}</script><script>${shim}</script>`)
    }
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body)
  } catch {
    res.writeHead(404).end('not found')
  }
}).listen(port, () => console.log(`Preview: http://localhost:${port}/src/dashboard/index.html`))
