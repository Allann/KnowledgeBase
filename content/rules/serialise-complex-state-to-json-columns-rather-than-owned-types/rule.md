---
title: "Serialise complex state to JSON columns rather than owned types"
uri: serialise-complex-state-to-json-columns-rather-than-owned-types
categories:
  - ef-core
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - ef-core
  - infrastructure
  - entity-framework
---

When an entity needs to store a configurable payload (e.g., import settings, import results), serialise it as a JSON string column rather than introducing owned entity complexity. Deserialise in the entity when reading.

<!--endintro-->

```csharp
public class ImportJob
{
    public string ConfigurationJson { get; private set; } = "{}";
    public string? ResultsJson { get; private set; }

    public static ImportJob Create(StartImportJobRequest request) =>
        new()
        {
            ImportJobId = Guid.CreateVersion7(),
            ConfigurationJson = JsonSerializer.Serialize(request),
        };

    public ImportProgress ToImportProgress()
    {
        var config = JsonSerializer.Deserialize<StartImportJobRequest>(ConfigurationJson);
        // ...
    }
}
```

This avoids the extra tables and join complexity of owned entity mapping for data that is only ever read as a whole.
