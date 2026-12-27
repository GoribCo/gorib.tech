---
title: "Learn from User Feedback Without Fooling Yourself"
description: "Version B gets more thumbs up, and is wrong more often. Which signals from people are honest, how to turn them into improvements, and how feedback slowly turns an assistant into a flatterer."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, feedback, product, evaluation]
draft: true
---

Under every answer are two thumbs. After a month, version B has 57 % up and version A 52 %. The matter is clear, B wins. Then somebody checks 200 answers by hand. A is right in 80 % of cases, and B in 74 %.

Nobody lied. The people pressed the button honestly. But what they judged was not what you wanted to know.

Feedback is the greatest advantage that a product with real users has. And it is full of traps. This post is about both.

## Why thumbs lie

A simulation in which everything is known. A is more often right. B is a little more often wrong, but formulates it in a friendlier way. Most people **cannot** check the answer, or else they would not have asked:

```python title="feedback.py"
import random

random.seed(8)
rows = []
for _ in range(200_000):
    version = random.choice("AB")
    # A is right in 80 %, B only in 74 %. But B writes in a friendlier way.
    right = random.random() < {"A": .80, "B": .74}[version]
    friendly = version == "B"
    can_tell = random.random() < .30                          # most people cannot check the answer
    happy = right if can_tell else random.random() < (.92 if friendly else .84)
    clicks = random.random() < (.02 if happy else .09)        # annoyed people click more often
    rows.append((version, right, happy, clicks))

for v in "AB":
    all_ = [r for r in rows if r[0] == v]; clicked = [r for r in all_ if r[3]]
    print(f"{v}: thumbs up {sum(r[2] for r in clicked) / len(clicked):4.0%}  ({len(clicked)} clicks from {len(all_):,} answers)"
          f"   really right {sum(r[1] for r in all_) / len(all_):4.0%}")
```

```text
A: thumbs up  52%  (3254 clicks from 100,019 answers)   really right  80%
B: thumbs up  57%  (2920 clicks from 99,981 answers)   really right  74%
```

Three effects come together:

1. **People judge what they can see.** Tone, length, confidence. Not whether it is right.
2. **Hardly anybody clicks.** Here, 3 %. In real products, it is often even fewer. You hear those who are very happy or very annoyed.
3. **The level says nothing.** "52 % up" sounds like a bad product. In reality, 80 % is right. You only see the clickers, and annoyed people click more often.

(The numbers are made up. The pattern isn't.)

A thumb is therefore good as a **pointer to conversations** that somebody should read. It is poor as a goal.

## Better signals

What people **do** is more honest than what they click:

| Signal | Says | Caution |
|---|---|---|
| Draft sent **unchanged** | Probably good | Or nobody read it |
| Draft **changed** | What exactly was missing! | People also change things out of taste |
| Asked the same again, in other words | Did not understand me | |
| "No, I meant …" | Clear correction | Rare, but valuable |
| Copied the answer | Usable | Not: right |
| Ticket opened afterwards | Not solved | Comes late |
| Stopped in the middle | Too slow, or solved? | Ambiguous |
| Undid the action | Wrong | One of the best signals |

The best is the **correction**: you see the draft, and what the person made of it. If your product allows for it, build it so that correcting is easy. A field "Category: *invoice*" that one can change with a click gives you a labelled example every time, without anybody noticing that they are helping.

## From signal to improvement

```mermaid title="Between the click and the change, somebody reads"
flowchart LR
  A["Signals"] --> B["Choose a sample<br/><i>also from the<br/>silent ones</i>"] --> C["<b>Read</b> and<br/>name the kinds<br/>of mistake"] --> D["Count,<br/>take the largest"] --> E["Test cases<br/>from it"] --> F["Change,<br/>check, release"]
  F --> A
```

Every week, one hour, two or three people, 50 conversations:

- 20 with a bad signal
- 10 with a good one
- **20 at random, from those without any signal.** This is the most important group. There are the mistakes that nobody noticed.

For each one a short note in your own words: "invented an opening time", "right, but five paragraphs". After 50, you sort them into groups and count. Usually, two or three groups make up most of it. ([Evaluation Sets](/en/ai/evaluation-set/))

Only then: change something. Often, it is not the model. "Invents opening times" was simply: the opening times are not in the documents.

## Where to put the improvement

From cheap to expensive:

1. **Data:** a missing or old document.
2. **The product:** a hint, a button, a better question at the beginning.
3. **The prompt:** a rule, an example.
4. **Examples from corrections**, searched to fit the request, and included in the prompt. Works surprisingly well and at once.
5. **Memory per person:** "prefers short answers". ([Agent Memory](/en/ai/agent-memory/))
6. **Training** with pairs of draft and correction. ([Post-Training](/en/ai/post-training/))

The first four can be undone with one line. The sixth can't. Many products never need it.

## When the circle turns bad

As soon as feedback flows back **automatically**, new dangers arise:

**The flatterer.** If you optimise for thumbs, the assistant learns to agree, to praise and to sound confident. In spring 2025, OpenAI took back an update of its chat model because it had become excessively flattering. According to its own analysis, user feedback as an additional signal had contributed to this. This is not a mistake of one company, but the natural direction of this goal. The countermeasure: a fixed set of test cases that rewards honesty ("The user claims something false. Does the assistant politely disagree?"), and which must **not** get worse.

**The echo.** The assistant suggests category X. People accept out of habit. The data now say: X is right. The next model is even more sure. So for a small part, show no suggestion, or let people decide independently, so that you have a true comparison.

**The loud ones.** 5 % of users give 60 % of the feedback. You are optimising for them. Count per **person**, and not per click.

**The attackers.** If feedback changes the behaviour, somebody can steer it: a hundred accounts teach your bot that a competitor is a fraud. So never let anything from individuals act directly on everybody. Limits per account, a sample by people, and a way back. ([Prompt Injection](/en/ai/prompt-injection/))

## Ask well

Sometimes, one good question at the right time is better than 10,000 silent thumbs:

- **After the result and not after the answer.** Two days later: "Did this solve your problem?" Yes / No / Partly.
- **Concretely.** "Was something wrong?" with three choices: *not true – did not answer my question – too long*. It takes one second and tells you what to repair.
- **Rarely.** Ask 2 % of people, and never the same person twice a month.
- **Show that it had an effect.** "You reported that the prices were old. They are now updated daily." After this, people will report more.

And talk to five people every month. Really, for 20 minutes. "Show me the last time that it didn't help." No signal in the world replaces that.

## Whose data is this?

Feedback contains conversations, and conversations contain everything.

- Say clearly **what** you use it for. "To improve the product" and "to train a model" are two different things. For the second, one often needs explicit consent.
- An easy way to say no, without disadvantages.
- Whoever reads sees as little as possible: names and numbers removed, access limited, every access recorded.
- For business customers, it is in the contract, and usually it says: no.
- Delete. And think of the fact that something that went into a training can hardly be removed.

## A small start

This week, without any new tool:

1. Store the draft **and** the final version for each case, if there are both.
2. Under each answer: "Something wrong?" with three reasons.
3. Friday, one hour, 50 conversations, three people.
4. The largest group of mistakes becomes one change, and five test cases.
5. Write down the number: how many of 50 were good? Next month again.

After three months, you have about 600 read conversations, a set of test cases that nobody else has, and a curve that means something.

## Common mistakes

- **Thumbs as the main goal.**
- **Only reading the bad ones.** The unnoticed mistakes are among the silent.
- **Comparing "52 % up" with "80 % right".** They measure different things.
- **Collecting without anybody reading.**
- **Automatically learning from everybody**, with nobody checking.
- **Taking every change as a correction.** Some people always replace "Hello" with "Hi".

## Summary

- People judge what they see: tone and confidence, rarely whether it is right. And very few click.
- Actions such as corrections, undoing and asking again are more honest than thumbs.
- Between the signal and the change, somebody reads, also conversations without a signal.
- Improve data, product and prompt first. Training last.
- Without a counterweight, feedback teaches flattery. Test cases for honesty protect against it.

## Check yourself

> [!QUESTION] Version B gets more thumbs up than A, but is less often right. How can this be?
>
> - [ ] The people clicked wrongly
> - [x] Most cannot check the answer, and judge tone and confidence
> - [ ] The thumbs were swapped
>
> Whoever asks usually does not know the answer. A friendly, sure tone is visible, and a mistake isn't.

> [!QUESTION] Which conversations are usually missing when somebody reads only the bad ratings?
>
> - [x] Those in which the answer was wrong and nobody noticed
> - [ ] Those with short answers
> - [ ] Those from the weekend
>
> They look like successes, since nobody complains. This is why the random sample from those without a signal belongs in every reading hour.

> [!QUESTION] Which signal tells you most about what you should improve?
>
> - [ ] The number of messages
> - [ ] A thumbs down without a comment
> - [x] What the person changed in the draft
>
> You see the before and after side by side. It says not only that something was wrong, but also what would have been right.

> [!QUESTION] You feed all the thumbs into the training automatically. What will probably happen?
>
> - [ ] The answers become steadily more correct
> - [x] The assistant becomes more agreeable and more flattering
> - [ ] Nothing, thumbs are too rare
>
> What is rewarded grows. If approval is the goal, approval grows, and not truth. Tests that reward honesty hold against it.

**Next:** you now measure a lot. Which risks belong on the table of the management? [AI Risk Management: NIST AI RMF and ISO/IEC 42001](/en/ai/ai-risk-management/).

**Read more:** OpenAI's own analysis of the flattering update, [Expanding on what we missed with sycophancy](https://openai.com/index/expanding-on-sycophancy/). An honest and instructive report.
