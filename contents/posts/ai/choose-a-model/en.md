---
title: "Choose a Model: Quality, Speed, Cost and Licence"
description: "Every week, there is a new 'best' model. How to find the one that is good enough for your task: from hard conditions, through a short list, to a test with your own cases."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, models, costs, evaluation]
draft: true
---

On Monday, model A is at the top of the ranking. On Thursday, it is model B. Somebody in the team wants to change at once, and somebody else says: "Let's simply take the largest one, then we are safe."

Both are expensive habits. The question is not which model is the best. It is: **which is the cheapest one that is good enough for this task?** This has an answer, and you can measure it in an afternoon.

You need an [evaluation set](/en/ai/evaluation-set/). Without one, choosing is a matter of taste.

## Step 1: What rules a model out?

Do not start with quality. Start with the conditions that decide for you:

- **Where may the data go?** Only within the EU? Not to any outside company at all? Then many are already out.
- **What happens with the inputs?** Are they stored, for how long, and are they used for training? This is in the contract, and not in the advertising.
- **What does it have to be able to do?** Pictures, audio, tools, a fixed JSON form, your users' languages.
- **How much has to fit in?** The [context window](/en/ai/tokens-and-context-windows/), but also the longest **answer**.
- **How fast must it be?** For a chat, the first word should come within about a second. For work at night, it does not matter.
- **How many requests at the same time** does the provider allow you?
- **How long will it be there?** Providers switch old models off. Look for the date.

From fifty, there are perhaps eight left.

## Step 2: Read rankings correctly

There are two kinds:

- **Tests with fixed tasks** (benchmarks): mathematics, programming, knowledge.
- **Comparisons by people**: two answers side by side, and somebody clicks on the better one.

They are good for making a **short list**. But they do not decide, because:

- The tasks are not **your** tasks. A model that solves olympiad mathematics may be bad at summarising your Bengali support emails.
- Known tests get into the training data, by mistake or not. Then the model has seen the exam before.
- People like long, friendly, well-formatted answers, and not only right ones.
- Two points of difference are often chance.
- The makers choose which tests they show.

So: take from each class one or two models. One large, one medium, one small, and perhaps one open one.

## Step 3: Measure with your own cases

Same cases, same instructions, all candidates. Write down four numbers:

| Model (example) | Right | Slowest 5 % | Per 1,000 requests | Bad mistakes |
|---|---|---|---|---|
| Large | 96 % | 6.1 s | $18.00 | 0 |
| Medium | 94 % | 2.9 s | $9.00 | 0 |
| Small | 88 % | 1.1 s | $0.45 | 2 |
| Open, own server | 85 % | 1.8 s | Server | 3 |

(Made-up numbers. Yours will look different.) What do you choose here?

- Is the difference between 96 and 94 % real? With 100 cases, it is not. So the medium one is ahead of the large one.
- What does a mistake cost? For sorting emails, 88 % is fine if a person can correct it easily. For an answer about medicines, it is not.
- What are the **bad** mistakes? Read them, one by one. Two harmless ones are something different from two invented refunds.

> [!TIP]
> Before you take a larger model, improve the prompt for the smaller one. Three good examples often bring more than the next size, and cost almost nothing.

Adjust the instructions a little for every candidate. A prompt that was polished for model A for three months is not a fair test for model B.

## Costs: calculate per task, not per token

The price list says "per million tokens". That can mislead you:

- **Output is more expensive than input**, usually about five times.
- Models that **think** before they answer produce tokens that you pay for and do not see.
- Each family counts tokens differently. The same text can have 30 % more in another one.
- A cheap model that needs three attempts, or seven steps instead of three, is not cheap.
- [Caching and batches](/en/ai/lower-ai-costs/) change the order completely.

So measure: **total costs ÷ tasks solved correctly**. Add the work of the people who repair the rest.

How far apart the prices are shows a look at one single provider. In December 2026, with Claude, a million input tokens cost $4 with Opus 5.6, $2 with Sonnet 5.6, and $0.10 with Haiku 5.5. That is a factor of 40. If the small one is enough for a step, it would be a pity to pay for the large one.

## Several models in one app

You do not have to choose **one**:

```mermaid title="Every step gets the model that it needs"
flowchart LR
  A["Message"] --> B["Small model:<br/>what is it about?"]
  B -- "Simple" --> C["Small model<br/>answers"]
  B -- "Difficult" --> D["Large model<br/>answers"]
  B -- "Complaint, money" --> E["Person"]
```

This saves a lot, but brings a new source of mistakes: the sorting. First measure one model for everything. Only build this if the bill is really a problem.

## Open or closed?

| | Through an API, closed | Open weights |
|---|---|---|
| Start | Minutes | Days |
| Quality at the top | Usually ahead | Close behind, often enough |
| Few requests | Cheap | Expensive, because the server runs all the time |
| Very many requests | Expensive | Can be cheaper |
| Data | Go to the provider | Stay with you |
| Can be switched off or changed | Yes, by the provider | No, you have the file |
| Work | Little | Servers, updates, security, people |

There is a way in between: many companies offer open models through an API. You pay per token, and can move to another one, since they all have the same model.

### Read the licence

"Open" is not always free. Look at the page of the model:

- **Apache 2.0, MIT:** you may do almost everything, also in a product.
- **Own licences of the makers:** often fine, but with conditions: a limit on the number of users, forbidden uses, a name that has to be mentioned, or no use of the answers for training other models.
- **"Research only", "non-commercial":** not for your company.

Also ask with adapted versions: which model is it based on? Its licence still applies. And with closed models, the terms of use say what is forbidden. If it is about a real product, let a lawyer read it. This post is not legal advice.

## Stay able to change

The model that you choose today will not be the right one in a year. That is not a problem if you prepare for it:

- Calls to the model are in **one** place in your code, and not in thirty.
- The name of the model is a [setting](/en/cloud-devops/settings-and-secrets/), and it is a **fixed** version.
- The prompts are in Git, with the results of the evaluation.
- The evaluation runs with one command, also for a new model.

Then a new model is a question of an hour: let it run, compare, decide. And you can calmly ignore most news. Look every three months, or when a model that you use is switched off.

Do not change everybody at once. First 5 % of the users, and watch: [Canary Releases](/en/cloud-devops/canary-and-feature-flags/). The answers will sound different, even if the evaluation is the same.

## Common mistakes

- **Taking the first place of a ranking** without your own test.
- **The largest one "to be safe".** Slow and expensive are also mistakes.
- **Comparing prices per token** instead of per solved task.
- **Reading the licence after the release.**
- **Changing every two weeks.** Each change costs tests and trust.

## Summary

- First the hard conditions: data, abilities, length, speed, licence.
- Rankings make a short list. Your own cases decide.
- Look for the cheapest model that is good enough, and read the bad mistakes.
- Calculate costs per correctly solved task.
- Keep the model exchangeable, with a fixed version and a test that runs with one command.

## Check yourself

> [!QUESTION] A new model leads the ranking. What do you do?
>
> - [ ] Change at once
> - [x] Let it run through your own cases, if it meets your conditions
> - [ ] Ignore it for ever, because rankings are lies
>
> Rankings are a hint for the short list. Only your cases show whether it is better for your task.

> [!QUESTION] Model A costs half as much per token as model B, but usually needs three attempts. Which is cheaper?
>
> - [ ] A, the price list says so
> - [ ] Both cost the same
> - [x] Probably B, because what counts is the price per solved task
>
> Three times half the price is one and a half times the price. In addition, the user waits longer.

> [!QUESTION] An open model has the note "non-commercial". May you build it into your company's product?
>
> - [x] No, not without permission from the maker
> - [ ] Yes, it can be downloaded
> - [ ] Yes, if you change it with fine-tuning
>
> Open weights are not the same as free use. Changed versions are bound by the licence too.

> [!QUESTION] In your test, "large" reaches 96 % and "medium" 94 %, with 100 cases. Medium costs half. What now?
>
> - [ ] Take the large one, since 96 is more than 94
> - [x] Take the medium one, or test with more cases, if the 2 % are important
> - [ ] Choose a third one
>
> With 100 cases, 2 points can be chance. The price is certain.

**Next:** for many apps, not the model decides, but what it gets to read. It starts with cutting: [Split Documents for Search](/en/ai/split-documents/).

**Read more:** [Artificial Analysis](https://artificialanalysis.ai/) compares models by quality, speed and price.
