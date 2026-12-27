---
title: "Read a Query Plan and Fix a Slow Query"
description: "PostgreSQL tells you exactly why a query is slow. Learn to read EXPLAIN in four steps, and make a query with a million rows 400 times faster."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [databases, postgresql, performance, indexing]
draft: true
---

The page with a customer's orders gets slower every month. Somebody suggests a bigger server, somebody else a cache. Before you do either, ask the one who knows: **the database**.

With one word in front of your query, it shows you every step that it took and how long each one lasted. It looks frightening at first. But you need only four things from it.

You need [Database Indexing](/en/databases/database-indexing/) and a PostgreSQL to try it.

## First find the right query

Do not optimise what you suspect. The extension `pg_stat_statements` counts along:

```sql
SELECT calls, round(mean_exec_time) AS ms, round(total_exec_time) AS total, query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;
```

Look at **total**. A query with 5 ms that runs a million times a day costs more than one with 2 seconds that runs once.

## The question to the database

A table with a million orders of 20,000 customers:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, total, created_at FROM orders
WHERE customer_id = 42
ORDER BY created_at DESC LIMIT 20;
```

- **`EXPLAIN`** alone shows the **plan**, without carrying it out.
- **`ANALYZE`** carries it out and measures. Careful with `UPDATE` and `DELETE`: they really happen. Put `BEGIN` before and `ROLLBACK` after them.
- **`BUFFERS`** shows how much was read.

```text
Limit  (actual time=12.780..14.966 rows=20.00 loops=1)
  Buffers: shared hit=7429
  ->  Gather Merge  (actual time=12.779..14.961 rows=20.00 loops=1)
        Workers Launched: 2
        ->  Sort  (actual time=10.703..10.704 rows=12.33 loops=3)
              Sort Key: created_at DESC
              ->  Parallel Seq Scan on orders  (cost=0.00..12561.33 rows=20) (actual time=0.140..10.655 rows=16.67 loops=3)
                    Filter: (customer_id = 42)
                    Rows Removed by Filter: 333317
Execution Time: 14.986 ms
```

(Shortened.)

## Read it in four steps

**1. From the inside to the outside.** The step that is furthest to the right begins. Here: read the table, then sort, then put together, then take 20.

**2. Where is the time?** `actual time=0.140..10.655` means: first row after 0.14 ms, last one after 10.655 ms. The time **contains** the steps below it. The reading takes 10.6 of 15 ms, so it is the problem.

**3. How much is thrown away?** `Rows Removed by Filter: 333317`, and `loops=3`, because three processes work together: so a million rows were read to find 50. **This is the most important line of all.** Whenever a lot is read and little remains, an index is missing or does not fit.

**4. Did it guess right?** `rows=20` in the `cost` part is the estimate, and `rows=16.67` was the truth. That fits. If the estimate says 1 and there are 50,000, the database chooses a wrong plan. Then `ANALYZE orders;` often helps, which counts again.

15 ms does not sound bad. But this server can do it only some hundred times per second, and it reads 7,429 pages of 8 KB each time, almost 60 MB.

## The fitting index

```sql
CREATE INDEX orders_customer_created ON orders (customer_id, created_at DESC);
```

```text
Limit  (actual time=0.013..0.025 rows=20.00 loops=1)
  Buffers: shared hit=23
  ->  Index Scan using orders_customer_created on orders  (actual time=0.012..0.022 rows=20.00 loops=1)
        Index Cond: (customer_id = 42)
Execution Time: 0.032 ms
```

From 15 ms to 0.03 ms, and from 7,429 pages to 23. And there is no `Sort` any more: the index has the rows of a customer already in the right order, and the database stops after 20.

The order of the columns decides: first what you compare with `=`, and then what you sort or compare with `<`.

(In operation, create it with `CONCURRENTLY`. Why is explained in [Zero-Downtime Deployments](/en/cloud-devops/zero-downtime-deployments/).)

## The words you will see

| Word | Means | Good or bad? |
|---|---|---|
| **Seq Scan** | Reads the whole table | Good with small tables, or when most of it is needed |
| **Index Scan** | Looks into the index, then fetches the rows | Good for few rows |
| **Index Only Scan** | Everything is already in the index | Best |
| **Bitmap Heap Scan** | Collects many places, then reads them in order | Good for a medium number |
| **Nested Loop** | For each row on the left, look on the right | Good with few, terrible with many |
| **Hash Join** | Puts one side into a table in memory | Good with many |
| **Sort … Disk** | Did not fit into the memory | A sign: `work_mem` or a better index |

A `Seq Scan` is not automatically wrong. If you need 60 % of the table, it is the fastest way.

## Why is my index not used?

There is an index on `created_at`, and still:

```sql
SELECT count(*) FROM orders WHERE date(created_at AT TIME ZONE 'UTC') = '2026-03-01';
```

```text
Parallel Seq Scan on orders … Rows Removed by Filter: 331893
Execution Time: 38.944 ms
```

The index contains `created_at`, and not `date(created_at)`. Write the condition so that the column stands alone:

```sql
WHERE created_at >= '2026-03-01' AND created_at < '2026-03-02'
```

Other reasons:

- **`LIKE '%lamp%'`**: with a wildcard at the beginning, a normal index cannot help. For this, there are `pg_trgm` or a full-text search.
- **Only the second column** of a combined index. The telephone book does not help you if you know only the first name.
- **Too many hits.** Then reading everything really is faster.
- **Another type**: the column is text, and you compare with a number.

## If it is not the index

Sometimes each query is fast, but there are 101 of them: one for the list, and one for each entry. You do not see this in the plan, but in the log. Fetch it with a [JOIN](/en/databases/sql-joins-and-grouping/) or with `WHERE id = ANY($1)`.

And ask whether you need all of it: `SELECT *` with a large text column, 10,000 rows of which 20 are shown, an exact `count(*)`.

## The way in short

```mermaid title="One slow query"
flowchart TD
  A["Find it by<br/>total time"] --> B["EXPLAIN<br/>(ANALYZE, BUFFERS)"]
  B --> C{"Much read,<br/>little left?"}
  C -->|yes| D["Index that fits<br/>WHERE and ORDER BY"]
  C -->|no| E{"Estimate far<br/>from the truth?"}
  E -->|yes| F["ANALYZE the table"]
  E -->|no| G["Fetch less,<br/>or ask less often"]
  D --> H["Measure again"]
  F --> H
  G --> H
```

Test with **real amounts**. With 100 rows, everything is a `Seq Scan`, and everything is fast. Measure twice too: the first time, the data may still have to come from the disk.

And every index has a price: it needs space, and makes each change slower. Look now and then in `pg_stat_user_indexes` for those with `idx_scan = 0`, and remove them.

For long plans, there are pages that draw them, such as [explain.dalibo.com](https://explain.dalibo.com/). Do not paste in secret data.

## Common mistakes

- **An index on every column.**
- **Looking at `cost` instead of the time.** Cost is an estimate without a unit.
- **Testing with an empty table.**
- **`ANALYZE` with a `DELETE`** without a transaction.
- **A cache in front of a query** that needs only an index.

## Summary

- Look for the query with the most total time.
- Read the plan from the inside to the outside, and look for much read with little left.
- The index must fit the condition **and** the sorting.
- Let the column stand alone in the condition.
- Measure before and after, with real amounts.

## Check yourself

> [!QUESTION] In the plan it says `Rows Removed by Filter: 990000`, and 20 rows remain. What does this suggest?
>
> - [ ] The table should be deleted
> - [x] A fitting index is missing
> - [ ] The query has a mistake in the result
>
> A lot was read and almost everything thrown away. An index leads directly to the 20 rows that are needed.

> [!QUESTION] You need all orders of a customer, sorted by date. Which index fits?
>
> - [ ] `(created_at)`
> - [ ] `(created_at, customer_id)`
> - [x] `(customer_id, created_at)`
>
> First the column with `=`, and then the sorting. So the orders of this customer lie next to each other and are already in order.

> [!QUESTION] Your index on `email` is not used with `WHERE lower(email) = $1`. Why?
>
> - [x] The index contains `email`, and not `lower(email)`
> - [ ] Text columns cannot have an index
> - [ ] `lower` changes the table
>
> Create an index on the expression, `ON person (lower(email))`, or save the addresses in small letters from the beginning.

> [!QUESTION] The plan shows a Seq Scan on a table with 200 rows. What do you do?
>
> - [ ] Create an index at once
> - [x] Nothing, that is fast enough
> - [ ] Switch off Seq Scans
>
> A small table is read completely in a moment. An index would hardly help here and would have to be maintained.

**Next:** the query is fast, but the requests still wait. Perhaps for a connection: [Connection Pools](/en/databases/connection-pools/).

**Read more:** the PostgreSQL chapter on [EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html), and the free book [Use the Index, Luke](https://use-the-index-luke.com/).
