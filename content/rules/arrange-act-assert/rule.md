---
title: Do you structure tests with Arrange, Act, Assert?
uri: arrange-act-assert
categories:
  - testing
related:
  - test-behaviour-not-implementation
created: '2026-12-16'
updated: '2026-12-16'
---

Split every test into three parts: **Arrange** the inputs, **Act** once, then **Assert** the outcome. Anyone can then see at a glance what is being tested.

<!--endintro-->

::: bad Setup, action and checks are mixed together
```csharp
[Fact]
public void Test1()
{
    var cart = new Cart();
    cart.Add(new Item("Book", 20m));
    Assert.Equal(1, cart.Items.Count);
    cart.ApplyDiscount(0.1m);
    Assert.Equal(18m, cart.Total);
}
```
:::

::: good
```csharp
[Fact]
public void ApplyDiscount_ReducesTotalByPercentage()
{
    // Arrange
    var cart = new Cart();
    cart.Add(new Item("Book", 20m));

    // Act
    cart.ApplyDiscount(0.1m);

    // Assert
    Assert.Equal(18m, cart.Total);
}
```
:::

- One **Act** per test. If you need two, you have two tests.
- Name the test after the behaviour: `Method_Scenario_ExpectedResult`.
