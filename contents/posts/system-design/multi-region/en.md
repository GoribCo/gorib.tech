---
title: "Multi-Region Systems"
description: "Two regions sound like twice the safety. Often it is twice the cost and a new way to fail. What the speed of light decides for you, four levels from backup to everywhere at once, and the questions that come first."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, availability, distributed-systems, cloud]
draft: true
---

A cloud region has been down for five hours. On Monday, the management asks: "Why don't we run in two?" It sounds like a matter of a few days: copy everything, put a switch in front, done.

A year later, everything exists twice, the bill has more than doubled, and at the first real failure nobody dares to press the switch, because they do not know how many orders would be missing.

Several regions are one of the most expensive decisions in architecture. Sometimes they are right. This post helps you to find out when.

## First: what for?

There are three quite different reasons. They need different solutions:

1. **Surviving a failure** of a whole region
2. **Being closer** to users, because the distance costs time
3. **The law:** data of people in the EU, India or elsewhere has to stay there

If somebody says "multi-region", first ask which of the three it is about.

And if it is about failures: how many of **your** failures of the past two years were caused by a whole region? For most, it is none or one. The others came from their own releases, expired certificates and full disks. Two regions help against none of these. A bad release brings down both.

> [!NOTE]
> A region consists of several *availability zones*, which are separate buildings with their own power supply. Running in **three zones** is quite cheap and protects against most failures. Do this first. See [Single Points of Failure](/en/system-design/single-points-of-failure/).

## The speed of light sends its regards

Light in glass travels at about 200,000 km per second. From Frankfurt to Virginia, it is about 6,500 km. There and back: 65 ms, and that is the limit of physics. In reality, it is more like 90 ms. To Singapore, it is about 160 ms, to Sydney about 250 ms.

Everything else follows from this number. If a write only counts when it is stored in **both** regions, then each write costs at least 65 ms more. A page with 10 of them, one after another: almost a second.

If you do not wait, the other region is always a little behind. If the first one fails now, then exactly **what has not arrived yet** is missing.

```mermaid title="Every write is a choice"
flowchart TD
  W["Write"] --> Q{"Wait for the<br/>other region?"}
  Q -- "Yes" --> S["Nothing is lost<br/>Every write is slower<br/>Connection broken: writing stops"]
  Q -- "No" --> A["Fast<br/>In a failure, the last<br/>seconds are missing"]
```

That is not a weakness of a product. It is [PACELC](/en/system-design/cap-and-pacelc/), and no provider can abolish it.

## Two numbers that decide

- **RTO:** how long may it take until it works again?
- **RPO:** how much data may be missing, measured in time?

Do not ask "What would you like?". Everybody says "zero". Ask: "Zero costs us about this much per month, and 15 minutes about this much. What does an hour of failure cost?" Suddenly you get usable answers. And they are different for each part: zero for payments, a day for the recommendations.

## Four levels

| Level | What stands in the second region? | RTO (roughly) | RPO (roughly) | Costs |
|---|---|---|---|---|
| **1. Backup** | Only copies of the data | Hours to a day | Hours | A few % |
| **2. Pilot light** | Database runs along, the rest is only prepared | Under an hour to hours | Seconds to minutes | About 10 to 30 % |
| **3. Warm standby** | Everything, but small | Minutes | Seconds | About 30 to 60 % |
| **4. Active-active** | Everything, both serve users | Seconds | Near zero, or conflicts | Over 100 %, plus much more work |

(The percentages are rough guidelines. Calculate your own.)

For most companies, **level 1 or 2** is right. Level 1 needs one thing above all: that the whole system can be created from [code](/en/cloud-devops/infrastructure-as-code/), and that the backups are really in **another** region and in **another account**.

## Level 4: who may write?

If both regions accept writes, two people can change the same thing at the same moment. There are three ways:

**One home per customer.** Each customer belongs to one region, and writes only there. The other one has a copy for reading. No conflicts, and data protection by country is solved at the same time. That is the best solution for most. But if a region fails, its customers have to be moved.

**One leader region for all writes.** Reading is fast everywhere, and writing is slow from far away. Simple, and good if reading makes up 95 %.

**Writing everywhere.** Then you need rules for conflicts. "The last one wins" sounds harmless, but means: one of the two changes is lost silently, and which one is decided by a clock. Only data that can be **joined** is really suitable: sets, counters, texts with special data structures (CRDTs).

There are also databases that write in several regions with a majority decision (such as Spanner, CockroachDB and similar ones). They solve the conflicts, but not the speed of light: each write waits for the majority. So the regions must not be too far apart.

And rules such as "every name exists only once" or "never sell more than there is" need **one** place that decides. With "write everywhere", there is none.

## The switch

Even with a perfect copy: who decides when to switch, and how?

- **By itself or by a person?** Automatically is quick, but dangerous. If only the connection between the regions is down, both think the other one is dead, and both begin to write (*split brain*). With databases, for most teams a person should press the button, and everything after it should be automatic.
- **How do users get there?** With DNS, it takes minutes, because many remember the old address. Services with fixed addresses worldwide (*anycast*) are faster.
- **Is there enough room?** If two regions each run at 70 %, then together that is 140 %. The remaining one collapses. With two regions, each may only be half full. With three, two thirds. This is why three regions can be cheaper than two.
- **Does the switch itself depend on the broken region?** Is your login there? Your secrets? The page with the instructions? Your chat? This is what most emergency plans fail on.
- **And back?** The way back is harder than the way there, since in the meantime data has been written in the other one.

## What people forget

- **Everything around it:** secrets, certificates, container images, DNS, feature flags, scheduled jobs. A job for invoices that runs in both regions sends them twice.
- **Third parties.** Your payment provider may be in the same region as you.
- **Costs of traffic** between regions. They are charged by the gigabyte, in both directions with active-active.
- **Releases:** one region first, wait, then the other. This is a real advantage: a bad release only affects half. But only if you really wait.
- **Limits of the account.** 400 servers in the second region are of no use if your limit there is 20. And if a large region fails, **everybody** wants servers in the neighbouring one.

## Only practice counts

An emergency region that was never used is a hope. The rule is simple: **if you do not switch over regularly, you cannot do it.**

1. First restore a backup in the other region, with a stopwatch. That is your real RTO.
2. Then plan a switch on a quiet morning, with everybody at the table.
3. Then every three months.
4. The best teams run in the other region for a week, and then back. Then switching is an everyday matter, and no longer an emergency.

## Common mistakes

- **Two regions against problems that one's own releases cause.**
- **Asking about wishes instead of costs.**
- **"The last one wins"** without knowing what is lost.
- **Both regions at 70 %.**
- **The emergency plan is in the region that is down.**
- **Never having practised.**

## Summary

- First clear up the reason: failure, distance or law.
- Three zones in one region protect against most, and cost little.
- The distance forces a choice between slow writes and possible loss.
- RTO and RPO per part, with a price tag, decide on the level. Often backup or pilot light is enough.
- If active-active, then preferably with a home region for each customer. And practise the switch.

## Check yourself

> [!QUESTION] Every write is to be stored safely in Frankfurt and Virginia before it counts. What does that cost?
>
> - [x] At least about 65 ms more for each write
> - [ ] Nothing, if the connection is good enough
> - [ ] One second
>
> 6,500 km there and back at 200,000 km per second is 65 ms. No product can get below that.

> [!QUESTION] Two regions each run at 70 % load. One fails. What happens?
>
> - [ ] The other one takes over without difficulty
> - [ ] The load is halved
> - [x] The other one would need 140 %, and collapses
>
> For two regions, each must have room for everything. So at most 50 % each, or shed what is unimportant.

> [!QUESTION] The connection between the regions is broken, but both are alive. Both switch over automatically and accept writes. What is this called?
>
> - [ ] Warm standby
> - [x] Split brain
> - [ ] Pilot light
>
> Afterwards, there are two different truths that somebody has to join. This is why switching databases automatically needs a majority of at least three, or a person.

> [!QUESTION] What should most teams do **first**, before thinking about a second region?
>
> - [ ] Write to two regions at the same time
> - [ ] Buy a faster connection
> - [x] Run in several zones, and practise restoring backups in another region
>
> That is comparatively cheap, protects against most failures, and shows how long a restart would really take.

**Next:** how good is good enough? This can be expressed in a number: [SLOs and Error Budgets](/en/cloud-devops/slos-and-error-budgets/).

**Read more:** the [options for disaster recovery](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html) by AWS, with these four levels in detail.
