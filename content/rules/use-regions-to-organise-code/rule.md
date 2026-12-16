---
title: Do you use regions to organise code?
uri: use-regions-to-organise-code
categories:
  - code-quality
related:
  - descriptive-names
created: '2026-12-16'
updated: '2026-12-16'
archived: Regions hide complexity instead of fixing it. If a class needs regions to be readable, split it into smaller classes.
---

Group the members of a class into `#region` blocks so it is easier to navigate.

<!--endintro-->

```csharp
#region Properties
// ...
#endregion
```

This rule is kept for reference only.
