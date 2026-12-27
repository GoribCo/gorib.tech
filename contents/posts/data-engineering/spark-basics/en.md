---
title: "Apache Spark Basics"
description: "Process more data than fit on one computer. How Spark divides the work, why the shuffle is the expensive part, and how to notice that you do not need Spark at all."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, spark, big-data, python]
draft: true
---

A file with 2 TB of click data. Your laptop has 16 GB of memory. You can wait three days, or you can let a hundred computers each read a hundredth of it. But who divides the work? Who puts the results together? And what if computer 57 fails in the middle?

**Apache Spark** does that. You write a program that looks as if there were only one table, and Spark distributes it.

You need [Python](/en/programming/python-basics/), [SQL](/en/databases/sql-joins-and-grouping/) and [Columnar Databases](/en/data-engineering/columnar-databases/). The examples ran with Spark 4.3, on **one** laptop. That works too, and is the best way to learn it.

## First: do you need it?

An honest table:

| Amount of data per run | Take |
|---|---|
| Up to some 10 GB | DuckDB, Polars or your warehouse |
| Up to some 100 GB | One large machine, or the warehouse |
| Terabytes, or complicated programs over them | Spark |

One machine can be rented today with hundreds of cores and terabytes of memory. A query that takes 16 ms in DuckDB needs seconds in Spark, because distributing costs something too. Spark is a truck. For a bag of rice, one takes the bicycle.

## The first program

```bash
pip install pyspark      # needs Java 17 or newer
```

```python title="top_products.py"
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.master('local[4]').appName('shop').getOrCreate()

sales = spark.read.parquet('sales.parquet')          # 10 million rows
top = (
    sales
    .filter(F.col('country') == 'BD')
    .groupBy('product')
    .agg(F.sum('cents').alias('cents'))
    .orderBy(F.desc('cents'))
    .limit(3)
)
top.show()
```

```text
+-----------+--------+
|    product|   cents|
+-----------+--------+
|product 334|27000818|
|product 120|26530114|
| product 52|26503603|
+-----------+--------+
```

If you prefer SQL: `sales.createOrReplaceTempView('sales')`, and then `spark.sql('SELECT …')`. Both are translated into the same plan. `local[4]` means "on this computer with 4 cores". In a cluster, only this setting changes, and the program remains.

## Nothing happens until it has to

In the test, writing down `top` took 0.18 seconds, and only `show()` worked for 2 seconds. Spark is **lazy**: `filter`, `groupBy` and `join` only note what is to be done. The work begins with an **action**: `show`, `count`, `write`, `collect`.

This allows Spark to look at the whole wish and improve it. It pushes the filter into the reading, reads only the three columns that are needed, and leaves the rest where it is. You can see that with `top.explain()`:

```text
TakeOrderedAndProject(limit=3, …)
+- HashAggregate(keys=[product], functions=[sum(cents)])
   +- Exchange hashpartitioning(product, 200)            ← the expensive line
      +- HashAggregate(keys=[product], functions=[partial_sum(cents)])
         +- Filter (country = BD)
            +- FileScan parquet [country, product, cents]
```

(Shortened. Read it from the bottom to the top.)

A consequence: two actions calculate everything **twice**. If you need an intermediate result several times, use `.cache()`, or save it.

## Who does what?

```mermaid title="One plans, many work"
flowchart TD
  D["Driver:<br/>your program, the plan"] --> E1["Executor 1<br/>tasks on 4 cores"]
  D --> E2["Executor 2"]
  D --> E3["Executor 3"]
  E1 <-->|shuffle| E2
  E2 <-->|shuffle| E3
```

- The data are divided into **partitions** (often 128 MB of a file).
- For each partition, there is one **task**, on one core.
- The **executors** are the workers. If one fails, its tasks are done again somewhere else.
- The **driver** plans and collects. Your program runs there.

Hence the best-known beginner's mistake: `.collect()` fetches **everything** to the driver. 2 TB into 8 GB of memory: crash. Take `.show()`, `.limit()` or `.write`.

## The shuffle

Adding up the turnover per product: each worker can first sum up its own part. That is `partial_sum` in the plan. But then, all the sums for "product 334" must come to **one** worker. So data are sorted, written to disk and sent over the network. This is the **shuffle**, in the plan `Exchange`.

| Without a shuffle | With a shuffle |
|---|---|
| `filter`, `select`, `withColumn` | `groupBy`, `join`, `distinct`, `orderBy`, `repartition` |

Reading a plan mostly means: **count the `Exchange`** and ask whether each is necessary. Before them, make the data as small as possible: filter early, and take only the columns that you need.

## Joins

Two large tables: both are shuffled by the key. Expensive.

One large and one **small** (such as 10,000 customers): Spark sends the small one as a whole to **every** worker. Then the large one can stay where it is. That is a **broadcast join**. Spark does it by itself up to about 10 MB, and you can ask for it:

```python
sales.join(F.broadcast(customers), 'customer')
```

In the test, joining 10 million sales with 10,000 customers like this took 0.8 seconds. If a job is slow, look first at whether a small table is being sent by the wrong way.

## Skew: one works, all wait

90 % of the sales belong to one large customer. With `groupBy('customer')`, they all land in **one** partition. In the test with 8 partitions, one got 9.1 million rows, and the other seven about 125,000 each. Seven workers are finished after a second, and then all wait for the eighth.

You recognise it in the Spark UI (`localhost:4040`): the median of the tasks is 2 seconds, and the longest takes 10 minutes. What helps:

- Spark's **adaptive execution** (on by default) divides oversized parts in many joins by itself.
- Look at the key: is it perhaps the **empty** value or "unknown"? Deal with those separately.
- Treat the giant separately, and put the results together at the end.

## Own Python functions

```python
@F.udf('string')
def short(text): return text[:3].upper()      # slow: each value goes to Python and back
```

Whenever possible, take the built-in functions (`F.upper(F.substring('text', 1, 3))`). They run directly in the engine and are often ten times as fast or more. If it has to be Python, use pandas functions (`pandas_udf`), which receive whole blocks.

## Write

```python
(result.write.mode('overwrite').partitionBy('day').parquet('out/sales_per_day'))
```

Each task writes its own file. With 200 tasks and 30 days, that can make 6,000 tiny ones. Bring it together beforehand: `result.repartition('day')`. See [Small Files](/en/data-engineering/partitioning-and-clustering/). And if several write or read at the same time, take a [table format](/en/data-engineering/iceberg-and-delta-lake/) instead of bare Parquet files.

## Where does it run?

Hardly anybody operates a cluster by hand any more. There are managed services by all the large clouds and by Databricks, and Spark also runs on [Kubernetes](/en/cloud-devops/docker-basics/). They cost by the minute. So switch off automatically what is idle, and begin with few machines.

Other tools for the same kind of work: Trino for SQL across many sources, Flink for [streams](/en/data-engineering/stream-processing/), and Ray or Dask for Python programs.

## Common mistakes

- **Spark for 2 GB.**
- **`collect()` or `toPandas()`** on large data.
- **`count()` between all the steps** "to look". Each one calculates everything.
- **Python functions for what is built in.**
- **Doubling the cluster** instead of looking at the plan. With skew, that helps nothing.

## Summary

- Spark distributes work over many computers, and looks like one table to you.
- Everything is only planned until an action needs a result.
- The shuffle is the expensive part. Filter before it, and send small tables to everybody.
- With skew, everybody waits for the one with the most data.
- For amounts that fit on one machine, there are simpler and faster tools.

## Check yourself

> [!QUESTION] You write `sales.filter(…).groupBy(…).sum()`, and it takes 0.1 seconds with 2 TB. Why so fast?
>
> - [ ] Spark has guessed the result
> - [x] Nothing has been calculated yet, only the plan exists
> - [ ] The data were in memory
>
> Only an action such as `show()` or `write` starts the work. Until then, Spark can still improve the whole plan.

> [!QUESTION] Which of these causes a shuffle?
>
> - [ ] `filter`
> - [ ] `select`
> - [x] `groupBy`
>
> Equal keys must come together on one worker. Filtering and selecting can be done by each on its own.

> [!QUESTION] 199 of 200 tasks are finished after 5 seconds, and the last one runs for 20 minutes. What is it?
>
> - [x] Skew: one key has very many rows
> - [ ] The network is broken
> - [ ] Too few computers
>
> More machines would only wait along. Find the key, and look at whether it is an empty value or really a giant.

> [!QUESTION] You want to join 5 billion clicks with a table of 200 countries. What is the best way?
>
> - [ ] Shuffle both by country
> - [x] Send the small table to every worker (broadcast)
> - [ ] Collect both on the driver
>
> 200 rows cost nothing to copy. The 5 billion can then stay where they are.

**Next:** many programs write to the same files, and it still stays correct: [Open Table Formats](/en/data-engineering/iceberg-and-delta-lake/).

**Read more:** Spark on [tuning queries](https://spark.apache.org/docs/latest/sql-performance-tuning.html).
