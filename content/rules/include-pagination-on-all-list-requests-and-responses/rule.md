---
title: "Include pagination on all list requests and responses"
uri: include-pagination-on-all-list-requests-and-responses
categories:
  - sdk-projects
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - sdk
  - dto
  - contracts
  - http-client
---

Every endpoint that returns a collection should support pagination. Define the same shape consistently across all list types.

<!--endintro-->

**Request:**
```csharp
public record ReadAllUnitsRequest
{
    [Range(1, int.MaxValue)]
    public int Page { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 25;

    // Optional filters
    public bool? Active { get; init; }
    public string? CompanyCode { get; init; }
}
```

**Response:**
```csharp
public record UnitListResponse
{
    public required IReadOnlyList<UnitResponse> Items { get; init; }
    public required int TotalCount { get; init; }
    public required int PageNumber { get; init; }
    public required int PageSize { get; init; }
    public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
    public bool HasNextPage => PageNumber * PageSize < TotalCount;
    public bool HasPreviousPage => PageNumber > 1;
}
```

`TotalPages`, `HasNextPage`, and `HasPreviousPage` are computed — never stored — so they stay consistent with `TotalCount`.
