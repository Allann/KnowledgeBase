---
title: "Use MapGroup to apply shared configuration once"
uri: use-mapgroup-to-apply-shared-configuration-once
categories:
  - minimal-api-structure
created: '2026-05-05'
updated: '2026-12-16'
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
app.MapGet("/rules", GetAll).RequireAuthorization().WithTags("Rules");
app.MapPost("/rules", Create).RequireAuthorization().WithTags("Rules");
app.MapGet("/rules/{id:guid}", GetById).RequireAuthorization().WithTags("Rules");
```
:::

::: good Configure once at the group level
```csharp
public static class RulesEndpoints
{
    public static IEndpointRouteBuilder MapRulesEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/rules")
            .WithTags("Rules")
            .RequireAuthorization();

        group.MapGet("/", GetAll)
            .WithName("GetRules")
            .WithSummary("Get all rules")
            .Produces<ApiResult<RuleListResponse>>();

        group.MapPost("/", Create)
            .WithName("CreateRule")
            .WithSummary("Create a new rule")
            .Produces<ApiResult<RuleResponse>>(StatusCodes.Status201Created)
            .ProducesValidationProblem();

        group.MapGet("/{id:guid}", GetById)
            .WithName("GetRule")
            .WithSummary("Get a rule by ID")
            .Produces<ApiResult<RuleResponse>>()
            .Produces(StatusCodes.Status404NotFound);

        return app;
    }
```
:::
