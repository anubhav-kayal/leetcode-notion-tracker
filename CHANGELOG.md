# Changelog

All notable changes to LeetTrack. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] - 2026-12-08

First public release.

### Added
- Works without any setup: every submission is stored locally in the browser.
- Daily goal, local-time streak, and a year-long activity heatmap.
- Focused review session with spaced repetition; Hard, Good and Easy now schedule differently; keys 1–4.
- Problems table with difficulty, status, topic and company filters, every attempt and editable notes.
- Weak-topic hints, company coverage, interview countdowns.
- Share card (1200×630) with copy and download.
- Notion sync that creates the database for you, with retry and clear error messages.
- AI coach (weekly review and practice suggestions) with your own Anthropic key.
- JSON backup and restore, CSV export.
- Welcome page, review count on the toolbar icon, Alt+Shift+L to open the dashboard.
- User guide and privacy policy.

### Fixed
- Wrong answers were sometimes logged as Accepted; Run results and old submissions are now ignored.
- Concurrent saves could overwrite each other; notes and tags on a first attempt were lost.
- Streak days used UTC instead of your local time.
- Submissions were dropped when Notion was not set up or rejected the token.

### Changed
- New design across the dashboard, popup and on-page box, with light and dark themes.
- API keys are stored only on this computer and no longer synced between browsers.
