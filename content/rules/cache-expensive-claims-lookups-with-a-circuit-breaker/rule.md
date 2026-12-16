---
title: "Cache expensive claims lookups — with a circuit breaker"
uri: cache-expensive-claims-lookups-with-a-circuit-breaker
categories:
  - dependency-injection
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - webapi
  - minimal-api
  - dependency-injection
  - middleware
---

`IClaimsTransformation` runs on every authenticated request. If it calls an external API, apply a memory cache and a circuit breaker to avoid hammering a slow dependency and to degrade gracefully when it is unavailable.

<!--endintro-->

```csharp
public class AppClaimsTransformer(IUserApiService userApi, IMemoryCache cache) : IClaimsTransformation
{
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(5);
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(3);

    public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
    {
        var userId = principal.FindFirstValue(ClaimTypes.Email);
        if (userId is null) return principal;

        var cacheKey = $"Claims_{userId}";
        if (!cache.TryGetValue(cacheKey, out IEnumerable<Claim>? claims))
        {
            using var cts = new CancellationTokenSource(Timeout);
            try
            {
                claims = await userApi.GetClaimsAsync(userId, cts.Token);
                cache.Set(cacheKey, claims, CacheDuration);
            }
            catch
            {
                // Degrade gracefully — don't block authentication if the claims API is down
                return principal;
            }
        }

        var identity = new ClaimsIdentity(claims);
        principal.AddIdentity(identity);
        return principal;
    }
}
```

Register in the DI extension:

```csharp
builder.Services.AddMemoryCache();
builder.Services.AddScoped<IClaimsTransformation, AppClaimsTransformer>();
```
