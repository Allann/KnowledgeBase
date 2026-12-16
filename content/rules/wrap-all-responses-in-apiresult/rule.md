---
title: "Wrap all responses in ApiResult<T>"
uri: wrap-all-responses-in-apiresult
categories:
  - sdk-projects
related:
  - wrap-all-responses-in-a-consistent-envelope
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - sdk
  - dto
  - contracts
  - http-client
---

Every service method returns `ApiResult<T>`. Consumers always check `IsSuccess` before accessing `Data` — the pattern is uniform regardless of endpoint, and failure information is always in the same place.

<!--endintro-->

```csharp
public class ApiResult<T>
{
    public bool IsSuccess { get; init; }
    public T? Data { get; init; }
    public string? ErrorMessage { get; init; }
    public IReadOnlyList<string> ValidationErrors { get; init; } = [];

    public static ApiResult<T> Success(T data) =>
        new() { IsSuccess = true, Data = data };

    public static ApiResult<T> Failure(string message) =>
        new() { IsSuccess = false, ErrorMessage = message };

    public static ApiResult<T> ValidationFailure(ValidationResult result) =>
        new()
        {
            IsSuccess = false,
            ValidationErrors = result.Errors.Select(e => e.ErrorMessage).ToList()
        };
}
```

Consumer usage:

```csharp
var result = await _rules.GetByIdAsync(ruleId, cancellationToken);

if (!result.IsSuccess)
{
    _logger.LogWarning("Failed to retrieve rule {RuleId}: {Error}", ruleId, result.ErrorMessage);
    return;
}

ProcessRule(result.Data!);
```
