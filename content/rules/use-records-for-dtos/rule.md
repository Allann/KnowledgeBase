---
title: "Use records for DTOs"
uri: use-records-for-dtos
categories:
  - sdk-projects
related:
  - do-not-expose-your-domain-model-directly-use-dtos
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - sdk
  - dto
  - contracts
  - http-client
---

Declare request and response types as `record` rather than `class`. Records are immutable by default, provide structural equality, and make the intent clear — these are data transfer types, not objects with behaviour.

<!--endintro-->

```csharp
// Response records — init-only, immutable
public record UnitResponse
{
    public required Guid UnitId { get; init; }
    public required string TruckNumber { get; init; }
    public required string CompanyCode { get; init; }
    public bool Active { get; init; }
}

// Request records — validate at the boundary before use
public record CreateUnitRequest
{
    public required string TruckNumber { get; init; }
    public required string CompanyCode { get; init; }
    public Guid? DepotId { get; init; }
}
```

Use `required` on properties that must be set by the caller. This produces a compile-time error if a consumer omits a mandatory field.
