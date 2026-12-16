---
title: "Use GUID v7 primary keys with ValueGeneratedNever"
uri: use-guid-v7-primary-keys-with-valuegeneratednever
categories:
  - ef-core
related:
  - give-entities-factory-methods-and-behaviour-not-just-properties
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - ef-core
  - infrastructure
  - entity-framework
---

Generate primary keys in application code using `Guid.CreateVersion7()`. This produces time-ordered GUIDs that index efficiently, and it keeps entity creation logic in C# rather than split across the database.

<!--endintro-->

Declare `ValueGeneratedNever` in the configuration so EF does not attempt to read a database-generated value after insert:

```csharp
builder.Property(e => e.UnitId)
    .IsRequired()
    .ValueGeneratedNever();
```

```csharp
// In the entity factory method
public static Unit Create(string truckNumber, ...)
{
    return new Unit
    {
        UnitId = Guid.CreateVersion7(),
        TruckNumber = truckNumber,
        // ...
    };
}
```
