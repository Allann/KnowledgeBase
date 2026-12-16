---
title: Do you test behaviour, not implementation?
uri: test-behaviour-not-implementation
categories:
  - testing
related:
  - arrange-act-assert
created: '2026-12-16'
updated: '2026-12-16'
---

Tests should check what the code does, through its public surface, not how it does it. Then you can refactor freely and the tests only fail when something is actually broken.

<!--endintro-->

::: bad Breaks when the internals change
```csharp
repository.Verify(r => r.GetById(42), Times.Once);
repository.Verify(r => r.Save(It.IsAny<Order>()), Times.Once);
```
:::

::: good Checks the observable result
```csharp
var order = await service.CancelAsync(orderId: 42);

Assert.Equal(OrderStatus.Cancelled, order.Status);
```
:::

::: info
Mocks are still useful at real boundaries: email, payment gateways, the clock. Just avoid asserting on every internal call.
:::
