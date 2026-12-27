---
title: "Control the Cost of a Data Warehouse"
description: "The bill has doubled and nobody knows why. How warehouses charge, how to find the expensive ten queries, and the measures that save the most with the least work."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, data-warehouse, costs, cloud]
draft: true
---

Last month, the warehouse cost twice as much as in the month before. The number of customers has grown by 5 %. The question from above is short: "Why?"

In the cloud, a mistake in a query is no longer just slow. It costs money, every night anew. The good thing is: nearly always, a few queries cause most of the bill. Find them, and you do not have to save on the rest.

You need [Columnar Databases](/en/data-engineering/columnar-databases/) and [Partitioning](/en/data-engineering/partitioning-and-clustering/).

## What do you pay for?

| Model | You pay for | What saves |
|---|---|---|
| **By data read** (BigQuery on demand, Athena) | Each terabyte that a query reads | Read less |
| **By time** (Snowflake, Databricks, Redshift, BigQuery with slots) | Each second in which computers are running | Run for a shorter time, smaller, and switch off |

In addition, there are storage (usually the smaller part) and data that leave the cloud.

This difference decides what helps. `LIMIT 10` saves **nothing** if you pay by data read: the table is read, and then ten rows are shown. And with payment by time, a computer that is idle costs just as much as one that is calculating.

> [!NOTE]
> Prices change and depend on the region. Look at the provider's current list, and put your own numbers in.

## First: measure

Without numbers, everybody saves where they happen to be. So ask first: **which queries cost the most, added up over the month?**

```sql title="Snowflake: the most expensive kinds of query"
SELECT query_parameterized_hash,
       any_value(left(query_text, 80)) AS example,
       count(*)                        AS runs,
       sum(total_elapsed_time) / 3.6e6 AS hours
FROM snowflake.account_usage.query_history
WHERE start_time > dateadd('day', -30, current_date)
GROUP BY 1 ORDER BY hours DESC LIMIT 20;
```

```sql title="BigQuery: who reads the most?"
SELECT user_email, query_info.query_hashes.normalized_literals AS kind,
       count(*) AS runs,
       round(sum(total_bytes_billed) / pow(1024, 4), 2) AS tib
FROM `region-eu`.INFORMATION_SCHEMA.JOBS
WHERE creation_time > timestamp_sub(current_timestamp(), INTERVAL 30 DAY)
GROUP BY 1, 2 ORDER BY tib DESC LIMIT 20;
```

Group by the **kind** of query, and not by the single run. A query of 20 seconds seems harmless. If a dashboard starts it every minute, it is 8 hours of computing a day.

Then give every cost an owner. Mark the jobs with a label (team, pipeline, dashboard), so that the bill can be divided up. "The data platform costs 9,000" changes nothing. "Your dashboard costs 1,200, and three people open it" does.

## The measures, the best first

### 1. Stop what nobody needs

The cheapest query is the one that does not run. Look for:

- tables that are built every night, and **nobody has read for 90 days**
- dashboards that refresh every five minutes, for a meeting on Monday
- copies, attempts, old versions of a pipeline

The log knows who reads what. This is often the largest single item, and it does not make anything slower. Ask the owner, switch it off for two weeks, and only then delete it.

### 2. Less often

Does it have to be hourly? From hourly to every six hours is a quarter of the cost. Ask what [is decided](/en/data-engineering/stream-processing/) with it.

### 3. Switch off when idle

With payment by time: set the automatic pause short (for example, one minute). Often, the default is ten minutes. If a small query runs every eight minutes, then the computer **never** goes to sleep. So it is also worth starting small jobs together, instead of spread over the hour.

### 4. Read less

- **Only the necessary columns.** In a columnar database, `SELECT *` reads everything.
- **A filter on the partition** that is written in such a way that it works. `WHERE day >= '2027-03-01'`, and not a function around the column.
- **Require it:** BigQuery can refuse queries without this filter (`require_partition_filter`).

```bash title="Look first, then pay"
bq query --dry_run --use_legacy_sql=false 'SELECT customer_id, cents FROM shop.orders WHERE day = "2027-03-01"'
```

This says how much would be read, and costs nothing.

### 5. Calculate only what is new

If a table with three years is rebuilt every night, then 1,094 of 1,095 days are for nothing. [Incremental loads](/en/data-engineering/incremental-loads-and-backfills/) calculate the last few days. This is more work and more risk, so do it for the **large** tables only.

### 6. Calculate once, instead of a hundred times

If 40 dashboards join and add up the same three large tables, then build one finished table with the daily totals. A dashboard should read thousands of rows, and not billions.

### 7. The right size

A larger computer costs twice as much per second. If the query is then done in **half** the time, it costs the same, and you get it sooner. If it only becomes 20 % faster, you pay for nothing. So measure. A sign that it is **too small**: the log reports that data were written to the disk ("spilled"). There, larger is often even cheaper.

Separate the kinds of work: the nightly loading, the dashboards, and the people who are trying things out. So one does not slow down the other, and each gets the size that suits it.

## A worked example

Suppose that a table of 2 TB is read completely by a dashboard, 200 times a day, with a price of 6 per TB (an example price).

```text
as today          2 TB × 200 × 6                = 2,400 per day
only 3 of 40 columns (about 1/10)               =   240 per day
and only the last 30 of 1,000 days (3 %)        =   about 7 per day
finished daily totals, a few MB                 =   almost nothing
```

Three changes, and none of them takes away anything from the users. On the contrary, the dashboard becomes faster. That is typical: **reading less makes it cheap and fast at the same time.**

## So that it stays that way

1. **An alarm by day**, and not by month: "Today, 40 % more than on the last four Tuesdays." Then you know which change it was.
2. **Limits:** a maximum for each query and each person, a budget for each environment. A forgotten `CROSS JOIN` then costs 20, and not 2,000.
3. **A maximum running time** for queries.
4. **Costs in the review:** for a large model, write beside it what a run costs.
5. **Once a month, half an hour:** look at the top ten together.

```mermaid title="A circle, not a project"
flowchart LR
  A["Measure"] --> B["The ten most expensive"] --> C["One change"] --> D["Compare"] --> A
```

## What not to do

- **Forbid people from asking questions.** A warehouse that nobody uses is the most expensive of all. Set limits against accidents, and not against curiosity.
- **Save where it does not matter.** Two days of your work for 10 a month is a loss.
- **Delete raw data to save on storage.** Storage is cheap, and what is gone is gone. Move old things to a [cheaper class](/en/system-design/object-storage/).
- **Buy a commitment for a year at once.** First tidy up, then commit, otherwise you commit to the waste.

And do not forget the largest item: the working time. A solution that saves 200 a month and wakes somebody once a week is not cheap.

## Common mistakes

- **Looking at the most expensive single query** instead of the sum of all its runs.
- **`LIMIT` as a means of saving.**
- **Doing everything incrementally**, including the small tables.
- **No labels**, so that nobody knows whose costs they are.
- **Noticing it only on the monthly bill.**

## Summary

- First understand what you pay for: data read, or running time.
- Measure by kind of query, over a whole month, with an owner.
- Stopping, doing less often, and pausing bring the most with the least work.
- Then: fewer columns, partitions, only what is new, finished totals.
- A daily alarm and limits keep the bill where it is.

## Check yourself

> [!QUESTION] You pay by data read. What does `SELECT * FROM orders LIMIT 10` cost?
>
> - [ ] Almost nothing, it is only ten rows
> - [x] Usually as much as reading the whole table
> - [ ] Nothing, because of the cache
>
> The limit acts only on the output. Fewer columns and a filter on the partition reduce what is read.

> [!QUESTION] Query A takes 10 minutes and runs once a day. Query B takes 5 seconds and runs every 10 seconds. Which one costs more computing time?
>
> - [ ] A, because it takes longer
> - [ ] Both the same
> - [x] B, with about 12 hours a day
>
> 8,640 runs times 5 seconds are 43,200 seconds, so 12 hours. That is why you add up by the kind of query.

> [!QUESTION] What do you look for first when saving?
>
> - [x] Tables and dashboards that nobody uses any more
> - [ ] A cheaper provider
> - [ ] Raw data that you can delete
>
> Switching off costs almost no work and makes nothing worse. A change of provider takes months.

> [!QUESTION] A computer of double the size makes the query exactly twice as fast. What happens to the price?
>
> - [ ] It doubles
> - [x] It stays the same
> - [ ] It halves
>
> Double the price per second, for half as many seconds. Only when it speeds up less than that do you pay more.

**Next:** data that you do not need cost money. Data about people that you do not need are a danger as well: [Personal Data in Pipelines](/en/data-engineering/personal-data-in-pipelines/).

**Read more:** the [FinOps Framework](https://www.finops.org/framework/), on how teams and money come together in the cloud.
