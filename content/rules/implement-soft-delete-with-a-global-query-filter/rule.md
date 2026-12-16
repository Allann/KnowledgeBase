---
title: "Implement soft delete with a global query filter"
uri: implement-soft-delete-with-a-global-query-filter
categories:
  - ef-core
related:
  - define-indexes-explicitly-in-configuration
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - ef-core
  - infrastructure
  - entity-framework
---

Use a boolean `IsDeleted` column and a global query filter rather than physically deleting rows. The filter is applied to every query automatically — callers do not need to remember to exclude deleted records.

<!--endintro-->

```csharp
// Configuration
builder.Property(e => e.IsDeleted).HasDefaultValue(false);
builder.HasQueryFilter(e => !e.IsDeleted);
```

For entities that are only accessed through a navigation property, filter via the parent:

```csharp
// UnitRegistrationConfiguration — filter via parent Unit
builder.HasQueryFilter(e => !e.Unit.IsDeleted);
```

Apply a filtered unique index so duplicate names are enforced only among non-deleted rows:

```csharp
builder.HasIndex(e => e.Name)
    .IsUnique()
    .HasFilter("IsDeleted = 0");
```
