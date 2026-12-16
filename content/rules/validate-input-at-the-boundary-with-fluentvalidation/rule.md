---
title: "Validate input at the boundary with FluentValidation"
uri: validate-input-at-the-boundary-with-fluentvalidation
categories:
  - web-apis
related:
  - put-validators-in-the-sdk-not-the-api
created: '2026-04-29'
updated: '2026-04-29'
tags:
  - dotnet
  - webapi
  - architecture
  - rest
---

Keep validation logic out of controllers and handlers. Define validators as separate classes so they are testable in isolation and reusable across endpoints.

<!--endintro-->

```csharp
public class CreateOrderCommandValidator : AbstractValidator<CreateOrderCommand>
{
    public CreateOrderCommandValidator()
    {
        RuleFor(x => x.CustomerId).NotEmpty();
        RuleFor(x => x.Items).NotEmpty().WithMessage("An order must have at least one item");
        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(i => i.Quantity).GreaterThan(0);
            item.RuleFor(i => i.ProductId).NotEmpty();
        });
    }
}
```

Register with MediatR pipeline or as an action filter — never call `.Validate()` manually inside a handler.
