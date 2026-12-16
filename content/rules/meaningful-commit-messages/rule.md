---
title: Do you write meaningful commit messages?
uri: meaningful-commit-messages
categories:
  - git
related:
  - small-pull-requests
created: '2026-12-16'
updated: '2026-12-16'
---

A commit message is a note to the next developer, often you in six months. Say **what** changed and **why** in a short summary line, so `git log` reads like a changelog.

<!--endintro-->

## The format

1. A summary line of about 50 characters, in the imperative mood ("Add", "Fix", "Remove").
2. A blank line.
3. Optional body: why the change was needed and anything surprising.

::: bad
```text
wip
fixes
updated files
```
:::

::: good
```text
Fix rounding error in invoice totals

Totals were summed after rounding each line, so invoices with many
lines could be out by a few cents. Round once, at the end.

Closes #482
```
:::

## Tips

- If you need "and" in the summary, it is probably two commits.
- Reference the work item or issue number.
- Don't describe the code (the diff does that). Describe the intent.
