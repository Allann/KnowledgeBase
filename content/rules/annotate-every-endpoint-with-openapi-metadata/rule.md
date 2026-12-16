---
title: "Annotate every endpoint with OpenAPI metadata"
uri: annotate-every-endpoint-with-openapi-metadata
categories:
  - minimal-api-structure
related:
  - add-openapi-documentation-and-keep-it-accurate
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - webapi
  - minimal-api
  - architecture
---

Annotate every endpoint with `WithName`, `WithSummary`, and all `Produces` overloads — including error responses. Incomplete metadata produces misleading API docs; clients build against what they see.

<!--endintro-->

```csharp
group.MapPost("/", Create)
    .WithName("CreateUnit")
    .WithSummary("Create a new unit")
    .WithDescription("Creates a new physical unit record. Returns the created unit on success.")
    .Produces<ApiResult<UnitResponse>>(StatusCodes.Status201Created)
    .ProducesValidationProblem()
    .Produces(StatusCodes.Status400BadRequest);
```

`WithName` is the operation ID used by code-generation tools. Make it unique across the API.
