// Cuts a release: bumps the version, dates the changelog, commits and tags.
//   npm run release -- patch | minor | major | 1.2.3
// Then `git push --follow-tags` to trigger the release workflow.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const fail = msg => {
  console.error(msg)
  process.exit(1)
}

const bump = process.argv[2]
if (!bump) fail('Usage: npm run release -- patch | minor | major | <x.y.z>')
if (git('status', '--porcelain')) fail('Commit or stash your changes first.')

const pkgPath = resolve(root, 'package.json')
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
const [major, minor, patch] = pkg.version.split('.').map(Number)
const next =
  bump === 'major' ? `${major + 1}.0.0`
  : bump === 'minor' ? `${major}.${minor + 1}.0`
  : bump === 'patch' ? `${major}.${minor}.${patch + 1}`
  : /^\d+\.\d+\.\d+$/.test(bump) ? bump
  : fail(`Not a version or bump type: ${bump}`)

if (git('tag', '--list', `v${next}`)) fail(`Tag v${next} already exists.`)

// Chrome versions are up to four dot-separated integers; keep plain x.y.z.
const changelogPath = resolve(root, 'CHANGELOG.md')
const changelog = readFileSync(changelogPath, 'utf8')
const unreleased = changelog.match(/## \[Unreleased\]\n([\s\S]*?)(?=\n## \[)/)
if (!unreleased || !unreleased[1].trim()) fail('Add notes under "## [Unreleased]" in CHANGELOG.md first.')

const today = new Date().toISOString().slice(0, 10)
writeFileSync(changelogPath, changelog.replace('## [Unreleased]\n', `## [Unreleased]\n\n## [${next}] - ${today}\n`))
pkg.version = next
writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
execFileSync('npm', ['install', '--package-lock-only', '--ignore-scripts', '--silent'], { cwd: root, stdio: 'inherit' })

git('add', 'package.json', 'package-lock.json', 'CHANGELOG.md')
git('commit', '-m', `chore: release v${next}`)
git('tag', '-a', `v${next}`, '-m', `LeetTrack v${next}`)
console.log(`Tagged v${next}. Push it with:\n  git push --follow-tags`)
