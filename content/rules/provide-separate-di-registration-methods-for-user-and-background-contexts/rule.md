---
title: "Provide separate DI registration methods for user and background contexts"
uri: provide-separate-di-registration-methods-for-user-and-background-contexts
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

Consumers in different contexts need different authentication handlers. Expose a dedicated registration method for each context rather than a flag parameter.

<!--endintro-->

```csharp
public static class ServiceCollectionExtensions
{
    // For user-facing services — propagates the user's token
    public static IServiceCollection AddUnitsSdk(
        this IServiceCollection services,
        string baseUrl,
        IConfiguration configuration)
    {
        services.AddHttpClient<IUnitsApiService, UnitsApiService>(client =>
            client.BaseAddress = new Uri(baseUrl))
            .AddHttpMessageHandler<PluginAuthenticationHandler>();

        services.AddValidatorsFromAssemblyContaining<CreateUnitRequest>(
            ServiceLifetime.Scoped, filter: null, includeInternalTypes: true);

        return services;
    }

    // For background services — uses client credentials, no user context
    public static IServiceCollection AddUnitsSdkForBackgroundService(
        this IServiceCollection services,
        string baseUrl,
        string serviceName)
    {
        services.AddHttpClient<IUnitsApiService, UnitsApiService>(client =>
            client.BaseAddress = new Uri(baseUrl))
            .AddHttpMessageHandler(sp =>
                new BackgroundServiceAuthenticationHandler(sp, serviceName));

        return services;
    }
}
```
