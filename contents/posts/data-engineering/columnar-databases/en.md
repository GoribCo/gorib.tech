---
title: "How Columnar Databases Make Analysis Fast"
description: "The same question to the same data: 791 milliseconds in one database, 4 in another. The four tricks behind it, and why your app should still use the slower one."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, databases, performance, duckdb]
draft: true
---

"Turnover per country, please." The table has two million sales. In SQLite, a good, proven database, that takes 791 ms. In DuckDB, on the same laptop, 4 ms. **Almost 200 times** as fast. With ten million rows, DuckDB needs 16 ms.

Nobody has cheated, and there is no index. The data are only stored **differently**. Whoever understands how also understands why BigQuery, Snowflake, Redshift, ClickHouse and Parquet files are as they are, and how to write queries that cost little.

You need [File Formats](/en/data-engineering/file-formats/), and it helps to know [Indexes](/en/databases/database-indexing/).

## Trick 1: columns instead of rows

A normal database stores **row by row**. All the fields of a sale are next to each other:

```text
1 | 2024-01-01 | BD | 4711 | Tea  | 1200 | …
2 | 2024-01-01 | BR | 0815 | Rice |  800 | …
```

That is ideal if you need **one** complete order. But "turnover per country" needs only two of seven fields, from **all** the rows. The database still has to pick up everything from the disk.

A **columnar** database puts each column together:

```text
country:  BD BR DE BD ES IN …
cents:    1200 800 300 950 …
note:     (is not touched at all)
```

```mermaid title="What must be read for 'turnover per country'?"
flowchart LR
  subgraph row["By rows"]
    R["Everything:<br/>7 of 7 columns"]
  end
  subgraph col["By columns"]
    C["country, cents:<br/>2 of 7 columns"]
  end
```

In our file with ten million sales, `country` and `cents` together take up about 29 MB, and the whole file 427. So 93 % does not have to be read.

This gives you the most important rule for your queries: **never `SELECT *`**. In a row-based database, it hardly matters. Here, it can cost fifteen times as much, and with some providers, you pay for exactly this.

## Trick 2: compress

Values in a column are similar to each other. This can be used. How much space did the columns in our file need, for ten million rows each?

| Column | Size | Why |
|---|---|---|
| `day` | 0.009 MB | Sorted: "2024-01-01, 14,000 times" |
| `country` | 3.8 MB | Only 5 different: a number from 0 to 4 is enough |
| `product` | 11 MB | 501 different |
| `customer` | 21 MB | 10,001 different |
| `cents` | 25 MB | 20,001 different |
| `id` | 40 MB | All different |
| `note` | 322 MB | Random text, cannot be compressed |

Two methods do most of it:

- **Dictionary:** each different value is written down once, and then only its number.
- **Run length:** "BD, 500 times" instead of BD, BD, BD, …

9 kB instead of about 40 MB for the day! And the **order** decides: the same column unsorted would be much larger. We will use that in the [next post](/en/data-engineering/partitioning-and-clustering/).

## Trick 3: skip

The data are divided into blocks (in Parquet: row groups, here 82). For each block and each column, the smallest and the largest value are noted. If you ask for 1 January 2025, the database looks only at these notes first. In our sorted file, exactly **1 of 82** blocks can contain this day. The other 81 are not even opened. This is called **pruning**.

It works only if the data are arranged suitably. In the same file, shuffled at random, the day could be in **all** 82, and the query took 3.4 times as long.

## Trick 4: many at once

A classic database takes a row, checks it, adds it, takes the next. For each, some functions are called. A columnar one takes about 2,000 values **of the same type** at once, and runs a very tight loop over them. A processor loves that: the next value already lies in its [fast memory](/en/hardware/cpu-caches/), and one instruction can add several numbers. This is called **vectorised** execution.

And it uses all the cores: each takes some blocks.

## The other side

If everything is so fast, why does your shop not use it?

| | By rows (PostgreSQL, MySQL, SQLite) | By columns (DuckDB, BigQuery, ClickHouse …) |
|---|---|---|
| Fetch one order | Very fast | Slow: collect from each column |
| Change one row | Fast | Expensive: a whole block is written anew |
| 1,000 small changes per second | Yes | No |
| Sum over a billion rows | Slow | Very fast |
| Keep rules (`UNIQUE`, foreign keys) | Yes | Often only noted, not checked! |

The last line surprises many: in several warehouses, you may write `PRIMARY KEY`, but nobody checks it. So you need [tests](/en/data-engineering/dbt-basics/).

That is why both exist, and that is why [pipelines](/en/data-engineering/first-data-pipeline/) carry data from one to the other. From this follows, too: write in a warehouse **in large portions**. 10,000 single `INSERT`s are torture, and one load with 10,000 rows is a moment.

## Good queries for columns

1. **Name only the columns you need.**
2. **Filter on what the data are sorted by**, usually the date, and directly: `day >= '2027-01-01'` can skip blocks. `year(day) = 2027` prevents it in some systems.
3. **`LIMIT` does not make it cheap.** `SELECT * … LIMIT 10` reads a lot in some systems, and shows little.
4. **Approximate counts** if they are enough: `approx_count_distinct` is much cheaper than `count(DISTINCT …)`.
5. **Look at the plan.** How many bytes or blocks were read? BigQuery tells you **before** the start.

## Where do you find this?

- **On your laptop:** DuckDB. One file, no server, reads Parquet and CSV directly. For everything up to some hundred gigabytes, often the best start.
- **Server of your own:** ClickHouse, Apache Doris.
- **As a service:** BigQuery, Snowflake, Redshift, Databricks. They also separate **storage from computing**: the data lie in an [object storage](/en/system-design/object-storage/), and computers are added as needed.
- **PostgreSQL** can get columnar tables through extensions.

Try it yourself, the whole experiment takes a minute:

```python title="try_it.py"
import duckdb

db = duckdb.connect()
db.execute("""
  COPY (SELECT i AS id, DATE '2024-01-01' + CAST(i / 14000 AS INT) AS day,
               ['BD', 'BR', 'DE', 'ES', 'IN'][1 + (random() * 4)::INT] AS country,
               (random() * 20000)::INT AS cents
        FROM range(10000000) t(i)) TO 'sales.parquet'""")
print(db.sql("SELECT country, sum(cents) FROM 'sales.parquet' GROUP BY country"))
print(db.sql("""SELECT path_in_schema AS col, sum(total_compressed_size) AS bytes
                FROM parquet_metadata('sales.parquet') GROUP BY col ORDER BY bytes"""))
```

## Common mistakes

- **`SELECT *`** out of habit.
- **A warehouse as the database for an app.**
- **Loading row by row.**
- **Believing in `UNIQUE`**, although it is not checked.
- **Long, unique texts** (whole JSON documents) in the main table. They cannot be compressed. Pull out the fields that you need.

## Summary

- Columnar databases store each column together, and read only what the query needs.
- Similar values can be compressed strongly, especially if they are sorted.
- Notes about the smallest and largest value allow whole blocks to be skipped.
- Many values of the same type at once suit the processor.
- For single rows and many small changes, row-based databases remain better.

## Check yourself

> [!QUESTION] Why is `SELECT *` more expensive in a columnar database than in PostgreSQL?
>
> - [ ] It is forbidden there
> - [x] Each additional column must be read separately, and otherwise it would not be touched
> - [ ] The result is larger
>
> The advantage is precisely that unneeded columns stay where they are. With the asterisk, you give it away.

> [!QUESTION] Which column can be compressed best?
>
> - [x] The country, sorted by country
> - [ ] A random identifier for each row
> - [ ] A free text with comments
>
> Few different values, and equal ones next to each other. A random identifier never repeats, so nothing can be saved.

> [!QUESTION] An app saves 500 single orders per second and shows each one immediately. Which database?
>
> - [ ] A columnar one, because it is faster
> - [ ] A Parquet file
> - [x] A row-based one, such as PostgreSQL
>
> Single rows are written and read completely. For evaluations, you bring the data into a columnar one in portions.

> [!QUESTION] What does the database need in order to skip blocks?
>
> - [ ] An index on every column
> - [x] The smallest and largest value of each block, and data that are arranged suitably
> - [ ] A larger memory
>
> If every block contains values from everywhere, the notes do not help. Only when the data are sorted or grouped can most blocks be ruled out.

**Next:** arrange the data so that as much as possible can be skipped: [Partitioning and Clustering](/en/data-engineering/partitioning-and-clustering/).

**Read more:** a short [paper by the inventors of DuckDB](https://duckdb.org/pdf/CIDR2020-raasveldt-muehleisen-duckdb.pdf).
