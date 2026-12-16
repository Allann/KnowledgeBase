---
title: "One IEntityTypeConfiguration<T> file per entity"
uri: one-ientitytypeconfiguration-file-per-entity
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

Keep fluent configuration out of `OnModelCreating`. Define a dedicated `IEntityTypeConfiguration<T>` class for every entity and let EF discover them automatically. This keeps each entity's mapping self-contained and avoids a bloated `OnModelCreating` method.

<!--endintro-->

::: bad OnModelCreating becomes a maintenance burden
```csharp
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    modelBuilder.Entity<Unit>(builder =>
    {
        builder.ToTable("Units");
        builder.HasKey(e => e.UnitId);
        // ... 100+ lines
    });

    modelBuilder.Entity<UnitRegistration>(builder =>
    {
        // ... more lines
    });
}
```
:::

::: good One class per entity, auto-discovered
```csharp
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    modelBuilder.HasDefaultSchema("Unit");
    modelBuilder.ApplyConfigurationsFromAssembly(typeof(UnitsManagementDbContext).Assembly);
}
```
:::

```csharp
public class UnitConfiguration : IEntityTypeConfiguration<Unit>
{
    public void Configure(EntityTypeBuilder<Unit> builder)
    {
        builder.ToTable("Units");
        builder.HasKey(e => e.UnitId);
        // all mapping for Unit in one place
    }
}
```

`ApplyConfigurationsFromAssembly` scans the assembly and wires up every `IEntityTypeConfiguration<T>` it finds — no registration needed when you add a new entity configuration.
