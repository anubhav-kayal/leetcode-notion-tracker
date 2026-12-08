# Chrome Web Store listing

Copy these into the Developer Dashboard. The name and the 132-character summary come from the manifest.

**Name:** LeetTrack — LeetCode Progress Tracker & Spaced Repetition
**Summary (manifest):** Logs every LeetCode submission, keeps your daily streak and schedules reviews. Private by default; optional Notion sync.
**Category:** Education
**Language:** English

## Description

LeetTrack is a free practice tracker for LeetCode. Install it, keep solving as you normally do, and it builds your progress record for you. Built for students preparing for placements and anyone practising data structures and algorithms for interviews.

LOGS EVERY SUBMISSION AUTOMATICALLY
Press Submit on LeetCode and LeetTrack saves the verdict, language, runtime, memory and your code. Each problem is listed once with all its attempts, so you can see what took three tries and what you solved first time. A small box lets you tag the companies that ask the problem and leave a note for future you.

STAY CONSISTENT
Set a daily goal and keep your streak going. The dashboard shows a year of activity, your solve and acceptance rates, and the topics where you're weakest. The toolbar icon shows how many problems are due for review.

REMEMBER WHAT YOU SOLVED
Solving a problem once isn't the same as being able to solve it in an interview. LeetTrack uses spaced repetition (the SM-2 method used by flashcard apps) to bring each problem back just before you'd forget it. Review one problem at a time, try to recall the approach, then rate it Forgot, Hard, Good or Easy with the keys 1 to 4.

PREPARE FOR SPECIFIC COMPANIES
Tag problems with companies, pick a target company, and see how many of its problems you've solved. Add interview dates for a countdown on the dashboard.

SHARE YOUR PROGRESS
Create a clean progress card with your streak and solved counts, ready for LinkedIn, WhatsApp or Discord.

PRIVATE BY DEFAULT
Everything is stored in your browser. There is no account, no server and no analytics. Export a backup as JSON, or your problems as CSV, at any time.

OPTIONAL EXTRAS
• Notion sync: LeetTrack creates a Notion database for you and copies every problem there, with code and notes.
• AI coach: add your own Anthropic API key for a weekly review and suggestions on what to practise next. Only a summary of your stats is sent, never your code or notes.

User guide: https://anubhav-kayal.github.io/leetcode-notion-tracker/guide.html
Privacy policy: https://anubhav-kayal.github.io/leetcode-notion-tracker/privacy.html
Source code and issues: https://github.com/anubhav-kayal/leetcode-notion-tracker

LeetTrack is an independent project and is not affiliated with LeetCode, Notion or Anthropic.

## Images

| Slot | File |
|---|---|
| Screenshot 1 | `screenshot-1-overview.png`: Overview with streak, goal and activity |
| Screenshot 2 | `screenshot-2-on-leetcode.png`: the notes box after a submission |
| Screenshot 3 | `screenshot-3-review.png`: spaced-repetition review |
| Screenshot 4 | `screenshot-4-problems.png`: Problems table with attempts and notes |
| Screenshot 5 | `screenshot-5-popup.png`: the toolbar popup |
| Small promo tile | `promo-small.png` (440×280) |

The screenshots use demo data. Regenerate them with `npm run build && npm run preview:ui`, then capture at 1280×800 (see `scripts/store/`). `screenshot-6-dark.png` is a spare showing dark mode; the store allows five.
