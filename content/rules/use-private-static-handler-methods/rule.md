---
title: "Use private static handler methods"
uri: use-private-static-handler-methods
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

Keep route registration and handler logic separate. Define each handler as a `private static` method in the same class. Private keeps the surface area clean; static makes the absence of instance state explicit and avoids accidental DI via constructor injection.

<!--endintro-->

::: bad Anonymous lambdas inline
```csharp
group.MapGet("/{id:guid}", async ([FromRoute] Guid id, KnowledgeBaseDbContext db) =>
{
    var rule = await db.Rules.FindAsync(id);
    // ... 20+ lines
});
```
:::

::: good Named method, easy to navigate and test
```csharp
group.MapGet("/{id:guid}", GetById)
    .WithName("GetRule");

private static async Task<IResult> GetById(
    [FromRoute] Guid id,
    [FromServices] KnowledgeBaseDbContext db,
    CancellationToken cancellationToken = default)
{
    var rule = await db.Rules
        .AsNoTracking()
        .FirstOrDefaultAsync(r => r.Id == id, cancellationToken);

    return rule is null
        ? Results.NotFound()
        : Results.Ok(ApiResult<RuleResponse>.Success(rule.ToResponse()));
}
```
:::
