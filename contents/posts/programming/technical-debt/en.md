---
title: "Technical Debt: Measure It, Explain It, Pay It"
description: "'We have to tidy up' convinces nobody. How to find the debts that really cost interest, how to express them in days and money, and how to pay them back without stopping everything."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, maintenance, leadership, refactoring]
draft: true
---

"We need three months to pay back technical debt." Management hears: "We want to work for three months without anything coming out." The answer is no. In a year, everything takes twice as long, and nobody understands why.

Both sides are doing their job. What is missing is a translation. The metaphor of *debt*, which comes from Ward Cunningham, was invented for exactly this: you can take on debt in order to be faster **now**. But then you pay interest, with every change, until you pay it back.

## What is debt, and what is not?

Not everything that annoys you is debt. The useful question is: **does it cost interest?** So does it make future work slower or more dangerous?

- Ugly code that nobody has touched for four years, and that runs: **no interest**. Leave it.
- A module that is changed every week, and each time something breaks in it: **high interest**.
- An old version of the framework: no interest today, and suddenly a lot when the security updates end.
- "I would write it differently today": taste. No debt.

And debts come into being in different ways. Martin Fowler divides them by two questions:

| | Deliberately | Without knowing |
|---|---|---|
| **Sensible** | "We release now, and tidy up in April." In writing | "Now we know how we should have built it" |
| **Careless** | "We have no time for tests" | "What is a module?" |

Top left is a good tool. Top right is unavoidable, since you learn while building. The bottom row is not a loan but a leak.

## Find where it really hurts

Not by feeling. Everybody has a favourite enemy in the code. Look at what is **changed often** and is **complicated** at the same time:

```bash
git log --since="1 year ago" --name-only --format= -- src | sort | uniq -c | sort -rn | head -20
```

These are the files with the most changes. Next to each, write how large it is. In almost every project, a small share of the files gets most of the changes. **Only there** is tidying up worth it.

```mermaid title="Tidy up only at the top right"
quadrantChart
  title Where are the interest payments?
  x-axis Rarely changed --> Often changed
  y-axis Simple --> Complicated
  quadrant-1 Pay back first
  quadrant-2 Leave alone
  quadrant-3 Forget it
  quadrant-4 Fine as it is
  prices.ts: [0.85, 0.9]
  checkout.ts: [0.75, 0.7]
  old-import.ts: [0.12, 0.88]
  texts.ts: [0.9, 0.15]
  colours.ts: [0.2, 0.2]
```

`old-import.ts` is horrible. But nobody ever has to go in there. `prices.ts` is where the money is lost.

Further traces:

- Where do **mistakes** come from? Which files appear in the repairs?
- Which files are always changed **together**, although they should have nothing to do with each other?
- What do people say in the [retrospective](/en/cloud-devops/blameless-postmortems/)? "I didn't dare to do it" is a very precise measurement.
- How long does a new person need for their first change there?

## Translate into days

Management cannot do anything with "high cyclomatic complexity". But it can with this:

> "In the last quarter, we had 14 changes to the prices. On average, each took 6 days. Comparable changes elsewhere take 2. That is **56 days** in a quarter. In addition, there were 4 failures. We estimate 25 days to divide the module. If that brings half, it has paid off after one quarter."

Interest, amount of the debt, date of repayment. Everybody who has ever had a loan understands this.

The numbers are estimates, and that is fine if you say so. Take them from real tickets, and not from your feelings. And afterwards, **check** it: did it really become faster? If you can show it once, the next conversation will be much easier.

What also works: connect it with something that the business wants. "For the three new payment methods, we have to go in there anyway. If we divide it first, the second and the third are done in half the time."

## Pay it back, in four ways

**1. In passing.** Whoever changes something leaves it a little better: a clearer name, a missing test. No ticket, no question. Keep it small, and put it in its own commit. That covers most of it.

**2. Before the feature.** "First make the change easy, then make the easy change" (Kent Beck). The tidying up is part of the estimate, and not a separate wish. That is the most honest way, because the benefit comes at once.

**3. A fixed share.** For example 15 to 20 % of the time, permanently, and **the team** decides what for. No justification each time. This only works if it is not given up at the first time pressure.

**4. A project**, for the large things. With a goal, a limit and an end: "By June, there is only one price calculation." Never "we tidy up". And in [steps that can each be released](/en/system-design/replace-a-legacy-system/), so that it can be stopped at any time.

What you should not do: a "tidying-up month" for everything. Everybody tidies up what they do not like, and afterwards, nothing has become measurably faster.

## A list that does not grow old

A list with 200 debts is a graveyard. Better: **at most ten**, visible to everybody, each with four lines:

```markdown
## Prices are calculated in three places
Interest:   about 4 extra days per change, 14 changes in the last quarter
Risk:       two wrong invoices in February
Repayment:  about 25 days, in 4 steps
When:       before the new payment methods in May
```

Look at it once a quarter. What has cost nothing for a year is crossed out. If it is really bad, it will come back by itself.

And for debts taken on **deliberately**, right at the moment of taking them on: what, why, until when. A [decision record](/en/system-design/architecture-decision-records/) is ideal. "We leave out the check, since there are only 20 customers so far. Must be done **before** the public release." A `// TODO` without a name and a date is not a loan, but a hope.

## Take on less

- **Tests and review** are not a luxury. They keep the interest low.
- **Do not build ahead.** A clever general solution that nobody needs is also debt. You pay interest on it with every change.
- **Delete.** Code that does not exist costs nothing. Unused functions, old switches, dead branches: this is the only repayment that takes ten minutes.
- **Update a little every week**, instead of everything every two years. ([Dependencies](/en/programming/breaking-changes/))

And with AI assistants, there is a new source: they produce code faster than somebody understands it. Code that nobody in the team can explain is debt from the first day, even if it runs. ([Standards for a Team That Uses AI](/en/programming/engineering-standards-with-ai/))

## Zero is not the goal

A project without any debt was probably too slow. Before you know whether anybody wants the product, perfect code is a waste. A prototype that is thrown away does not have to pay anything back.

What counts is that you **know** what you owe, that you decided it, and that the interest does not eat you up.

## Common mistakes

- **Calling everything debt** that you do not like.
- **Tidying up where nobody ever goes.**
- **Arguing with technical terms.**
- **Rewriting everything**, instead of tackling the most expensive part.
- **A list with 200 entries.**
- **Not checking whether it helped.**

## Summary

- Debt is what makes future work slower or more dangerous. The rest is taste.
- Look at what is changed often **and** is complicated.
- Express it in days, mistakes and money, and compare it with the effort.
- Pay back in passing, before a feature, with a fixed share or as a limited project.
- A short list, deliberate loans with a date, and delete a lot.

## Check yourself

> [!QUESTION] A 2,000-line file is terrible. It has not been changed for four years, and it works. What do you do?
>
> - [ ] Rewrite it immediately
> - [x] Leave it alone
> - [ ] Reserve a month for it
>
> It costs no interest. The effort is better spent where people have to work every week.

> [!QUESTION] How do you best explain to management why tidying up is worth it?
>
> - [ ] "The code has a high complexity"
> - [ ] "Good developers do not like to work with this"
> - [x] "Every change there takes 4 days longer. That was 56 days last quarter, and repairing it costs about 25"
>
> Interest, amount and date of repayment can be compared with other investments.

> [!QUESTION] You leave something out deliberately in order to finish earlier. What belongs to it?
>
> - [x] In writing: what, why, and by when it will be made up for
> - [ ] Not telling anybody
> - [ ] A `// TODO` in the code
>
> Then it is a loan with a date, and a decision. Otherwise it is only a surprise for whoever comes after you.

> [!QUESTION] Which way of paying back usually meets with the least resistance?
>
> - [ ] A month without any new features
> - [x] Tidying up exactly the part that is about to be changed anyway, before the feature
> - [ ] Rewriting it at the weekend
>
> The benefit shows up immediately, in the same task. Nobody has to believe a promise.

**Next:** the same mistake is in 800 files. How do you change that? [Large-Scale Refactoring in Small Steps](/en/programming/large-scale-refactoring/).

**Read more:** the [Technical Debt Quadrant](https://martinfowler.com/bliki/TechnicalDebtQuadrant.html) by Martin Fowler.
