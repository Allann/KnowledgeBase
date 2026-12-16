---
title: "Always return Problem Details on errors (RFC 7807)"
uri: always-return-problem-details-on-errors-rfc-7807
categories:
  - web-apis
related:
  - problem-details-for-api-errors
created: '2026-04-29'
updated: '2026-04-29'
tags:
  - dotnet
  - webapi
  - architecture
  - rest
---

Use `ProblemDetails` for all error responses. It gives clients a consistent, machine-readable error structure. ASP.NET Core's built-in `problem()` helpers and `UseExceptionHandler` support this out of the box.

<!--endintro-->

::: bad Raw string errors are unparseable by clients
```csharp
return BadRequest("Order not found");
```
:::

::: good Structured, RFC 7807 compliant
```csharp
return Problem(
    title: "Order not found",
    detail: $"No order exists with id {id}",
    statusCode: StatusCodes.Status404NotFound
);
```
:::

Enable globally in Program.cs:

```csharp
builder.Services.AddProblemDetails();
app.UseExceptionHandler();
```
