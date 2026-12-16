---
title: "Add OpenAPI documentation and keep it accurate"
uri: add-openapi-documentation-and-keep-it-accurate
categories:
  - web-apis
related:
  - annotate-every-endpoint-with-openapi-metadata
created: '2026-04-29'
updated: '2026-12-16'
tags:
  - dotnet
  - webapi
  - architecture
  - rest
---

Annotate endpoints with response types so Swagger/Scalar generates useful documentation. Inaccurate docs are worse than no docs — consumers will build against them.

<!--endintro-->

```csharp
[HttpPost]
[ProducesResponseType<RuleResponse>(StatusCodes.Status201Created)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
public async Task<IActionResult> CreateRule(CreateRuleCommand command, CancellationToken ct)
{
    // ...
}
```

Use [Scalar](https://scalar.com) as the UI instead of the default Swagger UI — it is faster and more polished.
