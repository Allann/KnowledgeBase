---
title: "Use CancellationToken on all async endpoints"
uri: use-cancellationtoken-on-all-async-endpoints
categories:
  - web-apis
related:
  - pass-cancellation-tokens
created: '2026-04-29'
updated: '2026-04-29'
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
public async Task<IActionResult> GetOrder(Guid id)
{
    var order = await _db.Orders.FindAsync(id);
    return Ok(order);
}
```
:::

::: good
```csharp
[HttpGet("{id}")]
public async Task<IActionResult> GetOrder(Guid id, CancellationToken cancellationToken)
{
    var order = await _db.Orders.FindAsync([id], cancellationToken);
    return Ok(order);
}
```
:::
