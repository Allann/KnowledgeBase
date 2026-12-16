---
title: "Give entities factory methods and behaviour — not just properties"
uri: give-entities-factory-methods-and-behaviour-not-just-properties
categories:
  - ef-core
related:
  - use-guid-v7-primary-keys-with-valuegeneratednever
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - ef-core
  - infrastructure
  - entity-framework
---

Entities should own their creation logic and state transitions. Static `Create` methods enforce required fields; domain methods enforce business rules. This prevents callers from constructing entities in invalid states.

<!--endintro-->

::: bad Caller assembles the entity and must know all required fields
```csharp
var rule = new Rule();
rule.RuleId = Guid.NewGuid();
rule.Uri = request.Uri;
rule.Title = request.Title;
rule.Active = true;
```
:::

::: good Entity owns its creation contract
```csharp
var rule = Rule.Create(request.Uri, request.Title, request.CategoryId);
```
:::

```csharp
public class Rule
{
    public static Rule Create(string uri, string title, Guid categoryId) =>
        new()
        {
            RuleId = Guid.CreateVersion7(),
            Uri = uri,
            Title = title,
            CategoryId = categoryId,
            Active = true,
            CreatedAt = DateTime.UtcNow
        };

    public void Update(UpdateRuleRequest request)
    {
        Title = request.Title;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SoftDelete()
    {
        IsDeleted = true;
        DeletedAt = DateTime.UtcNow;
        Active = false;
    }
}
```
