---
title: "The Mid-Level AI Engineer Interview: What to Expect"
description: "At this level, nobody asks what a token is. They ask how you know that something works, what broke, and what you decided against. Typical questions, short answers, and a design task step by step."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, interview, ai, agents]
draft: true
---

In an interview for beginners, you may explain what RAG is. At the middle level, this is taken for granted. The question is now: "Your RAG answers 70 % correctly. The boss wants 90 %. What do you do on Monday morning?"

It tests whether you have already **run** something, and not only built it. This post goes through what comes up. It belongs to the series [Become a Mid-Level AI Engineer](/series/mid-level-ai-engineer/).

## What is different at this level?

| | Beginner | Middle |
|---|---|---|
| Question | "What is an agent?" | "When would you **not** build an agent?" |
| Project | "I built it" | "It ran for months, and this broke" |
| Quality | "I have 20 test cases" | "This is how I knew that version 8 was better" |
| Costs | "Take a smaller model" | "This part costs this much, because …" |
| Security | "I write it into the prompt" | "The model does not have this right at all" |

They look for judgement. An answer with "It depends" is fine, if you go on: "… on these two things. In this case, I would take …"

## Typical stages

```mermaid title="Often four conversations"
flowchart LR
  A["Programming:<br/>normal code,<br/>often an API"] --> B["Your project,<br/>in depth"] --> C["Design:<br/>an AI system"] --> D["Working<br/>together"]
```

In some companies, there is a practical task: here is an assistant that does not work well, with 50 conversations. Improve it. Whoever **reads the conversations** first is already ahead of most others.

## Questions, and how a good answer sounds

Do not learn them by heart. Connect them with something that you have built yourself.

### Evaluation

**"How do you build an evaluation?"**
I read 50 to 100 real conversations and note the first mistake of each. The groups give me the cases and the checks. As much as possible is checked by code, and the rest by a judge that I have compared with people's judgements. → [Evaluation Set](/en/ai/evaluation-set/)

**"Can you trust a model as a judge?"**
Only if I have measured it. I take cases that people have judged, and count separately: how many good ones does it accept, and how many bad ones does it find? → [Model as a Judge](/en/ai/model-as-judge/)

**"The new version has 88 % instead of 85 %. Do we release?"**
How many cases? With 100, this can be chance. I look at the cases that differ, in both directions, and at whether a bad mistake is among them.

### Search and RAG

**"Your RAG gives wrong answers. Where do you start?"**
I separate search and answer. If the right piece was not found, a better prompt does not help. If it was found, a better search does not help. → [Evaluate a RAG System](/en/ai/evaluate-rag/)

**"Meaning or words?"**
Both. Meaning finds other ways of saying something, and words find names, numbers and codes. Join the lists, and if necessary, sort the best ones again. → [Hybrid Search](/en/ai/hybrid-search-and-reranking/)

**"Which vector database?"**
If PostgreSQL is already there, I begin with it. A special one needs a reason: size, load, or a function that is missing. → [Vector Databases](/en/ai/vector-databases/)

**"The context window has a million tokens. Do we still need RAG?"**
Often yes: costs with every question, time, rights per user, and models overlook things in long texts. For a few small documents: no.

### Agents and tools

**"When would you not build an agent?"**
If I can write down the steps beforehand. Then a fixed workflow is cheaper, faster and easier to test. → [Workflow or Agent](/en/ai/workflow-or-agent/)

**"Your agent runs in circles. What do you do?"**
First a limit for steps and costs, so that it stops. Then read the trace: usually a tool gives back an error from which the model cannot learn. → [Agent Loop](/en/ai/agent-loop/)

**"What makes a good tool?"**
A clear name, a description with "when", few parameters, small results, and errors that say what to do instead.

**"How do you prevent it from doing harm?"**
It only has the rights of the user. Limits are in the code. Large things that cannot be undone are approved by a person. And I do not combine private data, foreign text and a way to the outside. → [Guardrails](/en/ai/guardrails/)

### Operation

**"The costs have doubled. How do you proceed?"**
Look by step and version: more requests, longer inputs, or more steps? Often the cause is a history that keeps growing, or a cache that no longer hits because something at the start of the prompt changes. → [Lower Costs](/en/ai/lower-ai-costs/)

**"How do you notice that the quality is falling?"**
Not through errors. Through samples with a judge, reading every week, signals from users, and the evaluation set every night. → [Trace and Monitor](/en/ai/trace-ai-apps/)

**"Fine-tuning?"**
Late. For a form, a tone, or to make a small model good at **one** task. Not for facts. And only with an evaluation that shows that the prompt has reached its limit. → [Fine-Tuning](/en/ai/fine-tuning/)

## The design task

"Build an assistant for our 200 people in support. It should suggest answers and be able to make refunds."

**1. Ask (5 minutes).** How many requests a day? Which languages? Where is the knowledge? What do people get wrong today? What is the worst thing that could happen? How is success measured?

**2. Begin small.** "Version 1 suggests answers with sources, and a person sends them. No refunds." Say why: you learn from what people change, and a mistake costs little.

**3. Draw.**

```mermaid title="A first version, with everything that has to be there"
flowchart LR
  Q["Request"] --> K["Sort<br/>(small model)"] --> S["Search:<br/>words + meaning"] --> M["Draft<br/>with sources"] --> C["Check in<br/>the code"] --> P["Person sends<br/>or changes"]
  P -- "Changes" --> E["Evaluation set"]
  M -.-> T["Traces"]
  S -.-> T
```

**4. Calculate.** For example: 5,000 requests a day, 4,000 tokens in and 300 out. With a model at $2 and $10 per million, that is 5,000 × (0.008 + 0.003) = 55 dollars a day. Say it aloud, and say whether that is much in relation to the work of 200 people.

**5. Measure.** Search: is the right document among the first five? Answer: right, with a source? In operation: share of drafts sent without a change.

**6. What goes wrong?** Out-of-date documents, foreign instructions in emails, data of other customers, the provider is down (then people work as before).

**7. The next step.** "If drafts for the topic 'delivery' are changed in fewer than 2 % of cases, we send them by themselves. Refunds come last: up to 50 euros with a limit in the code, and above it with approval."

Whoever begins with "I would take framework X with five agents" has skipped the first six points.

## Your project, in depth

Expect twenty minutes, with questions into the depth. Prepare:

- **Before and after, as a number**, and how it was measured
- **A decision against something.** "We tried reranking, and left it out, because it took 400 ms and brought one point"
- **A mistake in operation:** how noticed, how repaired, what prevents it today
- **What you alone did**, and what the team did. Say "I" and "we" correctly
- **What you would throw away today**

You do not have a project in a company? Then take your own, but run it for real: ten users for two months teach you more than another tutorial.

If something is secret: "I cannot name the numbers, but the ratio was about one to three."

## Things that make them doubt

- Many names of tools, but no reason for one of them
- "Hallucinations are solved now"
- No number, not even an estimate
- An agent for everything
- Not knowing what your system costs per request
- Speaking badly of the users ("they asked it wrongly")

## What to ask them

- How do you decide today whether a new version is better?
- May I see an anonymised conversation that went wrong?
- Who reads conversations, and how often?
- What is the assistant **not** allowed to do, and where is that written: in the prompt or in the code?
- What did you switch off again?

The last question often brings the most honest answer of the day.

## Common mistakes

- **Solving before asking.**
- **Only describing the good way**, and not what happens in case of failure.
- **Forgetting ordinary software:** login, tests, database, releases. That is still most of the work.
- **Telling somebody else's work as your own.**

## Summary

- They test judgement: when not, why not, how do you know it.
- Separate search from answer, measure before changing, and read real conversations.
- Rights and limits belong in the code.
- Design task: ask, begin small, draw, calculate, measure, name failures, next step.
- A project with a number, a mistake and a decision against something convinces more than ten tools.

## Check yourself

> [!QUESTION] "Our RAG is only right in 70 % of cases. What do you do first?"
>
> - [ ] Take a larger model
> - [ ] Change the vector database
> - [x] Look at wrong answers, and check whether the right piece had been found
>
> Only then do you know whether the search or the answer is the problem. Everything else is guessing.

> [!QUESTION] "When would you not build an agent?" Which answer is good?
>
> - [x] "When the steps are known beforehand. Then I write a fixed workflow"
> - [ ] "Never, agents are the future"
> - [ ] "When the budget is large"
>
> It shows that you know the price of freedom: costs, time, and behaviour that is hard to test.

> [!QUESTION] 2,000 requests a day, 5,000 tokens in and 200 out, at $2 and $10 per million. What does it cost a day?
>
> - [ ] About $2.40
> - [x] About $24
> - [ ] About $240
>
> 2,000 × (5,000 × 2 + 200 × 10) ÷ 1,000,000 = 2,000 × 0.012 = 24. Such a quick estimate is expected.

> [!QUESTION] The task: "An assistant that makes refunds." What is a good first version?
>
> - [ ] An agent with access to the payment system
> - [ ] Five agents that check each other
> - [x] A draft with reasons that a person confirms
>
> You collect real cases, and mistakes cost little. Rights can grow when the numbers show that it works.

**Next:** from one system to the decisions for many: architecture, platform, risk and people. [Become a Senior AI Engineer or AI Architect](/series/senior-ai-engineer/).

**Read more:** [Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents), a good repetition before a design conversation.
