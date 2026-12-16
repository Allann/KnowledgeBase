---
title: Do you return Problem Details for API errors?
uri: problem-details-for-api-errors
categories:
  - web-apis
related:
  - always-return-problem-details-on-errors-rfc-7807
created: '2026-12-16'
updated: '2026-12-16'
---

Return errors in the standard Problem Details format (RFC 9457) so every client can handle them the same way, instead of inventing a new error shape for each endpoint.

<!--endintro-->

::: bad Every endpoint has its own shape
```json
{ "error": true, "msg": "bad input" }
```
:::

::: good
```json
{
  "type": "https://example.com/errors/validation",
  "title": "One or more validation errors occurred.",
  "status": 400,
  "errors": { "email": ["Email is required."] }
}
```
:::

## In ASP.NET Core

```csharp
builder.Services.AddProblemDetails();

app.UseExceptionHandler();
app.UseStatusCodePages();
```
