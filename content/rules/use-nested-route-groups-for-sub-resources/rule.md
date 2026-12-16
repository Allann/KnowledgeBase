---
title: "Use nested route groups for sub-resources"
uri: use-nested-route-groups-for-sub-resources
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

When one resource has multiple related sub-collections, nest a route group under the parent ID rather than repeating the parent route segment on every endpoint.

<!--endintro-->

```csharp
public static class RuleDetailsEndpoints
{
    public static IEndpointRouteBuilder MapRuleDetailsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/rules/{ruleId:guid}")
            .WithTags("Rule Details")
            .RequireAuthorization();

        group.MapGet("/revisions", GetRevisions)
            .WithName("GetRuleRevisions")
            .WithSummary("Get the revisions of a rule")
            .Produces<ApiResult<RevisionSummary>>()
            .Produces(StatusCodes.Status404NotFound);

        group.MapGet("/related", GetRelated)
            .WithName("GetRelatedRules")
            .WithSummary("Get the rules related to a rule")
            .Produces<ApiResult<RelatedRulesResponse>>();

        group.MapGet("/comments", GetComments)
            .WithName("GetRuleComments")
            .WithSummary("Get the comments on a rule")
            .Produces<ApiResult<RuleCommentsResponse>>();

        return app;
    }
```

The `{ruleId:guid}` route constraint is declared once at the group level. Each handler receives it via `[FromRoute]`.
