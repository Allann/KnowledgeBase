---
title: Do you keep secrets out of source control?
uri: keep-secrets-out-of-source-control
categories:
  - git
  - csharp
created: '2026-12-16'
updated: '2026-12-16'
---

Passwords, API keys and connection strings must never be committed, not even to a private repository. Git history is forever, and repositories get cloned, forked and shared.

<!--endintro-->

::: bad
```json
// appsettings.json
{
  "ConnectionStrings": {
    "Default": "Server=prod-sql;User Id=sa;Password=Sup3rS3cret!"
  }
}
```
:::

::: good Use User Secrets locally and a vault in production
```powershell
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:Default" "Server=localhost;..."
```
:::

## If a secret was committed

::: warning
Deleting the file in a new commit does **not** remove it from history. Treat the secret as leaked: **rotate it first**, then clean the history if needed.
:::

- Add `.env`, `*.pfx`, `appsettings.*.local.json` and similar to `.gitignore`.
- Turn on secret scanning in your Git host.
