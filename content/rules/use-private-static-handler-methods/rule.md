---
title: "Use private static handler methods"
uri: use-private-static-handler-methods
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

Keep route registration and handler logic separate. Define each handler as a `private static` method in the same class. Private keeps the surface area clean; static makes the absence of instance state explicit and avoids accidental DI via constructor injection.

<!--endintro-->

::: bad Anonymous lambdas inline
```csharp
group.MapGet("/{id:guid}", async ([FromRoute] Guid id, UnitsManagementDbContext db) =>
{
    var unit = await db.Units.FindAsync(id);
    // ... 20+ lines
});
```
:::

::: good Named method, easy to navigate and test
```csharp
group.MapGet("/{id:guid}", GetById)
    .WithName("GetUnit");

private static async Task<IResult> GetById(
    [FromRoute] Guid id,
    [FromServices] UnitsManagementDbContext db,
    CancellationToken cancellationToken = default)
{
    var unit = await db.Units
        .AsNoTracking()
        .FirstOrDefaultAsync(u => u.Id == id, cancellationToken);

    return unit is null
        ? Results.NotFound()
        : Results.Ok(ApiResult<UnitResponse>.Success(unit.ToResponse()));
}
```
:::
