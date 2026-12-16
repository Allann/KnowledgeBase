---
title: "Do not expose your domain model directly — use DTOs"
uri: do-not-expose-your-domain-model-directly-use-dtos
categories:
  - web-apis
related:
  - use-records-for-dtos
created: '2026-04-29'
updated: '2026-12-16'
tags:
  - dotnet
  - webapi
  - architecture
  - rest
---

Returning EF Core entities directly from endpoints leaks your database schema, causes serialisation cycle errors, and couples your API contract to your persistence model. Map to a dedicated response DTO.

<!--endintro-->

::: bad Exposes navigation properties, internal fields, and EF tracking state
```csharp
return Ok(rule);
```
:::

::: good Explicit, stable contract
```csharp
return Ok(new RuleResponse(
    Id: rule.Id,
    Uri: rule.Uri,
    Title: rule.Title,
    Categories: rule.Categories.Select(c => new CategoryResponse(c.Slug, c.Title))
));
```
:::

Use [Mapperly](https://github.com/riok/mapperly) for compile-time safe mapping with zero reflection overhead.
