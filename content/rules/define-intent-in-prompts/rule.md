---
title: Do you always define your intent in prompts?
uri: define-intent-in-prompts
categories:
  - ai-development
  - prompt-engineering
authors:
  - Allan Nielsen
related:
  - the-fundamentals-of-prompt-engineering
created: '2026-12-16'
updated: '2026-12-16'
---

Defining your intent clearly in a prompt is crucial for helping the model understand your goal and provide an appropriate response. When the model has a clear understanding of what you're asking, it's more likely to deliver the information or assistance you're seeking.

<!--endintro-->

Here are some tips for defining your intent in prompts:

- Be explicit about what you want the model to do or the type of information you're seeking
- If your request has multiple components, break them down into separate parts within the prompt
- Ensure your intent is evident even to someone with minimal background knowledge

::: bad The prompt is unclear and doesn't define the intent
```text
Can you tell me something about climate change?
```
:::

::: good The prompt clearly defines the intent by asking for specific information
```csharp
What are the primary human activities contributing to climate change and their impacts on the environment?
```
:::

::: good the prompt clearly states the user's goal and asks for specific information to help achieve it, making it easier for the model to understand the desired outcome and provide relevant suggestions
```text
My goal is to reduce my household's energy consumption. Can you suggest five practical steps I can take to achieve this while still maintaining a comfortable living environment?
```
:::
By always defining your intent in your prompts, you can improve the quality of model's responses and increase the likelihood of receiving the information or assistance you need.
