---
title: "Tune Spark: Shuffles, Skew and Memory"
description: "Fifteen of sixteen tasks are done after a minute, and the last one runs for an hour. How to read what Spark is doing, and the few changes that help more than any setting."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, spark, performance, big-data]
draft: true
---

The job has been running for three hours. Somebody doubles the cluster. Now it runs for two hours and 50 minutes, and costs twice as much. Then somebody copies 14 settings from a blog. It gets slower, and nobody knows because of which one.

Spark is rarely slow because it has too few machines. It is slow because it **moves** too much, because the work is **unevenly** distributed, or because it reads what it does not need. All three can be seen, and all three are in your query, not in the settings. The basics are in [Spark Basics](/en/data-engineering/spark-basics/).

## Look first

In the Spark UI, this order takes five minutes:

1. **SQL / DataFrame:** which query takes the longest? Click on it. You see the plan with real numbers of rows.
2. **The longest stage.** Click on it.
3. There, the table with *Min, Median, Max* of the tasks.

And now compare:

| What you see | What it is |
|---|---|
| Max is 10 times or more the median | **Skew:** one key has too much |
| All equally long, very much *Shuffle Read* | Too much is moved |
| *Spill (disk)* is not zero | Pieces too large for the memory |
| *Input* is far larger than what you need | Filters do not reach the file |
| Thousands of tasks of 50 ms | Too many small files or partitions |
| *GC Time* is over 10 % of the time | Too much in memory, often Python or `cache` |
| Nothing is running, and the job still goes on | The driver is working: `collect`, `toPandas`, or listing files |

Only then change something. **One** thing at a time, and measure before and after.

## Read less

The fastest row is the one that is not read.

- Only the **columns** that you need. `SELECT *` before a join drags everything through the network.
- **Filter on the raw column.** `WHERE ordered_at >= '2026-12-01'` can skip files. `WHERE date_format(ordered_at, 'yyyy-MM') = '2026-12'` usually cannot, since Spark first has to calculate for every row.
- Look in the plan for `PushedFilters` and `PartitionFilters`. If your filter is not in there, it only takes effect after reading.
- **Compact small files**, see [Lakehouse Architecture](/en/data-engineering/lakehouse-architecture/).
- Aggregate **before** the join, if possible. Then a million rows go through the network instead of a billion.

## Move less

A *shuffle* sends each row to the machine that is responsible for its key. For a join of two large tables, both sides have to be moved **and** sorted.

If one of the two sides is small, there is something better: send it **completely to everybody** (*broadcast*). Then the large one stays where it is.

```python
from pyspark.sql import functions as F

orders.join(F.broadcast(customers), "customer")
```

A small measurement on a laptop with Spark 4.3: 4 million orders, 5,000 customers, four cores.

```text
shuffle join   2.6 s
broadcast join 0.6 s
```

In the plan, the difference is clear:

```text
Shuffle join                              Broadcast join
SortMergeJoin                             BroadcastHashJoin
├─ Sort                                   ├─ orders            (not moved)
│  └─ Exchange  ← orders moved            └─ BroadcastExchange (customers, small)
└─ Sort
   └─ Exchange  ← customers moved
```

**`Exchange` is the word to look for.** Each one is a shuffle. Count them, and ask for each: does it have to be?

Spark does this itself if it knows that a table is small (10 MB by default). Often it does **not** know, because statistics are missing or a filter lies in between. Then say it. But careful: everything that you send must fit in the memory of **each** machine, and of the driver. Up to a few hundred megabytes is usually fine.

## Skew

In the same example, 80 % of the orders belong to a single customer: the wholesaler, or, very often in practice, `NULL` or "unknown". Rows per partition in the join:

```text
without salt:  3,249,600    61,600    60,800    60,800  …   35,200
```

One of 16 tasks has more than 80 % of the work. 100 more machines change nothing about that. They all wait for this one.

In this order:

**1. Does this key have to take part at all?** Rows with `customer IS NULL` find no partner in an inner join anyway. Filter them out beforehand, or treat them separately and put them back with `UNION ALL`. That solves about half of all cases.

**2. Broadcast.** Without a shuffle, there is no skew.

**3. Let Spark do it.** *Adaptive Query Execution* has been switched on by default for years. It recognises partitions that are far too large in a join and splits them. But only from a certain size on (by default 256 MB and five times the median), and only with **joins**, not with every `groupBy`. In the plan, it says `skew=true` if it took effect.

**4. Salt.** Divide the large key artificially into 16 pieces, and copy the other side 16 times:

```python
from pyspark.sql import functions as F

SALT = 16
large = orders.withColumn("salt", (F.rand(seed=1) * SALT).cast("int"))
small = customers.crossJoin(spark.range(SALT).select(F.col("id").cast("int").alias("salt")))
result = large.join(small, ["customer", "salt"]).drop("salt")
```

```text
with salt:       649,816   449,376   448,980   447,512  …   49,318
```

The largest task now has a fifth of what it had. It is not perfectly even, because several pieces can fall into the same partition by chance. Salt makes the query harder to read, so it is the **last** means, and best used only for the few large keys.

With `groupBy`: first group by key **and** salt, and then the partial results by key. That works for sums and counts, and not for medians.

## Number of partitions

After a shuffle, there are by default 200 partitions. For 100 MB, that is far too many, and for 5 TB far too few. A good size is **100 to 200 MB** for each.

Adaptive execution joins together what is too small. It is therefore better to set a value that is rather too **high**, and let Spark combine:

```python
spark.conf.set("spark.sql.shuffle.partitions", 2000)   # for a shuffle of about 300 GB
```

When **writing**, the opposite is the problem: 2,000 tasks write 2,000 small files. Table formats have settings for a target size, or you use a `REBALANCE` hint before writing.

## Memory

`OutOfMemory` has a few usual causes, and "too little memory" is rarely the first:

- **In the driver:** `collect()` or `toPandas()` on something large, or a broadcast that is too large. Everything passes through one machine there.
- **In a task:** partitions that are too large, so skew or too few of them. More memory only moves the limit.
- **In Python:** a normal Python function needs its own memory beside the JVM, and gets every row packed and unpacked. Use built-in functions. If it has to be Python, then a [vectorised one](/en/data-engineering/spark-basics/).
- **`cache()` everywhere.** Only useful if the **same** result is used several times in the same job. And then `unpersist()`.

*Spill* means that Spark writes to disk because it does not fit. That is slow, but it works. Smaller partitions usually make it disappear.

## An order of work

1. Look for the longest stage in the UI.
2. Read less: columns, filters, files.
3. Move less: broadcast, aggregate earlier, remove unnecessary `distinct` and `orderBy`.
4. Distribute evenly: take out empty keys, then salt.
5. Adjust the number of partitions.
6. Only now: other machines.
7. And ask: **does it have to be Spark?** What fits on one large machine often runs faster there, since nothing has to go over the network at all.

Write down before and after: time, shuffle in gigabytes, cost. The data grows, and in half a year somebody will look here again.

## Common mistakes

- **More machines against skew.**
- **Copying settings** without having looked in the UI.
- **Ten changes at once.**
- **`count()` for checking after each step.** Each one calculates everything again.
- **Tuning with a small sample.** Skew and spill only appear with the real distribution.
- **Going on at 4 minutes.** Is anybody waiting for it? Then stop.

## Summary

- The longest stage, and in it the comparison between median and maximum, tells you almost everything.
- First read less, then move less, then distribute better, and settings come last.
- `Exchange` in the plan is a shuffle. If one side is small, broadcast avoids it.
- With skew, one key has most of the work. Take out empty keys, broadcast, adaptive execution, and then salt.
- Memory problems are usually pieces that are too large.

## Check yourself

> [!QUESTION] 199 tasks take 20 seconds, and one takes 40 minutes. What is it?
>
> - [ ] The cluster is too small
> - [x] Skew: one key has far more rows than the others
> - [ ] A broken disk, usually
>
> The median is fine, and the maximum is extreme. More machines do not help, since one key goes to one task.

> [!QUESTION] You join 2 billion orders with 3,000 products. What do you check first?
>
> - [ ] Whether there are enough partitions
> - [ ] Whether both sides are sorted
> - [x] Whether the plan has a broadcast join
>
> 3,000 rows fit everywhere. Sent to everybody, the 2 billion do not have to be moved at all.

> [!QUESTION] Which filter helps Spark to skip files?
>
> - [x] `ordered_at >= '2026-12-01'`
> - [ ] `date_format(ordered_at, 'yyyy-MM') = '2026-12'`
> - [ ] Both equally
>
> The files contain the smallest and largest value of the column. With a function around it, these usually cannot be compared, and everything is read.

> [!QUESTION] The driver crashes with "OutOfMemory" at `result.toPandas()`. What is the cause?
>
> - [ ] The executors have too little memory
> - [x] The complete result is brought to one machine
> - [ ] Too many partitions
>
> Aggregate or limit first, or write the result to a table. The driver is not made for large quantities.

**Next:** the job is fast. But is every event really counted once? [Exactly-Once Processing in Streams](/en/data-engineering/exactly-once-streams/).

**Read more:** [Performance Tuning](https://spark.apache.org/docs/latest/sql-performance-tuning.html) in the Spark documentation, especially the part about adaptive execution.
