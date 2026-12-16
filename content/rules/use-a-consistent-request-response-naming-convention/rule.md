---
title: "Use a consistent request/response naming convention"
uri: use-a-consistent-request-response-naming-convention
categories:
  - sdk-projects
created: '2026-05-05'
updated: '2026-12-16'
tags:
  - dotnet
  - sdk
  - dto
  - contracts
  - http-client
---

Name every type after its operation and entity. This makes the SDK self-describing — a developer can guess the type name before looking it up.

<!--endintro-->

| Operation | Request type | Response type |
|-----------|-------------|---------------|
| Create | `Create<Entity>Request` | `<Entity>Response` |
| Read single | `Read<Entity>Request` | `<Entity>Response` |
| Read collection | `ReadAll<Entities>Request` | `<Entity>ListResponse` |
| Update | `Update<Entity>Request` | `<Entity>Response` |
| Delete | `Delete<Entity>Request` | `ApiResult<bool>` |

```csharp
// Predictable — consumer knows what to look for
var result = await _rules.CreateAsync(new CreateRuleRequest { ... });
var result = await _rules.GetAllAsync(new ReadAllRulesRequest { Page = 1, PageSize = 25 });
var result = await _rules.UpdateAsync(new UpdateRuleRequest { RuleId = id, ... });
```
