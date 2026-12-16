---
title: "Do not expose your domain model directly — use DTOs"
uri: do-not-expose-your-domain-model-directly-use-dtos
categories:
  - web-apis
related:
  - use-records-for-dtos
created: '2026-04-29'
updated: '2026-04-29'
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
return Ok(order);
```
:::

::: good Explicit, stable contract
```csharp
return Ok(new OrderResponse(
    Id: order.Id,
    Status: order.Status.ToString(),
    Total: order.Total,
    Items: order.Items.Select(i => new OrderItemResponse(i.ProductId, i.Quantity, i.UnitPrice))
));
```
:::

Use [Mapperly](https://github.com/riok/mapperly) for compile-time safe mapping with zero reflection overhead.
