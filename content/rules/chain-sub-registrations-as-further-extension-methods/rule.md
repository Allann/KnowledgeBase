---
title: "Chain sub-registrations as further extension methods"
uri: chain-sub-registrations-as-further-extension-methods
categories:
  - dependency-injection
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - webapi
  - minimal-api
  - dependency-injection
  - middleware
---

Break large registration methods into focused sub-methods. Each sub-method has a single concern and can be read, tested, and changed independently.

<!--endintro-->

```csharp
private static IHostApplicationBuilder AddDatabase(this IHostApplicationBuilder builder)
{
    builder.Services.AddDbContextPool<AppDbContext>(options =>
    {
        options.UseSqlServer(
            builder.Configuration.GetConnectionString("KnowledgeBase"),
            sqlOptions =>
            {
                sqlOptions.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName);
                sqlOptions.MigrationsHistoryTable("__EFMigrationsHistory", "Kb");
            });
        options.AddInterceptors(
            builder.Services.BuildServiceProvider().GetRequiredService<AuditInterceptor>());
    });
    builder.EnrichSqlServerDbContext<AppDbContext>();
    return builder;
}

private static IHostApplicationBuilder AddSecurity(this IHostApplicationBuilder builder)
{
    builder.Services.AddAuthentication(/* ... */);
    builder.Services.AddAuthorization(options =>
    {
        options.AddPolicy("Rules.Edit", policy =>
            policy.RequireAuthenticatedUser()
                  .RequireClaim("kb:role", "editor", "admin"));
    });
    return builder;
}
```
