---
layout: default
class: home
description: A free Chrome extension that logs your LeetCode submissions, keeps your streak and brings problems back for review before you forget them.
---

<section class="hero">
  <h1>Every LeetCode submission, logged and remembered.</h1>
  <p class="lead">LeetTrack is a free Chrome extension for students and anyone preparing for coding interviews. It records what you solve, keeps your daily streak, and schedules each problem for review just before you'd forget it.</p>
  {% if site.store_url != "" %}
  <a class="button" href="{{ site.store_url }}">Add to Chrome</a>
  {% else %}
  <a class="button" href="{{ '/guide.html#install' | relative_url }}">Install LeetTrack</a>
  {% endif %}
  <a class="button secondary" href="{{ '/guide.html' | relative_url }}">Read the guide</a>
</section>

## What it does

**Logs every submission automatically.** Submit on LeetCode as you normally would. LeetTrack saves the verdict, language, runtime and memory, and counts your attempts. Wrong answers count too, because they show you where to practise.

**Keeps you consistent.** A daily goal, a streak, and a year of activity on one page. The toolbar icon shows how many problems are due for review.

**Helps you remember.** Spaced repetition brings a solved problem back after a day, then a week, then a month, depending on how well you recalled it. One problem at a time, rated with the keys <kbd>1</kbd> to <kbd>4</kbd>.

**Shows what to work on.** Topics with the lowest solve rate, problems you haven't cracked yet, and coverage for the companies you're preparing for.

**Shares your progress.** Make a clean progress card for LinkedIn or WhatsApp in one click.

## Private by default

Everything stays in your browser. There is no account, no server and no analytics. Two optional extras send data out only when you turn them on:

- **Notion sync** copies each problem, with your code and notes, into a Notion database that LeetTrack creates for you.
- **AI coach** sends a short summary of your stats to Anthropic, using your own API key, and returns a weekly review.

Read the [privacy policy]({{ '/privacy.html' | relative_url }}) for the details.
