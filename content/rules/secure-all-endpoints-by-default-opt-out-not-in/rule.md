---
title: "Secure all endpoints by default — opt out, not in"
uri: secure-all-endpoints-by-default-opt-out-not-in
categories:
  - web-apis
created: '2026-04-29'
updated: '2026-04-29'
tags:
  - dotnet
  - webapi
  - architecture
  - rest
---

Apply `[Authorize]` globally and use `[AllowAnonymous]` on the exceptions. This prevents accidentally shipping an unauthenticated endpoint.

<!--endintro-->

```csharp
// Program.cs — require auth everywhere
builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});
```

```csharp
// Explicitly opt out for public endpoints
[AllowAnonymous]
[HttpGet("health")]
public IActionResult Health() => Ok();
```
