---
title: "Run database migrations synchronously before the app starts"
uri: run-database-migrations-synchronously-before-the-app-starts
categories:
  - dependency-injection
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - webapi
  - minimal-api
  - dependency-injection
  - middleware
---

Run EF Core migrations as a blocking operation before `app.Run()`. If you allow migrations to run concurrently with request processing or background services, you risk race conditions and startup failures.

<!--endintro-->

```csharp
var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
}

app.UsePipeline();
app.Run();
```

For in-memory or test databases that do not support migrations, fall back to `EnsureCreatedAsync()`.
