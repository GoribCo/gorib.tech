---
title: "An Evaluation Platform for Many Teams"
description: "Five teams, five spreadsheets, and nobody can say whether the new model is better. What belongs in a common place, what stays with the teams, and how to tell a real improvement from luck."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, evaluation, platform, testing]
draft: true
---

Your provider announces: the model you use will be switched off in 60 days. There is a successor. "Can we switch?" you ask the five teams. Team 1 has a spreadsheet with 40 cases, from March. Team 2 "looks at it by eye". Team 3 has a good script that only one person understands, and they are on holiday. Teams 4 and 5 ask what exactly you mean by evaluation.

In 60 days, you have to be able to answer this question with numbers. And in six months again.

How **one** team builds test cases is in [Evaluation Sets](/en/ai/evaluation-set/). Here it is about what you do when it is many.

## What is common, and what isn't?

```mermaid title="Common tools, own standards"
flowchart TB
  subgraph P["Platform: once for all"]
    A["Run cases<br/><i>in parallel, repeatable</i>"]
    B["Store results<br/><i>with all versions</i>"]
    C["Compare,<br/>with uncertainty"]
    D["Collect cases<br/>from operation"]
  end
  subgraph T["Teams: each its own"]
    E["The cases"]
    F["What is 'good'?"]
    G["Which limit<br/>stops a release?"]
  end
  T --> P
```

The most frequent mistake of such platforms is a **common score**: "Quality 82". Nobody knows what to do with it. What is good for a legal search is irrelevant for a chat about recipes. The platform takes care of the tedious things, and the teams keep the judgement.

## The smallest useful version

It does not need a purchased product to begin with. A folder per task, in the repository of the team:

```text
evals/extract_invoice/
  cases.jsonl        one case per line: input, expected, tags, source
  checks.py          functions: answer → right or wrong, with a reason
  config.yaml        limits: what must never get worse
```

And one command that everybody has: `evals run extract_invoice --model new --compare main`. It writes every single result into one common table:

| Column | Why |
|---|---|
| case, task, tags | What was tested? |
| model, prompt version, code version, settings | What exactly was running? |
| data version | Which documents did the search know? |
| answer, right, reason | Result |
| tokens, duration, cost | Quality alone is not enough |
| judge version | If the judge changes, old numbers are not comparable |

With this table, you can answer nearly every later question. Without the version columns, it is worthless after a month.

There are many finished tools for this, open source as well as paid. A good test for choosing: can you get your cases and results out at any time as simple files?

## Better, or luck?

Old version: 75.0 % of 200 cases. New one: 82.5 %. Is that progress? The answers fluctuate, and 200 is not many. So calculate how much the number could vary by chance. And calculate it **per case**, as both got the same ones:

```python title="paired.py"
import random

random.seed(4)
# 200 cases, right (1) or wrong (0): both systems got the SAME cases
old = [int(random.random() < 0.80) for _ in range(200)]
new = [int(random.random() < (0.97 if o else 0.35)) for o in old]

def interval(values, rounds=5000):
    """Bootstrap: draw the cases again and again, and look at how much the average varies."""
    n = len(values); means = sorted(sum(random.choices(values, k=n)) / n for _ in range(rounds))
    return means[int(rounds * .025)], means[int(rounds * .975)]

for name, v in (("old", old), ("new", new)):
    low, high = interval(v); print(f"{name}: {sum(v) / 200:.1%}   (probably between {low:.0%} and {high:.0%})")
diff = [n - o for n, o in zip(new, old)]
low, high = interval(diff)
print(f"difference per case: {sum(diff) / 200:+.1%}   (probably between {low:+.1%} and {high:+.1%})")
print("newly right:", diff.count(1), "| newly WRONG:", diff.count(-1))
```

```text
old: 75.0%   (probably between 69% and 81%)
new: 82.5%   (probably between 77% and 88%)
difference per case: +7.5%   (probably between +3.0% and +12.0%)
newly right: 19 | newly WRONG: 4
```

Look at the first two lines: the ranges overlap (69–81 and 77–88). So one could think: not certain. But the third compares case by case, and is clear: between +3 and +12. The comparison per case is much sharper, because easy and difficult cases no longer disturb it.

And then the last line, which is the most important for the decision: **four cases were right before, and are wrong now**. Read these four. If one of them is an emergency number that is now missing, then +7.5 % is not worth it.

Three rules for all teams:

- Never report a number without a range or number of cases.
- Always list "newly wrong".
- Models answer differently each time. Run important sets three times, and look at how many cases tip back and forth.

> [!NOTE]
> If you try out 20 variants of a prompt, and take the best, some of its lead is luck. Therefore keep a part of the cases that you only touch right before the release.

## Which kind of check?

Suggest this order to the teams, and supply finished building blocks:

1. **Code:** right format, field equal, number in the range, quote present, tests green.
2. **Comparison with a known answer**, tolerant of wording.
3. **A judge model** with one clear yes-or-no question. Only after it has been compared with people: do they agree in 90 % of 100 cases? ([Models as Judges](/en/ai/model-as-judge/))
4. **People**, for samples and for everything new.

For agents, check mainly the **final state** (is the booking in the system? exactly once?) and not the way there. There are many right ways. In addition, a few prohibitions: never called a certain tool, stayed below the budget. That needs a test environment that is reset before each case.

## Where do cases come from?

The best come from operation, and a platform can make this easy: a button in the [trace](/en/ai/trace-ai-apps/), "make a test case of this". Behind it:

- Personal data is removed, or replaced by invented data. Not optional.
- Somebody who knows the subject enters the right answer.
- Tags: language, kind, "from an incident on 3 June".

**Every incident becomes a case.** After a year, this is your most valuable collection, and nobody can buy it.

And watch the mix. If 90 % of cases are in English, but 40 % of your users write in Bangla, then the average hides the truth. Report **per group**: per language, per kind, per customer type.

## In the daily work

| When | What | How long |
|---|---|---|
| At every change of prompt or code | 30–50 quick cases, stops the merge | under 5 minutes |
| At night | Everything, with several runs | hours |
| New model | Everything, all teams, side by side | one day |
| In operation | 1 % sample, judged afterwards | continuously |

What stops a release? Not "the average fell by 0.4", as this would trigger constantly by chance. But: a **must case** fails (a short list, each one with a story), or the decline is clearly larger than chance.

And the costs: evaluations can become expensive. With [batches](/en/ai/lower-ai-costs/), the nightly run costs half, and answers that have not changed do not have to be calculated again.

## The question from the beginning

With this, "Can we switch to the new model?" becomes a day's work:

1. All tasks, old against new, same prompt.
2. One page: per task better, equal, worse, with range, cost, duration.
3. "Newly wrong" to the respective team. They adapt their prompt, usually half a day.
4. Each team decides **for itself** and signs.

And you do this not only when you have to. Whoever can test a new model in a day benefits from every price cut.

## Bringing it to people

- Begin with **one** team that has a real problem right now. Help them for two weeks. Their success is your advertising.
- The first run must work in 15 minutes, with an example that can be copied.
- Do not make a ranking of the teams. Otherwise, everybody chooses easy cases.
- Offer an hour a week in which people read wrong answers **together**. This brings more than any dashboard.
- Three rules are compulsory, everything else is an offer: test cases before the release, version noted, incidents become cases.

As with every platform: it is good if people would use it voluntarily. ([Golden Paths](/en/cloud-devops/golden-paths/))

## Common mistakes

- **One score for everything.**
- **Building the interface first.** The table and the command come first.
- **Changing the judge**, and comparing with old numbers.
- **Never reading**, only counting.
- **Set of cases from two years ago.** It is at 99 %, and says nothing any more.
- **Training or optimising with the test cases.**

## Summary

- The platform runs, stores and compares. The teams own the cases and decide what is good.
- Write down every single result with all the versions. A table is enough for the beginning.
- Compare case by case and with a range, and always read what is newly wrong.
- Good cases come from operation and from incidents, and are reported per group.
- The test of the platform: can you judge a new model for all the tasks within a day?

## Check yourself

> [!QUESTION] The ranges of old (69–81 %) and new (77–88 %) overlap. Is the improvement therefore uncertain?
>
> - [ ] Yes, overlapping always means: no difference
> - [x] Not necessarily, both got the same cases, so one compares per case, and that is clear here
> - [ ] One would first have to use another model as a judge
>
> The difference per case lies between +3 and +12 points. The comparison of pairs removes the fluctuation caused by easy and difficult cases.

> [!QUESTION] The new version is 7.5 points better. What do you do before the release?
>
> - [x] Read the cases that were right before and are now wrong
> - [ ] Nothing, better is better
> - [ ] Delete the cases that are now wrong
>
> The average hides what is lost. Four new mistakes can be harmless, or concern exactly what must never go wrong.

> [!QUESTION] Management wants a common quality number for all five teams. What do you suggest?
>
> - [ ] The average of all the tasks
> - [ ] The number of test cases
> - [x] Per task its own measure with a limit, and an overview of which ones are above it
>
> An average of legal search and recipe chat means nothing. A list "4 of 5 meet their goal, and this one doesn't because …" helps with deciding.

> [!QUESTION] How do you test an agent that makes bookings?
>
> - [ ] By comparing its steps with a model solution
> - [x] By looking at the final state in a test system that is reset beforehand
> - [ ] By asking whether it was successful
>
> Several ways can be right. What counts is whether exactly the right booking is there at the end. The agent's own report is no proof.

**Next:** in the tests, the new one is better. Is it also better for real people? [Online Experiments for AI Features](/en/ai/online-experiments/).

**Read more:** Hamel Husain and Shreya Shankar's [questions and answers on AI evaluation](https://hamel.dev/blog/posts/evals-faq/), from many real projects.
