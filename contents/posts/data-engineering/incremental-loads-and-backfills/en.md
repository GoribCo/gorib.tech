---
title: "Incremental Loads and Backfills"
description: "Only fetch what is new: it sounds simple, until rows arrive late, change or disappear. How to choose the window, and how to repair a whole year without stopping today."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, pipelines, incremental, backfill]
draft: true
---

At first, your pipeline read the whole table of orders every night. Three minutes. After two years, it takes four hours, and the source complains. Of 200 million rows, only 300,000 are new each day. You read 99.85 % for nothing.

So: only fetch the new ones. That is called an **incremental load**. It makes everything a hundred times as fast, and brings a new kind of mistake: rows that quietly go missing.

You need [Pipelines That Can Run Twice](/en/data-engineering/safe-reruns/).

## First: do you have to?

**Everything anew each time** is the best solution as long as it is possible. It is simple, repairs itself, and cannot forget anything. Change only when it takes too long, costs too much or burdens the source. With [columnar storage](/en/data-engineering/columnar-databases/), even hundreds of millions of rows are often no problem.

## What is "new"?

You need a mark by which you recognise it, a **high-water mark**:

| Mark | Notices | Does not notice |
|---|---|---|
| `id > last` | New rows | Changes, deletions |
| `created_at > last` | New rows | Changes, deletions |
| `updated_at > last` | New and changed | Deletions |
| [Change log](/en/data-engineering/change-data-capture/) of the database | Everything | |
| Compare everything | Everything | (but reads everything) |

`updated_at` is the usual choice. Check beforehand whether it is really set with **every** change, also when somebody corrects something by hand with SQL. Often it is not.

## The trap: late rows

```sql
SELECT * FROM orders WHERE updated_at > '2027-03-01 02:00:00'   -- the largest of last time
```

Looks right, and loses data. Why? A transaction begins at 01:59:58, writes `updated_at = 01:59:58`, but is finished only at 02:00:03. At 02:00:00, you read, and you do not see it, because it is not yet confirmed. You note 02:00:00 as the mark. The next time, you ask for "after 02:00:00". The row with 01:59:58 is **never** fetched.

And beyond the database: a phone was offline for two days and only now sends its orders.

The solution is an **overlap**. Go back a little further than necessary, and make sure that doubles do no harm:

```mermaid title="Fetch a little too much, and replace"
flowchart LR
  A["Mark of<br/>last time"] --> B["Go back<br/>3 days"]
  B --> C["Fetch everything<br/>since then"]
  C --> D["Replace by key<br/>or by day"]
  D --> E["New mark,<br/>only now"]
```

In [dbt](/en/data-engineering/dbt-basics/):

```sql title="models/marts/fct_orders.sql"
{{ config(materialized='incremental', unique_key='order_id', incremental_strategy='delete+insert') }}

SELECT * FROM {{ ref('stg_orders') }}
{% if is_incremental() %}
WHERE ordered_at >= (SELECT max(ordered_at) - INTERVAL 3 DAY FROM {{ this }})
{% endif %}
```

At the first run, `is_incremental()` is false, and everything is loaded. From then on, only the last three days. `unique_key` with `delete+insert` replaces rows that exist already. In the test, the second run processed 4 rows again, and there were still 4 in the table.

How large should the overlap be? **Measure**: how late do your data come? If 99.99 % are there after two days, take three. And once a week, a larger one, such as 30 days, for the stragglers.

> [!IMPORTANT]
> Save the new mark only **after** the data have been saved, best of all in the same transaction. Otherwise a crash in between leaves a gap for ever.

## Deleted rows

A deleted row does not say "I am gone". It is simply missing, and `updated_at` does not help. Three ways:

- The source does not really delete, but sets `deleted_at` (**soft delete**).
- You regularly compare the **ids**: which ones do I have that the source no longer has? Reading only the ids is cheap.
- [Change data capture](/en/data-engineering/change-data-capture/) sees deletions.

If you do nothing, cancelled and deleted orders stay in your report for ever.

## Sums do not add up by themselves

A tempting shortcut: "Yesterday, the total was 1 million, today 5,000 were added, so 1,005,000." As soon as an old row changes, this is wrong and stays wrong. Better: calculate the affected **days** completely anew. And some numbers cannot be added at all, such as "different customers per month": whoever ordered on two days counts only once.

## Backfill: calculate the past anew

Three reasons: a mistake was found, there is a new column, or a new source should begin with its history. Then you have to process a year once more.

If your pipeline takes the **day as an input**, a backfill is simply the same thing, 365 times:

```bash
for day in $(python -c "
from datetime import date, timedelta
d = date(2026, 1, 1)
while d < date(2027, 1, 1): print(d); d += timedelta(1)"); do
  python pipeline.py --day "$day" || break
done
```

(An orchestrator such as [Airflow](/en/data-engineering/airflow-basics/) has a command for this.) So that it does not become an accident:

1. **Try one day.** Then a week. Compare with the old numbers. Are the differences the ones that you **expect**?
2. **Calculate** time and cost: 1 day takes 2 minutes and 0.20, so the year takes 12 hours and 73. Do you want that?
3. **Do not disturb today.** Limit how many run at the same time, and give the daily run priority.
4. **Spare the source.** Read from the [raw data](/en/data-engineering/etl-or-elt/) if you have kept them. That is exactly what they are for.
5. **Write next to it.** Build the corrected table under a new name, check it, and then exchange both in one step. So nobody sees a half-finished year.
6. **Tell people.** "From tomorrow on, the numbers for 2026 will be about 2 % lower, because …" Otherwise you lose their trust, although you have corrected something.

And look at whether each step may be repeated: a pipeline that sends emails sends 365 emails.

### Old rules or new ones?

If you calculate 2024 anew with today's logic, today's tax rate applies as well. Is that intended? Things that change over time belong in a table [with from and to](/en/data-engineering/slowly-changing-dimensions/), and not as a number in the code.

## Trust, but compare

Incremental tables drift away. A small mistake each day is not noticed, but after a year, 1 % is missing. So regularly:

```sql
SELECT day, source.n, target.n
FROM (SELECT day, count(*) n FROM source_orders GROUP BY day) source
LEFT JOIN (SELECT day, count(*) n FROM fct_orders GROUP BY day) target USING (day)
WHERE source.n IS DISTINCT FROM target.n;
```

And once a month or a quarter, build everything anew (`dbt build --full-refresh -s fct_orders`). If that is still possible, it repairs everything that nobody has noticed.

## Common mistakes

- **`>` the last time, without an overlap.**
- **Saving the mark before the data.**
- **Forgetting deletions.**
- **Beginning incrementally with 50,000 rows.**
- **A year at once**, without trying one day.

## Summary

- Load everything anew as long as you can. Incremental is an optimisation with a price.
- `updated_at` finds new and changed rows, but no deleted ones.
- Go back a little further than necessary, and replace by key or day.
- A backfill is the same pipeline with other days. Try it small, limit it, announce it.
- Compare regularly with the source.

## Check yourself

> [!QUESTION] Why do you fetch the last three days, although yesterday was already loaded?
>
> - [ ] To be faster
> - [x] Because rows arrive late or are changed afterwards
> - [ ] Because the source requires it
>
> Transactions that were still running, devices that were offline and later corrections would otherwise be missing for ever.

> [!QUESTION] An order is deleted in the source. Your load works with `updated_at`. What happens?
>
> - [ ] It is deleted with you, too
> - [ ] The pipeline fails
> - [x] It stays with you, and the turnover is too high
>
> A row that no longer exists cannot be found by any date. You need soft deletes, a comparison of ids or a change log.

> [!QUESTION] What is the first step of a backfill over two years?
>
> - [x] Calculate one day and compare it with the old values
> - [ ] Delete the old table
> - [ ] Start all 730 days at the same time
>
> A mistake in one day costs minutes. In 730 days, it costs a night, and perhaps the trust in your numbers.

> [!QUESTION] The mark is saved, and then writing the data fails. What is the result?
>
> - [ ] The data are loaded twice
> - [x] The data are missing, and the next run does not notice it
> - [ ] Nothing, the pipeline corrects itself
>
> The next run begins after the mark. So the mark must be saved last, or together with the data.

**Next:** why can some databases add up a billion rows in seconds? [How Columnar Databases Make Analysis Fast](/en/data-engineering/columnar-databases/).

**Read more:** dbt on [incremental models](https://docs.getdbt.com/docs/build/incremental-models).
