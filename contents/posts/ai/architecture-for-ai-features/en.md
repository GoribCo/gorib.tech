---
title: "Architecture for AI Features"
description: "A model is a slow, expensive service that is sometimes wrong. How to build it into a normal system so that it helps, and the rest keeps working when it does not. A checklist for architects without an AI background."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, ai, system-design, reliability]
draft: true
---

The management wants "something with AI" in the product. A team builds a prototype in two weeks, and everybody is thrilled. Six months later, it is in production: every page takes four seconds longer, the bill has five digits, and when the model provider has a failure, nobody can create a ticket any more, because the text field waits for a suggestion.

None of these are problems of AI. They are problems of architecture. A language model is, seen from outside, a service with unusual properties. If you know them, you can put it in the right place, without knowing how it works inside.

## What is different about this service?

| Property | An ordinary service | A language model |
|---|---|---|
| Response time | Milliseconds | Seconds, and it varies a lot |
| Cost per call | Practically zero | From fractions of a cent to several cents |
| Same input | Same output | Not always |
| Error | Exception, status 500 | Polite, fluent and wrong |
| Change | With your release | The provider can switch versions off |
| Input | Data | Data **and** instructions, which it cannot tell apart safely |

Each row leads to a design decision. The post goes through them.

## 1. It must be allowed to be missing

The first question for every place where a model is built in: **what does the user see if it does not answer?**

- Suggestion for an answer: the field stays empty, and people write themselves.
- Sorting of tickets: they go into the general queue, as before.
- Search by meaning: the ordinary search by words takes over.

If there is no answer to it, then your main function depends on a service that you do not control. So the feature sits **next to** the process and not **in** it:

```mermaid title="The ticket is saved in any case. The AI comes afterwards"
flowchart LR
  U["Customer writes<br/>a ticket"] --> A["Save"] --> OK["Done, 40 ms"]
  A -- "event" --> Q["Queue"] --> M["Model:<br/>sort, suggest"]
  M --> S["Suggestion on<br/>the ticket"]
  M -. "fails" .-> D["General queue,<br/>as before"]
```

Whatever does not have to be there immediately should run in the [background](/en/backend/background-jobs-and-queues/). Then four seconds do not matter, repeats are easy, and [batches](/en/ai/lower-ai-costs/) cost half as much with some providers. If somebody is waiting, let the [text appear piece by piece](/en/ai/stream-answers/).

## 2. One door to the models

If twelve teams each call a provider themselves, there are twelve keys, no overview of the costs, and a change of the provider in twelve places. So set up one common way:

- **Keys** are only there
- **Limits and costs** per team and per feature
- **Repeats**, timeouts, a second provider
- **Traces** with what went in and out (see 6)
- A list of permitted models, with their versions

This can be a small service, a finished gateway or, at the beginning, a common library. It should be **thin**. Prompts, evaluation and business logic stay with the teams. Otherwise you have built the next bottleneck.

## 3. The answer is a suggestion

A model can be confidently wrong. So its output is treated like input from a stranger: **check it before anything happens**.

- A [fixed form](/en/ai/structured-output/), checked in the code
- Do the ids that it names exist? Is the amount possible?
- Rights are checked by your code, with the rights of the **user**
- For anything that cannot be undone, a [person confirms](/en/ai/guardrails/)

And decide how much you leave to it. This is the most important product decision, and it is made for each feature:

| Level | Example | What a mistake costs |
|---|---|---|
| Suggests | Draft of a reply | A few seconds to delete it |
| Acts, can be undone | Sorts tickets | A person moves it back |
| Acts, with approval | Refund above a limit | Little, if people really look |
| Acts alone, final | Sends a contract | A lot. Rarely a good idea |

Begin at the top. Go down one level when **your** numbers show that it works.

## 4. Data flows

Draw an arrow for everything that goes to the model, and ask for each one:

- Does personal data have to be in it? ([Privacy by Design](/en/security/privacy-by-design/))
- In which country is it processed, how long is it stored, is it used for training? This must be in the contract
- Can it contain data of **another** customer? Search results must be filtered by rights **before** they get to the model
- Does it contain text by strangers? Then it can contain [instructions](/en/ai/prompt-injection/)

The dangerous mixture is: private data + foreign text + a way to the outside. An architect should recognise it on the diagram, before it is built.

## 5. Costs grow with success

With an ordinary feature, the thousandth user costs almost nothing. Here, each one costs. Calculate it **beforehand**:

```text
8,000 tickets a day × (3,000 tokens in + 300 out)
at 2 and 10 dollars per million:
8,000 × (0.006 + 0.003) = 72 dollars a day, about 2,200 a month
```

Compared with the time saved, that may be very little. But on the free plan with 100,000 users, it would be ruin. So a limit per user belongs in it from the first day, and an alarm. And with small models, the same thing often costs a tenth or less: [Choose a Model](/en/ai/choose-a-model/).

## 6. Quality needs its own instruments

Ordinary monitoring sees "200 OK", and does not notice that the answers are nonsense. So three things belong to **"done"** for every AI feature:

1. An [evaluation set](/en/ai/evaluation-set/) of real cases that runs with every change of the prompt or model
2. [Traces](/en/ai/trace-ai-apps/), so that a wrong answer can be explained
3. A number from operation: how often is the suggestion accepted without a change?

Without point 1, you cannot change anything any more without being afraid. And you **will** have to change something, because the provider switches off your model.

## 7. The parts around it

```mermaid title="The model is the smallest part"
flowchart TB
  A["App"] --> F["Feature<br/>prompt, checks, fallback"]
  F --> G["Common door<br/>keys, limits, traces"]
  G --> M1["Provider A"]
  G --> M2["Provider B or<br/>your own model"]
  F --> S["Search<br/>filtered by rights"]
  S --> D[("Documents")]
  F --> T["Tools<br/>with the user's rights"]
  F -.-> E["Evaluation<br/>with every change"]
```

Notice how much of it is ordinary software. Teams with good foundations (tests, releases, observing, clean interfaces) build good AI features quickly. Teams without them get a further reason for unreliability.

What you do **not** need at the beginning: your own model, a special vector database, a framework with agents, a platform. One feature, one provider, one door, one evaluation. Only when the third feature comes do you see what they really have in common.

## The checklist

- [ ] What does the user see if the model does not answer?
- [ ] Which level: suggest, act, act with approval?
- [ ] What is checked in the code before anything happens?
- [ ] Which data goes where, and is that allowed?
- [ ] Is foreign text in it? What could it cause?
- [ ] What does one use cost, and what is the limit per user?
- [ ] How do we know that version 2 is better than version 1?
- [ ] Who looks at real answers, and how often?
- [ ] How do we switch it off, in one minute?
- [ ] How do we change the model?
- [ ] Do users know that they are dealing with AI, and can they reach a person?

If somebody can answer these eleven questions, the feature is ready. If not, it is a prototype. That is fine, as long as everybody calls it that.

## Common mistakes

- **The model in the middle of the main process.**
- **The prototype goes into production**, because it impressed the management.
- **Rules only in the prompt.**
- **Every team with its own key.**
- **No evaluation**, and therefore no change any more.
- **AI for something that three lines of code can do. See [Should This Be AI?](/en/ai/should-this-be-ai/).**

## Summary

- A model is slow, costs per call, and is wrong without an error message. Design for that.
- The main process must work without it. Preferably run it in the background.
- One thin common door for keys, limits and traces. The logic stays with the teams.
- Output is a suggestion: check, limit, and have important things confirmed.
- Evaluation, traces and a switch belong to "done".

## Check yourself

> [!QUESTION] A ticket is to be sorted automatically when it arrives. Where do you put the model?
>
> - [ ] Before saving, so that the group is there at once
> - [x] After saving, in the background, with the general queue as a fallback
> - [ ] In the customer's browser
>
> The ticket has to be saved in any case. Whether the sorting comes four seconds later does not matter to anybody.

> [!QUESTION] What belongs in the common door to the models?
>
> - [x] Keys, limits, costs and traces
> - [ ] All the prompts of all the teams
> - [ ] The business logic
>
> What everybody needs in the same way is there. Prompts and logic change together with the feature, and stay with the team.

> [!QUESTION] The model returns "status 200" and a wrong amount. What notices this?
>
> - [ ] The usual monitoring
> - [ ] The load balancer
> - [x] Your own check in the code, and the evaluation
>
> For the technology, everything is fine. Only a check that knows what is plausible can see it.

> [!QUESTION] Why does the bill for an AI feature need a limit from the first day?
>
> - [ ] Because the providers demand it
> - [x] Because every use costs, and success or misuse makes the costs rise directly
> - [ ] Because models get more expensive every day
>
> With ordinary features, further users cost almost nothing. Here, a single script can run up a large amount overnight.

**Next:** systems grow old, also this one. [Move Off a Legacy System](/en/system-design/replace-a-legacy-system/).

**Read more:** [Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents), with the advice to begin with the simplest solution.
