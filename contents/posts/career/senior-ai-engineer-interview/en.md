---
title: "The Senior AI Engineer Interview"
description: "'Design an assistant for our support.' Whoever draws a vector database first has skipped the most important part. The rounds, a complete example with numbers, and what is asked about models, agents and responsibility."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [career, interview, ai, architecture]
draft: true
---

"Design an AI assistant for our customer support." The candidate draws: documents → embeddings → vector database → model → answer. After four minutes, the picture is finished. It would fit every company in the world. That is exactly the problem.

"How will you know whether it is good?" – "We'd look at the answers." – "And if it is wrong?" – "The model is very good by now."

At this level, nobody tests whether you know RAG. They want to know whether they can **entrust** you with a system that is wrong in 3 % of cases, costs money with every word and talks to real people.

General things are in [The Senior Engineer Interview](/en/career/senior-engineer-interview/), and the basics about AI in [The AI Engineer Interview](/en/career/mid-level-ai-engineer-interview/).

## The rounds

| Round | They look at |
|---|---|
| **System design** with AI | Problem, quality, mistakes, costs |
| **Depth:** how models work and are operated | Can you derive consequences? |
| **Quality:** evaluation and experiments | Do you measure, or do you believe? |
| **Practical:** debug or improve something, often with AI tools | Procedure, checking the output |
| **Responsibility:** security, law, saying no | Judgement |
| **Leadership** | Decisions with others |

Job titles differ a lot. "AI Engineer" can mean product development with APIs, or training and operating models. Ask beforehand which half is meant.

## Design: the example, properly

**1. The problem (5 minutes).** "What is the goal: fewer tickets, faster answers, or available at night? What do people ask today? May I see ten real questions?" – *40 % ask about the status of their order.* – "Then the first improvement may be a link and not an assistant. For the other 60 %, let's go on." ([Should This Be AI?](/en/ai/should-this-be-ai/))

Many are afraid to say this. It is the strongest moment of the whole conversation.

**2. What is a mistake? (3 minutes)** "A wrong opening time is annoying. A promised refund that doesn't exist is expensive. So I separate: it may **answer** questions, but for refunds it only prepares, and code checks the rule."

**3. Numbers (3 minutes).**

```text
20,000 conversations a month × 4 turns = 80,000 calls
per call about 5,000 tokens in, 300 out
at 2 per million in and 10 out:  0.010 + 0.003 = 1.3 cents
→ about 1,040 a month, with a cached beginning clearly less
```

"So the model costs about as much as one or two days of work a month. It would be wrong to optimise the tokens first. I would take a strong model."

**4. The simplest design (8 minutes).** Now the picture: search in the help articles, one tool for the order status with the rights **of the logged-in customer**, answer with a source, handover to a person with a summary.

**5. Quality (8 minutes).** "Before the first line of code, 100 real questions with good answers. I measure: found the right article? Is the answer supported by it? Did it hand over when it should? Per language. Then in the background, then 5 % of customers. Main number: solved without a ticket in 3 days."

**6. What goes wrong (8 minutes).** Provider down → search results without a model. Old article → date, owner. Hidden instructions in a customer mail → tools have few rights. New model version → fixed version, test run.

**7. What not.** "No several agents, no fine-tuning, no database of its own for vectors, since PostgreSQL is there. I'd look at it again if …"

Of 40 minutes, the actual architecture picture was eight. This is about the right share.

## Depth: chains of questions

They follow one topic downwards. Practise deriving consequences, not reciting definitions:

- "Why is a long context expensive?" → attention → KV cache → how many conversations fit on a card? → what would you do about it? ([Transformers](/en/ai/transformers-and-attention/), [Model Serving](/en/ai/model-serving/))
- "The first word takes 6 seconds." → prefill or waiting? → how do you find out? → caching, shorter input, more places
- "Quality has fallen since Tuesday." → what changed: model, prompt, data, users? → look at traces → compare with test cases
- "When would you fine-tune?" → after what else? → with what data? → what if a better model appears? ([Adapt a Model](/en/ai/adapt-a-model/))
- "API or hosting?" → at which load? → who is on call? ([Buy, Host or Train](/en/ai/buy-host-or-train/))
- "Why several agents?" → what does it cost? → which of them writes? ([Multi-Agent Systems](/en/ai/multi-agent-systems/))

If you do not know something: "I have never operated this. I would assume …, because …, and would check it with …". In a field that changes every month, this is the most credible answer.

## Quality: the round that decides

Three questions that come almost always:

**"The new prompt has 84 % instead of 81 %, on 100 cases. Do you release it?"** Probably that is noise. I would compare case by case, read what is newly wrong, and take more cases. ([An Evaluation Platform](/en/ai/evaluation-platform/))

**"Your judge model says 95 % are good. Do you believe it?"** Only after I have compared it with people on 100 cases, including enough bad ones. If 95 % are good, a judge that always says "good" is also right in 95 %.

**"The tests are better, but customers use it less. What now?"** Perhaps it is slower, or my cases don't match what people want. I'd read 30 conversations before I calculate anything.

## Practical, with AI tools

Often you may use a coding assistant, and they watch **how**. Good signs: first understand and ask, small steps, read the diff, write a test yourself, say aloud when the suggestion is wrong. Bad: accept 300 lines, and answer "it wrote that" to the question about line 40. You are responsible for every line.

## Responsibility

- "The boss wants the bot to pretend to be a person." No, with a reason (trust, and in the EU a duty to say so) and an alternative: a good AI assistant that openly is one, and quickly hands over to a person.
- "The system is worse in Hindi. The date is on Friday." Say it openly, with numbers. Options: start without Hindi, start with a direct handover to people, or postpone. And who decides?
- "How do you prevent prompt injection?" Not completely. That is why I limit what happens if it works. ([Red Teaming](/en/ai/red-team-an-ai-system/))

Whoever answers "We have a filter for it" to the last one shows that they have not thought about it deeply.

## Your stories

Prepare four, two minutes each, with a number:

1. An AI feature that **did not** work out. When did you notice it, what did you do?
2. A quality problem that you found by measuring, and not by guessing.
3. A time when you argued **against** AI, or for something simpler.
4. How you brought others along: a team that did not want to evaluate, a manager with excessive expectations.

The first is the most important. Anybody who has only had successes with AI features has not operated any.

If you have no production system: a small one, publicly accessible, with an evaluation set, a page about its mistakes and its costs. This is rarer than you think, and makes you stand out.

## What you ask

- "How do you know today whether your AI features are good?"
- "Which AI project did you stop, and why?"
- "Who decides on a release when the numbers are mixed?"
- "What share of the time goes into data and evaluation, and what into new things?"
- "What happened the last time a model version changed?"

If the answer to the first one is "The feedback is great", you know what your first half year will consist of. That can be appealing. You should just know it.

## Two weeks

| Days | What |
|---|---|
| 1–3 | Design aloud, 40 minutes each: support, search in contracts, coding helper |
| 4–5 | Depth: attention, serving, caching, each with a drawing |
| 6–7 | Quality: build an evaluation set of 50 cases for your own project |
| 8 | Calculate costs in your head: tokens, prices, load |
| 9 | Red teaming: attack your own project for an afternoon |
| 10 | Four stories, spoken aloud |
| 11–12 | Two practice interviews with somebody who asks questions |
| 13 | What is new in the last three months? Three things, with an opinion |
| 14 | Rest |

## Common mistakes

- **The picture first**, the problem never.
- **Naming products and models** instead of properties.
- **"The model is good enough"** as an answer to mistakes.
- **No numbers**, neither for quality nor costs.
- **Agents everywhere.**
- **Speaking badly of older methods.** Sometimes three lines of SQL are the right answer.

## Summary

- They are looking for judgement about a system that is sometimes wrong, and not knowledge of tools.
- Begin with the problem and with the question of what a mistake costs. The architecture picture is a small part.
- Evaluation is the round that decides: compare per case, check judges, read conversations.
- Derive consequences from how models work, and say what you do not know.
- Prepare stories in which something went wrong, and one in which you advised against AI.

## Check yourself

> [!QUESTION] "Design an AI assistant for our support." What is the best first thing?
>
> - [x] Ask about the goal, and look at real questions from customers
> - [ ] Choose a vector database
> - [ ] Name the newest model
>
> Perhaps 40 % of the questions are solved with a link. Whoever finds this out in the first five minutes shows exactly the judgement they are looking for.

> [!QUESTION] The judge model rates 95 % of the answers as good. What do you do before you use the number?
>
> - [ ] Take a larger judge
> - [ ] Report it to management
> - [x] Compare its judgements with those of people, including enough bad answers
>
> A judge that always says "good" would also reach 95 % here. Its value only shows in whether it recognises the bad ones.

> [!QUESTION] You calculate about 1,000 a month for the model. What do you conclude?
>
> - [ ] First optimise the tokens
> - [x] Take a strong model, and put the work into quality. The model is not the largest cost
> - [ ] Host it yourself to save money
>
> A few days of work cost more than the whole bill. The calculation says where effort is worth it, and that is why one does it before the design.

> [!QUESTION] "How do you prevent prompt injection for certain?" What is a convincing answer?
>
> - [ ] With a very good system instruction
> - [ ] With a filter for suspicious words
> - [x] Not for certain. So I limit rights and effects in case it works
>
> There is no known complete protection. Whoever says this openly and designs for it is more trustworthy than somebody with a perfect filter.

**Next:** one role is still missing: whoever builds such systems directly at the customer. [Become a Forward Deployed Engineer (FDE)](/series/forward-deployed-engineer/).

**Read more:** [Architecture for AI Features](/en/ai/architecture-for-ai-features/) and [Security for AI Agents and Tools](/en/security/ai-agent-security/), the two posts from this series that help most in the design round.
