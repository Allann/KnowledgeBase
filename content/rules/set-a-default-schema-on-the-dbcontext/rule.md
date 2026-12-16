---
title: "Set a default schema on the DbContext"
uri: set-a-default-schema-on-the-dbcontext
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

Apply a schema once at the context level rather than repeating it on every `ToTable` call. All tables without an explicit schema inherit the default.

<!--endintro-->

```csharp
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    modelBuilder.HasDefaultSchema("Unit");
    modelBuilder.ApplyConfigurationsFromAssembly(typeof(UnitsManagementDbContext).Assembly);
}
```
