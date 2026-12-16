---
title: "Use global usings for common SDK dependencies"
uri: use-global-usings-for-common-sdk-dependencies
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

Avoid repeating the same `using` directives across every DTO and validator file. Declare them once in a `GlobalUsings.cs` file at the SDK project root.

<!--endintro-->

```csharp
// GlobalUsings.cs
global using System.ComponentModel.DataAnnotations;
global using System.Text.Json.Serialization;
global using FluentValidation;
global using KnowledgeBase.Sdk.Common;
```

This keeps individual files focused on their type definition, not their import list.
