---
title: "Define a typed service interface for each feature area"
uri: define-a-typed-service-interface-for-each-feature-area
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

Each feature area gets an interface. Consumers depend on the interface — not the HTTP client implementation — which makes testing and alternative implementations straightforward.

<!--endintro-->

```csharp
public interface IUnitsApiService
{
    Task<ApiResult<UnitResponse>> CreateAsync(CreateUnitRequest request, CancellationToken ct = default);
    Task<ApiResult<UnitResponse>> GetByIdAsync(Guid unitId, CancellationToken ct = default);
    Task<ApiResult<UnitListResponse>> GetAllAsync(ReadAllUnitsRequest request, CancellationToken ct = default);
    Task<ApiResult<UnitResponse>> UpdateAsync(UpdateUnitRequest request, CancellationToken ct = default);
    Task<ApiResult<bool>> DeleteAsync(Guid unitId, CancellationToken ct = default);
}
```

Implement using a named `HttpClient` with consistent error handling:

```csharp
public class UnitsApiService(HttpClient httpClient) : IUnitsApiService
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true
    };

    public async Task<ApiResult<UnitResponse>> GetByIdAsync(Guid unitId, CancellationToken ct = default)
    {
        try
        {
            var response = await httpClient.GetFromJsonAsync<ApiResult<UnitResponse>>(
                $"units/{unitId}", JsonOptions, ct);
            return response ?? ApiResult<UnitResponse>.Failure("Empty response");
        }
        catch (Exception ex)
        {
            return ApiResult<UnitResponse>.Failure(ex.Message);
        }
    }
}
```
