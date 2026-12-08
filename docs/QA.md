# Manual QA checklist

Run before tagging a release. Build with `npm run build`, then load `dist/` unpacked in a **fresh Chrome profile** (`chrome://extensions` → Developer mode → Load unpacked). Tick each box; anything that fails blocks the release.

Real LeetCode can change its pages without notice, so steps 2–4 must be done on leetcode.com, not only in the preview harness.

## 1. Install
- [ ] Installing opens the Welcome page (`#/welcome`).
- [ ] Changing the daily goal on Welcome shows up in Settings and the popup.
- [ ] The toolbar icon is the LeetTrack mark at 16 px and in the extensions menu.
- [ ] `Alt+Shift+L` opens the dashboard.

## 2. Logging on leetcode.com
- [ ] Submit an **Accepted** solution: it appears in the popup and on Problems within a few seconds, with language and runtime.
- [ ] Submit a **Wrong Answer**: logged as Wrong Answer, problem stays Unsolved, attempt count goes up.
- [ ] Trigger **Time Limit Exceeded** and a **Compile Error**: both logged with the right verdict.
- [ ] Press **Run** (not Submit): nothing is logged.
- [ ] Reload a problem page that has old submissions: nothing new is logged.
- [ ] Solve the same problem again: one row on Problems, attempt count +1, Solved count unchanged.
- [ ] The day's streak and the "Solved today" meter update.

## 3. The box on LeetCode
- [ ] Appears after a submission, in LeetCode's light and dark themes, readable in both.
- [ ] Typing a company and pressing Enter adds a tag; suggestions appear for known companies.
- [ ] Note and tags on a **first attempt** are saved (check Problems → row → My notes).
- [ ] `Ctrl/⌘+Enter` saves; `Esc` and Skip close; it stays open while you type past 30 seconds.
- [ ] Untouched, it closes by itself after about 30 seconds.

## 4. Review
- [ ] A problem solved yesterday (change the computer date, or use exported/imported data) shows up in Review.
- [ ] Keys 1–4 rate it; each button's "See again" text matches where it reappears.
- [ ] The badge on the toolbar icon matches the due count and clears at zero.

## 5. Notion sync
- [ ] Wizard with a new integration token lists the shared page and **Create database here** creates "LeetCode Tracker".
- [ ] New submissions appear in Notion with code and notes; editing a note on Problems updates the Notion page.
- [ ] **Sync N past submissions** copies earlier problems.
- [ ] Offline (DevTools → Network → Offline on the service worker), submit: saved locally, synced after going back online.
- [ ] Remove the integration from the page in Notion, submit: popup shows "Notion sync paused", data still saved locally; reconnecting resumes.
- [ ] **Use a database I already have** with a database missing columns lists what's missing.

## 6. AI coach
- [ ] With a valid key, Weekly review and "What should I practise?" return text on the Overview.
- [ ] With an invalid key, a clear error shows in the panel.
- [ ] Without a key, the panel is hidden.

## 7. Data
- [ ] Settings → JSON backup downloads; CSV opens in a spreadsheet with one row per problem.
- [ ] Import the JSON into a fresh profile: all problems, notes, streak and reviews come back; importing twice doesn't duplicate.
- [ ] Delete all data empties the dashboard (after confirming).
- [ ] **Upgrade:** load the previous release, log a few submissions, then load this build over it: data is kept and migrated.

## 8. Everywhere
- [ ] Every dashboard page in light and dark theme, at 1280 px and 1024 px wide.
- [ ] Share progress: image draws, Copy image pastes into another app, Download saves a 1200×630 PNG.
- [ ] No errors in the service worker console (`chrome://extensions` → Inspect views) or page consoles.
- [ ] `npm run zip` succeeds and the zip loads when unpacked into a new folder.
