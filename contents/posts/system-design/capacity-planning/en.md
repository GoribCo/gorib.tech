---
title: "Capacity Planning: Estimate Before You Build"
description: "How many servers, how much storage, and when does it run out? Measure one, calculate the rest, keep a reserve, and know the date on which you must act."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, capacity, performance, operations]
draft: true
---

The disk is full on a Saturday night. Nobody did anything wrong. It had been filling up for eleven months, at the same speed every day. Anybody could have calculated the date.

**Capacity planning** answers three questions: How much do we need? How much can we do? And **when** does the first exceed the second?

[Back-of-the-Envelope Estimates](/en/system-design/back-of-the-envelope/) are for the first idea, when nothing exists yet. This post is for afterwards: when you order servers, and it costs money to be wrong.

## A chain of four numbers

```mermaid title="From people to servers"
flowchart LR
  A["Business:<br/>orders per day"] --> B["Load:<br/>requests per second<br/>at the peak"]
  B --> C["One server can do:<br/>measured"]
  C --> D["Servers,<br/>with reserve"]
```

**1. Begin with the business.** Not "requests", but orders, users, uploaded pictures. The people who plan the campaign know these numbers, and they can tell you what will change: "In May, we start in two more countries."

**2. Translate into load.** Look into your measurements: how many requests does one order cause? Perhaps 60, with everything around it. Then you have a factor for all later questions.

**3. Measure what one server can do.** With a [load test](/en/backend/load-testing/), at the point where the answers are still fast enough, and not where it collapses.

**4. Divide, and add a reserve.**

## The peak counts

| Measured in one week | Requests per second |
|---|---|
| Average | 120 |
| Usual evening | 400 |
| Highest minute | 650 |

(Invented numbers.) If you plan with the average, you fail every evening. Plan with the highest minute, and ask for special days: a campaign, the end of the month, the start of the holidays. If you have last year's data, compare the same week.

## Why not 100 % busy?

This is the part that surprises most. A server that is 90 % busy is not "nearly full". It is already slow.

Here is a simulation of a single worker. Each job takes 20 ms on average, and the jobs arrive at random, as visitors do:

| Busy | Average, with waiting | The slowest 1 % |
|---|---|---|
| 50 % | 40 ms | 184 ms |
| 70 % | 67 ms | 307 ms |
| 80 % | 100 ms | 470 ms |
| 90 % | 200 ms | 917 ms |
| 95 % | 389 ms | 1,696 ms |
| 99 % | 2,033 ms | 8,883 ms |

From 50 to 80 %, the waiting is bearable. From 80 to 95 %, it quadruples. The reason: visitors come in small bunches. If there is a gap, the server is bored, and it cannot get that time back. If a bunch comes, they queue up. The less air there is, the longer the queue takes to disappear.

There is a formula for this simple case: time = work ÷ (1 − busy). With 20 ms and 90 %, that is 20 ÷ 0.1 = 200 ms. Several workers with **one common** queue are more forgiving, but the curve has the same shape.

> [!IMPORTANT]
> For everything that people wait for, plan with about 60 to 70 % at the peak. Work in the background may go higher, because nobody is waiting there.

## The reserve for a failure

You need 6 servers at the peak. How many do you buy?

If one fails, the others take over its work. With 6, each then has 20 % more, and is over the limit. So **N+1**: 7.

And if a whole **data centre** (zone) fails?

| Zones | Servers in each | Total | Left after a failure |
|---|---|---|---|
| 1 | 6 | 6 | 0 |
| 2 | 6 | 12 | 6 |
| 3 | 3 | 9 | 6 |

With three zones, you pay for 9 instead of 12. That is why three are so popular. And do not forget: during a [release](/en/cloud-devops/zero-downtime-deployments/), one is missing too.

## Storage: a question of time

Storage does not have a peak. It only grows. So you do not ask "how much?" but "**until when?**":

```js title="full.mjs"
const DAY = 86_400_000

// measured: [date, used gigabytes]
const measured = [['2026-09-01', 310], ['2026-10-01', 352], ['2026-11-01', 397], ['2026-12-01', 441]]
const disk = 800, limit = 0.8                      // act at 80 %

const [first, last] = [measured[0], measured.at(-1)]
const perDay = (last[1] - first[1]) / ((new Date(last[0]) - new Date(first[0])) / DAY)
const days = (disk * limit - last[1]) / perDay

console.log(`${perDay.toFixed(2)} GB per day`)
console.log(`80 % on ${new Date(new Date(last[0]).getTime() + days * DAY).toISOString().slice(0, 10)}`)
```

```text
1.44 GB per day
80 % on 2027-04-18
```

Now you have a **date**, and can put it into the calendar. If you need four weeks for the change, the reminder belongs four weeks earlier. This little calculation, run automatically every week, would have saved that Saturday night.

Also count what one likes to forget:

- **Indexes**, often as large as the table itself
- **Copies**: replicas and backups
- **Logs** and measurements, which grow faster than the data
- **Free space for maintenance**: some changes write a table a second time before they delete the old one

And the best question of all: **do we have to keep it?** Deleting after 90 days is the cheapest storage expansion there is.

## Look at every limit

The processor is only one of them. Ask for each part:

| Part | What becomes full |
|---|---|
| App | Processor, memory, [connections to the database](/en/databases/connection-pools/) |
| Database | Processor, memory for the most used data, disk speed, connections |
| Network | Traffic, and its price |
| Foreign services | "At most 100 per second" in the contract |
| Queue | Speed of the workers |

The third-party limits are the meanest. Your own system scales wonderfully, and the email provider only lets 14 per second through.

With queues, there is one more question: **how long to catch up?** If 100 per second arrive, the workers can do 120, and they stood still for one hour, then 360,000 are waiting. The extra 20 per second need five hours for them. "Just enough" is therefore not enough.

## Doesn't the cloud do that by itself?

**Autoscaling** adds servers when the load grows. It helps, but it does not replace thinking:

- It needs **minutes**. A rush needs seconds. For the opening of ticket sales, start the servers beforehand.
- It scales only what can be scaled easily. The app does, the [database](/en/system-design/sharding/) does not.
- 50 new instances with 20 connections each want 1,000 connections. The database falls over, and now it was the autoscaling.
- It needs an upper limit. Otherwise a bug or an attack buys servers.

Good for: the difference between night and day. Not good for: surprises.

## What does it cost?

Calculate the price **per unit**: total cost per month ÷ orders per month. This number is more useful than the total. If the total grows because there are more orders, all is well. If the price per order grows, something is wrong in the design.

## A plan on one page

1. Table: today, in 6 months, in 12 months. Orders, load at the peak, storage.
2. For each part: the limit, how full it is today, and the date on which it reaches 70 or 80 %.
3. The part that is full **first**, and what you will do then. How long will it take?
4. An alarm that comes early enough for that.
5. Look at it again every three months. Compare the forecast with what happened.

The fifth point makes you better. Without comparing, you make the same mistake every time.

## Common mistakes

- **Planning with averages.**
- **Planning for 100 %.**
- **Extrapolating from a tenth.** A test with a tenth of the load does not show locks or full pools.
- **Buying for three years in advance** what you can get in ten minutes.
- **Forgetting growth that comes in steps**: one large customer can be worth 30 % overnight.

## Summary

- From the business to the load, from a measurement to the number of servers.
- Plan for the peak, at 60 to 70 % busy, and so that one part may fail.
- For storage, calculate a date.
- Look at every limit, also those of others.
- Autoscaling helps against day and night, and not against surprises.

## Check yourself

> [!QUESTION] A server is 90 % busy. Management says: "Still 10 % free, good." What do you answer?
>
> - [ ] Right, we use our money well
> - [ ] Wrong, it will crash at once
> - [x] The waiting times are already several times as long as at 50 %
>
> With random arrivals, the queue grows steeply near the end. In our simulation, the average at 90 % was 200 ms instead of 40 ms.

> [!QUESTION] You need 6 servers at the peak, and a whole zone may fail. What is the cheapest?
>
> - [ ] 6 servers in one zone
> - [x] 3 servers in each of 3 zones
> - [ ] 6 servers in each of 2 zones
>
> After a failure, 6 are left in both the second and the third case. With three zones you need 9, and with two you need 12.

> [!QUESTION] 100 jobs per second arrive. After a failure of one hour, the workers do 150 per second. When have they caught up?
>
> - [x] After two hours
> - [ ] After 40 minutes
> - [ ] After one hour
>
> 360,000 are waiting, and only the 50 additional ones per second reduce this. 360,000 ÷ 50 = 7,200 seconds.

> [!QUESTION] Ticket sales begin at 10 o'clock sharp. Is autoscaling enough?
>
> - [ ] Yes, that is what it is for
> - [x] No, start the servers beforehand, because the rush comes faster than new ones start
> - [ ] Yes, if the maximum is high enough
>
> New instances need minutes, and the rush is there within seconds. You know the time, so prepare.

**Next:** the first part that does not simply grow by adding servers is the database: [Sharding](/en/system-design/sharding/).

**Read more:** the book [Site Reliability Engineering](https://sre.google/sre-book/table-of-contents/) by Google, free to read, with chapters on demand and overload.
