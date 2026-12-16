---
title: "Serialise complex state to JSON columns rather than owned types"
uri: serialise-complex-state-to-json-columns-rather-than-owned-types
categories:
  - ef-core
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - ef-core
  - infrastructure
  - entity-framework
---

When an entity needs to store a configurable payload (e.g., job configuration, sync results), serialise it as a JSON string column rather than introducing owned entity complexity. Deserialise in the entity when reading.

<!--endintro-->

```csharp
public class SyncJob
{
    public string ConfigurationJson { get; private set; } = "{}";
    public string? ResultsJson { get; private set; }

    public static SyncJob Create(StartSyncJobRequest request) =>
        new()
        {
            SyncJobId = Guid.CreateVersion7(),
            ConfigurationJson = JsonSerializer.Serialize(request),
        };

    public SyncProgress ToSyncProgress()
    {
        var config = JsonSerializer.Deserialize<StartSyncJobRequest>(ConfigurationJson);
        // ...
    }
}
```

This avoids the extra tables and join complexity of owned entity mapping for data that is only ever read as a whole.
