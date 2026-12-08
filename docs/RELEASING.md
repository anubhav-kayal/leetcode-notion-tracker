# Releasing LeetTrack

Everything below the line "Every release" is automated. The one-time steps need you, because they involve your Google account and a payment.

## One-time setup

### 1. Publish the website

The user guide and privacy policy live in `docs/` and are linked from the extension and the store listing.

1. Make the repository public.
2. **Settings → Pages → Build and deployment**: Source **Deploy from a branch**, branch **main**, folder **/docs**.
3. After a minute, check that https://anubhav-kayal.github.io/leetcode-notion-tracker/privacy.html loads.

### 2. Register as a Chrome Web Store developer

1. Open the [Developer Dashboard](https://chrome.google.com/webstore/devconsole) with the Google account that should own the listing.
2. Pay the one-time **US$5** registration fee and verify your contact email.

### 3. First upload (by hand)

The store API can only update an item that already exists, so the first version is uploaded manually.

1. `npm run zip` → `release/leettrack-v1.0.0.zip`.
2. Developer Dashboard → **Items → New item** → upload the zip.

### 4. Fill in the listing

**Store listing**

| Field | Value |
|---|---|
| Description | `store-assets/listing.md` |
| Category | Education (or Developer Tools) |
| Language | English |
| Icon | taken from the zip (128 px) |
| Screenshots | `store-assets/screenshot-*.png` (1280×800) |
| Small promo tile | `store-assets/promo-small.png` (440×280) |
| Homepage / support | https://anubhav-kayal.github.io/leetcode-notion-tracker/ and the GitHub issues page |

**Privacy practices**

- **Single purpose:** "Tracks the user's LeetCode practice: logs their submissions, keeps a streak and schedules spaced-repetition reviews."
- **Permission justifications:**
  - `storage`: Saves the user's submissions, problems, notes and preferences locally.
  - `alarms`: Retries Notion sync after network errors and refreshes the review count shown on the toolbar icon.
  - Host `api.notion.com`: Sends the user's problems to their own Notion database, only when they connect Notion.
  - Content script on `leetcode.com/problems/*`: Detects the user's own submissions and shows a box for notes.
- **Remote code:** No. All code is bundled in the package.
- **Data usage:** tick **Authentication information** (the Notion token and Anthropic key the user enters, stored locally and sent only to those services) and **Website content** (the user's submissions and code, stored locally and sent only to Notion if enabled). Then certify the three statements: no selling, no unrelated use, no creditworthiness use.
- **Privacy policy URL:** https://anubhav-kayal.github.io/leetcode-notion-tracker/privacy.html

**Distribution**

- **Visibility: Unlisted** for the first release. Anyone with the link can install it and gets automatic updates, but it doesn't appear in search. Switch to **Public** later in the same place; no new review is needed for that.
- Regions: all.

Submit for review. First reviews usually take from a few days to a couple of weeks.

### 5. After approval

1. Copy the store URL (`https://chromewebstore.google.com/detail/<id>`).
2. Put it in `docs/_config.yml` (`store_url`) and in the README's Install section, and commit.
3. Tag the first version so GitHub has a matching release:
   ```bash
   git tag -a v1.0.0 -m "LeetTrack v1.0.0"
   git push --follow-tags
   ```

### 6. Let CI publish updates

Follow [chrome-webstore-upload-keys](https://github.com/fregante/chrome-webstore-upload-keys) to create an OAuth client and refresh token, then add these **repository secrets** (Settings → Secrets and variables → Actions):

| Secret | Where it comes from |
|---|---|
| `CWS_EXTENSION_ID` | The 32-letter ID in the store URL |
| `CWS_PUBLISHER_ID` | Developer Dashboard → Account |
| `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET` | The OAuth client from the guide |
| `CWS_REFRESH_TOKEN` | Generated in the guide |

Until `CWS_EXTENSION_ID` is set, the release workflow still creates the GitHub Release and skips the store upload.

## Every release

1. Add what changed under `## [Unreleased]` in `CHANGELOG.md` and commit.
2. Cut the release:
   ```bash
   npm run release -- patch   # or minor / major / 1.4.0
   git push --follow-tags
   ```
3. The **Release** workflow checks, builds, attaches the zip to a GitHub Release and submits it to the store. Users get the update automatically once Google approves it.

Things that slow down or block a review:

- **New permissions or host permissions.** Chrome disables the extension for existing users until they accept them. Avoid adding any without a strong reason, and update the privacy policy when you do.
- Code that loads or evaluates remote scripts. Keep everything bundled.
- A listing or privacy policy that no longer matches what the extension does.

## Checking a build by hand

Before tagging anything significant, load `dist/` unpacked (`chrome://extensions` → Developer mode → Load unpacked) and go through [QA.md](QA.md).
