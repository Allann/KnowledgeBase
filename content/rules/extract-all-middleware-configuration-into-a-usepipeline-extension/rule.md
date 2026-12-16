---
title: "Extract all middleware configuration into a UsePipeline extension"
uri: extract-all-middleware-configuration-into-a-usepipeline-extension
categories:
  - dependency-injection
related:
  - extract-all-di-registration-into-a-single-extension-method
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - webapi
  - minimal-api
  - dependency-injection
  - middleware
---

The same principle that keeps `Program.cs` free of DI details applies to middleware. Define a `UsePipeline` extension on `WebApplication` that expresses the full pipeline in one place.

<!--endintro-->

```csharp
// Program.cs
var app = builder.Build();
app.UsePipeline();
app.Run();
```

```csharp
public static class PipelineExtensions
{
    public static WebApplication UsePipeline(this WebApplication app)
    {
        app.MapDefaultEndpoints();  // health checks

        app.UseHttpsRedirection()
           .UseAuthentication()
           .UseCors(app.Environment.IsDevelopment() ? "Development" : "Default")
           .UseAuthorization()
           .UseExceptionHandler()
           .UseStatusCodePages()
           .UseRequestTimeouts()
           .UseOutputCache();

        if (app.Environment.IsDevelopment())
        {
            app.MapOpenApi();
            app.MapScalarApiReference();
        }

        app.UseSerilogRequestLogging();
        app.MapApiEndpoints();

        return app;
    }
}
```

Middleware order matters. Authentication must precede authorisation; CORS must precede both. Exception handling must be early in the pipeline so it catches all downstream exceptions.
