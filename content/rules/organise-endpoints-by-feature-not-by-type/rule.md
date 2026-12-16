---
title: "Organise endpoints by feature, not by type"
uri: organise-endpoints-by-feature-not-by-type
categories:
  - minimal-api-structure
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - webapi
  - minimal-api
  - architecture
---

Flat endpoint files become unmanageable quickly. Group related endpoints together under a feature folder. Each feature owns its endpoint class, keeping the code for a domain area in one place.

<!--endintro-->

```
Features/
  Units/
    UnitsEndpoints.cs
    UnitTabsEndpoints.cs
  Sync/
    SyncEndpoints.cs
  ReferenceData/
    ReferenceDataEndpoints.cs
  Search/
    SearchEndpoints.cs
  Reports/
    ReportsEndpoints.cs
Extensions/
  EndpointExtensions.cs
```

A single `EndpointExtensions.cs` at the root calls into each feature — this is the only file that knows all features exist.
