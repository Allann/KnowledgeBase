---
title: Do you know how to write a rule?
uri: how-to-write-a-rule
categories:
  - writing-rules
related:
  - meaningful-commit-messages
created: '2026-12-16'
updated: '2026-12-16'
---

A good rule is a short, practical answer to a question a developer actually asks. Lead with the advice, show a ❌ bad and ✅ good example, and keep the opening paragraph short, because it is the summary people see in the category list.

<!--endintro-->

## Where rules live

Every rule is a folder in `content/rules`, and the folder name is the rule's URI:

```text
content/
  categories/
    software-development/        a group (heading on the home page)
      index.md                   group title and order
      git.md                     a category in that group
  rules/
    how-to-write-a-rule/
      rule.md                    this page
      screenshot.png             images used by this rule
```

You can edit rules in the app (**Edit** button, or **+ New rule**) or in any text editor. The app picks up changes on disk straight away.

## Frontmatter

```yaml
---
title: Do you write meaningful commit messages?
uri: meaningful-commit-messages        # must match the folder name
categories: [git]                       # one or more category slugs
authors: [Alex Smith]
related: [small-pull-requests]          # URIs of other rules
archived: Replaced by ...               # only for retired rules
---
```

## Writing style

- Phrase the title as a question: *"Do you …?"*
- Put the summary first, then `<!--endintro-->`, then the detail.
- Explain **why**, not just what.
- Prefer one concrete example over three paragraphs of theory.

## Examples and callouts

Wrap examples in `::: bad` and `::: good` blocks. Text after the keyword becomes the caption:

````markdown
::: bad Vague
```text
fixed stuff
```
:::
````

This renders as:

::: bad Vague
```text
fixed stuff
```
:::

::: good Says what changed and why
```text
Fix rounding error in invoice totals
```
:::

There are also callouts: `::: info`, `::: tip`, `::: warning` and `::: note`.

::: tip Images
Paste a screenshot straight into the editor. It is saved next to `rule.md`. Start the alt text with **Figure:** to get a caption, e.g. `![Figure: The settings page](settings.png)`.
:::

## Linking rules

Link to another rule with its URI, e.g. `[commit messages](/meaningful-commit-messages)` becomes [commit messages](/meaningful-commit-messages). Add the most useful links to **Related rules** too.
