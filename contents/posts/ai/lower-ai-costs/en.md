---
title: "Prompt Caching, Batching and Lower Costs"
description: "The bill of an AI app is mostly paid for reading the same thing again. How caching, batches, smaller models and shorter answers work, with a calculation you can adapt."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, costs, caching, performance]
draft: true
---

The agent works, and everybody is delighted. At the end of the month, the bill arrives, and the delight is over. Somebody suggests a cheaper model. The answers become worse, and the bill is still high.

First look at **what** you are paying for. In most apps, it is not the thinking and not the answers. It is that the model reads the same instructions, the same tools and the same history **again and again**.

You need [Tokens](/en/ai/tokens-and-context-windows/), and [test cases](/en/ai/evaluation-set/), because every saving must be checked.

## Read the bill

```text
costs = input tokens × price + output tokens × price
```

The output is about five times as expensive per token as the input. But there is usually far more input. An example with prices of December 2026 for Claude Opus 5.6 (per million tokens):

| | Price |
|---|---|
| Input, new | $4.00 |
| Written into the cache (5 minutes) | $5.00 |
| Read from the cache | $0.20 |
| Output | $20.00 |

Look at the third line: **a twentieth**. (Prices change, and every provider has others. Always look at the current page.)

## An agent, calculated

An agent begins with 6,000 tokens (instructions, tools, task). Each step adds 1,500, and the answer has 300. Without a cache, the model reads everything from the beginning at each step.

```python title="cost.py"
# Dollars per million tokens, Claude Opus 5.6, December 2026
NEW, WRITE, READ, OUT = 4.00, 5.00, 0.20, 20.00

def loop(steps, start=6_000, per_step=1_500, answer=300, cache=True):
    total = 0
    for step in range(steps):
        old = start + (step - 1) * per_step if step else 0
        fresh = start if step == 0 else per_step
        total += (old * READ + fresh * WRITE if cache else (old + fresh) * NEW) + answer * OUT
    return total / 1e6

for steps in (1, 10, 30):
    without, with_cache = loop(steps, cache=False), loop(steps)
    print(f'{steps:>3} steps   without {without:.3f}   with {with_cache:.3f}   factor {without / with_cache:.1f}')
```

```text
  1 steps   without 0.030   with 0.036   factor 0.8
 10 steps   without 0.570   with 0.179   factor 3.2
 30 steps   without 3.510   with 0.584   factor 6.0
```

Three lessons:

- Without a cache, the costs do **not** grow evenly. Three times as many steps cost six times as much.
- With a cache, 30 steps cost a sixth.
- With only **one** call, the cache makes it more expensive, because writing costs more than normal reading. It pays off from the second time.

## Prompt caching: the beginning must be the same

The provider remembers the state after reading a text. If the next request begins with **exactly the same** text, it continues from there. "Exactly" is meant literally: one different character, and everything from there on is read anew.

```python
answer = client.messages.create(
    model="claude-opus-5-6",
    max_tokens=1000,
    cache_control={"type": "ephemeral"},        # up to the last block
    system=RULES, tools=TOOLS, messages=messages,
)
print(answer.usage.cache_read_input_tokens, answer.usage.cache_creation_input_tokens)
```

Some providers do it by themselves, and others want a mark, as here. The rule for building is the same everywhere:

```mermaid title="What stays the same comes first"
flowchart LR
  A["Tools"] --> B["Instructions"] --> C["Documents"] --> D["History"] --> E["New question"]
  A -.- X["the same for all"]
  C -.- Y["the same for this<br/>conversation"]
  E -.- Z["always new"]
```

**What silently breaks it:**

- The current time at the beginning of the instructions: `It is 14:03:27`
- The name of the user in the first line
- JSON in a random order
- Different tools for each user
- Changing or deleting old messages in the middle

Move these things to the back. And **look at the number** `cache_read_input_tokens`. If it is 0 at the second request, something at the front has changed. There is no error message, only a higher bill.

A cache lives for minutes (5, or for a higher price 60), and very short texts are not stored at all.

## Batches: half the price for patience

If nobody is waiting for the answer (reports at night, 10,000 product texts, an evaluation), send everything together as a **batch**. It is worked on within some hours, 24 at the most, and costs **half** with most providers.

Ask of every job: is somebody sitting in front of it? Often, the answer is no.

## The right size of model

| Model | Input | Output |
|---|---|---|
| Claude Opus 5.6 | $4.00 | $20.00 |
| Claude Sonnet 5.6 | $2.00 | $10.00 |
| Claude Haiku 5.5 | $0.10 | $0.50 |

(Haiku for prompts up to 100,000 tokens. December 2026.) Between the first and the last is a factor of 40. For "Which category does this email belong to?", you do not need the largest.

Two ways:

- **By task:** sorting and extracting with the small one, difficult answers with the large one. This is simple and clear.
- **By difficulty:** first the small one. If a **check** fails (invalid form, "I don't know"), the large one. Do not ask the small model whether it is certain. It is always certain.

But calculate per **finished task**, and not per call. A cheap model that needs three attempts and a correction by a person is expensive. And if the model has a setting for the effort of thinking, try that first: a good model with less effort is often a better bargain than changing it.

## Send less, answer less

- **Clean up:** which instructions, examples and documents bring nothing? Leave them out, and test. See [Context Engineering](/en/ai/context-engineering/).
- **Fewer pieces with RAG:** five good ones instead of twenty.
- **Short tool results.**
- **Short answers.** "At most three sentences", or a fixed form instead of flowing text. The output is the expensive part, and it also determines the waiting time.
- **`max_tokens`** as an emergency brake, and not for shortening. It cuts in the middle of the sentence.

## Do not ask at all

The cheapest call is none:

- **Remember the same question.** With 100 frequent questions, keep the finished answer. Take care that it contains nothing personal.
- **A line of code** instead of a model: a date, a sum, an email address.
- **Do not calculate again what has not changed.** Summarise a document once, and store it with a checksum of the text.

Be careful with "similar questions get the same answer". "How do I cancel?" and "How do I cancel the cancellation?" are very similar, and need different answers.

## So that it does not surprise you

1. **Costs per request** into the [log](/en/ai/trace-ai-apps/), with the function and the customer. Then you see that 3 % of the users cause 60 %.
2. **Limits:** per user and day, per task, a maximum of steps. And a hard limit at the provider.
3. **An alarm** when today costs twice as much as is usual.
4. **A price per result:** "a solved support request costs 4 cents". That can be compared with the benefit. A price per token cannot.

## In which order?

1. Measure: which function, how many tokens of which kind
2. Cache (costs no quality)
3. Batch for everything that has time (costs no quality)
4. Clean up the context (often makes it better)
5. Smaller model or less effort for simple parts, **with test cases**
6. Look at the numbers again after a week

The first four make nothing worse. That is why they come before the fifth.

## Common mistakes

- **Changing the model first.**
- **A time stamp at the front of the instructions.**
- **Assuming that the cache works**, without looking at the number.
- **Cutting examples from the prompt without testing.**
- **No limit per user.** One loop, and the monthly budget is gone in one night.

## Summary

- You mostly pay for reading the same things again. A cache makes this many times cheaper.
- It needs exactly the same beginning. Put the stable parts first, and check the number.
- Batches cost half, if nobody is waiting.
- Choose the model by task, and calculate per finished task.
- Costs per request belong in the log, with limits and an alarm.

## Check yourself

> [!QUESTION] The cache is switched on, but `cache_read_input_tokens` is always 0. What is a likely reason?
>
> - [ ] The answer is too long
> - [x] The current time is at the beginning of the instructions
> - [ ] The model is too large
>
> Every request then begins differently. Move the time to the end, to the question.

> [!QUESTION] 20,000 product descriptions are to be translated by tomorrow. What do you use?
>
> - [x] A batch
> - [ ] A call for each, as fast as possible
> - [ ] An agent
>
> Nobody is waiting for a single answer. A batch costs half, and does not run into the limits for requests per minute.

> [!QUESTION] Why does an agent with 30 steps cost much more than three times one with 10?
>
> - [ ] The model becomes more expensive over time
> - [ ] Tools cost extra
> - [x] At every step, the whole history is read again, and it keeps getting longer
>
> In our calculation, it was six times as much. With a cache, only the new part is paid at the full price.

> [!QUESTION] A small model is 40 times cheaper. When is it still more expensive?
>
> - [ ] Never
> - [x] When it needs several attempts, or people have to correct its results
> - [ ] When the questions are short
>
> What counts is the price for a finished, right result, including the working time.

**Next:** what should an AI app never do without asking? [Guardrails and Human Approval](/en/ai/guardrails/).

**Read more:** how [prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) works at one provider, with all of the rules.
