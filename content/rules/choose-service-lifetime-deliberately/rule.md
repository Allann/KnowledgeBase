---
title: Choose service lifetime deliberately
uri: choose-service-lifetime-deliberately
categories:
  - csharp
  - dependency-injection
related:
  - use-channels-for-background-job-queues
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - webapi
  - minimal-api
  - dependency-injection
  - middleware
---

| Lifetime | Use for |
|----------|---------|
| `Scoped` | Request-bound logic — database contexts, business services, validators |
| `Singleton` | Stateful shared resources — in-memory queues, caches, channel writers |
| `Transient` | Cheap, stateless utilities with no shared state |

A common mistake is registering a service with the wrong lifetime. If a `Singleton` depends on a `Scoped` service, ASP.NET Core will throw at startup. Background services are singletons — they must resolve scoped dependencies through `IServiceScopeFactory`, not via constructor injection.

::: bad Singleton taking Scoped service via constructor
```csharp
public class JobQueueService(AppDbContext db) { }  // throws at startup
```
:::

::: good Singleton resolves Scoped services per unit of work
```csharp
public class JobQueueService(IServiceScopeFactory scopeFactory)
{
    public async Task ProcessJob(Guid jobId)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        // use db within this scope
    }
}
```
:::
