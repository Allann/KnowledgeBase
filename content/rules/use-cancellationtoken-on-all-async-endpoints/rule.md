---
title: "Use CancellationToken on all async endpoints"
uri: use-cancellationtoken-on-all-async-endpoints
categories:
  - web-apis
related:
  - async-all-the-way
created: '2026-04-29'
updated: '2026-12-16'
tags:
  - dotnet
  - webapi
  - architecture
  - rest
---

Pass `CancellationToken` through to every async call so that when a client disconnects, the request chain is cancelled and server resources are freed — especially important for expensive database queries.

<!--endintro-->

::: bad Query runs to completion even if the client disconnected
```csharp
[HttpGet("{id}")]
public async Task<IActionResult> GetRule(Guid id)
{
    var rule = await _db.Rules.FindAsync(id);
    return Ok(rule);
}
```
:::

::: good
```csharp
[HttpGet("{id}")]
public async Task<IActionResult> GetRule(Guid id, CancellationToken cancellationToken)
{
    var rule = await _db.Rules.FindAsync([id], cancellationToken);
    return Ok(rule);
}
```
:::
