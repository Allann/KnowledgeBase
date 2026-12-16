---
title: "Put validators in the SDK, not the API"
uri: put-validators-in-the-sdk-not-the-api
categories:
  - sdk-projects
related:
  - validate-input-at-the-boundary-with-fluentvalidation
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - sdk
  - dto
  - contracts
  - http-client
---

FluentValidation validators belong in the SDK alongside the request types they validate. This allows any consumer — including background services and tests — to validate requests before sending them, without depending on the API project.

<!--endintro-->

```csharp
public class CreateRuleValidator : AbstractValidator<CreateRuleRequest>
{
    public CreateRuleValidator()
    {
        RuleFor(x => x.Uri)
            .NotEmpty()
            .MaximumLength(50)
            .WithMessage("URI must be 50 characters or less");

        RuleFor(x => x.Title)
            .NotEmpty()
            .MaximumLength(200);
    }
}

public class ReadAllRulesValidator : AbstractValidator<ReadAllRulesRequest>
{
    public ReadAllRulesValidator()
    {
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 100);
    }
}
```

Register all validators with a single call in the DI extension using assembly scanning:

```csharp
services.AddValidatorsFromAssemblyContaining<CreateRuleRequest>();
```
