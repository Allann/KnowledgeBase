---
title: "Use the Result pattern instead of throwing exceptions for business errors"
uri: use-the-result-pattern-instead-of-throwing-exceptions-for-business-errors
categories:
  - web-apis
related:
  - wrap-all-responses-in-a-consistent-envelope
created: '2026-04-29'
updated: '2026-04-29'
tags:
  - dotnet
  - webapi
  - architecture
  - rest
---

Exceptions are for exceptional circumstances — not expected business outcomes like "order not found" or "insufficient balance". Use a Result type to make failure paths explicit and avoid the performance cost of exception unwinding.

<!--endintro-->

::: bad Exception for a known business case
```csharp
public Order GetOrder(Guid id)
{
    var order = _repo.Find(id);
    if (order is null) throw new NotFoundException($"Order {id} not found");
    return order;
}
```
:::

::: good Failure is part of the return type
```csharp
public Result<Order> GetOrder(Guid id)
{
    var order = _repo.Find(id);
    return order is null
        ? Result.Failure<Order>("Order not found")
        : Result.Success(order);
}
```
:::

Libraries: [ErrorOr](https://github.com/amantinband/error-or), [FluentResults](https://github.com/altmann/FluentResults), or a simple hand-rolled `Result<T>`.
