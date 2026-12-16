---
title: "Keep Program.cs free of endpoint registrations"
uri: keep-program-cs-free-of-endpoint-registrations
categories:
  - minimal-api-structure
related:
  - use-minimal-apis
  - extract-all-di-registration-into-a-single-extension-method
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - webapi
  - minimal-api
  - architecture
---

`Program.cs` should express intent, not implementation. Call a single extension method to register all endpoints.

<!--endintro-->

::: bad Program.cs growing without bound
```csharp
app.MapGet("/rules", GetRules);
app.MapPost("/rules", CreateRule);
app.MapGet("/rules/{id:guid}", GetRule);
// ... 40 more lines
```
:::

::: good Program.cs stays clean
```csharp
app.MapApiEndpoints();
```
:::

The `MapApiEndpoints` extension delegates to each feature:

```csharp
public static class EndpointExtensions
{
    public static IEndpointRouteBuilder MapApiEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapRulesEndpoints()
           .MapRuleDetailsEndpoints()
           .MapImportEndpoints()
           .MapCategoriesEndpoints()
           .MapSearchEndpoints()
           .MapExportEndpoints();

        return app;
    }
}
```

Each method returns `IEndpointRouteBuilder` so the calls chain fluently.
