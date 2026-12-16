---
title: "Use versioning from day one"
uri: use-versioning-from-day-one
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

APIs are public contracts. Once published, breaking changes force consumers to update. Use URL segment versioning (`/api/v1/`) for clarity, or header versioning for cleaner URLs.

<!--endintro-->

```csharp
builder.Services.AddApiVersioning(options =>
{
    options.DefaultApiVersion = new ApiVersion(1);
    options.AssumeDefaultVersionWhenUnspecified = true;
    options.ReportApiVersions = true;
    options.ApiVersionReader = new UrlSegmentApiVersionReader();
});
```

```csharp
[ApiVersion(1)]
[Route("api/v{version:apiVersion}/orders")]
public class OrdersV1Controller : ControllerBase { }
```
