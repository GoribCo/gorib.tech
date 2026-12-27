---
title: "Buy, Host or Train: Choose a Model Strategy"
description: "Call an API, run an open model yourself, or train one? The calculation that is usually forgotten, the reasons that really count, and how to stay able to change your mind."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, architecture, costs, strategy]
draft: true
---

"We pay 9,000 a month for the API. A graphics card costs 2 an hour, so 1,460 a month. Why don't we run the model ourselves?" The calculation is quickly made, and it is wrong. The card is idle at night, a second one is needed in case the first fails, and somebody has to look after it, at weekends too.

But the opposite is not always right either. There are good reasons for a model of your own. They are only rarely the ones that are named first.

## Three ways, and steps in between

| Way | You get | You are responsible for |
|---|---|---|
| **Buy**: API of a provider | The strongest models, at once | Prompt, data, quality |
| **Buy in your cloud**: the same models through your cloud provider | As above, with contract and location of your cloud | As above |
| **Rent an open model**: a provider runs it for you | Choice of models, price per token | As above, and choosing the model |
| **Host**: open model on your own hardware | Control over data, version and speed | Everything: hardware, operation, updates, safety |
| **Adapt**: fine-tuning ([LoRA](/en/ai/adapt-a-model/)) | A small model for a narrow task | Data, training, repeating |
| **Train from zero** | A completely own model | A research team and very much money |

The last row is right for very few: laboratories, or special fields in which no model exists. If you are asking whether it is right for you, it isn't.

And the third is the one often forgotten. Many who say "We want an open model" want the **model**, and not the graphics cards.

## The calculation

A provider sells by the token. Your own hardware costs by the **hour**, whether somebody uses it or not. So everything depends on one number: **how busy is it?**

An example with invented but plausible numbers. A server with a suitable card costs 3 per hour, and manages 2,000 output tokens per second under full load:

| Average load | Tokens per month | Hardware, two servers | Per million tokens |
|---|---|---|---|
| 100 % | 10.5 billion | 4,380 | 0.42 |
| 30 % | 3.2 billion | 4,380 | 1.39 |
| 5 % | 0.5 billion | 4,380 | 8.33 |

(2 servers × 730 hours × 3 = 4,380. With one server, there would be nothing left if it fails.)

The same hardware, a factor of 20. An office application is used 9 hours on 5 days, which is already only 27 % of the week, and within these hours it fluctuates. Now also add:

```text
People:   half a position for operation and on-call          4,000 – 8,000 per month
Changing: a new model, twice a year, testing                 a few weeks per year
Reserve:  peaks, failure                                     included above, or not?
```

Usually, **the people** are the largest item. Below a certain amount, hosting yourself is therefore almost never cheaper. And one more thing: prices per token have fallen strongly for years. A calculation that only pays off after two years is a bet against that.

> [!TIP]
> Before you compare, halve the bill. A stable beginning for caching, batches at half the price and a smaller model for easy cases often save more than moving house. ([Lower AI Costs](/en/ai/lower-ai-costs/))

## Reasons that really count

**For hosting yourself:**

- **Data may not leave** the building or the country, and no provider fulfils that by contract. Check this carefully. Many "must not" are "nobody has asked".
- **No internet:** ship, factory, hospital network.
- **Constant, very high load** with a small model that is good enough. Sorting millions of texts every night, for example.
- **A fixed version.** The model must not change for years, for example because it was approved with it.
- **Very short delay**, directly next to the application.
- **Your own fine-tuned weights**, which no provider runs.

**Against it, or rather for buying:**

- You need the **strongest** quality. In difficult tasks, agents above all, the leading closed models are usually ahead.
- Load goes up and down.
- You do not yet know whether anybody will use the feature.
- Nobody in the team has ever operated graphics cards.

"Independence" is on both lists. An API can become more expensive or be switched off. A model of your own is outdated in a year if nobody looks after it. **Independence does not come from hosting it, but from being able to change.**

## Stay able to change

```mermaid title="The model is a part that can be exchanged"
flowchart LR
  A["Your feature"] --> B["A layer of your own:<br/><i>answer(task, input)</i>"]
  B --> C["Provider 1"]
  B --> D["Provider 2"]
  B --> E["Own model"]
  T["Test cases"] -.->|"decide what<br/>is good enough"| B
```

Four things that make it possible:

1. **Your own test cases.** They are the real treasure. With them, you can judge a new model in an hour, and without them, in weeks. ([Evaluation Sets](/en/ai/evaluation-set/))
2. **One place in the code** that talks to models. Not a large framework, a file.
3. **Prompts and data belong to you**, versioned, not in the interface of a provider.
4. **Know what binds you:** special tools of a provider, stored files, fine-tuned models that you cannot take with you. That is allowed. But decide it deliberately.

What does **not** work: using only what all providers have in common. Then you pay for the strongest model and use a third of it. And prompts cannot simply be moved: with every change, test and adjust again.

Do a test move once a year: a day, a second model, all your test cases. Then you know what it would cost, and have an answer when the price rises.

## If you host

- Take a **finished server** such as vLLM or SGLang, do not write one. ([How Model Serving Works](/en/ai/model-serving/))
- Begin with the **smallest** model that passes your test cases.
- Read the **licence**. "Open" sometimes means: only up to a certain number of users, not for certain purposes, or with a notice. Weights are often open, the training data hardly ever.
- **Where do the weights come from?** Load them from the original source, note the exact version, use the format *safetensors*. Other formats can execute code when loading.
- Safety filters that a provider has included are now missing. You have to add them.
- Plan a second place in case of failure. This may well be an API.
- [Graphics cards on Kubernetes](/en/ai/gpu-and-ai-workloads/) are a subject of their own.

## The questions for a provider

- Is our data used for **training**? How long is it stored, where, who sees it?
- How long is a model version available, and how early do we learn that it is ending?
- What limits are there on requests per minute, and can they be raised?
- What availability is promised, and what happened in the last months?
- Can we get an agreement on data processing, and evidence such as SOC 2 or ISO/IEC 27001?

## Decide on one page

```markdown title="adr-031-model-strategy.md"
# Model strategy for the invoice reader

**Decision:** API of a provider through our cloud, in the EU region.
An open model as a tested reserve, rented and not hosted.

**Why:** 40,000 invoices a month, only on working days. Own hardware would be
used at about 6 %. Quality on 200 cases: 97 % (API) against 91 % (open, 8 billion).
**Rejected:** hosting. Would cost around four times as much, and needs on-call duty.

**We look at it again if**
- the volume exceeds 1 million a month, or
- an open model reaches 96 % on our cases, or
- a customer requires that data stays in their own building.
```

(A made-up example.) The last part is the best. It makes a matter of belief into a decision with an **expiry date**. ([Architecture Decision Records](/en/system-design/architecture-decision-records/))

## A usual path

1. **Beginning:** the strongest model through an API. Find out whether the feature is any good.
2. **It is used:** collect test cases, use caching, a smaller model for easy things.
3. **Large, constant part:** exactly this part to a small, possibly adapted, model. Rented first.
4. **Own operation** when load, data or location really demand it.

Many successful products never leave step 2. That is not a lack of ambition.

## Common mistakes

- **Comparing the price of a card with the bill**, without load, reserve and people.
- **Hosting out of principle** and running last year's model.
- **Training when the prompt is bad.**
- **Deciding for the whole company** instead of for each task.
- **Not reading the licence.**
- **No test cases**, so every change is a leap in the dark.

## Summary

- There are more than two ways. Renting an open model is often the forgotten middle.
- Your own hardware costs by the hour. What decides is the load, and people are usually the largest item.
- Good reasons for hosting are data, location, a fixed version and constant high load. "Cheaper" is rarely one.
- Independence comes from test cases, one place in the code and your own prompts.
- Write down when you will decide again.

## Check yourself

> [!QUESTION] A card costs 1,460 a month, the API bill is 9,000. What is missing in this comparison?
>
> - [ ] Nothing, hosting is clearly cheaper
> - [x] Load, a second server for failures, and the people who operate it
> - [ ] Only the electricity
>
> The API costs nothing at night. Your card does. And on-call duty and changing models are usually more expensive than the hardware.

> [!QUESTION] What makes you most independent of a provider?
>
> - [x] Your own test cases, with which you can judge another model quickly
> - [ ] A long contract
> - [ ] Only using functions that every provider has
>
> The code is quickly changed. The difficult question is: is the other one good enough for **our** cases? This is what the tests answer.

> [!QUESTION] Which case speaks most strongly for hosting?
>
> - [ ] An assistant for 30 people in the office
> - [ ] A new feature whose use is unknown
> - [x] Millions of texts, day and night, with a small model that passes the tests
>
> The load is constant and high, so the hardware is used well. And the small model is enough. Without these two, renting is usually the better choice.

> [!QUESTION] Somebody wants to load the weights of an open model from an unknown page. What do you object to?
>
> - [ ] It takes too long
> - [ ] The weights are too large
> - [x] Some formats execute code when loading. Take the original source, a fixed version and safetensors
>
> A model file is part of the supply chain, like a package. The same care applies to it.

**Next:** before you host or adapt a model, you should know what happens inside. [Transformers and Attention in Depth](/en/ai/transformers-and-attention/).

**Read more:** the documentation of [vLLM](https://docs.vllm.ai/en/latest/) shows what operating a model of your own includes. The list of settings is a good reality check.
