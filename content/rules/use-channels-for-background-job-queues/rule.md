---
title: "Use Channels for background job queues"
uri: use-channels-for-background-job-queues
categories:
  - dependency-injection
related:
  - choose-service-lifetime-deliberately
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - webapi
  - minimal-api
  - dependency-injection
  - middleware
---

`System.Threading.Channels` is the right primitive for decoupling a request-handling endpoint from a long-running background job. The endpoint writes a job ID to the channel; a `BackgroundService` reads from it.

<!--endintro-->

Register the channel service as a singleton — it must outlive individual requests — but also expose it as a scoped interface for endpoints:

```csharp
// One singleton instance manages the queue
services.AddSingleton<JobQueueService>();

// Scoped alias allows injection into endpoint handlers
services.AddScoped<IJobQueueService>(sp => sp.GetRequiredService<JobQueueService>());

services.AddHostedService<JobBackgroundService>();
```

```csharp
public class JobQueueService : IJobQueueService
{
    private readonly Channel<Guid> _channel =
        Channel.CreateUnbounded<Guid>(new UnboundedChannelOptions
        {
            SingleReader = true,
            SingleWriter = false
        });

    public ValueTask EnqueueAsync(Guid jobId) =>
        _channel.Writer.WriteAsync(jobId);

    internal ChannelReader<Guid> Reader => _channel.Reader;
}
```

```csharp
public class JobBackgroundService(JobQueueService queue, IServiceScopeFactory scopeFactory)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var jobId in queue.Reader.ReadAllAsync(stoppingToken))
        {
            using var scope = scopeFactory.CreateScope();
            var processor = scope.ServiceProvider.GetRequiredService<IJobProcessor>();
            await processor.ProcessAsync(jobId, stoppingToken);
        }
    }
}
```
