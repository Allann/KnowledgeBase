---
title: "Use nested route groups for sub-resources"
uri: use-nested-route-groups-for-sub-resources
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

When one resource has multiple related tabs or sub-collections, nest a route group under the parent ID rather than repeating the parent route segment on every endpoint.

<!--endintro-->

```csharp
public static class UnitTabsEndpoints
{
    public static IEndpointRouteBuilder MapUnitTabsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/units/{unitId:guid}")
            .WithTags("Unit Tabs")
            .RequireAuthorization();

        group.MapGet("/meters", GetMeterReadings)
            .WithName("GetUnitMeterReadings")
            .WithSummary("Get meter readings for a unit")
            .Produces<ApiResult<MeterReadingSummary>>()
            .Produces(StatusCodes.Status404NotFound);

        group.MapGet("/registration", GetRegistration)
            .WithName("GetUnitRegistration")
            .WithSummary("Get registration details for a unit")
            .Produces<ApiResult<RegistrationResponse>>();

        group.MapGet("/history", GetHistory)
            .WithName("GetUnitHistory")
            .WithSummary("Get change history for a unit")
            .Produces<ApiResult<UnitHistoryResponse>>();

        return app;
    }
```

The `{unitId:guid}` route constraint is declared once at the group level. Each handler receives it via `[FromRoute]`.
