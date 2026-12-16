---
title: "What the SDK project is for"
uri: what-the-sdk-project-is-for
categories:
  - sdk-projects
created: '2026-05-05'
updated: '2026-05-05'
tags:
  - dotnet
  - sdk
  - dto
  - contracts
  - http-client
---

The SDK project is the public contract of your API. It contains everything a consumer needs to call your API and nothing more:

- Request and response DTOs
- Validators for request types
- Typed HTTP client service interfaces and implementations
- DI registration extension methods
- Shared enumerations

<!--endintro-->

The SDK has **no business logic** and **no infrastructure dependencies**. It does not reference EF Core, database contexts, or application services. Consumers reference only the SDK — not the API project directly.
