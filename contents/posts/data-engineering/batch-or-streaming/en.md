---
title: "Batch, Streaming or Both"
description: "'Real time' is ordered quickly and paid for every day. How to find out how fresh data has to be, what lies between a day and a millisecond, and how to avoid writing the same logic twice."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, streaming, batch, architecture]
draft: true
---

"The dashboard should be in real time." You build Kafka, a stream processor, state, alerts at night. It works. Then you look at how often the dashboard is opened: Mondays at nine.

The other mistake exists too. A bank calculates fraud every night, very correctly, and tells you in the morning which cards were emptied yesterday.

Neither of them asked the question on which everything depends: **what happens within which time, once somebody knows it?**

## Three times, not one

Freshness is a chain. It is only as fast as its slowest part:

```mermaid title="Only when the last step is fast is it worth making the first ones fast"
flowchart LR
  A["Something<br/>happens"] -->|"until it<br/>is there"| B["Data<br/>ready"] -->|"until somebody<br/>looks"| C["Understood"] -->|"until something<br/>is done"| D["Effect"]
```

If purchasing orders once a day at eight, then data from 07:30 is just as good as data from 07:59:59. The difference is only on the bill.

Ask: **Who acts, how fast, and what does an hour of delay cost?** If a **machine** acts (block a card, change a price, show a recommendation), seconds can be worth a lot. If a **person** acts, minutes are almost always enough, and usually hours.

## It is not either or

Between "once a night" and "every event immediately", there is a lot of room:

| Way | Freshness | Effort | Suits |
|---|---|---|---|
| Daily batch | A day | Small | Finance, planning, most reports |
| Hourly batch | An hour | Small | Operations, marketing |
| **Micro-batch,** every 1 to 5 minutes | Minutes | Medium | Dashboards for support, warehouse |
| Streaming | Under a second to seconds | Large | Fraud, machines, prices |
| Answer directly from the app | Immediately | None on the platform | "Where is my order?" |

Two rows are often overlooked. **Micro-batch** is an ordinary job that only runs often and only takes what is new. It covers perhaps 90 % of the wishes for "real time", with tools that you already have. Many warehouses offer this as a table that keeps itself fresh.

And the last one: if a **customer** wants to know the state of their order, it does not belong on the data platform at all. The app knows it already.

## What streaming really costs

Not the machines. This:

- **It never stops.** A batch job that fails at 3 a.m. is started again at eight. A stream that stands still builds up a queue, and somebody has to get up.
- **It never sees everything.** What if an event comes two hours late? In batch, you calculate the day again. In a stream, you have to decide this beforehand. ([Stream Processing](/en/data-engineering/stream-processing/))
- **It has a memory.** Sums, windows and joins are state that has to be saved, moved and rescued during an update.
- **Changing the logic is harder.** What happens with the results that have already gone out?
- **Testing is harder**, because the order and the time play a part.

It is not that this cannot be solved. But count **one to two people** who really know it, permanently, before you promise it.

## Both, but not twice

Often you need both: a quick, approximate number for today and an exact one for the month. The old answer to this was called *Lambda*: one path for speed, one for correctness, and a view that puts them together. The problem: **the same logic twice**, in two languages, and after half a year the results differ and nobody knows why.

Better ways:

**1. One logic, two rhythms.** Many engines can run the same SQL as a batch and as a stream. Or simply: the same job, every five minutes for today and once a night for the last three days. The night run corrects what came late, by [overwriting](/en/data-engineering/safe-reruns/), not by adding.

```sql title="orders_by_hour.sql"
-- every 5 minutes with days = 0, every night with days = 3
DELETE FROM orders_by_hour WHERE hour >= current_date - INTERVAL '{{ days }} days';

INSERT INTO orders_by_hour
SELECT date_trunc('hour', ordered_at) AS hour, count(*) AS orders, sum(cents) AS cents
FROM orders
WHERE ordered_at >= current_date - INTERVAL '{{ days }} days'
GROUP BY 1;
```

Both statements belong in **one** transaction. Otherwise, somebody sees an empty dashboard in between.

**2. Everything as a stream** (*Kappa*). The history also lies in the stream, and if the logic changes, you play it again from the beginning. Clean in theory. In practice, it needs a long history in the stream or in open tables, and playing back two years takes time.

**3. Separate by purpose.** The fraud check is a stream and decides about single payments. The monthly report is a batch and calculates money. They come from the same **source**, but they are different questions, and may have different logic.

Take the first one by default, the third if a machine has to decide, and the second only if the team already lives in streams.

> [!TIP]
> Show on every number how old it is: "As of 14:35". Half of the wishes for "real time" are really the wish to **know** whether one may trust the number.

## Two correct numbers that differ

If there is a quick and an exact number, somebody will find both and ask which one is right. Settle this before it happens:

- The quick one is called differently: "Orders today (provisional)".
- After the night run, it is **replaced**, so that there are not two.
- For money and for the law, only the exact one counts. This is written next to it.
- Compare them automatically every day. If they differ by more than usual, for example 0.5 %, it is an alarm: there is probably a mistake in one of the two.

## Decide in 15 minutes

1. Does somebody, or a machine, act within minutes because of it? **No** → hourly or daily batch. Done.
2. Are 1 to 5 minutes enough? **Yes** → micro-batch.
3. Must single events be decided on in under a few seconds? → Could the **app** do it itself, with a query to its own database? Often yes.
4. Only now: streaming, for **this one** use. The rest remains a batch.

And if somebody insists: offer both with the price. "Every hour is there on Thursday. Every second takes three months, costs about this much a month and needs somebody on call. Which one shall we take?" With a price attached, "real time" becomes surprisingly often "every hour".

## Keep the door open

You do not have to stream today in order to be able to do so tomorrow. What helps:

- Take the data in **as events**, with the time they happened and a unique id, even if you only process them once a night.
- Jobs that only take what is new, and can be repeated without damage. Running them every five minutes instead of every 24 hours is then a changed line.
- Logic in SQL or in pure functions that do not know where the rows come from.

## Common mistakes

- **Asking "Do you want real time?"** Everybody says yes. Ask what they then do.
- **Streaming in order to feed a table** that is read once a day.
- **The same logic twice.**
- **Forgetting the late ones.**
- **Building a stream without anybody on call.**
- **Comparing averages of freshness.** What matters is how old it is at the worst time of the day.

## Summary

- Freshness is only worth something if somebody acts equally fast.
- Between a day and a second lies the micro-batch, which is enough for most.
- Streaming costs people more than machines: state, late data, on-call duty.
- Write the logic only once, run it often for today, and correct it at night.
- Show the age of every number.

## Check yourself

> [!QUESTION] A team orders goods every morning at eight. How fresh do the data have to be?
>
> - [ ] In real time
> - [x] Finished shortly before eight
> - [ ] Every five minutes
>
> The decision is made once a day. Everything that is fresher in between is not seen by anybody.

> [!QUESTION] Support wants to see failures from the last few minutes. What do you try first?
>
> - [x] An ordinary job that takes what is new every one or two minutes
> - [ ] A stream processor with state
> - [ ] A nightly job
>
> People do not react in milliseconds. A micro-batch uses the tools you have, and after a failure simply catches up.

> [!QUESTION] What is the main problem if a quick path and an exact path are programmed separately?
>
> - [ ] It needs two databases
> - [ ] The quick one is too slow
> - [x] The logic exists twice and drifts apart
>
> Each change has to be made in two places, in two languages. Sooner or later, two numbers do not match, and the trust is gone.

> [!QUESTION] What do you do today so that streaming is possible later?
>
> - [ ] Set up Kafka already, just in case
> - [x] Store events with a time and an id, and make jobs that are repeatable and only take what is new
> - [ ] Write all the logic for a stream processor
>
> Then changing over is a question of rhythm. An unused Kafka, on the other hand, costs money and care from today on.

**Next:** who is responsible for all these data? [Data Mesh: What It Solves and What It Costs](/en/data-engineering/data-mesh/).

**Read more:** [Stream Processing](/en/data-engineering/stream-processing/) explains windows, late events and state step by step.
