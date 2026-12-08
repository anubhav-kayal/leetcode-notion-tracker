---
layout: default
title: User guide
description: Install LeetTrack, learn how logging, streaks and spaced-repetition review work, and set up the optional Notion sync and AI coach.
---

# User guide

LeetTrack works the moment it is installed: solve problems on LeetCode and it keeps the record. This guide covers everything else.

- [Install](#install)
- [How logging works](#how-logging-works)
- [Your daily goal and streak](#your-daily-goal-and-streak)
- [Reviewing problems](#reviewing-problems)
- [The dashboard](#the-dashboard)
- [Notes and company tags](#notes-and-company-tags)
- [Sync to Notion (optional)](#sync-to-notion-optional)
- [AI coach (optional)](#ai-coach-optional)
- [Backup, export and moving computers](#backup-export-and-moving-computers)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Troubleshooting](#troubleshooting)

## Install

**From the Chrome Web Store** (recommended). Open the LeetTrack listing{% if site.store_url != "" %} ([link]({{ site.store_url }})){% endif %} and click **Add to Chrome**. Updates install automatically.

**From a release file.** If you were sent a zip instead:

1. Download `leettrack-vX.Y.Z.zip` from the [latest release]({{ site.releases_url }}) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder.

Extensions loaded this way do not update themselves. Install the store version when it is available; your data carries over if you export a backup first (see [Backup](#backup-export-and-moving-computers)).

After installing, click the puzzle-piece icon in Chrome's toolbar and pin LeetTrack. The popup shows your streak, today's progress and how many reviews are due.

## How logging works

Open any problem on `leetcode.com/problems/...` and press **Submit**. When LeetCode returns the verdict, LeetTrack saves:

- the verdict: Accepted, Wrong Answer, Time Limit Exceeded, Runtime Error, and so on
- language, runtime and memory
- the code you submitted
- the problem's difficulty and topics, and the time since you opened the page

**Run** (testing against sample cases) is not logged; only **Submit** is. Each problem appears once, with all its attempts underneath it. A problem counts as solved from its first Accepted submission.

A small box then appears in the corner of LeetCode where you can tag companies and write a note. Ignore it and it closes after 30 seconds.

## Your daily goal and streak

Your **streak** is the number of days in a row on which you submitted at least one solution. A day is your local calendar day, so practising at 11:50 pm counts for that day.

The **daily goal** is how many problems you want to solve each day (3 by default). Change it in **Settings → Practice**. The Overview and the popup show how far along you are today.

## Reviewing problems

Solving a problem once is rarely enough to remember it in an interview. LeetTrack uses spaced repetition (the SM-2 method used by flashcard apps) to bring each solved problem back just before you would forget it.

Open **Review** from the sidebar or the popup. For each problem:

1. Try to recall the approach without looking. If you can't, open it on LeetCode and solve it again.
2. Rate how it went:

| Rating | Key | Use it when | Effect |
|---|---|---|---|
| Forgot | <kbd>1</kbd> | You couldn't solve it | Comes back tomorrow, and the schedule restarts |
| Hard | <kbd>2</kbd> | You solved it, with real effort | Comes back sooner than Good |
| Good | <kbd>3</kbd> | You solved it after a little thought | Normal spacing |
| Easy | <kbd>4</kbd> | You knew it immediately | Comes back later than Good |

Each button shows when you will see the problem next. Gaps grow from a day to a week to months as a problem sticks. The number on the toolbar icon is how many problems are due.

## The dashboard

Open it from the popup, with <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd>, or by right-clicking the toolbar icon and choosing **Options**.

- **Overview**: today's streak and goal, a year of activity, the topics with your lowest solve rate, weekly submissions, recent submissions and your next interview.
- **Review**: the spaced-repetition session described above.
- **Problems**: every problem you've attempted. Filter by difficulty, solved or unsolved, topic or company, and sort by recency, difficulty or attempts. Click a row to see every attempt and edit your notes.
- **Companies**: how many of the problems you've tagged for each company you have solved. Pick a target company to keep it at the top.
- **Interviews**: add interview dates to get a countdown on the Overview.
- **Settings**: daily goal, theme, Notion sync, AI coach, backup and deleting data.

**Share progress** (top right of the Overview) makes a 1200×630 image of your streak and solved counts that you can copy or download for LinkedIn, WhatsApp or Discord.

## Notes and company tags

Write notes for your future self: the key idea, the trick, the edge case that cost you an attempt. Add them in the box on LeetCode after submitting, or later from **Problems** by clicking a row. Notes show up during review behind a **Show my notes** button, so you try to recall first.

Company tags are your own: type a company in the box on LeetCode and press <kbd>Enter</kbd>. They drive the **Companies** page and the company filter on **Problems**.

## Sync to Notion (optional)

Notion sync keeps a copy of every problem, with your code and notes, in a Notion database. LeetTrack creates the database for you.

1. Go to **Settings → Sync to Notion** and click **Open Notion integrations**.
2. Choose **New integration**, name it "LeetTrack", pick your workspace and save.
3. In Notion, open the page that should hold your tracker. Click **•••** at the top right, then **Connections**, and add **LeetTrack**.
4. Back in LeetTrack, copy the integration's **Internal Integration Secret**, paste it and press **Continue**.
5. Choose that page and click **Create database here**.

From then on, every submission is added to Notion within a few seconds. To copy what you solved before connecting, click **Sync N past submissions**.

**Using a database you already have?** Choose **Use a database I already have** and paste its link. LeetTrack checks that it has the columns it needs (Name, Slug, Difficulty, Status, URL, Last Attempted, Attempt Count) and tells you if anything is missing.

If Notion is unreachable, LeetTrack keeps everything locally and retries. If the token stops working, the popup shows **Notion sync paused**; reconnect in Settings and nothing is lost.

## AI coach (optional)

With your own Anthropic API key, the Overview gets an **AI coach** panel with two buttons: **Weekly review** summarises your last seven days, and **What should I practise?** suggests what to focus on next.

1. Create a key at [console.anthropic.com](https://console.anthropic.com/) (usage is billed to your Anthropic account; a review costs a fraction of a cent).
2. Paste it in **Settings → AI coach** and click **Save key**.

Only a summary of your stats and recent problem titles is sent. Your code and notes are not. See the [privacy policy]({{ '/privacy.html' | relative_url }}).

## Backup, export and moving computers

Your data lives in this browser profile. In **Settings → Backup and export**:

- **JSON** downloads everything (not your API keys). Keep it somewhere safe.
- **CSV** exports your problems for Excel or Google Sheets.
- **Import** merges a JSON backup into your current data. Nothing is deleted, and attempts that already exist are not duplicated.

To move to a new computer, export JSON on the old one, install LeetTrack on the new one and import the file.

## Keyboard shortcuts

| Keys | Where | Does |
|---|---|---|
| <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd> | Anywhere in Chrome | Opens the dashboard |
| <kbd>1</kbd> to <kbd>4</kbd> | Review | Rates the current problem |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Enter</kbd> | Box on LeetCode | Saves tags and note |
| <kbd>Esc</kbd> | Box on LeetCode, Share dialog | Closes it |

Change the dashboard shortcut at `chrome://extensions/shortcuts`.

## Troubleshooting

**A submission wasn't logged.**
Only **Submit** is logged, not **Run**. If you installed or updated LeetTrack while the LeetCode tab was open, reload that tab once. If it still doesn't log, [open an issue](https://github.com/anubhav-kayal/leetcode-notion-tracker/issues) with the problem name.

**"Notion sync paused".**
Notion rejected the token or can't find the database, usually because the integration was removed from the page. Open **Settings → Sync to Notion**, disconnect and connect again. Your local data is unaffected, and pending submissions sync once it works.

**My streak looks wrong.**
Streaks use your computer's time zone. A day only counts if you **submitted** something that day.

**The AI coach says the key is invalid.**
Copy the key again from the Anthropic console; it starts with `sk-ant-`. Check that your Anthropic account has credit.

**How do I update?**
Store installs update automatically. For a release zip, download the new one, remove the old version at `chrome://extensions`, and load the new folder. Export a backup first: removing an unpacked extension deletes its data.

**How do I delete everything?**
**Settings → Delete all data**, or uninstall the extension.
