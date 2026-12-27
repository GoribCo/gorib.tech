---
title: "SLOs and Error Budgets"
description: "100 % is the wrong goal. How to find a number that means something to users, what the rest of it is good for, and how the eternal argument between new features and stability becomes a simple calculation."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [reliability, sre, operations, monitoring]
draft: true
---

The product team wants to release three times a day. Operations wants fewer changes, because each one could break something. They argue every quarter, and whoever is louder wins.

Both are right, and it cannot be decided with opinions. What is missing is a number on which both have agreed beforehand: **how reliable does this have to be?** If the service is better than that, there is room for risk. If it is worse, stability comes first. That is the whole idea.

## Three words

- **SLI** (*indicator*): what you measure. "Share of page views that were answered correctly in under 500 ms."
- **SLO** (*objective*): your goal. "99.9 % of them, over 28 days."
- **SLA** (*agreement*): a contract with customers, with money if you break it. It must be **looser** than your SLO, so that you notice a problem before it becomes expensive.

And from this follows the most important one:

- **Error budget:** what is left over. At 99.9 %, it is 0.1 %. With 10 million requests in 28 days, 10,000 may fail.

## Why not 100 %?

- Between you and the user are a phone, a WLAN and a mobile network. They fail more often than 0.01 %. Nobody notices the difference between 99.99 and 100 %.
- Each additional nine costs roughly many times more than the one before.
- 100 % means: change nothing any more. Most failures come from changes.

| SLO | Allowed per 28 days (completely down) |
|---|---|
| 99 % | 6.7 hours |
| 99.5 % | 3.4 hours |
| 99.9 % | 40 minutes |
| 99.95 % | 20 minutes |
| 99.99 % | 4 minutes |

With 4 minutes, no person can react any more. Until somebody has opened the laptop, the budget has been used up. So whoever promises 99.99 % needs a system that repairs itself. Say this aloud before somebody writes four nines into a contract.

## Find a good indicator

Do not start with what you can measure, but with what people want to **do**:

1. Write down the three to five most important things: log in, search, pay, see an order.
2. For each: when would a user say "It doesn't work"?
3. Turn this into a fraction: **good events ÷ all events**.

```mermaid title="Start with the person, not with the server"
flowchart LR
  A["What do people<br/>want to do?<br/>'Pay'"] --> B["When is it bad?<br/>Error, or over 2 s"] --> C["Fraction:<br/>good ÷ all"] --> D["Goal:<br/>99.9 % in 28 days"]
```

| Kind of service | Good indicator |
|---|---|
| Website, API | Answered correctly **and** in time |
| Data pipeline | Share of tables that are fresh by 7 o'clock |
| Queue | Share of messages processed within 1 minute |
| Storage | Share of files that can be read again unchanged |

Bad indicators: processor load, "server is running", average response time. A user does not feel any of these.

Details that lead to arguments later, so write them down now:

- **What counts?** Do errors caused by the client (`4xx`) count? Usually not. But if your release suddenly causes `400` everywhere, then they do.
- **Where is it measured?** In the load balancer rather than in the service. If the service is down, it does not count its own failures.
- **What about bots** and health checks? Leave them out.

## Find a good number

Not "what sounds good?", but:

1. **What is it today?** Look at the past three months. If you are at 99.7 %, a goal of 99.99 % is only a wish.
2. **Are the users satisfied with it?** Compare with complaints. If there were none in the worst week, it was good enough.
3. **What do you depend on?** If your payment provider reaches 99.9 %, you do not reach 99.95 % with it, unless you can do without it for a while.
4. Set the goal a little above today's value, and look at it again in three months.

And few: two or three SLOs for each service that users see. Nobody looks at 40.

> [!NOTE]
> An SLO for a **time** also needs a percentage. "95 % under 300 ms and 99 % under 1 s" is a goal. "Under 300 ms" is not, because there is always one that is slower. See [Tail Latency](/en/system-design/tail-latency/).

## The budget decides

Now for the real benefit. Agree **beforehand**, in writing, and with the product side:

| Budget left over | What applies |
|---|---|
| More than 50 % | Release as you like. Try things, also risky ones |
| 10 to 50 % | Normal, a bit more care with large changes |
| Under 10 % | Only small, well-secured changes |
| Used up | No new features until it recovers. The team works on the causes. Security repairs always go through |

An important part of it: if you regularly have 90 % **left over**, then you are too careful. Release more often, test failures on purpose, or save money. Reliability that nobody needs is also a cost.

For this to work, somebody with authority has to support it. If the management says "This feature goes out all the same" every time, you have no error budget, but only a coloured curve. Exceptions are allowed. But they are written down, with a name.

## A sample calculation

An API has 30 million requests in 28 days, and an SLO of 99.9 %. Budget: 30,000 errors.

- On Tuesday, a bad release: 12 % errors for 15 minutes. Requests in 15 minutes: 30,000,000 ÷ (28 × 24 × 4) ≈ 11,160. Of these, 12 % ≈ 1,340 errors. That is **4.5 %** of the budget. Annoying, but no drama.
- In the background, a timeout has caused 0.08 % errors for weeks. In 28 days, that is 24,000. That is **80 %** of the budget.

So the calculation shows something that nobody would have guessed. Everybody talked about Tuesday. The real problem is the quiet timeout.

## Alarms

You do not want an alarm for every error, but if the budget is being used up **too fast**. This is called the *burn rate*: 1 means that the budget lasts exactly for the whole period. At 14.4, 2 % of the monthly budget are gone in one hour, and somebody has to get up. How to build this, with rules for Prometheus and tests: [Good Alerts](/en/cloud-devops/good-alerts/).

With this, dozens of old alarms can go: "processor above 80 %", "memory above 90 %". If users notice nothing, nobody needs to wake up.

## When there is little traffic

With 200 requests a day, one single error is 0.5 %, and the percentage jumps up and down. Then:

- Choose a longer period, or
- let a program carry out the most important steps every minute, and count these, or
- count bad **minutes** instead of requests.

And if a service is only used by five colleagues: perhaps it does not need an SLO.

## Begin on one afternoon

1. **One** service, **one** action that is important for users.
2. A fraction from data that you already have. The logs of the load balancer are usually enough.
3. A look back over 28 days. Write the number on the wall.
4. A goal, together with the person responsible for the product.
5. An agreement for "used up", half a page.
6. In four weeks: did it help with a decision? If not, change it.

You do not need a tool for this. A query and a table are enough.

## Common mistakes

- **100 %**, or four nines without knowing what they cost.
- **Measuring what is easy to measure.**
- **A goal without a consequence.**
- **SLOs that only operations knows.** The product side has to agree to them.
- **Using it to blame people.** The number describes the system, and not a person.
- **Never changing it.** An SLO is a guess that you improve.

## Summary

- An SLI is good events divided by all events, from the user's point of view. An SLO is the goal for it.
- The rest is the error budget, and it may be used up: for new things.
- Choose the goal from today's value, satisfaction and dependencies. 100 % is wrong.
- Agree beforehand on what happens when the budget is used up.
- Small, permanent errors often cost more than a spectacular failure.

## Check yourself

> [!QUESTION] An SLO of 99.9 % over 28 days. How long may the service be completely down?
>
> - [ ] About 4 minutes
> - [x] About 40 minutes
> - [ ] About 7 hours
>
> 28 days have 40,320 minutes. 0.1 % of them are about 40.

> [!QUESTION] The budget has been almost untouched for months. What does this tell you?
>
> - [ ] Everything is perfect, change nothing
> - [ ] The SLO has to be lowered
> - [x] There is room for more: release more often, try things, or save
>
> A budget that is not used is a lost opportunity, or a sign that you are paying for more than anybody needs.

> [!QUESTION] What is a good indicator for a shop?
>
> - [x] Share of payments that were completed without an error in under 3 seconds
> - [ ] Average load of the processors
> - [ ] Number of servers that are running
>
> It describes what a customer wants and notices. The other two can be perfect while nobody can pay.

> [!QUESTION] Why should the SLA with customers be looser than your own SLO?
>
> - [ ] So that it looks better
> - [x] So that you notice and react before you break the contract
> - [ ] Because the law demands it
>
> Internally 99.9 %, and 99.5 % in the contract: in between is your room to act.

**Next:** many systems that need to become more reliable are old. How do you replace them while they are running? [Move Off a Legacy System](/en/system-design/replace-a-legacy-system/).

**Read more:** [Embracing Risk](https://sre.google/sre-book/embracing-risk/) from Google's book about site reliability engineering.
