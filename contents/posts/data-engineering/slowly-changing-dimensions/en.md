---
title: "Slowly Changing Dimensions: Keep the History"
description: "Amina moves from Dhaka to Sylhet, and suddenly last year's report is different. How to keep old values, in two SQL commands that you can also run twice."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, data-modelling, sql, data-warehouse]
draft: true
---

The turnover for Dhaka in February was 500. That is what the report said. In March, you look again: for February, it now says 0. Nobody has cancelled anything. But Amina has **moved** to Sylhet, and your table with customers contains only today's address. So all her old orders have moved with her.

Descriptions change: addresses, prices, departments, names. Rarely, but they do. In a [star schema](/en/data-engineering/star-schemas/), they are in dimensions. Hence the long name: **slowly changing dimensions**, SCD for short.

## First the question, then the technique

Not every change needs a history. Ask: **should last year's report show what was true at that time, or what is true today?**

| Change | Usually wanted |
|---|---|
| A typing mistake in the name was corrected | Today's |
| The customer has moved | That of the time |
| The department of an employee changed | That of the time |
| A product got a new category | Depends. Ask! |

This is not a question for you alone. "If we rename the category, should the old numbers change?" Ask those who read the report.

## The types

They have numbers. You really need two:

- **Type 1: overwrite.** Simple. The past changes along with it.
- **Type 2: a new row for each version**, with the time from when to when.

There are more (type 3 keeps "the previous value" in an extra column, type 0 never changes anything). You rarely meet them.

## Type 2: each version a row

| customer_key | customer_id | city | valid_from | valid_to |
|---|---|---|---|---|
| 1 | 1 | Dhaka | 2027-01-01 | 2027-03-01 |
| 3 | 1 | Sylhet | 2027-03-01 | 9999-12-31 |
| 2 | 2 | Lima | 2027-01-01 | 9999-12-31 |

Amina now has two rows. Therefore the `customer_id` is no longer unique, and the table needs a key of its own, `customer_key`.

Two small decisions save much trouble:

- **`valid_from` belongs to it, `valid_to` does not.** On 1 March, only Sylhet applies. So there is neither a gap nor an overlap.
- **`9999-12-31` instead of `NULL`** for "still valid". Then the condition is always the same, without a special case.

## In SQL

`today` contains the customers as the source delivers them today. Two steps:

```sql title="scd.sql"
-- 1. Close the rows whose value has changed
UPDATE dim_customer AS d
SET valid_to = :day
FROM today AS t
WHERE d.customer_id = t.customer_id
  AND d.valid_to = DATE '9999-12-31'
  AND d.city IS DISTINCT FROM t.city;

-- 2. Open a new row for everybody who has none that is open
INSERT INTO dim_customer
SELECT nextval('k'), t.customer_id, t.city, :day, DATE '9999-12-31'
FROM today AS t
WHERE NOT EXISTS (
  SELECT 1 FROM dim_customer AS d
  WHERE d.customer_id = t.customer_id AND d.valid_to = DATE '9999-12-31'
);
```

`:day` is the day that is being loaded, and not `now()`, as with every [safe pipeline](/en/data-engineering/safe-reruns/). The first command closes rows whose value has changed. The second opens a new one for everybody who has none open: for changed **and** for new customers.

`IS DISTINCT FROM` is a `<>` that also deals correctly with empty values. With `<>`, a change from "empty" to "Lima" would go unnoticed.

Tested with three days, and the last one was loaded **twice**. The result was the table above, plus a new customer, without doubles. Both commands belong in one [transaction](/en/databases/transactions-and-isolation/), so that nobody sees the state in between.

If several columns should be watched, compare all of them, or a hash of them.

## Ask the right version

```sql
SELECT d.city, sum(f.cents) AS cents
FROM fact_sales AS f
JOIN dim_customer AS d
  ON d.customer_id = f.customer_id
 AND f.day >= d.valid_from
 AND f.day < d.valid_to
GROUP BY d.city;
```

```text
Dhaka   500      ← February, before the move
Sylhet  700      ← March, afterwards
```

Even better: look up the right `customer_key` **when loading** the sales, and save it in the fact table. Then each query is a simple `JOIN … USING (customer_key)`, and nobody can forget the dates.

And if somebody wants "by today's city"? Join with `valid_to = DATE '9999-12-31'`. With type 2, both questions are possible. That is its strength.

```mermaid title="Each sale points to the version of its time"
flowchart LR
  F1["Sale on 10 Feb<br/>key 1"] --> D1["key 1:<br/>Amina, Dhaka"]
  F2["Sale on 5 March<br/>key 3"] --> D3["key 3:<br/>Amina, Sylhet"]
```

## The mistake that costs money

If you forget the date in the join, each sale of Amina meets **both** her rows, and is counted **twice**. The turnover is suddenly too high, and nothing reports an error. So a test belongs to it:

```sql
-- Must be empty: more than one valid row per customer
SELECT customer_id FROM dim_customer
WHERE valid_to = DATE '9999-12-31'
GROUP BY customer_id HAVING count(*) > 1;

-- Must be empty: overlapping times
SELECT a.customer_id FROM dim_customer a
JOIN dim_customer b ON a.customer_id = b.customer_id
 AND a.customer_key < b.customer_key
 AND a.valid_from < b.valid_to AND b.valid_from < a.valid_to;
```

And always compare the sum before and after a join.

## Ready-made: dbt snapshots

[dbt](/en/data-engineering/dbt-basics/) can do this for you. A snapshot looks at a table at each run and notes the changes, with `dbt_valid_from` and `dbt_valid_to`:

```yaml title="snapshots/customers.yml"
snapshots:
  - name: customers_snapshot
    relation: source('shop', 'customers')
    config:
      unique_key: customer_id
      strategy: check
      check_cols: [city, level]
      dbt_valid_to_current: "to_date('9999-12-31')"
```

(How the date is written depends on your database.)

## What you cannot see

You look once a day. If somebody moves twice on one day, you only see the last state. And what happened **before** you began, you do not know at all. **History cannot be fetched afterwards**, if the source does not keep it. So: if you suspect that you will need it some day, start noting today. It costs little.

If every single change counts, [change data capture](/en/data-engineering/change-data-capture/) is the way.

## If it changes quickly

Customers whose number of points changes daily would make 365 rows a year each. Then it is no longer a "slowly" changing description. Move this value into a table of its own, one row per customer and day. A simple daily copy of the entire dimension is also a respectable way, if it is small. Storage is cheap, and everybody understands it.

## Personal data

History means: old addresses are kept. If somebody asks for their data to be [deleted](/en/data-engineering/personal-data-in-pipelines/), **all** versions must go. And ask whether you need the exact address at all, or whether the city is enough.

## Common mistakes

- **Type 2 for everything.** It makes every query harder.
- **Joining without the date.**
- **`BETWEEN` with both ends**, so that two rows apply on the day of the change.
- **`now()` instead of the day being loaded.**
- **Beginning only when somebody asks for the history.**

## Summary

- Decide with the readers: the value of that time, or today's.
- Type 1 overwrites. Type 2 keeps each version as a row with from and to.
- The beginning belongs to it, and the end does not. "Still valid" is a date far away.
- Two commands are enough: close changed rows, open new ones.
- History begins on the day on which you start to note it.

## Check yourself

> [!QUESTION] A name was misspelled and is now corrected. Which type?
>
> - [x] Type 1, overwrite
> - [ ] Type 2, a new version
> - [ ] Ignore it
>
> The wrong spelling was never true. Nobody wants to see it in old reports.

> [!QUESTION] After introducing type 2, the total turnover is 8 % higher than before. What probably happened?
>
> - [ ] Better sales
> - [ ] The currency changed
> - [x] The join is missing the date, and sales meet several versions
>
> Each customer with two versions doubles their sales. So compare the sum before and after the join.

> [!QUESTION] Why is `valid_to` set to `9999-12-31` and not left empty?
>
> - [ ] It needs less storage
> - [x] The condition `day < valid_to` then works for all rows
> - [ ] Dates may never be empty
>
> With `NULL`, each query would need an additional `OR valid_to IS NULL`, and somebody forgets it.

> [!QUESTION] The management wants to know how customers were distributed over the cities two years ago. You began with type 2 last month. What do you say?
>
> - [ ] Calculate it from today's data
> - [x] That is not possible, unless the source or a backup still has the old state
> - [ ] Type 2 fills in the past by itself
>
> You only know the changes since the beginning. An honest "we don't know" is better than an invented number.

**Next:** the table has grown to a billion rows, and calculating everything anew takes all night: [Incremental Loads and Backfills](/en/data-engineering/incremental-loads-and-backfills/).

**Read more:** the Kimball Group on [type 2](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/type-2/), and dbt on [snapshots](https://docs.getdbt.com/docs/build/snapshots).
