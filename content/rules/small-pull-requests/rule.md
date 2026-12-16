---
title: Do you keep pull requests small?
uri: small-pull-requests
categories:
  - git
related:
  - meaningful-commit-messages
created: '2026-12-16'
updated: '2026-12-16'
---

Small pull requests get reviewed faster and more carefully, and they are easier to revert. Aim for a change a reviewer can understand in 15 minutes, which is usually under about 400 changed lines.

<!--endintro-->

## Why

Review quality drops sharply with size. A 50-line PR gets real feedback; a 2,000-line PR gets "LGTM".

::: bad One PR for the whole feature
- Adds the database tables
- Builds the API
- Builds the UI
- Renames half the project along the way

**63 files changed, +3,120 −1,045**
:::

::: good A stack of focused PRs
1. Add `Invoices` table and migration
2. Add `GET /invoices` endpoint
3. Add invoice list page
4. Rename `Bill` to `Invoice` (no behaviour change)
:::

## How

- Split refactoring from behaviour changes.
- Use feature flags so unfinished work can merge safely.
- Write the PR description first. If it is hard to summarise, the PR is too big.
