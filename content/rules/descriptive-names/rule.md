---
title: Do you use descriptive names?
uri: descriptive-names
categories:
  - code-quality
related:
  - use-regions-to-organise-code
created: '2026-12-16'
updated: '2026-12-16'
---

Code is read far more often than it is written. A name should tell the reader what something is or does without making them read the implementation.

<!--endintro-->

::: bad
```csharp
var d = GetData(true);
foreach (var x in d)
{
    if (x.F) Proc(x);
}
```
:::

::: good
```csharp
var overdueInvoices = GetInvoices(includeArchived: true);
foreach (var invoice in overdueInvoices)
{
    if (invoice.IsOverdue) SendReminder(invoice);
}
```
:::

## Guidelines

| Kind | Style | Example |
|------|-------|---------|
| Booleans | Read as a question | `isOverdue`, `hasAccess` |
| Methods | Verb + noun | `SendReminder`, `CalculateTotal` |
| Collections | Plural | `invoices`, `customerIds` |

- Avoid abbreviations unless everyone knows them (`id`, `url` are fine; `custRecMgr` is not).
- Longer scopes deserve longer names. A loop index can be `i`; a class field cannot.
