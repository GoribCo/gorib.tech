---
title: "Sharding: Split a Database That Is Too Big"
description: "When one machine can no longer take all the writes, the data are divided between several. What to try first, how to choose the key, and what you lose."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, databases, sharding, scaling]
draft: true
---

Your database has the largest machine that you can rent. The reads already go to [replicas](/en/databases/replication/). And still it is at its limit, because every **write** has to go to the one primary, and every replica has to repeat it.

Now only one thing helps: several primaries, each with a **part** of the data. Each part is called a **shard**, and the dividing is called **sharding**.

It is powerful, and it is one of the most expensive decisions in the life of a system. So this post first shows how to avoid it.

## First everything else

In this order:

1. **[Slow queries](/en/databases/read-a-query-plan/) and missing indexes.** Often a factor of ten.
2. **Delete or move away old data.** Who needs the log entries from 2019?
3. **[Caching](/en/system-design/caching/)** and replicas for reading.
4. **A larger machine.** Boring, quick, and often cheaper than three months of work.
5. **Large files out**, into an [object storage](/en/system-design/object-storage/).
6. **Divide by subject:** the statistics into a database of their own.
7. **Partitions within one database.**

About number 7, because it is often mixed up: with **partitioning**, a large table is divided into smaller ones, for example one for each month, but all on the **same** machine. PostgreSQL [can do this itself](https://www.postgresql.org/docs/current/ddl-partitioning.html). Deleting a month then takes a moment. But the machine stays the same. Sharding divides across **several machines**.

A single PostgreSQL on good hardware manages several terabytes and many thousands of simple transactions per second. Measure where you are, before you divide.

## The key decides everything

For each row, there must be a rule: on which shard is it? For this, you choose a column, the **shard key**.

An example, a shop system for many shops:

| Key | Good | Bad |
|---|---|---|
| `shop_id` | Everything of one shop is together | One giant shop fills its shard |
| `order_id` | Very even | "All orders of shop 7" must ask **all** the shards |
| `created_at` (by month) | Easy to delete | All new ones go to **one** shard. Nothing is gained |

A good key meets three conditions:

1. **It is in almost every query.** So each one needs only one shard.
2. **It divides evenly**, not only the rows but also the work.
3. **It never changes.**

For systems with many customers (companies, shops, teams), the customer is nearly always the best key. For a social app, it is the user.

## Why asking everybody is bad

If the key is missing in the query, all shards have to answer, and somebody puts the results together. That is called **scatter-gather**. It is not only more work. The slowest determines when you are finished.

Suppose each shard is slow in 1 % of the cases:

| Shards asked | Requests with at least one slow one |
|---|---|
| 1 | 1.0 % |
| 4 | 4.0 % |
| 16 | 14.9 % |
| 64 | 47.4 % |

With 64, almost half of all the requests are slow, although nothing is broken.

## From the key to the shard

```mermaid title="Buckets in between make moving possible"
flowchart LR
  K["shop_id 7"] --> H["Hash"]
  H --> B["Bucket 95<br/>of 1,024"]
  B --> T["Table:<br/>bucket → shard"]
  T --> S1[("Shard 1")]
  T --> S2[("Shard 2")]
```

The obvious way is `hash(key) % 4`. It works until you need a fifth shard. Then it becomes `% 5`, and about **80 %** of all rows are suddenly in the wrong place.

So one uses a detour, with many small **buckets**, fixed for ever, and a table that says where each bucket is:

```js title="route.mjs"
import { createHash } from 'node:crypto'

const BUCKETS = 1024                         // never change this number
const hash = key => createHash('md5').update(String(key)).digest().readUInt32BE(0)

export const bucketOf = shopId => hash(shopId) % BUCKETS
export const shardOf = (shopId, table) => table[bucketOf(shopId)]
```

If a fifth shard comes, you move 204 of the 1,024 buckets to it, and change the table. Measured with 100,000 keys, **19.9 %** of them move, exactly the share that the new one should get. Valkey and Redis do the same in a cluster, with [16,384 slots](https://valkey.io/topics/cluster-spec/). Another way to the same goal is [Consistent Hashing](/en/system-design/consistent-hashing/).

And the giant customer? The table helps here too: give it a bucket, or even a shard, of its own.

## What you lose

Be honest with yourself before you begin:

- **Joins across shards.** Either the data are together, or you put them together in the program. Small tables that everybody needs (countries, currencies) are copied to every shard.
- **Transactions across shards.** What was simply `BEGIN … COMMIT` now needs a chain of steps with corrections. See [Event-Driven Architecture](/en/system-design/event-driven-architecture/).
- **`UNIQUE` across everything.** The database only sees its own part. The email address of a user needs a separate place that checks it.
- **Numbers that count up.** Two shards both give out 1,001. Use UUIDs (version 7 is sorted by time).
- **Simple evaluations.** "Turnover of all shops today" belongs in a [data warehouse](/en/data-engineering/warehouse-lake-lakehouse/).
- **Simple operation.** Each migration, each backup, each upgrade now happens several times. And while it is running, some shards are already new and others are not.

## Move without a break

A bucket has to go from shard 1 to shard 5, while people are ordering:

1. **Copy** the rows of the bucket.
2. **Follow up** the changes that have happened in the meantime, until only seconds are missing.
3. **Stop writing** for this one bucket, briefly.
4. Catch up the rest, compare, **change the table**.
5. Writing goes on, on the new shard.
6. **Delete** the old rows some days later.

Practise it before you need it. And begin early enough: whoever begins to divide at 95 % has the least strength at the moment of the most work.

## Do it yourself?

As little as possible. Three ways, from the most convenient to the hardest:

1. **A database that divides by itself**, such as CockroachDB, YugabyteDB, Cassandra or DynamoDB. You still choose the key, and it is just as important.
2. **An extension or a layer in front**: [Citus](https://docs.citusdata.com/en/stable/sharding/data_modeling.html) for PostgreSQL, [Vitess](https://vitess.io/docs/) for MySQL.
3. **In your own program**, as above. For simple cases with a clear customer key, this can work well for years.

If you suspect that you will need it some day, do **one** thing today: put `shop_id` (or whatever your key would be) into **every** table and every query. That costs nearly nothing, and makes the later division half as hard.

## Common mistakes

- **Sharding too early.** With 50 GB, you do not have this problem.
- **The date as a key.**
- **`hash % number of servers`.**
- **Forgetting hot keys.** Even is not the number of rows, but the work.
- **No plan for a new shard**, on the day on which you divide for the first time.

## Summary

- Sharding divides data across several machines, so that writing can grow too.
- First try everything else: indexes, deleting, caches, a larger machine, partitions.
- The key should be in almost every query, divide evenly and never change.
- Many fixed buckets and a table make moving possible.
- You lose joins, transactions and uniqueness across everything.

## Check yourself

> [!QUESTION] Your database is slow, mainly because of many reads. What do you do?
>
> - [ ] Divide it into 8 shards
> - [ ] Choose a new shard key
> - [x] Check indexes, add a cache or replicas
>
> Reads can be distributed much more simply. Sharding is needed when the writes or the amount of data are too much for one machine.

> [!QUESTION] Why is the date a bad shard key for orders?
>
> - [x] All new orders go to the same shard
> - [ ] Dates cannot be sorted
> - [ ] Dates need too much storage
>
> Today's orders are all on today's shard. It has all the work, and the others watch.

> [!QUESTION] What are the 1,024 buckets good for, if there are only 4 shards?
>
> - [ ] They make the search faster
> - [x] A new shard takes over some whole buckets, and the rest stays where it is
> - [ ] They encrypt the data
>
> The key always leads to the same bucket. Only the table "bucket to shard" changes, and only the moved buckets have to be copied.

> [!QUESTION] You divide by `shop_id`. Which query becomes difficult?
>
> - [ ] All orders of shop 7
> - [ ] One order of shop 7, if the shop is known
> - [x] The 10 best-selling products of all shops
>
> It needs all the shards and a merging of the results. Such questions are better answered by a separate system for evaluations.

**Next:** how keys find their server without a table: [Consistent Hashing](/en/system-design/consistent-hashing/).

**Read more:** Citus on [choosing the key](https://docs.citusdata.com/en/stable/sharding/data_modeling.html), useful even if you use something else.
