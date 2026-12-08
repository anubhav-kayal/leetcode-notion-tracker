// Packages dist/ into release/leettrack-v<version>.zip for the Chrome Web Store.
// Run via `npm run zip` (which builds first).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')
const { version } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const manifest = JSON.parse(readFileSync(resolve(dist, 'manifest.json'), 'utf8'))

if (manifest.version !== version) {
  console.error(`dist/manifest.json is ${manifest.version} but package.json is ${version}. Run npm run build.`)
  process.exit(1)
}

const outDir = resolve(root, 'release')
const out = resolve(outDir, `leettrack-v${version}.zip`)
mkdirSync(outDir, { recursive: true })
if (existsSync(out)) rmSync(out)

// -X drops extra file attributes; exclude macOS metadata files (._*, .DS_Store)
// that external drives create.
execFileSync('zip', ['-r', '-X', '-q', out, '.', '-x', '*/._*', '._*', '*.DS_Store'], { cwd: dist, stdio: 'inherit' })

const listing = execFileSync('unzip', ['-Z1', out], { encoding: 'utf8' }).split('\n').filter(Boolean)
if (listing.some(f => /(^|\/)\._|\.DS_Store$|\.map$/.test(f))) {
  console.error('Zip contains files that should not ship:', listing.filter(f => /(^|\/)\._|\.DS_Store$|\.map$/.test(f)))
  process.exit(1)
}
console.log(`Packed ${listing.length} files into release/leettrack-v${version}.zip`)
