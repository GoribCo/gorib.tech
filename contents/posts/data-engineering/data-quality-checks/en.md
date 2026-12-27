---
title: "Data Quality Checks: Catch Bad Data Early"
description: "A pipeline can run without an error and still deliver nonsense. Write five small checks in SQL that stop bad data before anybody sees it."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [data-engineering, data-quality, sql, python]
draft: true
---

All the lights are green. The pipeline ran in four minutes, without an error. At nine, the boss asks why the sales have halved. They have not. One of the shops sent an empty file, and the pipeline loaded it: zero rows, successfully.

A program notices when **it** breaks. It does not notice when the **data** are wrong. For that, you need checks that look at the data themselves.

You need [Joins and Grouping](/en/databases/sql-joins-and-grouping/) and [Your First Data Pipeline](/en/data-engineering/first-data-pipeline/).

## What can be wrong?

| Question | Example of a check |
|---|---|
| Is everything there? | Did we get about as many rows as usual? |
| Is something missing in a row? | Does each order have a customer? |
| Is it there only once? | Does each order number appear once? |
| Can it be? | Is the amount between 0 and 10,000? |
| Does it fit together? | Does the customer of this order exist? |
| Is it new? | Is the newest row from today? |

These six cover most of what happens in practice.

## A check is a question for the bad rows

The trick is simple: write a query that returns the rows that are **wrong**. If nothing comes back, all is well.

```python title="checks.py"
CHECKS = {
    "no order twice": "SELECT order_id FROM orders GROUP BY order_id HAVING count(*) > 1",
    "every order has a customer": "SELECT order_id FROM orders WHERE customer_id IS NULL",
    "amount is between 0 and 10000": "SELECT order_id FROM orders WHERE amount NOT BETWEEN 0 AND 10000",
    "customer exists": """
        SELECT o.order_id FROM orders o
        LEFT JOIN customers c ON c.id = o.customer_id
        WHERE o.customer_id IS NOT NULL AND c.id IS NULL
    """,
    "today is not far below the last 7 days": """
        WITH days AS (SELECT day, count(*) AS n FROM orders GROUP BY day),
             today AS (SELECT coalesce(max(n), 0) AS n FROM days WHERE day = DATE '2026-12-09'),
             usual AS (SELECT avg(n) AS n FROM days WHERE day BETWEEN DATE '2026-12-02' AND DATE '2026-12-08')
        SELECT today.n FROM today, usual WHERE today.n < usual.n * 0.5
    """,
}


def run_checks(db):
    failed = 0
    for name, query in CHECKS.items():
        bad = db.execute(query).fetchall()
        print("ok    " if not bad else "FAILED", name, "" if not bad else [row[0] for row in bad[:5]])
        failed += bool(bad)
    return failed
```

The last check is the one that would have saved us in the morning. It compares today with the average of the seven days before, and complains if there is less than half. The `coalesce(…, 0)` is important: if there is no row at all for today, the count must be 0, and not "nothing".

(In a real program, the day comes from outside and is not fixed in the text.)

To try it, here is a small table with some bad rows, in [DuckDB](https://duckdb.org/docs/current/), which you install with `python -m pip install duckdb`:

```python title="checks.py (add this)"
import sys

import duckdb

db = duckdb.connect()
db.execute("CREATE TABLE customers AS SELECT * FROM (VALUES (1), (2), (3)) AS t(id)")
db.execute("""
    CREATE TABLE orders AS
    SELECT (row_number() OVER ())::INTEGER AS order_id, DATE '2026-12-02' + (i % 7)::INTEGER AS day,
           i % 3 + 1 AS customer_id, 20 + i AS amount
    FROM range(70) AS t(i)
""")
db.execute("""
    INSERT INTO orders VALUES
      (70, '2026-12-09', 1, 25), (71, '2026-12-09', NULL, 30), (72, '2026-12-09', 9, 40), (73, '2026-12-09', 2, -15)
""")

if run_checks(db) > 0:
    sys.exit("The data was not published.")
```

```text
FAILED no order twice [70]
FAILED every order has a customer [71]
FAILED amount is between 0 and 10000 [73]
FAILED customer exists [72]
FAILED today is not far below the last 7 days [4]
The data was not published.
```

All five complain, and each names the first rows that you should look at. The last one shows that there are only 4 orders today, instead of the usual 10. `sys.exit` with a text ends the program with an error, so cron or the orchestrator notices it.

## Where in the pipeline?

Checks help only if they come **before** the data are seen:

```mermaid title="Nobody sees the data before they are checked"
flowchart LR
  A["Get data"] --> B["Load into a<br/>waiting table"]
  B --> C{"Checks"}
  C -->|all good| D["Publish"]
  C -->|something is wrong| E["Stop,<br/>tell somebody"]
  E --> F["The report still shows<br/>the data of yesterday"]
```

Load the new data into a table of its own first, check it there, and only then move it to where the reports look. If something is wrong, everybody sees the correct data of yesterday. **Old and right is nearly always better than new and wrong**, as long as the report says how old it is.

## Stop, or only warn?

Not every problem is a reason to stop everything:

| Problem | Reaction |
|---|---|
| Orders are there twice | Stop. The sums are wrong |
| The file is empty | Stop |
| 3 of 10,000 rows have no city | Put them aside or keep them, and count them |
| 5% fewer orders than usual | A note at most. It may be a holiday |

If you stop for everything, people start to switch checks off. If you only warn, nobody reads the warnings after two weeks. For each check, decide: **what will somebody do when it fires?** If the answer is "nothing", delete it.

## Let the database help

Some checks you do not have to write. In the database, they are part of the table:

```sql
CREATE TABLE orders (
  order_id    integer PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers (id),
  amount      integer NOT NULL CHECK (amount BETWEEN 0 AND 10000)
);
```

Now such rows cannot even get in. In a database like PostgreSQL, use this as far as you can. In large data warehouses, some of these rules are only written down and **not enforced**. There you need your own checks, so look it up for your system.

## Finding good checks

Do not begin with a hundred. Ask:

1. **What would hurt most?** Money that is counted twice, for example.
2. **What has already gone wrong?** Every mistake that reaches a person gets a check, so that it does not come back.
3. **What do we silently assume?** "Each customer has one address." Write it as a check. You will be surprised.

And compare with **another source**. If the shop system says 1,240 orders and your table has 1,238, there is something to find out. This is the strongest check of all.

## Tools

What we built here is the idea behind most tools. In [dbt](https://docs.getdbt.com/docs/build/data-tests), you write tests such as `unique` and `not_null` next to your tables, and your own ones as a query for bad rows, just as here. [Pandera](https://pandera.readthedocs.io/en/stable/) checks DataFrames in Python, and [Great Expectations](https://docs.greatexpectations.io/docs/) is a larger system with reports. Begin with a few queries. They are worth more than a tool that nobody maintains.

## Common mistakes

- **Checking only whether the program had an error.**
- **Checking after publishing.** Then the wrong number has already been seen.
- **Repairing silently.** If you turn every negative amount into 0, you will never learn why they come.
- **Fixed limits for things that grow.** "At least 1,000 rows" is right today and useless in a year. Compare with the last days.
- **An alarm without an address.** Who looks at it? What should they do first?

## Summary

- A green run says nothing about the data.
- Write each check as a query for the bad rows. Nothing found means all is well.
- Check before you publish, and otherwise leave the old data in place.
- Decide for each check whether it stops or warns.
- After each mistake, add a check.

## Check yourself

> [!QUESTION] The pipeline ended without an error, but loaded 0 rows. Which check finds this?
>
> - [ ] "No order twice"
> - [ ] "Every order has a customer"
> - [x] "Today is not far below the last days"
>
> The first two look at rows. If there are none, they find nothing wrong. Only a comparison of the number of rows notices that something is missing.

> [!QUESTION] What does a check return if it is written as described here, and everything is right?
>
> - [x] No rows
> - [ ] All rows
> - [ ] The number 1
>
> It asks for the bad rows. This has an advantage: when something is wrong, you see at once which rows they are.

> [!QUESTION] A check fails in the night. What should people see in their report in the morning?
>
> - [ ] The new data, and perhaps nobody notices
> - [x] The data of the day before, with their date
> - [ ] Empty tables
>
> Correct but older data are usually more useful than wrong ones. The date is important, so that nobody takes them for today's.

> [!QUESTION] One check gives a warning every day, and nobody does anything. What do you do?
>
> - [ ] Leave it, more checks are always better
> - [ ] Send the warning to more people
> - [x] Change it so that it reports only real problems, or delete it
>
> Warnings that are always there teach people to look away. Then they also miss the important one.

**Next:** the check has stopped the run, and you have repaired the cause. Can you simply start again? [Safe Reruns](/en/data-engineering/safe-reruns/).

**Read more:** how [data tests in dbt](https://docs.getdbt.com/docs/build/data-tests) work.
