---
title: "Provide separate DI registration methods for user and background contexts"
uri: provide-separate-di-registration-methods-for-user-and-background-contexts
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

Consumers in different contexts need different authentication handlers. Expose a dedicated registration method for each context rather than a flag parameter.

<!--endintro-->

```csharp
public static class ServiceCollectionExtensions
{
    // For user-facing services — propagates the user's token
    public static IServiceCollection AddKnowledgeBaseSdk(
        this IServiceCollection services,
        string baseUrl,
        IConfiguration configuration)
    {
        services.AddHttpClient<IRulesApiService, RulesApiService>(client =>
            client.BaseAddress = new Uri(baseUrl))
            .AddHttpMessageHandler<UserTokenHandler>();

        services.AddValidatorsFromAssemblyContaining<CreateRuleRequest>(
            ServiceLifetime.Scoped, filter: null, includeInternalTypes: true);

        return services;
    }

    // For background services — uses client credentials, no user context
    public static IServiceCollection AddKnowledgeBaseSdkForBackgroundService(
        this IServiceCollection services,
        string baseUrl,
        string serviceName)
    {
        services.AddHttpClient<IRulesApiService, RulesApiService>(client =>
            client.BaseAddress = new Uri(baseUrl))
            .AddHttpMessageHandler(sp =>
                new BackgroundServiceAuthenticationHandler(sp, serviceName));

        return services;
    }
}
```
