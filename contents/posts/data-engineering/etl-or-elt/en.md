---
title: "ETL or ELT: How to Choose"
description: "Clean the data before loading, or load first and clean in the warehouse? What the two letters change, and the few cases where the order is decided for you."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, etl, elt, data-warehouse]
draft: true
---

In January, you built a pipeline. It fetches the orders, throws away cancelled ones, calculates the turnover per day and saves the result. In June, somebody asks: "How many orders are cancelled, and has that become worse?" You cannot answer. The cancelled ones were thrown away on the way, every night, for six months.

If you had saved the raw data first and calculated afterwards, it would now be one query. This is the whole difference between **ETL** and **ELT**, and it is larger than two swapped letters suggest.

You need [Your First Data Pipeline](/en/data-engineering/first-data-pipeline/) and [Warehouse, Lake, Lakehouse](/en/data-engineering/warehouse-lake-lakehouse/).

## The two orders

**ETL**: extract, **transform**, load. A program cleans and calculates, and only the finished result reaches the warehouse.

**ELT**: extract, **load**, transform. The data come in as they are. Then the warehouse itself calculates, with SQL.

```mermaid title="Where does the work happen?"
flowchart LR
  subgraph ETL
    A1["Source"] --> T1["Program:<br/>clean, calculate"] --> W1[("Warehouse:<br/>results")]
  end
  subgraph ELT
    A2["Source"] --> R2[("Warehouse:<br/>raw")] -->|SQL| W2[("Warehouse:<br/>results")]
  end
```

## Why ETL came first

In the 1990s, a warehouse was a large, expensive machine with little storage. Whatever you loaded cost money. So one thought carefully, and brought in only what was needed.

Today, storage is cheap, and a warehouse can use hundreds of machines for a minute. So the more sensible order has become: **keep first, think later.** Nobody knows in January which questions will come in June.

## What ELT gives you

- **You can start again.** If a calculation was wrong, you correct the SQL and calculate everything anew from the raw data. You do not have to ask the source again, which may have deleted the old data long ago.
- **SQL is enough.** Analysts can read and write the transformation, and not only engineers. With [dbt](/en/data-engineering/dbt-basics/), it is in Git and has tests.
- **Simple loading.** Copying is boring, and boring is good. There are finished tools for hundreds of sources.
- **Traceable.** "Where does this number come from?" You can follow it back to the raw row.

## What it costs

- **Everything is in there, also what should not be.** Names, addresses, health data land raw in the warehouse. More on this in a moment.
- **Calculating in the warehouse costs.** Each query is paid for. See [Control the Cost](/en/data-engineering/warehouse-costs/).
- **Disorder.** Without rules, there are 400 tables after a year, and nobody knows which is the right one. You need [layers](/en/data-engineering/warehouse-lake-lakehouse/): raw, cleaned, ready.
- **Some things are clumsy in SQL**: reading pictures, calling models, complicated texts.

## When the order is decided for you

**Personal data that must not go in.** If the law or your own rules say that names may not reach the analysis system, you have to remove or mask them **before** loading. This is a small T before the L. So one also speaks of **EtLT**: a light transformation on the way, only for

- removing or [masking](/en/data-engineering/personal-data-in-pipelines/) what must not come in
- bringing types and character sets into order
- throwing away exact doubles

but **no** business rules. "What counts as turnover?" belongs behind the loading.

**Amounts that make no sense raw.** Sensors with 1,000 values per second, of which one needs the average per minute: calculate it at the source, and keep the raw data for a few days in cheap [storage](/en/system-design/object-storage/).

**The target cannot calculate.** If you deliver to an API, a search engine or an app database, the result must be finished.

**It must be ready at once.** With [streams](/en/data-engineering/stream-processing/), one calculates on the way.

## A decision table

| Situation | Take |
|---|---|
| Normal company data into a warehouse | **ELT** |
| Contains data that must not go in | EtLT: mask first, the rest afterwards |
| Pictures, audio, complicated programs | ETL, in Python or [Spark](/en/data-engineering/spark-basics/) |
| Result for an app or an API | ETL |
| A small project with one file per day | Whatever is simplest |

In a real company, there is usually both. That is no contradiction.

## Keep the raw data properly

ELT works only if the raw data are really kept. Five rules:

1. **Never change them.** Not even obvious mistakes. The correction belongs in the next step.
2. **Say where from and when.** Add `_loaded_at`, `_source` and the name of the file to each row.
3. **As they came.** If a number arrives as text (`"12,50"`), save the text. If you convert it when loading and it fails, the row is lost.
4. **By day**, so that you can [replace a single day](/en/data-engineering/safe-reruns/).
5. **With an end.** Keeping "for ever" is expensive, and with personal data not allowed. Decide how long.

```sql title="raw_orders.sql"
CREATE TABLE raw.orders (
  payload     json,               -- the row as it came
  _source     text,               -- 'shop-api/v3'
  _file       text,               -- 'orders/2027-03-01.json'
  _loaded_at  timestamp
);
```

If the source gets a new column tomorrow, nothing breaks here. It is simply in there, and you can use it, also for the past.

## Build or buy the loading?

Copying from well-known sources (shop systems, accounting, advertising) is the same everywhere. Before you write your own program for each, look at finished ones: Airbyte, dlt or Meltano are open, and there are many paid services. Calculate with your time: a connector of your own needs care every time the source changes something. Your knowledge is worth more in the transformation, because nobody else can know what "active customer" means with you.

## The change from ETL to ELT

You have an old program that does everything in one? Do not write it anew. First let it **also** save what it fetches, unchanged. From that day on, you have raw data. Then rebuild one calculation after the other in SQL, compare the results for a week, and switch off the old part.

## Common mistakes

- **Throwing something away when loading**, "because nobody needs it".
- **Business rules in the loading program**, where no analyst can see them.
- **Raw data to which everybody has access.** They contain the most sensitive things. Few people should be able to read them.
- **Reports directly on raw tables.** When the source changes, they break.
- **Discussing for weeks which letters are right.** Begin with ELT and a good raw layer.

## Summary

- ETL calculates before loading, ELT afterwards in the warehouse.
- ELT keeps the raw data, so you can calculate anew and answer new questions.
- What must not come in is removed or masked before loading.
- Business rules belong behind the loading, visible in SQL.
- Keep raw data unchanged, with their origin, by day and with an end.

## Check yourself

> [!QUESTION] You notice that the turnover was calculated wrongly for a year. What does ELT help you with?
>
> - [ ] The mistake would not have happened
> - [x] You correct the SQL and calculate the year anew from the raw data
> - [ ] The source delivers the data again
>
> The raw data are still there. With ETL, only the wrong results would have been saved, and the source may no longer have the old data.

> [!QUESTION] Names of patients must not reach the analysis system. What do you do?
>
> - [x] Remove or mask them on the way, before loading
> - [ ] Load everything and hide the column in the report
> - [ ] Load everything and delete it later
>
> Once inside, they are also in copies, logs and backups. This is the case in which a small transformation belongs before the loading.

> [!QUESTION] The source delivers a price as the text `"12,50"`. What do you save in the raw layer?
>
> - [ ] The number 12.5
> - [ ] Nothing, the row is wrong
> - [x] The text, exactly as it came
>
> In the next step, you turn it into a number. If that fails with some rows, you still have the original and can look at it.

> [!QUESTION] Where does the rule "cancelled orders do not count as turnover" belong?
>
> - [ ] In the program that loads
> - [x] In the transformation in the warehouse
> - [ ] In each report
>
> There it is visible, tested and in one place. And the cancelled orders stay in the raw data for other questions.

**Next:** transformation in SQL, with tests and an order: [Transform Data with dbt](/en/data-engineering/dbt-basics/).

**Read more:** dbt on [how one arranges the layers](https://docs.getdbt.com/best-practices/how-we-structure/1-guide-overview).
