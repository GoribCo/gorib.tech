---
title: "Cloud Costs: Design for the Bill"
description: "The bill is a result of the architecture. How to read it per customer instead of per server, where the money usually goes, a calculation in which one endpoint costs 2,700 dollars a month, and what saves without hurting."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud, costs, architecture, operations]
draft: true
---

In the first year, the cloud costs 400 dollars a month. Nobody looks at it. In the third, it is 38,000. The management asks: "Is that a lot?" Nobody can answer. Not because the bill is secret, but because it says "EC2-Other" and "DataTransfer-Regional-Bytes", and nowhere "search" or "customer export".

In the cloud, every design decision is also a decision about money. A loop can cost more than a colleague. So a senior should be able to do three things: **read** the bill, **estimate** beforehand, and know when **not** to save.

## Is that a lot? Calculate per unit

A total number says nothing. 38,000 dollars are too much for 500 customers, and very little for 5 million. So divide by what your business lives on:

```text
Cost per order  = cloud costs of the shop ÷ orders
Cost per customer and month
Cost per 1,000 requests
```

Now you can recognise something. If the bill rises by 30 %, and the orders by 40 %, everything is fine. If the orders rise by 5 %, it is not. (*Unit economics* is the name for this.)

For it, you must know what belongs to what. Every resource gets **labels** (*tags*): `team`, `service`, `environment`. Set them in the [code for the infrastructure](/en/cloud-devops/infrastructure-as-code/), and let nothing in without them. Whatever cannot be assigned is the first thing to look at. There is often something in there that nobody needs any more.

## Where does the money go?

In most bills, five things make up the largest part:

1. **Computers that are waiting.** Servers running at 8 %. Test environments at the weekend.
2. **Databases**, usually sized for the worst day and never made smaller.
3. **Traffic.** Out to the internet, between regions, and often forgotten: between **zones** and through NAT gateways.
4. **Storage that only grows.** Old snapshots, logs without an end, versions of files.
5. **Observing.** Logs, measurements and traces can cost as much as the system that they are watching.

## Estimate beforehand

An example. The service `profile` returns 200 KB of JSON to other services in the same region. 5 million calls a day. The services are spread across three zones, so about two thirds of the calls cross a zone border. Assumed price: 0.01 dollars per GB, for each direction.

```text
200 KB × 5,000,000       = 1,000 GB a day
× 2/3 across zones       =   667 GB a day
× 0.02 dollars × 30 days =   400 dollars a month
```

Annoying, but no more than that. Now the same service is called by a mobile app over the internet, assumed at 0.09 dollars per GB:

```text
1,000 GB × 0.09 × 30 = 2,700 dollars a month
```

The app shows a name and a picture from it: 2 KB. If you return only that, it is **27 dollars**. One change to an endpoint, and it has become faster as well.

The prices vary by provider and region, so look them up. But the calculation is always the same: **amount × number × price**. It takes five minutes and belongs in every [design document](/en/career/technical-design-document/).

> [!TIP]
> Remember a few orders of magnitude for your provider: the price of a GB to the internet, of a GB stored per month, of a small server per month, of a million function calls. With these four, you can estimate most designs in your head.

## What saves without hurting

In this order, since the first ones cost nothing and need no rebuilding:

**1. Switch off what nobody needs.** Unused disks, old load balancers, forgotten test databases. Test environments at night and at the weekend: that is about 65 % of the hours of a week.

**2. Make it the right size.** Look at the real use over four weeks. Halve it, watch, perhaps halve again. In Kubernetes: compare the *requests* with what is really used. See [Requests, Limits and Autoscaling](/en/cloud-devops/requests-limits-autoscaling/).

**3. Give things an end.** Delete logs after 30 days, and move old files into cheaper classes. One rule in the [object storage](/en/system-design/object-storage/), set once.

**4. Move less.** Compress, return only what is needed, put a [CDN](/en/system-design/cdn/) in front, keep traffic in the same zone, use private connections to storage instead of the NAT gateway.

**5. Commit.** For what certainly runs for one or three years, there are high discounts. Only for the **base load**, and only **after** steps 1 and 2. Otherwise you are promising to pay for the waste for three years.

**6. Interruptible servers** (*spot*): often much cheaper, but they can be taken away within minutes. Good for tests, calculations at night and everything that can be repeated. Not for your database.

## What only the architecture can save

```mermaid title="Costs follow the shape of the load"
flowchart TD
  A["What does the load look like?"] --> B["Constant,<br/>all day"] --> B1["Servers or containers,<br/>with a commitment"]
  A --> C["Rare or in<br/>short waves"] --> C1["Functions, or<br/>scaling to zero"]
  A --> D["Large calculations,<br/>can wait"] --> D1["At night, on<br/>interruptible servers"]
```

- **Functions** (serverless) cost nothing when nobody comes, and a lot under constant high load. In between, there is a point at which it tips over. Calculate it. ([Serverless](/en/system-design/serverless/))
- **Many small services** each have a minimum: at least two copies, a load balancer, logs. 40 services with hardly any load can cost more than one program that does everything.
- **Several copies of the data** in search, cache and warehouse: each costs storage **and** the way there.
- **A second region** often more than doubles everything. ([Multi-Region](/en/system-design/multi-region/))
- **Chatty** communication: 50 small calls instead of one large one cost time and money.

## Do not save in the wrong place

- An hour of work also costs money. Three days of rebuilding to save 40 dollars a month only pays off after several years.
- A managed database costs perhaps twice as much as your own on a server. In return, somebody else takes care of backups, updates and the night. For a small team, that is cheap.
- Do not save on backups, on the second zone, and on the logs that you need for an incident.
- The most expensive system is the one that is down.

So always compare: what do we save per year, and what does it cost us in time, risk and flexibility?

## Keep it like this

Costs do not grow through one large mistake, but quietly. What helps is the same as with quality: early, and every day.

- **An alarm on the change**, and not only on the total: "`search` costs 40 % more than last week". And an alarm for the whole month **before** it is reached. (With most providers, a budget is only a message. It does **not** stop anything.)
- **Each team sees its own costs**, without a hunt for the guilty.
- **In the review:** if a change to the infrastructure costs more than an agreed amount, this is written in the pull request. There are tools that calculate it from the code.
- **Once a month, half an hour**: the ten largest items, and what has changed.
- **Limits** where a mistake can become infinite: the maximum number of instances, the maximum number of function calls at the same time. A loop in which a function calls itself has already produced bills with five digits over a weekend.

This way of working has a name: *FinOps*. Behind it is a simple thought: those who decide on the technology see what it costs, and decide with that knowledge.

## Common mistakes

- **Only looking at the total.**
- **Making long commitments before tidying up.**
- **Forgetting traffic** in the estimate.
- **Storing everything for ever**, "you never know".
- **Believing that the budget alarm stops the costs.**
- **Saving 50 dollars with 20 hours of work.**

## Summary

- The bill follows from the architecture. Calculate per customer or per order.
- Labels on everything, or nobody can assign it.
- Estimate beforehand: amount × number × price.
- First switch off, then the right size, then expiry dates, and only then commitments.
- Working time, risk and nights are costs as well.

## Check yourself

> [!QUESTION] The bill rises by 30 %. Is this bad?
>
> - [ ] Yes, always
> - [ ] No, clouds always become more expensive
> - [x] That depends on how much the number of orders or customers has risen
>
> The cost per unit shows whether you have grown or become more wasteful.

> [!QUESTION] An endpoint returns 100 KB, 10 million times a month, to the internet. At 0.09 dollars per GB, what does it cost?
>
> - [x] About 90 dollars
> - [ ] About 9 dollars
> - [ ] About 9,000 dollars
>
> 100 KB × 10 million = 1,000 GB. Times 0.09 is 90 dollars.

> [!QUESTION] What do you do **before** you commit to servers for three years?
>
> - [ ] Order more servers, so that the discount rises
> - [x] Switch off what is not needed, and make the rest the right size
> - [ ] Switch off the backups
>
> Otherwise you commit to paying for servers that are waiting. The discount then only applies to waste.

> [!QUESTION] A rebuild saves 30 dollars a month and takes four days of work. What do you say?
>
> - [ ] Do it at once, saving is always good
> - [ ] Ask for a cheaper programming language
> - [x] Do not do it. It takes years to pay off
>
> Working time costs money too, and in these four days, something more useful could have been built.

**Next:** you know the right solution. But three teams have to join in, and none of them reports to you. [Lead Without Authority](/en/career/lead-without-authority/).

**Read more:** the [FinOps framework](https://www.finops.org/framework/), an open description of this way of working.
