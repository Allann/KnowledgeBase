---
title: "Use MapGroup to apply shared configuration once"
uri: use-mapgroup-to-apply-shared-configuration-once
categories:
  - minimal-api-structure
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - webapi
  - minimal-api
  - architecture
---

Avoid repeating `.RequireAuthorization()`, `.WithTags()`, and `.Produces()` on every individual endpoint. Apply them once to a `MapGroup` and all routes in the group inherit them.

<!--endintro-->

::: bad Repeated configuration on every endpoint
```csharp
app.MapGet("/units", GetAll).RequireAuthorization().WithTags("Units");
app.MapPost("/units", Create).RequireAuthorization().WithTags("Units");
app.MapGet("/units/{id:guid}", GetById).RequireAuthorization().WithTags("Units");
```
:::

::: good Configure once at the group level
```csharp
public static class UnitsEndpoints
{
    public static IEndpointRouteBuilder MapUnitsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/units")
            .WithTags("Units")
            .RequireAuthorization();

        group.MapGet("/", GetAll)
            .WithName("GetUnits")
            .WithSummary("Get all units")
            .Produces<ApiResult<UnitListResponse>>();

        group.MapPost("/", Create)
            .WithName("CreateUnit")
            .WithSummary("Create a new unit")
            .Produces<ApiResult<UnitResponse>>(StatusCodes.Status201Created)
            .ProducesValidationProblem();

        group.MapGet("/{id:guid}", GetById)
            .WithName("GetUnit")
            .WithSummary("Get a unit by ID")
            .Produces<ApiResult<UnitResponse>>()
            .Produces(StatusCodes.Status404NotFound);

        return app;
    }
```
:::
