---
title: "Extract all DI registration into a single extension method"
uri: extract-all-di-registration-into-a-single-extension-method
categories:
  - dependency-injection
related:
  - keep-program-cs-free-of-endpoint-registrations
  - extract-all-middleware-configuration-into-a-usepipeline-extension
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - webapi
  - minimal-api
  - dependency-injection
  - middleware
---

`Program.cs` should call one method to register services. Put all `builder.Services.Add*` and related setup in a dedicated extension so the startup file reads like a summary, not an implementation.

<!--endintro-->

::: bad Program.cs becomes a configuration dump
```csharp
builder.Services.AddDbContextPool<AppDbContext>(options => { ... });
builder.Services.AddScoped<IExportService, MarkdownExportService>();
builder.Services.AddSingleton<JobQueueService>();
builder.Services.AddCors(options => { ... });
// ... 60 more lines
```
:::

::: good One call with intent clear from the name
```csharp
builder.AddApplicationDependencies();
```
:::

Define the extension on `IHostApplicationBuilder` so it can access both `Services` and `Configuration`:

```csharp
public static class DependencyInjectionExtensions
{
    public static IHostApplicationBuilder AddApplicationDependencies(
        this IHostApplicationBuilder builder)
    {
        builder
            .AddOpenApi()
            .AddDatabase()
            .AddSecurity()
            .Services
                .AddRequestTimeouts()
                .AddOutputCache()
                .AddValidatorsFromAssemblyContaining<CreateRuleRequest>()
                .AddScoped<IExportService, RuleMarkdownExportService>()
                .AddScoped<IImportService, MarkdownImportService>()
                .AddHostedService<ImportJobBackgroundService>();

        return builder;
    }
}
```

Return `IHostApplicationBuilder` at the end to allow further chaining from the call site.
