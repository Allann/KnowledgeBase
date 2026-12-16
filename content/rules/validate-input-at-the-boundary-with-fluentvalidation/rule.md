---
title: "Validate input at the boundary with FluentValidation"
uri: validate-input-at-the-boundary-with-fluentvalidation
categories:
  - web-apis
related:
  - put-validators-in-the-sdk-not-the-api
created: '2026-04-29'
updated: '2026-12-16'
tags:
  - dotnet
  - webapi
  - architecture
  - rest
---

Keep validation logic out of controllers and handlers. Define validators as separate classes so they are testable in isolation and reusable across endpoints.

<!--endintro-->

```csharp
public class CreateRuleCommandValidator : AbstractValidator<CreateRuleCommand>
{
    public CreateRuleCommandValidator()
    {
        RuleFor(x => x.Title).NotEmpty();
        RuleFor(x => x.Categories).NotEmpty().WithMessage("A rule must belong to at least one category");
        RuleForEach(x => x.Categories).ChildRules(category =>
        {
            category.RuleFor(c => c.Slug).NotEmpty();
            category.RuleFor(c => c.Slug).Matches("^[a-z0-9-]+$");
        });
    }
}
```

Register with MediatR pipeline or as an action filter — never call `.Validate()` manually inside a handler.
