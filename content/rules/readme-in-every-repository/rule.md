---
title: Do you have a README in every repository?
uri: readme-in-every-repository
categories:
  - code-quality
created: '2026-12-16'
updated: '2026-12-16'
---

A new developer should be able to clone the repository and get it running using only the README. If they have to ask someone, the README is missing something.

<!--endintro-->

## What to include

1. **What it is**: one paragraph on what the project does and who uses it.
2. **Getting started**: prerequisites and the exact commands to build, run and test.
3. **Configuration**: required settings and where secrets come from.
4. **How to contribute**: branching, PR rules, where the work items live.

::: good
````markdown
# Invoice Service

Creates and sends customer invoices. Used by the billing portal.

## Getting started
```
dotnet restore
dotnet run --project src/Invoices.Api
```
Requires .NET 10 and Docker (for the local database).
````
:::

::: tip
Try it yourself: clone into a fresh folder and follow your own README word for word.
:::
