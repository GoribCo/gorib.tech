---
title: "Build an Evaluation Set from Real Cases"
description: "'It feels better' is not a result. How to turn real conversations into a set of test cases, how many you need, and how to tell progress from luck, with a script of 20 lines."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, evaluation, testing]
draft: true
---

You have changed a sentence in the prompt. You try three questions, and the answers look better. You release it. A week later, somebody complains about something that used to work.

In [Your First Evaluation](/en/ai/first-evaluation/), you wrote twelve cases and let a script count. That is the right beginning. But the twelve cases came from your own head, and customers write differently from you. This post shows how to build a set that you can trust for decisions.

## Read first, then measure

The most useful step needs no tool: **read 50 to 100 real conversations**, one after another. Not the summary, but the conversations themselves.

For each one, write down two things: was it good, yes or no? And if not: **what was the first thing that went wrong?**

```text
id     good?  what went wrong first
c-101  yes
c-102  no     asked for the order number, although it was in the question
c-103  no     used the delivery rules for abroad, customer lives here
c-104  yes
c-105  no     asked for the order number, although it was in the question
c-106  no     friendly, but does not say what to do now
```

Only afterwards, form groups from the notes, and count:

| Group | Count (example) |
|---|---|
| Asks for something that it already has | 14 |
| Wrong rule used | 9 |
| No next step | 6 |
| Wrong language | 2 |

Now you know what to work on, and what your cases have to contain. If you begin with ready-made measures such as "helpfulness: 4.2", you learn neither.

You do not have an app yet, or no data? Then collect questions from emails, from the search on your website, or from the people in support. As a last resort, let a model write questions, but give it roles ("in a hurry, writes on the phone, with typing mistakes"), and replace them with real ones as soon as you can.

> [!IMPORTANT]
> Real conversations contain personal data. Remove names, addresses and numbers **before** they get into a file in the repository, and check whether you may use them for this. See [Personal Data in Pipelines](/en/data-engineering/personal-data-in-pipelines/).

## What belongs in the set?

```mermaid title="A good set is a mixture"
flowchart LR
  A["Ordinary cases<br/>as often as in real life"] --> S["Evaluation set"]
  B["Every mistake that<br/>has really happened"] --> S
  C["Rare but bad cases:<br/>money, health, attacks"] --> S
  D["Cases without an answer:<br/>'I don't know' is right"] --> S
```

People forget the fourth group most often. If each of your questions has an answer in the documents, you will never notice that the assistant invents something when there is none.

Give every case a **label** ("delivery", "attack", "no answer", "Spanish"). A total of 90 % can hide that the Spanish cases are at 60 %.

```json title="cases.jsonl"
{"id": "c-102", "labels": ["delivery"], "input": "Hi, where is 4711? Ordered last week", "must": ["looks up order 4711"], "must_not": ["asks for the order number"]}
{"id": "c-140", "labels": ["no answer"], "input": "Do you also have shops in Norway?", "must": ["says that it does not know"], "must_not": ["yes", "no"]}
```

Notice what is written there: not **the** right answer, but what has to be in it and what must not. There are many good answers, and only few properties that count.

## How do you check?

From cheap to expensive. Take the first one that works:

1. **Code.** Is the JSON valid? Is the number right? Was the correct tool called? Is a forbidden word in it? Fast, free, and always the same.
2. **A model as a judge**, for things such as "names a next step". It needs its own test: see [Use a Model as a Judge](/en/ai/model-as-judge/).
3. **A person.** For the hard cases, and to check the judge.

Always check **one** thing per question, with yes or no. "How good is it from 1 to 10?" gives numbers that nobody can explain. "Does the answer name a date?" does.

And look at more than the final answer. With an [agent](/en/ai/agent-loop/), what counts is the **effect**: is the refund in the table, with the correct amount? The way there may vary.

## How many cases do you need?

If 42 of 50 cases are right, that is 84 %. But you only have a sample. How far could the true value be from it?

```python title="compare.py"
from math import comb, sqrt

def range95(right, total):
    """Where the true rate probably lies (Wilson interval)."""
    z, p = 1.96, right / total
    middle = (p + z * z / (2 * total)) / (1 + z * z / total)
    half = z * sqrt(p * (1 - p) / total + z * z / (4 * total**2)) / (1 + z * z / total)
    return f"{right}/{total} = {p:.0%}, probably between {middle - half:.0%} and {middle + half:.0%}"

def compare(old, new):
    """old and new: for each case True or False, in the same order."""
    better = sum(n and not o for o, n in zip(old, new))
    worse = sum(o and not n for o, n in zip(old, new))
    total = better + worse
    chance = min(1, 2 * sum(comb(total, k) for k in range(max(better, worse), total + 1)) / 2**total)
    return f"{better} better, {worse} worse, by pure chance in {chance:.0%} of all tries"
```

```text
21/25 = 84%, probably between 65% and 94%
42/50 = 84%, probably between 71% and 92%
84/100 = 84%, probably between 76% and 90%
168/200 = 84%, probably between 78% and 88%
420/500 = 84%, probably between 81% and 87%
```

With 25 cases, 84 % can also be 65 %. Whoever celebrates a step from 84 to 88 % there is celebrating chance.

For the question "is the new version better?", there is a stronger way: let both versions answer **the same** cases, and look only at those where they differ. If neither is better, the differences are like tossing a coin. The function `compare` calculates how probable it is that luck alone gives a result this clear:

```text
50 cases:   5 better, 2 worse, by pure chance in 45% of all tries
100 cases: 12 better, 2 worse, by pure chance in 1% of all tries
100 cases:  9 better, 6 worse, by pure chance in 61% of all tries
```

The first and the third say nothing. The second is a real step. A usual limit is 5 %.

So start with 30 to 50 cases, to find big mistakes. For fine decisions, you need a few hundred. And always **read** the cases that became worse: perhaps they are exactly the ones that matter.

One more thing: models do not always answer in the same way. Run important cases three to five times. A case that is right three times out of five is not "right".

## Do not learn the exam by heart

If you change the prompt until all 50 cases are right, then you have a prompt for these 50 cases. So divide:

- **Working set** (about two thirds): you look at it, and improve with it.
- **Test set** (one third): you only run it before a release, and do **not** read the single cases.

If the working set is at 95 % and the test set at 80 %, you have learned by heart. Never put cases of the set as examples into the prompt, either.

## Keep it alive

- **Every real mistake becomes a case**, before you repair it. Exactly as with [tests for code](/en/programming/testing-your-code/).
- Every month, take 20 new real conversations. Customers ask different things in December than in June.
- Cases that all versions have solved for months tell you nothing new. Keep a few as protection, and look for harder ones.
- Keep the set in Git, next to the prompt. If the rules of the shop change, the cases change too.
- Run it automatically when a prompt, a model or the search changes. A small set for every change, the large one each night.

Write down with each result: the version of the prompt, the model, the date, the costs and the time. "Better" can also mean "twice as expensive".

## Common mistakes

- **Only invented questions**, all polite and without typing mistakes.
- **One total number** without groups.
- **A scale from 1 to 10**, and nobody knows what a 6 is.
- **Too few cases for a small difference.**
- **The evaluation set as examples in the prompt.**
- **Buying a tool before reading 50 conversations.**

## Summary

- First read real conversations and note the first mistake. The groups show what counts.
- A mixture of ordinary, broken, dangerous and unanswerable cases, each with a label.
- Check with code where possible, with yes or no, one thing at a time.
- 50 cases find big mistakes. For small differences, compare the same cases in pairs, and calculate the chance.
- Working set and test set stay separate, and every real mistake becomes a new case.

## Check yourself

> [!QUESTION] What do you do first when you want to build a set?
>
> - [ ] Compare tools for evaluation
> - [x] Read real conversations and write down the first mistake of each
> - [ ] Let a model write 1,000 questions
>
> Only by reading do you learn which mistakes really happen. Your cases and checks follow from this.

> [!QUESTION] The new prompt gets 44 of 50, and the old one 42 of 50. Is it better?
>
> - [ ] Yes, by 4 percentage points
> - [ ] No, it is worse
> - [x] You cannot say that from this. The difference is easily explained by chance
>
> With 50 cases, the range is about 20 points wide. Look at the cases that differ, and take more of them.

> [!QUESTION] Why do questions without an answer belong in the set?
>
> - [x] Otherwise you do not notice that the assistant invents things
> - [ ] They make the set larger
> - [ ] They are cheaper to run
>
> "I don't know" is a correct answer that has to be tested too.

> [!QUESTION] The working set is at 96 %, the test set at 79 %. What happened?
>
> - [ ] The test set has mistakes, delete it
> - [x] The prompt was fitted to the cases of the working set
> - [ ] The model became worse in the meantime
>
> That is exactly what the separate set is for. The 79 % are closer to what your users see.

**Next:** many properties cannot be checked with code. For this, there is a second model, with its own weaknesses. [Use a Model as a Judge, Carefully](/en/ai/model-as-judge/).

**Read more:** [answers to common questions about evaluation](https://hamel.dev/blog/posts/evals-faq/) by Hamel Husain and Shreya Shankar.
