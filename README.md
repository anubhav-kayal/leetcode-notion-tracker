# LeetTrack: LeetCode Progress Tracker & Spaced Repetition

A free Chrome extension that logs every LeetCode submission, keeps your daily streak, and brings solved problems back for review before you forget them. Built for students and anyone preparing for coding interviews.

**[User guide](https://anubhav-kayal.github.io/leetcode-notion-tracker/guide.html)** · **[Privacy policy](https://anubhav-kayal.github.io/leetcode-notion-tracker/privacy.html)** · **[Latest release](https://github.com/anubhav-kayal/leetcode-notion-tracker/releases/latest)**

## Features

- **Automatic logging.** Verdict, language, runtime, memory and code for every **Submit**, grouped by problem with an attempt count.
- **Daily goal and streak.** Local-time streaks, a year-long activity heatmap, and today's progress in the popup.
- **Spaced-repetition review.** One problem at a time, rated Forgot / Hard / Good / Easy (keys 1–4), scheduled with SM-2.
- **Problems table.** Filter by difficulty, status, topic and company; every attempt and your notes in one place.
- **Weak-topic hints, company coverage and interview countdowns.**
- **Share card.** A 1200×630 progress image for LinkedIn or WhatsApp.
- **Optional Notion sync.** Creates the database for you and copies each problem with code and notes.
- **Optional AI coach.** Weekly review and practice suggestions with your own Anthropic key.
- **Private by default.** Everything is stored in the browser. No account, no server, no analytics.

## Install

- **Chrome Web Store:** coming soon.
- **Release zip:** download from [Releases](https://github.com/anubhav-kayal/leetcode-notion-tracker/releases/latest), unzip, open `chrome://extensions`, enable Developer mode, and **Load unpacked**.

See the [user guide](https://anubhav-kayal.github.io/leetcode-notion-tracker/guide.html) for setup, Notion sync and troubleshooting.

## Development

Requires Node 20+ and Chrome.

```bash
npm ci
npm run dev        # Vite dev server with extension hot reload; load dist/ unpacked
npm run build      # Type-check and build to dist/
npm run lint
npm run typecheck
npm test           # Vitest unit tests (src/**/__tests__)
npm run preview:ui # Serve dist/ with a chrome.* shim and demo data at :4321 (add ?empty for first run)
npm run zip        # Build and package release/leettrack-vX.Y.Z.zip
```

### How it fits together

```
src/
  content/      main-world.ts reads LeetCode's submit/check responses (page context);
                isolated.tsx scrapes problem info, sends SUBMISSION, renders the notes box
  background/   service worker: records locally, syncs to Notion with retry, review badge
  lib/          storage (schema + migration), tracker, streak, SM-2, stats, Notion, Claude, backup
  dashboard/    options page: Overview, Review, Problems, Companies, Interviews, Settings, Welcome
  popup/        toolbar popup
  components/   shared UI primitives (ui.tsx) and feature panels
docs/           GitHub Pages site: landing, user guide, privacy policy
```

Data lives in `chrome.storage.local` (`leetrackData`, plus API keys under `leetrackSecrets`); preferences in `chrome.storage.sync`. Schema changes go through `migrateData` in `src/lib/storage.ts`.

## Releasing

See [docs/RELEASING.md](docs/RELEASING.md). In short: `npm run release -- patch` bumps the version, updates the changelog and tags; pushing the tag builds the zip, attaches it to a GitHub Release and uploads it to the Chrome Web Store.

## Contributing

Issues and pull requests are welcome. Please run `npm run lint && npm run typecheck && npm test` before opening a PR.

## License

[MIT](LICENSE)
