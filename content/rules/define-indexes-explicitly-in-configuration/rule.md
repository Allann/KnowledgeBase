---
title: "Define indexes explicitly in configuration"
uri: define-indexes-explicitly-in-configuration
categories:
  - ef-core
related:
  - implement-soft-delete-with-a-global-query-filter
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - ef-core
  - infrastructure
  - entity-framework
---

Do not rely on EF conventions for index creation. Declare every index in the configuration class with a meaningful database name so migrations and the schema are self-documenting.

<!--endintro-->

```csharp
// Single-column index
builder.HasIndex(e => e.Uri)
    .IsUnique()
    .HasDatabaseName("IX_Rules_Uri");

// Composite index for common query patterns
builder.HasIndex(e => new { e.Active, e.Audience, e.CategoryId })
    .HasDatabaseName("IX_Rules_Active_Audience_CategoryId");

// Filtered index for soft-deleted tables
builder.HasIndex(e => e.Name)
    .IsUnique()
    .HasFilter("IsDeleted = 0")
    .HasDatabaseName("UQ_Categories_Name_Active");
```

Add indexes for every column that appears in a `WHERE` clause in production queries — foreign keys, status columns, and business identifiers in particular.
