---
title: "Availability: What 99.9% Really Means"
description: "Turn percentages into minutes, see why a chain of good parts is worse than each part, and find out how much availability your project really needs."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [availability, reliability, system-design, beginners]
draft: true
---

Two hosting services want your money. One promises 99%, the other one 99.99%. The difference is less than one percent. Does it matter?

It does. With the first, your app may be down for more than three days a year. With the second, for less than an hour. **Availability** is the share of time in which a system does its job. In this post you learn to read such numbers, to calculate with them, and to choose one that makes sense.

## From percent to minutes

```js title="uptime.mjs"
const HOURS = 365 * 24

for (const percent of [99, 99.9, 99.95, 99.99, 99.999]) {
  const minutes = HOURS * 60 * (1 - percent / 100)
  const perMonth = minutes / 12
  console.log(`${percent}%`.padEnd(9), `${(minutes / 60).toFixed(2)} hours a year`.padEnd(20), `${perMonth.toFixed(1)} minutes a month`)
}

const inRow = parts => parts.reduce((all, part) => all * part, 1)
const sideBySide = (part, copies) => 1 - (1 - part) ** copies
const show = value => `${(value * 100).toFixed(4)}%`

console.log('three parts in a row, 99.9% each:', show(inRow([0.999, 0.999, 0.999])))
console.log('two copies side by side, 99% each:', show(sideBySide(0.99, 2)))
```

```text
99%       87.60 hours a year   438.0 minutes a month
99.9%     8.76 hours a year    43.8 minutes a month
99.95%    4.38 hours a year    21.9 minutes a month
99.99%    0.88 hours a year    4.4 minutes a month
99.999%   0.09 hours a year    0.4 minutes a month
three parts in a row, 99.9% each: 99.7003%
two copies side by side, 99% each: 99.9900%
```

People speak of "nines": 99.9% is "three nines". Each additional nine allows only a tenth of the time.

Think about what the numbers mean for **people**. With 99.9%, you have about 44 minutes a month. If somebody has to be woken up, turn on a computer and find the cause, half of it is gone. With 99.99%, you have four minutes. No human is that fast. The system has to help itself.

## A chain is weaker than its parts

Your app needs three things at the same time: the server, the database and a login service. Each is available 99.9% of the time. The app works only if **all** of them work:

```text
0.999 × 0.999 × 0.999 = 0.997 = 99.7%
```

That is more than two hours a month, although every single part is good. Each part that you **must** have makes the whole a little worse. This is a strong argument for simple systems.

## Copies make it better

Now two servers side by side, each only 99% available. The app is down only if **both** are down at the same moment:

```text
0.01 × 0.01 = 0.0001 → 99.99% available
```

```mermaid title="In a row, or side by side"
flowchart TD
  subgraph A["In a row: all must work"]
    direction LR
    X["Server"] --> Y["Database"] --> Z["Login"]
  end
  subgraph B["Side by side: one is enough"]
    direction LR
    L["Load balancer"] --> S1["Server 1"]
    L --> S2["Server 2"]
  end
```

Two weak parts together are better than one good one. That is why [load balancers](/en/system-design/load-balancing/) and [replicas](/en/databases/replication/) are so common.

But be careful with this calculation. It is true only if the two fail **independently** of each other. In reality, they often share something:

- the same power supply or the same building,
- the same wrong setting,
- **the same new version of your code**, with the same bug.

If both servers get the broken version at the same time, two are as bad as one. So the real number is always lower than the calculated one.

## What causes the failures?

Broken hardware exists, but a large part of failures comes from **changes**: a new version, a new setting, an expired certificate. That is good news, because you can do something about it:

- Make small changes, and give them to a few users first.
- Be able to [go back](/en/cloud-devops/deploy-your-first-api/) within minutes.
- Let a program watch dates, such as those of certificates and domains.

The time of a failure has three parts: until you **notice** it, until you **understand** it, and until it is **repaired**. Many teams work only on having fewer failures. It is often easier to make them shorter. A simple check from outside, every minute, can save half an hour.

## What does "available" mean?

The server answers, but each page takes 40 seconds. Is it available? For the machine yes, for people no. So decide what you measure. A good way is to look at requests, and not at time:

> 99.9% of all requests are answered without a server error, and in less than one second.

It counts what people experience. A failure at three in the morning, when nobody is there, weighs less than one on the busiest evening.

Such a goal is called an **SLO** (service level objective). You will also read about an **SLA** (service level agreement). That is a **contract**: if the provider does not keep it, you get something back, usually a part of the price. It does not mean that failures do not happen, and what you get back is normally much less than your loss. Read what is excluded, for example planned maintenance.

## How much do you need?

More is not automatically better. Each additional nine costs a lot: more machines, more complicated software, people who are on call at night. And your users have a phone with a bad connection. The difference between 99.99% and 99.999% is lost there.

| Project | A sensible goal | Why |
|---|---|---|
| A tool inside a company | 99% | It is needed only during work |
| A blog | 99.5% | Readers come back later |
| An online shop | 99.9% to 99.95% | Each hour costs sales |
| Payments, or the systems of a hospital | 99.99% and more | People depend on it |

These are examples, not rules. Ask: **what happens if it is down for an hour?** If the answer is "somebody gets a coffee", save your money.

The goal also gives you freedom. If 99.9% is enough and you are at 99.99%, you may take more risks, for example release more often. The allowed rest, here 0.1%, is called the **error budget**.

## Failing well

Being down is not the only possibility. Often one part can fail while the rest goes on:

- The recommendations are missing, but one can still buy.
- One can read, but not write for some minutes.
- A slightly old copy from the [cache](/en/system-design/caching/) is shown.

This is called **graceful degradation**. For each part, ask: do we **really** need it for the answer? If not, set a short time limit and go on without it. Then it is no longer part of the chain.

## Common mistakes

- **"100%."** Nobody can promise that, and trying costs a fortune.
- **Promising more than the parts that you depend on.** With a hosting service of 99.9%, you cannot promise 99.99% on top of it, unless you have a second one.
- **Copies in the same place.**
- **Measuring only whether the server answers**, and not whether people can do what they want.
- **Forgetting planned breaks.** For a visitor, a planned break is a break.

## Summary

- Availability in percent becomes clear when you turn it into minutes.
- Parts that are all needed make the whole worse. Copies make it better, if they fail independently.
- Many failures come from changes, so make them small and reversible.
- Choose a goal by asking what an hour without the system would mean.
- Let parts fail without taking everything with them.

## Check yourself

> [!QUESTION] Your app needs four services, each 99.9% available. How available can it be at best, without further measures?
>
> - [ ] 99.9%, like each of them
> - [ ] More than 99.9%, because there are four
> - [x] About 99.6%
>
> All four must work at the same time, so you multiply: 0.999 four times is about 0.996. Each additional necessary part makes it worse.

> [!QUESTION] Two servers run side by side. You install a new version with a serious bug on both at once. What does the second server help?
>
> - [x] Nothing, both have the same bug
> - [ ] It takes over the work of the first
> - [ ] It halves the time of the failure
>
> Copies help only against failures that do not hit both. Update one first, watch it, and then the other.

> [!QUESTION] What does an SLA with 99.9% give you?
>
> - [ ] The certainty that there are never more than 44 minutes without service in a month
> - [x] A right to something back if the promise is not kept
> - [ ] An automatic second server
>
> It is a contract, not a technical protection. The amount is often small compared with your loss, so plan for a failure yourself.

> [!QUESTION] The recommendations on your shop page come from a service that is often down. What is a good solution?
>
> - [ ] Wait until it answers
> - [ ] Show an error page
> - [x] Give it a short time limit, and show the page without recommendations
>
> Nobody needs recommendations in order to buy. If the page can do without them, their failure is no longer a failure of the shop.

**Next:** too many requests can also bring a system down: [Rate Limiting](/en/backend/rate-limiting/). Then look for the parts of which you have only one: [Single Points of Failure](/en/system-design/single-points-of-failure/).

**Read more:** the [table of availability](https://sre.google/sre-book/availability-table/) in Google's free book on site reliability.
