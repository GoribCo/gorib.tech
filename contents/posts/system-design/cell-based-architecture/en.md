---
title: "Cell-Based Architecture: Limit the Damage of a Failure"
description: "One bad customer, one bad release, and everybody is down. How to divide a system into complete, independent copies so that a failure hits 5 % instead of all, and why shuffling makes it even smaller."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, reliability, scalability, system-design]
draft: true
---

Your system runs in three zones, has copies of everything, and good monitoring. On Tuesday, a customer imports a file with 4 million rows. The database is busy, the queue fills up, and **all** 3,000 customers have a failure.

All your copies were of no use. They protect against broken hardware. But this was not broken hardware. The copies shared everything that broke: the database, the queue, the configuration, the version of the code.

What was missing was a wall. On ships, there have been bulkheads for centuries: if one part fills with water, the others stay dry.

## The idea

A **cell** is a complete, independent copy of the system: servers, database, queue, cache. Each customer belongs to exactly **one** cell. Cells share nothing.

```mermaid title="Cell 2 fails, and the others notice nothing"
flowchart TB
  U["All customers"] --> R["Router:<br/>which cell?"]
  R --> C1 & C2 & C3
  subgraph C1["Cell 1: customers 1 to 1000"]
    A1["Servers"] --> D1[("Database")]
  end
  subgraph C2["Cell 2: customers 1001 to 2000"]
    A2["Servers"] --> D2[("Database")]
  end
  subgraph C3["Cell 3: customers 2001 to 3000"]
    A3["Servers"] --> D3[("Database")]
  end
```

With 20 cells, a failure in one of them hits 5 % of the customers. That is called the *blast radius*. You do not make failures rarer. You make them **smaller**.

This is something different from [sharding](/en/system-design/sharding/). There, only the **data** is divided, and all servers talk to all parts. If one part hangs, the servers wait for it and hang along with it. In a cell, **everything** is divided.

## What do you gain?

- **Failures stay small:** the greedy customer, the broken row, the full disk.
- **Releases in steps:** the new version first goes into one cell. If it is bad, it hits 5 %. The most common cause of failures is one's own change, and here cells help the most.
- **A known size.** You know what one cell can do, because you have tested it to its limit. Growth means: one more cell of the same size, and not "larger than ever before". The nasty surprises that only show at a certain size do not come.
- **Large customers** or countries with their own rules get their own cell.

## What does it cost?

- **More of everything:** each cell needs its own reserve. 20 small databases cost more than one large one.
- **20 times operation.** Without complete automation, it is hopeless. Each cell comes from the same [code](/en/cloud-devops/infrastructure-as-code/), and nobody changes one by hand.
- **Questions across all cells** ("How many orders today?") need their own way, usually a warehouse that all of them deliver to.
- **Moving a customer** from one cell to another must be possible, and is hard. Plan it from the beginning, because one day a customer will become too large.
- **Working together between customers** in different cells (shared documents, messages) goes against the idea.

So cells are for systems for which a total failure is really expensive, and that can be divided well by customer. That fits software for companies almost perfectly. A social network in which everybody talks to everybody, badly.

## The router: the last common part

Something has to decide who belongs where. If it fails, everybody is down after all. So it has to be **boring**:

- It only does this one thing: customer → cell. No business logic, no login.
- The assignment is a small table that each router holds **in memory**. If its source fails, it carries on with the old one.
- It is changed rarely, and also in steps.

```ts title="router.ts"
type Cells = Map<string, string>;                      // "customer-42" -> "https://cell-07.internal"
let cells: Cells = await loadCells();

setInterval(async () => {
  try {
    const fresh = await loadCells();
    if (fresh.size >= cells.size * 0.9) cells = fresh; // suddenly half of them gone? Do not believe it
    else alarm('list of cells has become much smaller, keeping the old one');
  } catch { alarm('list of cells cannot be loaded, keeping the old one'); }
}, 30_000);

export const cellFor = (customer: string) => cells.get(customer);
```

Even better is no router at all: `customer42.example.com` points directly to the right cell through DNS.

Why a table and not simply `hash(customer) % 20`? Because of moving. With a table, you can put **one** customer elsewhere. With the hash, not. A mixture is common: the hash decides, and a small table contains the exceptions.

## Watch out for hidden connections

Cells are only worth something if they really share nothing. Look for:

- a common login service,
- **one** configuration that is valid everywhere at once,
- a common account with **one** limit at the cloud provider,
- a scheduled job that goes through all cells,
- the release that updates all of them in the same minute.

The fourth and fifth are the classics. "Wait between two cells, and go on only if everything is fine" is what makes the difference. For example: 1 cell, wait an hour, 3 cells, wait an hour, then the rest in groups.

And if a cell is down, do **not** simply push its customers into another one. If the cause is one of the customers, they take the problem along, and one cell after another falls.

## A smaller way: shuffle sharding

Complete cells are a lot of effort. For parts without their own data (workers, gateways, queues), there is a surprisingly effective trick.

You have 8 servers. If everybody uses all of them, one bad customer brings down all 8, and thus everybody. With 4 fixed pairs, it hits a quarter of the customers.

Now give each customer a **random pair** out of the 8. There are 28 different pairs. A bad customer brings down their two servers. Who is then completely down? Only those with **exactly the same** pair: 1 in 28, about 3.6 %. All the others have at least one server left, and with a repeat, it works.

| Servers | Per customer | Possible groups | Hit completely |
|---|---|---|---|
| 8 | 2 | 28 | 3.6 % |
| 16 | 4 | 1,820 | 0.05 % |
| 100 | 5 | 75,287,520 | almost nobody |

With **the same** hardware. The only condition is that the clients try the next server if the first one does not answer. You can use the same with queues: each customer gets 2 of 16, and new work goes into the shorter one.

## Do you have to go all the way?

There are steps, and the first ones cost little:

1. **Limits for each customer:** requests per second, size of an import, duration of a query. This alone prevents most cases like the one at the beginning. ([Load Shedding](/en/system-design/load-shedding/))
2. **Separate queues** for large and small work, so that the import does not block the login.
3. **Releases in steps** ([Canary](/en/cloud-devops/canary-and-feature-flags/)).
4. **Shuffle sharding** for workers.
5. **Two or three cells**, for example "large customers" and "the rest".
6. Many cells.

Most systems never need step 6. But step 1 is needed by all of them.

## How large is a cell?

- Small enough that you can **test it to its limit**. If your load test cannot manage it, it is too large.
- Large enough that the largest customer fits in and there is room left over.
- So many that a failure is bearable. Ask the business: "Is it all right if 10 % are down for an hour?"

Give each cell a fixed maximum (customers, data, requests). At 70 %, new customers go into the next one.

## Common mistakes

- **Cells with a common database.** Then they are only groups of servers.
- **Updating all of them at the same time.**
- **A clever router** that keeps getting new tasks.
- **Moving customers when it burns.** First understand whether they are the cause.
- **Cells by hand.** After a year, no two are the same.
- **Beginning with it**, before there are any limits per customer.

## Summary

- Copies protect against broken hardware. Cells protect against everything that copies share: releases, data, greedy customers.
- A cell is complete and shares nothing. A failure hits a small part.
- The router is the last common part. Keep it simple, and let it go on with old data.
- Release cell by cell, with waiting time in between.
- Shuffle sharding brings much of this for workers and queues, without more hardware. And limits per customer come first.

## Check yourself

> [!QUESTION] Your system has three copies in three zones. A bad release brings all of them down. Why did the copies not help?
>
> - [ ] There were too few
> - [x] They all ran the same faulty version
> - [ ] The zones were too far apart
>
> Copies protect against failures that hit them independently of each other. A release hits all of them at the same time.

> [!QUESTION] What is the difference between a cell and a shard?
>
> - [x] A cell also has its own servers, queues and caches, and not only its own data
> - [ ] A shard is larger
> - [ ] None
>
> With shards, common servers can hang on one slow part and take everybody with them.

> [!QUESTION] 8 workers, and each customer gets 2 of them at random. One customer brings down their two. How many others are completely down?
>
> - [ ] All
> - [ ] A quarter
> - [x] About 1 in 28
>
> There are 28 different pairs, and only those with exactly the same pair have no worker left.

> [!QUESTION] Cell 4 is down. Somebody suggests moving its customers to cell 5 at once. What do you say?
>
> - [ ] Good idea, as quickly as possible
> - [x] First find out whether one of these customers is the cause
> - [ ] Only move the largest customer
>
> Otherwise, the cause moves along, and cell 5 falls next. This is how a small failure becomes a large one.

**Next:** a wall also belongs between people and systems inside your own network: [Threat Modelling](/en/security/threat-modelling/).

**Read more:** AWS on [cell-based architecture](https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/reducing-scope-of-impact-with-cell-based-architecture.html), and on [shuffle sharding](https://builder.aws.com/content/3F06NpJ8YeoIGP8VHTw4n81pFn8/workload-isolation-using-shuffle-sharding).
