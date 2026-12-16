---
title: "Give entities factory methods and behaviour — not just properties"
uri: give-entities-factory-methods-and-behaviour-not-just-properties
categories:
  - ef-core
related:
  - use-guid-v7-primary-keys-with-valuegeneratednever
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - ef-core
  - infrastructure
  - entity-framework
---

Entities should own their creation logic and state transitions. Static `Create` methods enforce required fields; domain methods enforce business rules. This prevents callers from constructing entities in invalid states.

<!--endintro-->

::: bad Caller assembles the entity and must know all required fields
```csharp
var unit = new Unit();
unit.UnitId = Guid.NewGuid();
unit.TruckNumber = request.TruckNumber;
unit.Active = true;
```
:::

::: good Entity owns its creation contract
```csharp
var unit = Unit.Create(request.TruckNumber, request.CompanyCode, request.DepotId);
```
:::

```csharp
public class Unit
{
    public static Unit Create(string truckNumber, string companyCode, Guid depotId) =>
        new()
        {
            UnitId = Guid.CreateVersion7(),
            TruckNumber = truckNumber,
            CompanyCode = companyCode,
            DepotId = depotId,
            Active = true,
            CreatedAt = DateTime.UtcNow
        };

    public void Update(UpdateUnitRequest request)
    {
        TruckNumber = request.TruckNumber;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SoftDelete()
    {
        IsDeleted = true;
        DeletedAt = DateTime.UtcNow;
        Active = false;
    }
}
```
