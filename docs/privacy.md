---
layout: default
title: Privacy policy
description: What LeetTrack stores, where it goes, and how to delete it.
---

# Privacy policy

_Last updated 8 December 2026_

LeetTrack is a Chrome extension that tracks your LeetCode practice. It has no servers and no accounts, and it does not collect analytics. This page explains what it stores and when anything leaves your browser.

## What LeetTrack reads

On `leetcode.com/problems/*` pages only, LeetTrack reads:

- the problem's title, difficulty and topic tags from the page
- the result of **your own submissions**: verdict, language, runtime, memory and the submitted code, taken from LeetCode's response when you press Submit

It does not read your LeetCode profile, cookies, password or any other site.

## What LeetTrack stores

| Data | Where it is kept |
|---|---|
| Submissions, problems, notes, company tags, interviews, streak and review schedule | `chrome.storage.local`, on this computer only |
| Notion token and Anthropic API key, if you add them | `chrome.storage.local`, on this computer only |
| Preferences: theme, daily goal, target company | `chrome.storage.sync`, which Chrome copies between your signed-in browsers if Chrome sync is on |

Nothing is sent to the developer of LeetTrack.

## When data leaves your browser

Only if you turn on one of these optional features.

### Notion sync (off by default)

When connected, LeetTrack sends each problem to **your own** Notion workspace through the Notion API (`api.notion.com`): title, link, difficulty, status, dates, attempt count, topics, companies, time to solve, the verdict and details of each attempt, your submitted code and your notes. Notion's handling of that data is covered by [Notion's privacy policy](https://www.notion.so/privacy). Disconnecting in Settings stops all syncing.

### AI coach (off by default)

When you add your own Anthropic API key and ask for a review, LeetTrack sends a short text summary to the Anthropic API (`api.anthropic.com`): submission and solve counts, the difficulty split, your streak, topic solve rates, and the titles, difficulty, verdict and language of your last ten submissions. **Your code and notes are never sent.** Anthropic's handling of API data is covered by [Anthropic's privacy policy](https://www.anthropic.com/legal/privacy). Removing the key turns the feature off.

## Permissions

| Permission | Why it is needed |
|---|---|
| Content script on `leetcode.com/problems/*` | To notice your submissions and show the notes box |
| `storage` | To save your progress in the browser |
| `alarms` | To retry Notion sync after a network error and refresh the review count on the toolbar icon |
| `api.notion.com` | To sync with Notion, only if you connect it |

## Deleting your data

- **Settings → Delete all data** removes everything LeetTrack stored in this browser.
- **Uninstalling** the extension removes it as well.
- Anything already copied to Notion stays in your Notion workspace until you delete it there.

Before deleting, **Settings → Backup and export** lets you download all your data as JSON or CSV.

## Children

LeetTrack is not directed at children under 13 and does not knowingly collect their data.

## Changes and contact

Changes to this policy are published on this page and noted in the [changelog](https://github.com/anubhav-kayal/leetcode-notion-tracker/blob/main/CHANGELOG.md). Questions or concerns: [open an issue on GitHub](https://github.com/anubhav-kayal/leetcode-notion-tracker/issues).
