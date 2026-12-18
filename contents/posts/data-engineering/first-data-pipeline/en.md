---
title: "Your First Data Pipeline: Extract, Transform, Load"
description: "Build a small data pipeline in Python that cleans messy orders and loads them into a database, and learn the one property every pipeline needs: it must be safe to run twice."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [data-engineering, etl, python, sql]
draft: true
---

Every evening a shop gets a file with the orders of the day. The owner wants to know which product sells best. The file has product names written in three different ways, and one price that is not a number. Somebody cleans it by hand in a spreadsheet, every day, and sometimes makes a mistake.

A **data pipeline** does this work automatically: it takes data from one place, cleans it and puts it where people can ask questions about it. Building and running pipelines is a large part of what a **data engineer** does.

In this post you build a small one with Python and nothing else.

## Three steps: extract, transform, load

```mermaid title="The pipeline"
flowchart TD
  A[orders.csv] -->|Extract: read it| B[Raw rows]
  B -->|Transform: clean| C[Good rows]
  B -->|Broken| D[Rejected rows,<br/>with the reason]
  C -->|Load: save| E[(Database)]
  E --> F[Reports and questions]
```

- **Extract:** read the data from where it is: a file, a website's [API](/glossary/#api), another [database](/glossary/#database).
- **Transform:** check it, correct it and bring it into one shape.
- **Load:** save it in a database made for questions.

People shorten this to **ETL**. You will also see **ELT**: load the raw data first, then transform it inside the database. That is common with large data warehouses, which have plenty of computing power and let you keep the original data.

## The messy data

```text title="orders.csv"
order_id,date,product,price,quantity
1001,2026-12-01,Rice 5 kg,650,2
1002,2026-12-01,lentils 1 kg ,140,3
1003,2026-12-02,Rice 5 kg,650,1
1004,2026-12-02,Lentils 1 kg,abc,1
1005,2026-12-02,LENTILS 1 KG,140,5
```

There are two problems. "Lentils 1 kg" is written in three ways, so a computer sees three products. And order 1004 has the price `abc`.

## The pipeline

Save this next to `orders.csv`:

```python title="pipeline.py"
import csv
import sqlite3
from datetime import date

def extract(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        yield from csv.DictReader(f)

def transform(rows):
    good, bad = [], []
    for row in rows:
        try:
            good.append({
                "order_id": int(row["order_id"]),
                "date": date.fromisoformat(row["date"]).isoformat(),
                "product": row["product"].strip().capitalize(),
                "total": int(row["price"]) * int(row["quantity"]),
            })
        except (ValueError, TypeError, AttributeError) as error:  # wrong or missing value
            bad.append((row["order_id"], str(error)))
    return good, bad

def load(db, orders):
    db.execute("""CREATE TABLE IF NOT EXISTS orders (
        order_id INTEGER PRIMARY KEY, date TEXT, product TEXT, total INTEGER)""")
    with db:  # one transaction: all rows are saved, or none
        db.executemany("""
            INSERT INTO orders VALUES (:order_id, :date, :product, :total)
            ON CONFLICT (order_id) DO UPDATE SET
                date = excluded.date, product = excluded.product, total = excluded.total
        """, orders)

if __name__ == "__main__":
    good, bad = transform(extract("orders.csv"))
    db = sqlite3.connect("shop.db")
    load(db, good)
    print(f"loaded {len(good)} orders, rejected {len(bad)}")
    for order_id, reason in bad:
        print(f"  order {order_id}: {reason}")
    print("orders in the table:", db.execute("SELECT count(*) FROM orders").fetchone()[0])
    for row in db.execute("SELECT product, count(*), sum(total) FROM orders GROUP BY product ORDER BY 3 DESC"):
        print(" ", row)
```

Run it with `python3 pipeline.py`:

```text
loaded 4 orders, rejected 1
  order 1004: invalid literal for int() with base 10: 'abc'
orders in the table: 4
  ('Rice 5 kg', 2, 1950)
  ('Lentils 1 kg', 2, 1120)
```

Each line at the end shows a product, its number of orders and its total. The three spellings of lentils are now one product, and the owner can see that rice brings in the most.

Some details are worth a closer look:

- **`extract` uses `yield`**, so it reads one row at a time. For a file much larger than your memory, you would also load the rows in small groups instead of collecting them all in a list first.
- **`utf-8-sig`** also reads files that Excel has saved as "CSV UTF-8". Those begin with an invisible mark, and with plain `utf-8` the first column would get a strange name and not be found.
- **`transform` does not stop at a bad row.** It puts the row aside with the reason. That includes rows that are too short: their missing values are `None`, which causes a `TypeError` and not a `ValueError`. If a whole **column** is missing, though, the program stops with a `KeyError`. That is right, because then the file is not what we expect. One wrong price should not block the other orders, and it should not disappear silently either.
- **`with db:`** makes the load a **transaction**: all rows are saved, or none. If the computer is switched off halfway, you do not end up with half a day of orders.

## Safe to run twice

Now run the same command again:

```text
loaded 4 orders, rejected 1
  order 1004: invalid literal for int() with base 10: 'abc'
orders in the table: 4
  ('Rice 5 kg', 2, 1950)
  ('Lentils 1 kg', 2, 1120)
```

Still four orders. This is the most important property of a pipeline, and it has a difficult name: **idempotent**. Running it twice gives the same result as running it once.

Pipelines fail. The network goes down, a disk is full, somebody stops the program. Then you run it again, often without knowing how far it got. If it simply added rows, every order loaded twice would count twice, and the owner would celebrate sales that never happened.

Two things make ours safe:

1. **Every order has a key,** `order_id`, and the database allows each one only once.
2. **`ON CONFLICT … DO UPDATE`** says what to do when an order is already there: replace its values. This is called an **upsert**, from "update" and "insert". It also means that a corrected file corrects the database. (It does not remove anything: an order that is missing from the new file stays in the table.)

If your data has no natural key, there is another common way: delete everything for one day, then load that day again, both in one transaction.

## From a script to something you can rely on

The script works on your computer. To run every night without you, it needs a little more:

- **A schedule.** On Linux and macOS, `cron` can start it at a fixed time. Tools such as [Apache Airflow](https://airflow.apache.org/docs/apache-airflow/stable/index.html) also handle steps that depend on each other, retries and a history of every run.
- **Checks on the data.** Did we get any rows at all? Is the number far from yesterday's? A pipeline that loads an empty file "successfully" is a real and common problem.
- **An alarm** when it fails, or when many rows are rejected.
- **The raw files, kept for a while.** When you find a mistake in `transform`, you can correct it and run the old days again.
- **Tests for `transform`.** It takes rows and returns rows, without touching a file or a database, so it is easy to test.

Bigger teams often write the transform step in SQL, with tools such as [dbt](https://docs.getdbt.com/docs/introduction). Data that must be used within seconds is handled piece by piece as it arrives, which is called **streaming**. Start with a simple nightly run. Most questions can wait until the morning, and it is far easier to build and to repair.

## When you do not need a pipeline

- **You need the answer once.** A spreadsheet is fine.
- **The data already sits in one clean database.** Write a query, not a copy. Two copies can disagree.
- **Nobody uses the result.** Ask who reads the report before you build it.

## Common mistakes

- **Only adding rows.** The second run doubles your numbers.
- **Dropping bad rows without a word.** Count them, keep them and tell somebody.
- **Guessing to repair data.** Replacing a broken price with 0 makes the total look right and be wrong.
- **Forgetting time zones.** "The orders of the 2nd" depends on where midnight is. Decide on one time zone and write it down.
- **Keeping personal data you do not need.** For the best-selling product, you need no names or addresses. Leave them out at the first step.

## Summary

- A pipeline extracts data, transforms it and loads it where people can use it.
- Put bad rows aside with a reason. Do not stop, and do not hide them.
- Load in a transaction, so that you never have half the data.
- Make it idempotent: a key for every row and an upsert, so that a second run changes nothing.
- Start with a simple script on a schedule, and add tools when you need them.

## Check yourself

> [!QUESTION] A pipeline stops halfway, and you start it again. What should be true at the end?
>
> - [ ] The orders that were already loaded are there twice
> - [x] The table looks as if it had run once without a problem
> - [ ] The table is empty, and you must begin by hand
>
> That is what idempotent means. With a key for each order and an upsert, a second run replaces rows and does not add them again.

> [!QUESTION] One of 10,000 orders has the price `abc`. What should the pipeline do?
>
> - [ ] Stop, and load nothing
> - [ ] Use 0 as the price
> - [x] Put it aside with the reason, load the others, and report it
>
> One bad row should not block the rest, and it should not disappear. A price of 0 would look correct and make the totals wrong.

> [!QUESTION] Why is the load done in one transaction?
>
> - [x] So that after a crash there is either everything or nothing
> - [ ] So that the file is read faster
> - [ ] So that nobody else can read the database
>
> Half a day of orders looks like a bad day for the shop. With a transaction, such a state never becomes visible.

> [!QUESTION] The nightly run reports "loaded 0 orders" and no error. What would have helped most?
>
> - [ ] A faster database
> - [x] A check that raises an alarm when there are far fewer rows than usual
> - [ ] Running the pipeline twice
>
> For the program, an empty file is no mistake. Only a check on the data itself notices that something is wrong.

**Next:** your table now grows every day, and one day the questions become slow. [Database Indexing](/en/databases/database-indexing/) makes them fast again.

**Read more:** the Python documentation on [`csv`](https://docs.python.org/3/library/csv.html) and [`sqlite3`](https://docs.python.org/3/library/sqlite3.html), and SQLite on [upsert](https://www.sqlite.org/lang_upsert.html).
