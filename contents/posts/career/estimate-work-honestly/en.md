---
title: "Estimate Work Honestly"
description: "The sum of the most likely values is 17 days, and the chance of being done by then is under 5 %. Why estimates are almost always too low, how to give a range that holds, and what to say if somebody demands a date."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [career, planning, communication, teamwork]
draft: true
---

"How long will it take?"
"Two weeks."

Three words, and already it is a promise. It ends up in a plan, then in an email to a customer, then in an advert. After five weeks, it is finished, and everybody is disappointed, although the work was good.

What went wrong was not the work. A **guess** became a **date**, and nobody noticed the moment. Estimating means telling others how much you know. And how much you do not.

## Why are we almost always too low?

It is not only optimism. It is mathematics. For each task, there is a way in which it goes well, one that is usual, and one that is bad. The bad one is much further away than the good one: something that usually takes 5 days can take 15, but never −5.

If you add up the **usual** values, you have quietly assumed that nothing goes badly anywhere:

```python title="estimate.py"
import random

# (if all goes well, most likely, if it goes badly), in days
tasks = {"login": (1, 2, 5), "prices": (2, 3, 8), "emails": (1, 1, 3),
         "payment provider": (3, 5, 15), "data migration": (2, 4, 10), "release": (1, 2, 4)}

random.seed(2)
runs = sorted(sum(random.triangular(good, bad, usual) for good, usual, bad in tasks.values())
              for _ in range(100_000))

most_likely = sum(usual for _, usual, _ in tasks.values())
print("sum of the most likely values:", most_likely, "days")
print("chance of being done by then: ", f"{sum(days <= most_likely for days in runs) / len(runs):.0%}")
for share in (0.5, 0.85, 0.95):
    print(f"{share:.0%} of all runs are done after {runs[int(len(runs) * share)]:.0f} days")
```

```text
sum of the most likely values: 17 days
chance of being done by then:  1%
50% of all runs are done after 24 days
85% of all runs are done after 28 days
95% of all runs are done after 30 days
```

17 days would have been the honest sum of honest individual answers. And the chance of making it is close to zero. Not because anybody was lazy, but because out of six tasks, one almost always goes badly.

In addition, there is what is not on the list at all: review, questions, a colleague is ill, the test environment is down, "Oh, and in Arabic too."

## Give a range, with a probability

Instead of one number, two:

> "24 days are about fifty-fifty. I would promise 28."

This is not evasion. It is **more** information. The other side can now decide: is it a wish date or a contract?

Which one you name depends on what it is for:

| Question | Answer with |
|---|---|
| "Roughly worth it?" | Order of magnitude: days, weeks or months? |
| "What do we plan for this quarter?" | The middle value, with a reserve for everything together |
| "What do we tell the customer?" | The value that holds in 85 to 90 % of cases |

And say **what the range depends on**: "If the interface of the payment provider works as described, it is more like 22. I will know in three days." That turns an uncertainty into a plan.

## Better than thinking: looking back

The best estimate does not come from the head, but from what similar things have really taken:

- "The last five integrations took 6, 9, 9, 14 and 30 days. So I say 9 to 14, and it could also be 30."

This is called *reference class*. It contains all the nasty surprises that you would forget when thinking about it. It works surprisingly well, even if you believe that this time everything is different. You believed that the last times too.

You do not need a special system for this. When was the ticket begun, and when was it live? The duration from **start to finish**, waiting included, is what the others experience.

For many small tasks, there is something even simpler: **count** them. "We finish about 8 a week. 40 are open. So about 5 weeks." This is often as exact as estimating each single one, and saves all the meetings for it.

## Make the uncertain part small

If you do not know something, a longer discussion does not help. An **experiment** does:

```mermaid title="First buy knowledge, then estimate"
flowchart LR
  A["'Between 2 weeks<br/>and 3 months'"] --> B["2 days: try out<br/>the most uncertain part"] --> C["'3 to 4 weeks'"] --> D["Decide:<br/>do it, smaller,<br/>or not at all?"]
```

Say: "I cannot estimate this seriously. Give me two days, and then I can." Hardly anybody refuses this, and those two days are the most valuable ones of the whole project.

And divide. What takes longer than three or four days has not been understood yet. When dividing it up, you find the forgotten parts: moving the data, the rights, the texts in four languages, the way back.

## "We need it by 1 June"

Often the date is not a question, but fixed. A trade fair, a law, a contract. Then do not estimate how long **everything** takes, but turn the question round:

> "What of it do we need on 1 June, and what could come later?"

There are only a few screws: **scope**, date, people, quality. More people rarely help at short notice, because they first have to be trained. Cutting quality only helps for about two weeks, and then you pay it back. So what remains is the scope. That is where you negotiate:

> "By 1 June, we can certainly do paying by card. Invoices and vouchers would come in July. If vouchers are more important than invoices, we swap them."

You are offering a choice, instead of a no. Whoever knows the business can now decide.

What you must **not** do: make the estimate smaller, because somebody looks unhappy. "Can't it be done in three weeks?" is no new information. A calm answer: "The estimate describes the work. If we want to shorten it, let's look at what we leave out."

> [!IMPORTANT]
> Estimate, goal and commitment are three different things. "About 24 days" is an estimate. "It would be great by the 1st" is a goal. "We will deliver on the 15th" is a commitment. Say aloud every time which of the three you are talking about.

## While it is running

An estimate at the beginning is the worst one that you will ever have. You learn something every day, so update it:

- Every week: "What is still open, and how sure are we today?"
- Report **early** if it slips. On day 5, "It will probably be a week longer, because …" is a piece of information. On the last day, the same sentence is a disappointment.
- Bad news with a suggestion: "We could leave out the vouchers. Then it stays with the 15th."

"I am 90 % done" is not information. The last 10 % take the other half of the time. Count what is **live**, not what is nearly finished.

## Estimating as a team

- Let everybody think of a number **silently first**, then show them at the same time. Otherwise, everybody follows the first or the loudest.
- If the numbers lie far apart (2 and 13), that is the best moment: **why?** Somebody knows something that the others do not. The conversation is the benefit, and not the number.
- Those who do it do the estimating.
- **Never compare teams** by points. As soon as they are a target, they grow by themselves.

And ask from time to time whether the estimate is **needed** at all. If the task is done in any case, and takes a day or three, then simply begin.

## Common mistakes

- **One number without a range.**
- **Adding up the most likely values.**
- **Forgetting everything that is not programming.**
- **Letting yourself be talked down.**
- **Telling nobody that it is getting later.**
- **Using estimates to judge people.** Then you only get estimates that protect.

## Summary

- Things can go wrong by more than they can go well. So sums of "usual" values are far too low.
- Give a range with a probability, and say what it depends on.
- Look at how long similar things really took, including the waiting.
- First try out what is uncertain. With a fixed date, negotiate about the scope.
- Update it every week, and report delays early, with a suggestion.

## Check yourself

> [!QUESTION] Six tasks usually take 17 days together. Why is 17 a bad promise?
>
> - [ ] 17 is an odd number
> - [x] Delays are larger than savings, and one of the six almost always goes badly
> - [ ] Because everybody works more slowly than they say
>
> In the simulation, almost no run was finished after 17 days. The sum of the usual cases is not the usual sum.

> [!QUESTION] "Can't it be done in three weeks instead of five?" What is a good answer?
>
> - [ ] "All right, we'll try harder"
> - [ ] "No"
> - [x] "What could we leave out or do later? Then we can look at what is possible in three"
>
> The work does not get smaller through wishing. But the scope can be chosen, and this is a decision for those who know the business.

> [!QUESTION] You really cannot estimate a task. What do you do?
>
> - [x] Ask for two days in order to try out the most uncertain part
> - [ ] Say a large number, to be safe
> - [ ] Say a small one, so that everybody is satisfied
>
> Uncertainty does not shrink through discussion, but through knowledge. And you can estimate two days.

> [!QUESTION] On day 5 of 20, you notice that it will take a week longer. When do you say it?
>
> - [ ] On day 20, perhaps you will catch up
> - [x] Today, with the reason and a suggestion
> - [ ] Only when somebody asks
>
> Today, the others can still react: rearrange, leave something out, inform the customer. On day 20, they cannot do anything any more.

**Next:** you can do a lot on your own. How do others become able to do it too? [Mentoring: Help Others Grow](/en/career/mentoring/).

**Read more:** in [Technical Design Document](/en/career/technical-design-document/), you can see how dividing a project up makes the estimate possible in the first place.
