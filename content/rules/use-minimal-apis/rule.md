---
title: "Use Minimal APIs"
uri: use-minimal-apis
categories:
  - web-apis
related:
  - keep-program-cs-free-of-endpoint-registrations
created: '2026-04-29'
updated: '2026-12-16'
tags:
  - dotnet
  - webapi
  - architecture
  - rest
---

Minimal APIs (introduced in .NET 6) reduce boilerplate for straightforward endpoints. But recommend using the following approach:

Within the `Program.cs` file call a dependency injection method to register your services and then call a method to register your endpoints. This keeps the `Program.cs` file clean and focused on application setup, while the endpoint registration can be organized in a separate class or file.
```csharp
app.MapApiEndpoints();
```

<!--endintro-->

Using dependency injection to register services and a separate method to map endpoints promotes separation of concerns and keeps the application organized as it grows. The `MapApiEndpoints` method can be defined in a static class, allowing you to group related endpoint mappings together and maintain a clean structure for your API.
```csharp
public static class EndpointExtensions
{
    public static IEndpointRouteBuilder MapApiEndpoints(this IEndpointRouteBuilder app)
    {
        // Map API endpoints for the knowledge base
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

Create an extension method for each logical grouping of endpoints. For example, `MapRuleDetailsEndpoints` can be defined in a separate static class dedicated to rule-related endpoints. This keeps the code organized and makes it easier to maintain as the number of endpoints grows.
This sets a clear pattern for adding new endpoints in the future, as you can simply create a new extension method for each new feature area and call it from the main `MapApiEndpoints` method.
It also allows for higher level security and documentation configuration on a per-group basis, as you can apply attributes and middleware to the group of endpoints within each extension method.
```csharp
public static class RuleDetailsEndpoints
{
    public static IEndpointRouteBuilder MapRuleDetailsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/rules/{ruleId:guid}")
            .WithTags("Rule Details")
            .RequireAuthorization();

        // Revisions
        group.MapGet("/revisions", GetRevisions)
            .WithName("GetRuleRevisions")
            .WithSummary("Get the revisions of a rule")
            .WithDescription("Retrieves every saved revision of the rule, with author and date")
            .Produces<ApiResult<RevisionSummary>>()
            .Produces(StatusCodes.Status404NotFound);
        return app;
    }

    private static async Task<IResult> GetRevisions([FromRoute] Guid ruleId, [FromServices] KnowledgeBaseDbContext context, CancellationToken cancellationToken = default)
    {
        // Implementation to retrieve the revisions of the specified rule
    }
}
```
