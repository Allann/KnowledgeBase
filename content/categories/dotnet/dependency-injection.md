---
title: "Dependency Injection & Middleware"
order: 40
index:
  - extract-all-di-registration-into-a-single-extension-method
  - chain-sub-registrations-as-further-extension-methods
  - choose-service-lifetime-deliberately
  - extract-all-middleware-configuration-into-a-usepipeline-extension
  - run-database-migrations-synchronously-before-the-app-starts
  - use-channels-for-background-job-queues
  - cache-expensive-claims-lookups-with-a-circuit-breaker
---

Patterns for wiring up services and the middleware pipeline in a Minimal API — keeping `Program.cs` readable as the application grows.

**Further reading**

- [Dependency injection in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/dependency-injection)
- [Middleware in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/)
- [Background tasks with hosted services](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/host/hosted-services)
- [System.Threading.Channels](https://learn.microsoft.com/en-us/dotnet/core/extensions/channels)
