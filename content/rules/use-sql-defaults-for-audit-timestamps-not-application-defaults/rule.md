---
title: "Use SQL defaults for audit timestamps — not application defaults"
uri: use-sql-defaults-for-audit-timestamps-not-application-defaults
categories:
  - ef-core
related:
  - add-audit-fields-to-every-entity-enforced-by-an-interceptor
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - ef-core
  - infrastructure
  - entity-framework
---

Set `CreatedAt` to `GETUTCDATE()` as a SQL default. This means rows inserted directly via SQL tooling or migrations still get a sensible timestamp.

<!--endintro-->

```csharp
builder.Property(e => e.CreatedAt)
    .HasDefaultValueSql("GETUTCDATE()");

builder.Property(e => e.CreatedBy)
    .HasDefaultValue("System");

builder.Property(e => e.Active)
    .HasDefaultValue(true);

builder.Property(e => e.IsDeleted)
    .HasDefaultValue(false);
```
