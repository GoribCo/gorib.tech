---
title: "Safe Reruns: Pipelines You Can Run Twice"
description: "It failed in the middle, and you do not know how far it got. Three ways to load data so that you can always start again, and how to repeat a whole month."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [data-engineering, idempotency, sql, python]
draft: true
---

At three in the night, the pipeline stops. Half of the orders have been loaded, or perhaps two thirds. You could find out exactly, delete the right rows by hand and load the rest. Or you press "again" and go back to bed.

The second is possible only if the pipeline was built for it: running it twice must have the same result as running it once. This is called **idempotent**. You saw it in [Your First Data Pipeline](/en/data-engineering/first-data-pipeline/). Here you learn the three usual ways, and when to take which.

## What goes wrong otherwise

We have a table with orders for each day, and a source with two days:

```python title="rerun.py"
import duckdb

db = duckdb.connect()
db.execute("CREATE TABLE daily_orders (day DATE, order_id INTEGER, amount INTEGER)")
source = {
    "2026-12-01": [(1, 20), (2, 35)],
    "2026-12-02": [(3, 10), (4, 50), (5, 5)],
}


def load_day_wrong(day):
    for order_id, amount in source[day]:
        db.execute("INSERT INTO daily_orders VALUES (?, ?, ?)", [day, order_id, amount])


def show(label):
    print(label, db.execute("SELECT count(*), sum(amount) FROM daily_orders").fetchone())


load_day_wrong("2026-12-01")
load_day_wrong("2026-12-01")
show("only adding, two runs:")
```

```text
only adding, two runs: (4, 110)
```

There are two orders worth 55, but the table says four and 110. There is no error. Somebody will celebrate.

## Way 1: replace a whole part

Delete everything for the day, and load it again. Both in **one transaction**:

```python title="rerun.py (add this)"
def load_day(day):
    db.begin()
    try:
        db.execute("DELETE FROM daily_orders WHERE day = ?", [day])
        for order_id, amount in source[day]:
            db.execute("INSERT INTO daily_orders VALUES (?, ?, ?)", [day, order_id, amount])
        db.commit()
    except Exception:
        db.rollback()
        raise


db.execute("DELETE FROM daily_orders")
for day in source:
    load_day(day)
load_day("2026-12-01")
show("delete and add, two runs:")
```

```text
delete and add, two runs: (5, 120)
```

The first day was loaded twice, and still there are only five orders. And now two things that happen in real life. First, somebody corrects the source, and an order disappears:

```python title="rerun.py (add this)"
source["2026-12-01"] = [(1, 20)]
load_day("2026-12-01")
show("after a correction:")
```

```text
after a correction: (4, 85)
```

The order that was deleted in the source is gone here too. Second, the load fails in the middle, because an amount is not a number:

```python title="rerun.py (add this)"
source["2026-12-02"] = [(3, 10), (4, "fifty")]
try:
    load_day("2026-12-02")
except duckdb.Error as error:
    print("failed:", type(error).__name__)
show("after a failed run:")
```

```text
failed: ConversionException
after a failed run: (4, 85)
```

The day had already been deleted, and one row had been written. But because everything was in one transaction, `rollback` put the old state back. Nobody saw an empty day.

```mermaid title="Everything, or nothing"
flowchart LR
  A["Begin"] --> B["Delete the day"]
  B --> C["Load the day"]
  C -->|good| D["Commit:<br/>visible at once"]
  C -->|error| E["Rollback:<br/>as before"]
```

If your data are files and not tables, it is the same idea: one folder for each day, and you replace the whole folder.

## Way 2: insert or update

If each row has a key, you can let the database decide: a new order is added, a known one is replaced. This is called an **upsert**:

```sql
INSERT INTO orders (order_id, day, amount)
VALUES (1, '2026-12-01', 20)
ON CONFLICT (order_id) DO UPDATE SET
  day = excluded.day,
  amount = excluded.amount;
```

`excluded` is the row that you wanted to insert. Many data warehouses use the command `MERGE` for the same thing.

The weakness: an upsert **never deletes**. If an order disappears in the source, it stays here. Then you need a sign, for example a column `deleted_at` that the source fills.

## Way 3: build everything again

The simplest of all: throw the table away and calculate it again from the raw data. No old rest can remain, and nobody has to think about what has changed.

```sql
CREATE TABLE new_report AS SELECT …;
-- check it, and then swap the names in one transaction
```

For small and middle-sized tables, that is often the best way. If it takes three minutes, it is not worth being clever.

## Which one?

| Situation | Way |
|---|---|
| Small table, quickly calculated | Build it again |
| Events with a date: sales, visits, measurements | Replace the day |
| Things that change: customers, products, the status of an order | Upsert with a key |

## Late data

A sale from the evening of the 1st arrives only on the 2nd, because a device was offline. Which day does it belong to? For the report: the 1st. So your run on the 2nd has to touch the 1st too.

The usual solution: **always load the last few days again**, for example three. With way 1, this costs almost nothing in effort, because repeating is safe. How many days you need, the data will tell you: measure how late they come.

For this, keep two times for each row: when it **happened**, and when it **arrived**. With only one, you cannot answer such questions.

## Repeat a whole month

You find a mistake in the calculation that has been there since the 1st. Now you want to run all days again. This is called a **backfill**. If the day is an [input](/en/data-engineering/schedule-a-pipeline/) and each run is idempotent, it is a loop:

```bash
for day in 2026-12-0{1..9}; do
  python pipeline.py "$day" || break
done
```

`|| break` stops at the first failure. Before you start:

- Try it with **one** day, and compare with the old result.
- Tell the people who use the report that numbers will change, and why.
- Do you still have the **raw data**? Without them, there is nothing to repeat. That is why you keep them.
- Think of the others: 30 days at the same time can block a database or an API.

## Not only tables

A pipeline can do more than write rows. What happens on a second run with these?

- **It sends an email.** Then people get two. Write down what was sent, and check before sending.
- **It calls another service** that books something. Send a fixed key, such as the date and the kind of the job, if the service supports it.
- **It uses the current time or chance.** Then the second result is different from the first. Hand the day over from outside.

## Test it

It is the simplest test there is, and almost nobody writes it:

```python
def test_running_twice_changes_nothing():
    run(day)
    first = read_table()
    run(day)
    assert read_table() == first
```

## Common mistakes

- **`INSERT` without a plan for the second time.**
- **Deleting and loading in two separate steps.** In between, the day is empty, and if the second one fails, it stays empty.
- **`SELECT DISTINCT` at the end** to hide doubles. Two real sales can look alike, and then one of them is gone.
- **"Load everything newer than the newest row."** Late data are lost in this way.
- **Not keeping raw data.**

## Summary

- A pipeline will fail. Build it so that you can simply start it again.
- Replace a whole day, insert or update by key, or build everything new.
- Always delete and load in one transaction.
- Load the last few days again to catch late data.
- With the day as an input, a backfill is a simple loop.

## Check yourself

> [!QUESTION] An order was deleted in the shop system. Your pipeline uses an upsert. What is in your table?
>
> - [ ] The order is gone
> - [x] The order is still there
> - [ ] The order is there with the amount 0
>
> An upsert only knows the rows that come. It does not notice one that no longer comes. If you replace the whole day, it disappears.

> [!QUESTION] Why do you delete and load a day in one transaction?
>
> - [ ] Because `DELETE` needs a transaction
> - [ ] Because it needs less storage
> - [x] So that nobody sees an empty day, even if loading fails
>
> Either both happen, or nothing does. With two separate steps, a failure in between would leave a hole.

> [!QUESTION] Some sales arrive a day late. What is a simple solution?
>
> - [x] Load the last three days again each time
> - [ ] Give them the date of their arrival
> - [ ] Leave them out
>
> If repeating is safe, this costs only a little time. With the date of arrival, the report would show the sales on the wrong day.

> [!QUESTION] Your report table has 20,000 rows and is calculated in a minute. Which way do you choose?
>
> - [ ] An upsert with a list of all changes
> - [x] Build it new each time
> - [ ] Add only the new rows
>
> The simplest way is quick enough here, and leaves no old mistakes behind. More complicated ways are for when this takes too long.

**Next:** where do all these tables live? [Data Warehouse, Data Lake and Lakehouse](/en/data-engineering/warehouse-lake-lakehouse/).

**Read more:** PostgreSQL on [`INSERT … ON CONFLICT`](https://www.postgresql.org/docs/current/sql-insert.html), and dbt on [loading only what is new](https://docs.getdbt.com/docs/build/incremental-models).
