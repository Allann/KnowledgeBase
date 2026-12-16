---
title: Do you pass CancellationTokens through?
uri: pass-cancellation-tokens
categories:
  - csharp
  - web-apis
related:
  - async-all-the-way
  - use-cancellationtoken-on-all-async-endpoints
created: '2026-12-16'
updated: '2026-12-16'
---

Accept a `CancellationToken` in async methods and pass it to every call that takes one. When a user closes the page or a request times out, the work stops instead of running on for nothing.

<!--endintro-->

::: bad The token stops at the controller
```csharp
[HttpGet]
public async Task<IActionResult> Search(string q, CancellationToken ct)
{
    var results = await _db.Products.Where(p => p.Name.Contains(q)).ToListAsync();
    return Ok(results);
}
```
:::

::: good
```csharp
[HttpGet]
public async Task<IActionResult> Search(string q, CancellationToken ct)
{
    var results = await _db.Products.Where(p => p.Name.Contains(q)).ToListAsync(ct);
    return Ok(results);
}
```
:::

::: tip
ASP.NET Core binds `CancellationToken` parameters to `HttpContext.RequestAborted` automatically.
:::
