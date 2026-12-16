---
title: Do you use async all the way?
uri: async-all-the-way
categories:
  - csharp
related:
  - use-cancellationtoken-on-all-async-endpoints
created: '2026-12-16'
updated: '2026-12-16'
---

Once a call is asynchronous, keep it asynchronous all the way up the call stack. Blocking on a task with `.Result` or `.Wait()` wastes threads and can deadlock.

<!--endintro-->

::: bad Blocking on async code
```csharp
public Invoice GetInvoice(int id)
{
    return _client.GetInvoiceAsync(id).Result;
}
```
:::

::: good
```csharp
public async Task<Invoice> GetInvoiceAsync(int id)
{
    return await _client.GetInvoiceAsync(id);
}
```
:::

## Also

- Suffix async methods with `Async`.
- Avoid `async void` except for event handlers. Exceptions in it crash the process.
- In libraries, consider `ConfigureAwait(false)`.
