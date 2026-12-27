---
title: "Partitioning and Clustering Large Tables"
description: "The fastest way to read a row is not to read it. Divide large tables so that queries skip nearly everything, and avoid the 100,000 tiny files that make it worse."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, performance, data-warehouse, parquet]
draft: true
---

Your table has five years of sales. The report wants yesterday. The database reads five years, throws away 1,824 of 1,825 days, and sends you the bill for all of them.

It does not have to be like this. If the data are **arranged** well, the database knows beforehand where yesterday is. There are two tools for this: **partitioning** (separate drawers) and **clustering** (sorted within a drawer).

You need [How Columnar Databases Make Analysis Fast](/en/data-engineering/columnar-databases/).

## Partitions: one drawer per day

With partitioning, a table is divided by the values of a column into separate parts. In files, these are simply folders:

```text
sales/
  month=2025-01-01/data_0.parquet
  month=2025-02-01/data_0.parquet
  month=2025-03-01/data_0.parquet
```

```sql
COPY (SELECT *, date_trunc('month', day)::DATE AS month FROM sales)
TO 'sales' (FORMAT parquet, PARTITION_BY (month));

SELECT sum(cents) FROM 'sales/*/*.parquet' WHERE month = '2025-01-01';
```

The query opens **one** of 24 folders. The others are not even looked at. In a warehouse, you write it when creating the table (BigQuery, for example):

```sql
CREATE TABLE shop.sales (…)
PARTITION BY day
CLUSTER BY country, customer_id;
```

There is a second advantage, which is at least as important: a partition can be **replaced or deleted as a whole**. "Load yesterday anew" becomes safe and quick, and is the basis of [pipelines that can run twice](/en/data-engineering/safe-reruns/). Deleting data after 24 months is a matter of moments.

## Which column?

The one by which **nearly every** query filters. That is almost always a date. Then: which date?

- **When it happened** (`ordered_at`), and not when it was loaded. People ask "sales in March".
- Late data then change older partitions. That is all right if you can replace them.

And **how fine**? A rule of thumb: a partition should contain some hundred megabytes up to a few gigabytes.

| Amount per day | Partition by |
|---|---|
| 10 MB | Month |
| 1 GB | Day |
| 100 GB | Day, and cluster within it (or hour) |

## The most common mistake: too fine

"Then I partition by customer! And by day! And by country!" With 10,000 customers × 365 days, that makes 3.6 million folders with one tiny file each. Now the database spends its time **opening** instead of reading. This is known as the **small files problem**:

- For each file, there is a request over the network, often 20 to 50 ms.
- Compression works badly with 200 rows.
- The list of the files alone becomes a data problem of its own.

Warehouses have limits as well, such as some thousand partitions per table.

> [!IMPORTANT]
> Few, large partitions. If a column has more than a few thousand different values, it is not a partition, but something for clustering.

Small files also arise by themselves, if you load every five minutes. The remedy is **compaction**: at night, a job merges the small files of a day into a few large ones (128 MB to 1 GB). [Table formats](/en/data-engineering/iceberg-and-delta-lake/) have a command for this.

## Clustering: sorted within the drawer

Within a partition, you can **sort** the rows, by columns that are also often filtered. The database notes the smallest and largest value for each block, and skips what cannot fit.

Measured with ten million sales in one file with 82 blocks, for one day:

| | Blocks that must be read | Time |
|---|---|---|
| Sorted by day | 1 of 82 | 6 ms |
| Shuffled | 82 of 82 | 22 ms |

The same file, the same query, only another order. With data in the cloud, where each block is fetched over the network, the difference is much larger. And a sorted file is smaller, too (427 instead of 452 MB).

The order of the columns counts, as with an [index](/en/databases/database-indexing/): `CLUSTER BY country, customer_id` helps with "country" and with "country and customer", but hardly with "customer" alone. Put first what is filtered most often, and **few different values before many**.

(If several columns are equally important, there are methods such as Z-order that mix them. Take that only when simple sorting is not enough.)

```mermaid title="Two sieves one after the other"
flowchart LR
  A["5 years<br/>1,825 days"] -->|"partition:<br/>day = yesterday"| B["1 day<br/>50 blocks"]
  B -->|"cluster:<br/>country = 'BD'"| C["12 blocks"]
  C -->|"read"| D["Result"]
```

## So that it really works

The best arrangement helps nothing if the query does not use it:

```sql
WHERE day = '2027-03-01'                      -- good
WHERE day >= current_date - 7                 -- good
WHERE strftime(day, '%Y-%m') = '2027-03'      -- bad: a calculation around the column
WHERE CAST(ordered_at AS DATE) = '2027-03-01' -- depends on the system. Check!
WHERE country = 'BD'                          -- without the day: all partitions
```

So **always check**: how much was read? In BigQuery, it says so before the start, in Snowflake in the query profile ("partitions scanned"), and in DuckDB with `EXPLAIN ANALYZE`. Some systems let you require a filter on the partition. Switch that on for large tables: then an expensive query is refused instead of being paid for.

A second trap: a join with a small table that contains the filter ("only days that are holidays"). Whether the large table is then skipped depends on the system. Look at the plan.

## What does each system call it?

| System | Large division | Order inside |
|---|---|---|
| BigQuery | `PARTITION BY` | `CLUSTER BY` |
| Snowflake | Automatic "micro-partitions" | Clustering key |
| Databricks, Delta | Partitions or "liquid clustering" | (included) |
| Iceberg | "Hidden partitioning" | Sort order |
| PostgreSQL | `PARTITION BY RANGE` | Index, or BRIN |

Snowflake and newer Delta tables arrange a lot by themselves. Then the best you can do is: **load in a sensible order**, by date.

## When do you not need any of it?

With less than about 1 GB, leave it. Reading everything takes a moment. A partitioned small table is slower, and only makes work.

## Changing it later

The partitioning is fixed when the table is created. To change it: create a new table, copy, compare, exchange. So look at the queries **before**. Which filters do the ten most frequent have? Most warehouses keep a history of queries in which you can look this up.

## Common mistakes

- **Partitioning by something with many values**, such as the customer.
- **Hourly partitions with 2 MB each.**
- **A function around the partition column.**
- **Thousands of small files** and nobody who merges them.
- **Setting it up and never checking** whether anything is skipped.

## Summary

- The aim is to skip as much as possible.
- Partitions divide a table coarsely, usually by day or month, and can be replaced as a whole.
- Clustering sorts within them, so that blocks can be left out.
- Too fine is worse than none: watch out for small files.
- Filter directly on the column, and check how much was read.

## Check yourself

> [!QUESTION] A table grows by 5 MB a day. Reports ask for months. How do you divide it?
>
> - [ ] By hour
> - [ ] By day and customer
> - [x] By month, or not at all
>
> 5 MB per day would make tiny files. A month has 150 MB, and that is a sensible size.

> [!QUESTION] The table is partitioned by `day`. Which query reads only one partition?
>
> - [x] `WHERE day = '2027-03-01'`
> - [ ] `WHERE month(day) = 3 AND year(day) = 2027`
> - [ ] `WHERE customer_id = 7`
>
> The first compares the column directly. The second would need a month anyway and often cannot skip at all, and the third says nothing about the day.

> [!QUESTION] You often filter by day, and then by one of 50,000 customers. What do you do?
>
> - [ ] Partition by customer
> - [x] Partition by day and cluster by customer
> - [ ] Partition by day and customer
>
> 50,000 values are far too many for partitions. Sorted within a day, a customer is found in a few blocks.

> [!QUESTION] A folder contains 40,000 files of 30 kB each, and queries are slow. What helps?
>
> - [ ] More computers
> - [ ] An additional partition column
> - [x] Merge them into a few large files
>
> The time goes into opening and listing. 1.2 GB in four to ten files can be read many times faster.

**Next:** if one computer is no longer enough: [Apache Spark Basics](/en/data-engineering/spark-basics/).

**Read more:** Google on [partitioned tables](https://cloud.google.com/bigquery/docs/partitioned-tables).
