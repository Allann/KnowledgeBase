---
title: "Use Minimal APIs"
uri: use-minimal-apis
categories:
  - web-apis
related:
  - keep-program-cs-free-of-endpoint-registrations
created: '2026-04-29'
updated: '2026-04-29'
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
        // Map API endpoints for units management
        app.MapUnitsEndpoints()
           .MapUnitTabsEndpoints()
           .MapSyncEndpoints()
           .MapReferenceDataEndpoints()
           .MapSearchEndpoints()
           .MapReportsEndpoints();
        return app;
    }
}
```

Create an extension method for each logical grouping of endpoints. For example, `MapUnitTabsEndpoints` can be defined in a separate static class dedicated to unit-related endpoints. This keeps the code organized and makes it easier to maintain as the number of endpoints grows.
This sets a clear pattern for adding new endpoints in the future, as you can simply create a new extension method for each new feature area and call it from the main `MapApiEndpoints` method.
It also allows for higher level security and documentation configuration on a per-group basis, as you can apply attributes and middleware to the group of endpoints within each extension method.
```csharp
public static class UnitTabsEndpoints
{
    public static IEndpointRouteBuilder MapUnitTabsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/units/{unitId:guid}")
            .WithTags("Unit Tabs")
            .RequireAuthorization();

        // Meters tab
        group.MapGet("/meters", GetMeterReadings)
            .WithName("GetUnitMeterReadings")
            .WithSummary("Get meter readings for a unit")
            .WithDescription("Retrieves odometer, hours, and hub readings with history")
            .Produces<ApiResult<MeterReadingSummary>>()
            .Produces(StatusCodes.Status404NotFound);
        return app;
    }

    private static async Task<IResult> GetMeterReadings([FromRoute] Guid unitId, [FromServices] UnitsManagementDbContext context, CancellationToken cancellationToken = default)
    {
        // Implementation to retrieve meter readings for the specified unit
    }
}
```
