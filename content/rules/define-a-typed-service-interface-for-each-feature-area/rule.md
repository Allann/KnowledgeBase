---
title: "Define a typed service interface for each feature area"
uri: define-a-typed-service-interface-for-each-feature-area
categories:
  - sdk-projects
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - sdk
  - dto
  - contracts
  - http-client
---

Each feature area gets an interface. Consumers depend on the interface — not the HTTP client implementation — which makes testing and alternative implementations straightforward.

<!--endintro-->

```csharp
public interface IRulesApiService
{
    Task<ApiResult<RuleResponse>> CreateAsync(CreateRuleRequest request, CancellationToken ct = default);
    Task<ApiResult<RuleResponse>> GetByIdAsync(Guid ruleId, CancellationToken ct = default);
    Task<ApiResult<RuleListResponse>> GetAllAsync(ReadAllRulesRequest request, CancellationToken ct = default);
    Task<ApiResult<RuleResponse>> UpdateAsync(UpdateRuleRequest request, CancellationToken ct = default);
    Task<ApiResult<bool>> DeleteAsync(Guid ruleId, CancellationToken ct = default);
}
```

Implement using a named `HttpClient` with consistent error handling:

```csharp
public class RulesApiService(HttpClient httpClient) : IRulesApiService
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true
    };

    public async Task<ApiResult<RuleResponse>> GetByIdAsync(Guid ruleId, CancellationToken ct = default)
    {
        try
        {
            var response = await httpClient.GetFromJsonAsync<ApiResult<RuleResponse>>(
                $"rules/{ruleId}", JsonOptions, ct);
            return response ?? ApiResult<RuleResponse>.Failure("Empty response");
        }
        catch (Exception ex)
        {
            return ApiResult<RuleResponse>.Failure(ex.Message);
        }
    }
}
```
