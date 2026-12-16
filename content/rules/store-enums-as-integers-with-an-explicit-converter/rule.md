---
title: "Store enums as integers with an explicit converter"
uri: store-enums-as-integers-with-an-explicit-converter
categories:
  - ef-core
related:
  - use-flags-enums-for-multi-value-classifications
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - ef-core
  - infrastructure
  - entity-framework
---

Store enum values as integers for storage efficiency and index performance. Declare the conversion explicitly in configuration — do not rely on EF inferring it.

<!--endintro-->

```csharp
builder.Property(e => e.Status)
    .HasConversion<int>();

builder.Property(e => e.RequestType)
    .HasConversion<int>();
```

Keep the enum definition in the SDK project so both the API and any consumers share the same type.
