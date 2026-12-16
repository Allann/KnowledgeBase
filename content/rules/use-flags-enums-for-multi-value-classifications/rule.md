---
title: "Use Flags enums for multi-value classifications"
uri: use-flags-enums-for-multi-value-classifications
categories:
  - sdk-projects
related:
  - store-enums-as-integers-with-an-explicit-converter
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - sdk
  - dto
  - contracts
  - http-client
---

When an entity can belong to multiple categories simultaneously, use a `[Flags]` enum rather than multiple boolean columns or a junction table.

<!--endintro-->

```csharp
[Flags]
public enum TruckTypes
{
    None        = 0,
    Truck       = 1 << 0,
    Trailer     = 1 << 1,
    Plant       = 1 << 2,
    Garbage     = 1 << 3,
    Recycling   = 1 << 4,
    GreenWaste  = 1 << 5,
    RearLoader  = 1 << 6,
    FrontLoader = 1 << 7,
    SideLoader  = 1 << 8,

    // Convenience combinations
    GarbageTruck    = Truck | Garbage | RearLoader,
    RecyclingTruck  = Truck | Recycling | RearLoader,
}
```

```csharp
var type = TruckTypes.Truck | TruckTypes.Garbage | TruckTypes.RearLoader;
bool isGarbageTruck = type.HasFlag(TruckTypes.Garbage);
```

Store as `int` in the database (the flags value). Include convenience combinations for the most common multi-value cases so callers do not have to compose them manually.
