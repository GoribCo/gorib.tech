---
title: "Data Warehouse, Data Lake and Lakehouse"
description: "Three names that every job advert uses. What each one is, what problem it solves, and why your first one can be a file on your laptop."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [data-engineering, data-warehouse, data-lake, beginners]
draft: true
---

The shop runs on a database. One afternoon, somebody asks it for the sales of the last three years, by product and week. The question takes two minutes. During these two minutes, customers cannot pay.

That is why companies keep data for questions in **another place** than the data for daily work. For this place, there are three names: warehouse, lake and lakehouse. They sound like marketing, and partly they are. But behind them are three different answers to one question.

You should know [databases](/en/databases/sql-basics/) and [file formats](/en/data-engineering/file-formats/).

## Two kinds of work

| | Daily work | Questions |
|---|---|---|
| Example | "Save this order" | "Which products sell better each year?" |
| Touches | A few rows, all columns | Millions of rows, few columns |
| Must be | Quick, many people at the same time | Able to read a lot |
| Changes | All the time | Usually added once a day or hour |
| Called | **OLTP** | **OLAP** |

A normal database, such as PostgreSQL, stores the data [row by row](/en/data-engineering/file-formats/). That is ideal for "save this order". For questions, it is better to store the columns together, because you often need three columns of fifty.

For small companies, one database for both is fine for a long time. A [replica](/en/databases/replication/) for the questions is a good next step. You need more only when that is no longer enough.

## The data warehouse

A **data warehouse** is a database for questions. The data come from many systems, are cleaned, and lie in well-planned tables.

- You decide the form **before** loading. What does not fit is not let in.
- You ask with **SQL**.
- It is made for large amounts, and stores by column.

Known ones are Snowflake, Google BigQuery, Amazon Redshift and ClickHouse. Most of them run in the cloud, and there you often pay for the time that a query runs or the amount of data that it reads. A careless question can cost real money. So: ask only for the columns that you need, and set a limit.

**Good for:** reports, numbers that must be right, people who know SQL.
**Not so good for:** pictures, sound, free text, and data for which you do not know yet what they will be used for.

## The data lake

A **data lake** is a large storage for **files**: CSV, JSON, Parquet, pictures, everything. Usually an [object storage](/en/system-design/object-storage/) in the cloud, because it is cheap and practically never full.

- You store first, and think about the form **when reading**.
- Many different programs can read the files.

**Good for:** raw data, very large amounts, machine learning.
**Not so good for:** everything that a database does for you. In a folder with files, nobody prevents that one is half written, that two people overwrite each other, or that a column has a different type since Tuesday.

Without order, a lake becomes a swamp: ten thousand files, and nobody knows what they contain or whether anybody still needs them. A name for this exists already, **data swamp**.

## The lakehouse

People then had both: a lake for the raw data and a warehouse for the reports, with many copies between them. The **lakehouse** wants to have one place for both: cheap files, but with the order of a database.

It works with a **table format**. Beside the Parquet files, there is a list that says: "At this moment, the table consists of these files." With this list, you get:

- **transactions**: a change is completely visible or not at all,
- **the past**: you can ask how the table looked yesterday,
- **control over the columns**: who adds one does not break the old files.

The best known formats are [Apache Iceberg](https://iceberg.apache.org/docs/latest/) and [Delta Lake](https://docs.delta.io/). Many tools can read and write them, also the large warehouses. So the borders between the three are fading.

```mermaid title="Three answers"
flowchart TD
  A["Data from many systems"] --> B["Warehouse<br/>a database for questions"]
  A --> C["Lake<br/>files of all kinds"]
  C --> D["Lakehouse<br/>files, plus a list<br/>that makes tables of them"]
```

| | Warehouse | Lake | Lakehouse |
|---|---|---|---|
| Contents | Tables | Any files | Files as tables, and others |
| Form is decided | Before loading | When reading | Before loading, for the tables |
| Transactions | Yes | No | Yes |
| Who reads it | SQL | Many programs | SQL and many programs |

## Order inside: three layers

Whatever it is called, the data inside usually lie in layers:

1. **Raw:** exactly as they came. Nothing is changed. If you find a mistake later, you begin again here.
2. **Cleaned:** the right types, no doubles, the same names everywhere.
3. **Ready:** tables for certain questions, such as "sales per day and shop".

You will also hear bronze, silver and gold. People who make reports only see the third layer. If each layer can be built from the one before, you can repair everything.

## Yours can be small

To learn, you need no account and no money. [DuckDB](https://duckdb.org/docs/current/) is a database for questions that runs inside your Python program. It stores by column and reads Parquet files directly:

```text
shop/
  raw/2026-12-01.json
  raw/2026-12-02.json
  clean/orders/2026-12-01.parquet
  clean/orders/2026-12-02.parquet
```

```sql
SELECT day, sum(amount)
FROM 'clean/orders/*.parquet'
GROUP BY day;
```

A folder with layers, columnar files, SQL: that is already the whole idea of a lake. And with millions of rows, a laptop is by no means at its limit.

## Which one does a company need?

- **One database and a few reports:** ask the database, or a replica.
- **Several sources, and people who want numbers:** a warehouse.
- **Very large raw data, pictures, machine learning:** a lake or lakehouse.
- **Not sure:** take the simplest thing that answers today's questions. Keep the raw data, and then you can still change it later.

## Law and order

A place where **everything** comes together is also the place where most can go wrong:

- **Who may see what?** Not everybody needs the salaries.
- **Personal data:** collect only what you need. If somebody has the right to be deleted, you have to find them in all layers, also in the raw one.
- **What does this column mean?** Write a description for each table, and the name of somebody who knows it.
- **How long?** Data that nobody needs any more cost money, and are a risk.

## Common mistakes

- **Big questions to the database on which the shop runs.**
- **A lake without rules**, "because we might need it one day".
- **Buying the largest system first** and looking for the questions afterwards.
- **Changing raw data.**
- **`SELECT *`** in a warehouse that charges for what it reads.

## Summary

- Daily work and large questions need different ways to store data.
- A warehouse is a database for questions, with a form that is decided before.
- A lake holds files of all kinds, cheap but without protection.
- A lakehouse gives files the order of tables.
- Raw, cleaned, ready: with these layers, you can always begin again.

## Check yourself

> [!QUESTION] A query over three years makes the online shop slow. What is the right idea?
>
> - [x] Ask a copy or a warehouse, and not the database of the shop
> - [ ] Delete old orders
> - [ ] Allow questions only on Sundays
>
> Both kinds of work share one machine and disturb each other. In another place, the question can take as long as it wants.

> [!QUESTION] What does a lakehouse have that a normal data lake does not?
>
> - [ ] It can store pictures
> - [ ] It needs no files
> - [x] Transactions, through a list of the files that belong to a table
>
> The list says which files are valid at this moment. So nobody sees half a change. Pictures can be stored in both.

> [!QUESTION] You found a mistake in the cleaning step of the last two months. What do you need now?
>
> - [ ] A larger warehouse
> - [x] The raw data, unchanged
> - [ ] The old reports
>
> With the raw layer, you repeat the cleaning with the corrected step. If it had been changed or deleted, the mistake would stay forever.

> [!QUESTION] You want to learn and have a laptop and 5 million rows. What is enough?
>
> - [ ] An account with one of the large warehouses
> - [ ] Several computers
> - [x] DuckDB and Parquet files
>
> This is little for a program that stores by column. You learn the same ideas, and it costs nothing.

**Next:** how should the tables in the third layer look? [Star Schemas: Facts and Dimensions](/en/data-engineering/star-schemas/).

**Read more:** the documentation of [Apache Iceberg](https://iceberg.apache.org/docs/latest/) and [Delta Lake](https://docs.delta.io/).
