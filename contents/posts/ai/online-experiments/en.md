---
title: "Online Experiments for AI Features"
description: "The new assistant is better in every test, and people use it less. How to find out with an A/B test, how many people you need, and why looking every day invents winners."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, experiments, statistics, product]
draft: true
---

In the evaluation, the new version is clearly ahead: 88 % right answers instead of 81 %. You switch it on for everybody. After two weeks, fewer people ask a second question, and support gets more tickets. Is it because of the new version? Or because of the holidays? Or because the answers are right, but take three seconds longer?

You cannot find out any more, because there is nothing to compare with. For this there is the **A/B test**: at the same time, by chance, one half gets the old one and the other half the new.

The tests from [An Evaluation Platform](/en/ai/evaluation-platform/) tell you whether answers are **good**. An experiment tells you whether they **help**. You need both, in this order.

## The path of a change

```mermaid title="Each step answers a different question"
flowchart LR
  A["<b>Test cases</b><br/>Is it right?"] --> B["<b>In the background</b><br/>Does it hold with<br/>real requests?"] --> C["<b>5 % of people</b><br/>Does anything<br/>break?"] --> D["<b>A/B test</b><br/>Does it help?"] --> E["For everybody,<br/>5 % stay on<br/>the old one"]
```

**In the background** (*shadow*) means: the new one also answers real requests, but nobody sees it. You compare quality, cost and time. Take care with agents: the background version must not trigger any effects.

The step with 5 % is not an experiment, but a safety net. ([Canary and Feature Flags](/en/cloud-devops/canary-and-feature-flags/))

## Before you start: one page

```markdown title="experiment-14.md"
**Change:** answers with sources, instead of without
**Assumption:** people trust the answers more, and open fewer tickets
**One main number:** share of conversations without a ticket within 3 days
**Must not get worse:** time to first word, cost per conversation, reports of wrong answers
**Smallest effect that interests us:** +5 points (from 60 % to 65 %)
**Needed:** 1,470 people per version → about 16 days
**Decision:** if better, for everybody. If no difference: do not introduce it, since it costs more.
```

The last line before the start is what matters. Afterwards, everybody finds an explanation why the result actually speaks for their idea.

## How many people?

Fewer than you think are needed for large effects, and many more for small ones:

```python title="size.py"
from math import ceil

def per_group(now, better):
    """How many people per version, so that one notices the difference in 80 % of cases (error 5 %)."""
    average = (now + better) / 2
    return ceil(2 * average * (1 - average) * (1.96 + 0.84) ** 2 / (better - now) ** 2)

for now, better in ((.60, .70), (.60, .65), (.60, .62), (.05, .055)):
    print(f"from {now:.1%} to {better:.1%}: {per_group(now, better):7,} per version")
```

```text
from 60.0% to 70.0%:     357 per version
from 60.0% to 65.0%:   1,470 per version
from 60.0% to 62.0%:   9,326 per version
from 5.0% to 5.5%:  31,200 per version
```

Halving the effect needs about **four times** as many people. That leads to three honest consequences:

- With 300 users a week, you can only prove large effects. Then make **large** changes, or talk to ten people instead. This is not worse. It is the right tool.
- Do not test wordings of a button if you have 2,000 visitors.
- "We saw no difference" often means "We could not have seen any".

## Do not look every day

This is the most frequent mistake in practice. The program compares two versions that are **exactly the same**, a thousand times. How often is a winner reported?

```python title="peek.py"
import math, random

random.seed(5)
def significant(a, na, b, nb):
    p = (a + b) / (na + nb); se = math.sqrt(p * (1 - p) * (1 / na + 1 / nb))
    return se > 0 and abs(a / na - b / nb) / se > 1.96               # "95 % sure"

def experiment(days, per_day, look_every_day):
    a = b = n = 0
    for day in range(days):                                          # both versions are THE SAME
        a += sum(random.random() < 0.10 for _ in range(per_day))
        b += sum(random.random() < 0.10 for _ in range(per_day)); n += per_day
        if look_every_day and significant(a, n, b, n): return True
    return significant(a, n, b, n)

runs = 1000
for look in (False, True):
    wrong = sum(experiment(20, 200, look) for _ in range(runs)) / runs
    print(f"{'looked every day' if look else 'looked once, at the end':25} 'winner' although there is none: {wrong:.0%}")
```

```text
looked once, at the end   'winner' although there is none: 4%
looked every day          'winner' although there is none: 26%
```

Whoever looks once at the end is wrong in about 5 % of cases, as expected. Whoever looks **every day** and stops as soon as it is "significant" finds a winner that does not exist in one of four experiments.

The reason: the numbers fluctuate, and at some point, they briefly cross the line by chance. Whoever stops exactly then has caught chance.

So: fix the duration beforehand, and decide at the end. Watch for **damage** every day, though: if errors shoot up, stop at once. If you really need to be able to look at any time, there are methods for it (*sequential testing*), built into many tools. Just do not calculate it yourself with the normal formula.

Always run for **whole weeks**. On Mondays, other people ask other things than on Sundays.

## What is special about AI

**Distribute by person, and not by request.** If somebody gets a different version with every question, they experience a confusing assistant, and you measure a mixture. If people work together (one team, one document), distribute by team.

**The number to measure is difficult.** Which one do you take?

| Number | Trap |
|---|---|
| Number of messages | More could mean: helpful, **or**: had to ask again |
| Length of the conversation | The same |
| Thumbs up | Few click, and rather for friendliness than for being right ([Learn from Feedback](/en/ai/learn-from-feedback/)) |
| Answer accepted / copied | Better. But accepted does not mean right |
| **Task done** without help | Best. Often only visible after days |
| Came back in week 4 | Good, but slow |

Look for the number that comes closest to "The problem is solved". Then check with 50 conversations by hand whether it really means that.

**Quality and speed get mixed up.** The new one is better **and** slower. If the result is zero, both may have cancelled each other out. Then test separately: the old one, artificially slowed, would be an honest comparison.

**The novelty.** A new function is tried out by everybody in the first week. Look at the numbers of the second and third weeks separately.

**Both versions change.** If the provider updates the model during the test, you are comparing something different from what you think. Use fixed versions.

**They influence each other.** If both versions use the same [cache](/en/ai/lower-ai-costs/), the same limits on requests, or learn from the same memory, then the groups are not separate.

## Evaluate

1. **First check the distribution.** 50 : 50 planned, but 5,300 to 4,700 arrived? Then something is broken (the slow version loses people before they are counted), and the result is worthless, however beautiful it is.
2. **The main number**, with a range: "+3.1 points, probably between +0.8 and +5.4".
3. **What must not get worse.**
4. **A few groups fixed beforehand:** new and old customers, languages. If you look at 20 groups afterwards, one will always be "significant". That is an idea for the next test, and not a result.
5. **Read conversations.** 30 from each version. The number tells you **that**, and the conversations tell you **why**.

And then decide as agreed. "No difference" is a result: take the cheaper, simpler one. In companies that test a lot, a large part of the ideas brings nothing. This is not a failure. Without a test, you would have built and maintained all of them.

## May you do this?

- People should not suffer harm from being in the wrong group. With health, money or emergencies, the test cases come first, and then very small steps.
- For changes that affect feelings or behaviour, ask: would we be happy to explain this publicly?
- In some areas and countries, consent is necessary. The rules on privacy apply to the experiment data as well.
- What you must not do: test whether people notice that something is **wrong**.

## Too few users?

Then you can still learn something:

- **Before and after**, with great caution: write down what else has changed.
- **Alternate:** one week old, one week new, several times.
- **Side by side:** 20 people see both answers without knowing which is which. That already gives a clear picture.
- **Watch five people** while they use it. For most small products, this is by far the best way.

## Common mistakes

- **Stopping as soon as it looks good.**
- **No main number**, but twelve, one of which always wins.
- **Skipping the test cases** and experimenting on people.
- **Distributing per request.**
- **Measuring activity instead of success.**
- **"Not significant" read as "the same".**

## Summary

- Test cases show whether something is right, and an experiment shows whether it helps. First one, then the other.
- Before the start, fix: one main number, protective numbers, the smallest interesting effect, duration, decision.
- Half the effect needs four times the people. With few users, watching and asking are better.
- Looking every day and stopping at a "winner" finds winners that do not exist.
- Distribute by person, first check the distribution, and read conversations.

## Check yourself

> [!QUESTION] On day 6 of 20, the new version is "significantly" better. A colleague wants to stop and introduce it. What do you say?
>
> - [ ] Good, the proof is there
> - [x] We decide on day 20, as agreed. Whoever stops at the first good moment often catches chance
> - [ ] We stop, but call it preliminary
>
> In the example, daily looking raised the false alarms from 4 to 26 %. Only damage is a reason to stop early.

> [!QUESTION] In the test, people send 20 % more messages. Is the assistant better?
>
> - [x] Unclear, perhaps they have to ask more often. Look at whether tasks are solved, and read conversations
> - [ ] Yes, more use is better
> - [ ] No, fewer messages are always better
>
> Activity can mean joy or annoyance. A good number is close to "problem solved".

> [!QUESTION] Planned were 50 : 50, but 5,300 to 4,700 people were counted. What now?
>
> - [ ] Evaluate, the difference is small
> - [ ] Randomly delete 600 from the larger group
> - [x] Do not evaluate, but look for the fault in the distribution or counting
>
> With so many people, this is no longer chance. Certain people are missing in one group, and thus the comparison is distorted.

> [!QUESTION] You have 200 users a week and an idea for a small improvement. What is sensible?
>
> - [ ] An A/B test over two years
> - [x] Watch a few people and compare answers side by side
> - [ ] An A/B test over one week, it will show a direction
>
> Small effects cannot be seen with so few people. A direction from one week is mostly noise.

**Next:** people also tell you directly what they think: with thumbs, corrections and silence. [Learn from User Feedback Without Fooling Yourself](/en/ai/learn-from-feedback/).

**Read more:** Evan Miller's [How Not To Run an A/B Test](https://www.evanmiller.org/how-not-to-run-an-ab-test.html), short and unforgettable, and [exp-platform.com](https://exp-platform.com/) with experience from very many experiments.
