---
title: "Wrap all responses in a consistent envelope"
uri: wrap-all-responses-in-a-consistent-envelope
categories:
  - minimal-api-structure
related:
  - wrap-all-responses-in-apiresult
  - use-the-result-pattern-instead-of-throwing-exceptions-for-business-errors
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - webapi
  - minimal-api
  - architecture
---

Return a typed `ApiResult<T>` wrapper from every endpoint. This gives clients a single, predictable shape regardless of the underlying data — including validation errors and failure messages.

<!--endintro-->

```csharp
// Consistent success response
return Results.Ok(ApiResult<UnitResponse>.Success(unit.ToResponse()));

// Consistent validation failure
var validationResult = await validator.ValidateAsync(request, cancellationToken);
if (!validationResult.IsValid)
    return Results.BadRequest(ApiResult<UnitResponse>.ValidationFailure(validationResult));

// Consistent not-found
return Results.NotFound(ApiResult<UnitResponse>.Failure($"Unit {id} not found"));
```

The envelope type carries a `bool IsSuccess`, a `T? Data`, and an `IEnumerable<string> Errors` so clients never parse HTTP status codes alone.
