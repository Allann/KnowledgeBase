---
title: "Use Flags enums for multi-value classifications"
uri: use-flags-enums-for-multi-value-classifications
categories:
  - sdk-projects
related:
  - store-enums-as-integers-with-an-explicit-converter
created: '2026-05-05'
updated: '2026-12-16'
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
public enum RuleAudience
{
    None       = 0,
    Backend    = 1 << 0,
    Frontend   = 1 << 1,
    Database   = 1 << 2,
    DevOps     = 1 << 3,
    Security   = 1 << 4,
    Testing    = 1 << 5,
    Design     = 1 << 6,
    Leads      = 1 << 7,
    NewStarter = 1 << 8,

    // Convenience combinations
    FullStack  = Backend | Frontend | Database,
    Platform   = DevOps | Security,
}
```

```csharp
var audience = RuleAudience.Backend | RuleAudience.Database | RuleAudience.Security;
bool isForBackendDevelopers = audience.HasFlag(RuleAudience.Backend);
```

Store as `int` in the database (the flags value). Include convenience combinations for the most common multi-value cases so callers do not have to compose them manually.
