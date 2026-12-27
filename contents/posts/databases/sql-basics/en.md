---
title: "SQL Basics: Ask Questions of Your Data"
description: "Create a table for a small shop, then find, sort, count and change its data with SQL. Also learn how to try a dangerous command safely."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [sql, postgresql, database, beginners]
draft: true
---

A small shop keeps its products in a text file. Which drinks are in stock? What is the most expensive thing? You could write a program for each question. Tomorrow there will be new questions, and new programs.

With a [database](/glossary/#database), you only **describe the answer** that you want, and the database works out how to find it. The language for this is **SQL**. It is more than fifty years old, and still one of the most used languages in the world. You will meet it in web development, data work and almost every company.

In this post you make one table and ask it questions.

## Start a database

We use [PostgreSQL](https://www.postgresql.org/), which is free and very common. Install it from the [official download page](https://www.postgresql.org/download/). It brings `psql`, a program in which you type SQL. Open a terminal and start it:

```bash
psql -U postgres
```

If you have Docker, you can skip the installation. This starts PostgreSQL in a container and opens `psql` in it:

```bash
docker run -d --name learn-sql -e POSTGRES_PASSWORD=secret postgres:19
docker exec -it learn-sql psql -U postgres
```

Make a database for the shop and go into it:

```text
CREATE DATABASE shop;
\c shop
```

Two things to know about `psql`: every SQL command ends with a **semicolon**, and it waits until you type one. Commands with a backslash belong to `psql` itself: `\dt` lists your tables, and `\q` leaves.

## Make a table

A database keeps data in **tables**. Each **column** has a name and a type, and each **row** is one thing, here one product.

```sql title="setup.sql"
CREATE TABLE products (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text NOT NULL,
  kind  text NOT NULL,
  price numeric(8, 2) NOT NULL,
  stock integer NOT NULL DEFAULT 0
);

INSERT INTO products (name, kind, price, stock) VALUES
  ('Rice 1 kg',    'food',      2.50, 40),
  ('Lentils 1 kg', 'food',      3.20, 25),
  ('Tea 250 g',    'drink',     4.00,  0),
  ('Coffee 250 g', 'drink',     6.50, 12),
  ('Soap',         'household', 1.20, 60),
  ('Lamp',         'household', 18.00, 3);
```

- `text` is text of any length, and `integer` is a whole number.
- `numeric(8, 2)` is an exact number with 8 digits, 2 of them after the point. Use it for money.
- `NOT NULL` means that a value must be there. `DEFAULT 0` fills in a value if you give none.
- `PRIMARY KEY` marks the column that identifies each row. The long line before it lets the database count up by itself.

The database holds you to these rules:

```text
INSERT INTO products (name, kind) VALUES ('Salt', 'food');
ERROR:  null value in column "price" of relation "products" violates not-null constraint
```

## Ask questions with SELECT

Say which columns you want, and from which table. `*` means all columns:

```text
SELECT * FROM products;
 id |     name     |   kind    | price | stock
----+--------------+-----------+-------+-------
  1 | Rice 1 kg    | food      |  2.50 |    40
  2 | Lentils 1 kg | food      |  3.20 |    25
  3 | Tea 250 g    | drink     |  4.00 |     0
  4 | Coffee 250 g | drink     |  6.50 |    12
  5 | Soap         | household |  1.20 |    60
  6 | Lamp         | household | 18.00 |     3
(6 rows)
```

### Choose rows with WHERE

What costs less than 5 and is in stock? Show the most expensive first:

```text
SELECT name, price, stock
FROM products
WHERE price < 5 AND stock > 0
ORDER BY price DESC;

     name     | price | stock
--------------+-------+-------
 Lentils 1 kg |  3.20 |    25
 Rice 1 kg    |  2.50 |    40
 Soap         |  1.20 |    60
(3 rows)
```

It almost reads like a sentence. `ORDER BY` sorts, and `DESC` (descending) puts the largest first. Without `ORDER BY`, the database may give you the rows in **any** order, even if it looks sorted today.

`LIMIT` takes only the first rows. These are the two most expensive products:

```sql
SELECT name, price FROM products ORDER BY price DESC LIMIT 2;
```

To search inside text, use `ILIKE`, where `%` stands for anything. It ignores upper and lower case. (`ILIKE` belongs to PostgreSQL. Standard SQL has `LIKE`.)

```sql
SELECT name FROM products WHERE name ILIKE '%tea%';
```

> [!IMPORTANT]
> Text goes in **single** quotes: `'food'`. Double quotes are for names of columns and tables. `WHERE kind = "food"` gives `ERROR: column "food" does not exist`.

### Calculate

You can calculate with columns, and give the result a name with `AS`:

```text
SELECT name, price * stock AS value FROM products WHERE kind = 'food';
     name     | value
--------------+--------
 Rice 1 kg    | 100.00
 Lentils 1 kg |  80.00
(2 rows)
```

Other functions look at many rows and give one answer:

```text
SELECT count(*), min(price), max(price), round(avg(price), 2) AS average
FROM products;

 count | min  |  max  | average
-------+------+-------+---------
     6 | 1.20 | 18.00 |    5.90
(1 row)
```

## Change data

`UPDATE` changes rows, and `DELETE` removes them. `RETURNING` shows what was changed:

```text
UPDATE products SET stock = 30 WHERE name = 'Tea 250 g' RETURNING name, stock;
   name    | stock
-----------+-------
 Tea 250 g |    30
(1 row)

DELETE FROM products WHERE name = 'Lamp';
DELETE 1
```

`DELETE 1` says how many rows are gone. Always read that number.

### Try it safely

What happens if you forget the `WHERE`? Then the command changes **every** row. There is no undo button, but there is something better. `BEGIN` starts a **transaction**: a group of changes that only becomes real when you say `COMMIT`. With `ROLLBACK`, you throw all of them away.

```text
BEGIN;
UPDATE products SET price = 0;
UPDATE 5

SELECT name, price FROM products LIMIT 2;
     name     | price
--------------+-------
 Rice 1 kg    |  0.00
 Lentils 1 kg |  0.00
(2 rows)

ROLLBACK;

SELECT name, price FROM products LIMIT 2;
     name     | price
--------------+-------
 Rice 1 kg    |  2.50
 Lentils 1 kg |  3.20
(2 rows)
```

`UPDATE 5` was the warning: five rows, and you wanted one. After the `ROLLBACK`, everything is as before.

A second habit helps too. Write the command as a `SELECT` first, with the same `WHERE`. If it shows the right rows, change the beginning to `UPDATE` or `DELETE`.

## NULL: nothing is not zero

Let us add a date until which a product can be sold. Only the tea has one:

```sql
ALTER TABLE products ADD COLUMN expires date;
UPDATE products SET expires = '2027-06-30' WHERE name = 'Tea 250 g';
```

The other products now have `NULL` in this column, which means "unknown" or "not given". Which ones are they?

```text
SELECT name FROM products WHERE expires = NULL;
 name
------
(0 rows)

SELECT count(*) FROM products WHERE expires IS NULL;
 count
-------
     4
(1 row)
```

The first question finds nothing. `NULL` is not equal to anything, not even to another `NULL`, because two unknown things are not known to be the same. So always ask with `IS NULL` or `IS NOT NULL`.

## The order of a question

You write the parts of a `SELECT` in a fixed order. The database works through them in a different one:

```mermaid title="How to think about a SELECT"
flowchart LR
  A["FROM<br/>take the table"] --> B["WHERE<br/>keep some rows"]
  B --> C["SELECT<br/>choose and calculate columns"]
  C --> D["ORDER BY<br/>sort"]
  D --> E["LIMIT<br/>take the first ones"]
```

This explains a common error. A name that you give with `AS` is made in the `SELECT` step, so `WHERE` does not know it yet, but `ORDER BY` does.

## Other databases

MySQL, MariaDB, SQLite, SQL Server and Oracle use SQL as well. The basics in this post are nearly the same everywhere. Differences are in the details, such as `ILIKE`, `RETURNING`, the names of types, and how a table counts its ids.

## Common mistakes

- **`UPDATE` or `DELETE` without `WHERE`.**
- **`= NULL`** instead of `IS NULL`.
- **Double quotes** around text.
- **Relying on the order** without `ORDER BY`.
- **`SELECT *` in programs.** It is handy while you explore. In a program, name the columns, so that a new column does not surprise you.
- **`real` or `double precision` for money.** They [cannot store 0.1 exactly](/en/programming/why-0-1-plus-0-2-is-not-0-3/). `numeric` can.

## Summary

- A table has columns with types and rows with data, and the database enforces your rules.
- `SELECT … FROM … WHERE … ORDER BY … LIMIT` answers most simple questions.
- `INSERT`, `UPDATE` and `DELETE` change data. Check the `WHERE` twice.
- `BEGIN` and `ROLLBACK` let you try a change safely.
- `NULL` means unknown, and you ask for it with `IS NULL`.

## Check yourself

> [!QUESTION] You run `DELETE FROM products;` by mistake, without a transaction. What happens?
>
> - [ ] The database asks if you are sure
> - [x] All rows are deleted, and the empty table stays
> - [ ] Nothing, because a `WHERE` is missing
>
> Without a `WHERE`, the command applies to every row. The table itself remains. Only a backup can bring the rows back, so use `BEGIN` first when you are not sure.

> [!QUESTION] Your query without `ORDER BY` has always shown the rows sorted by `id`. Can you rely on that?
>
> - [x] No, the order can change at any time
> - [ ] Yes, if there is a primary key
> - [ ] Yes, in tables with fewer than 1000 rows
>
> The database gives the rows in the way that is easiest for it at that moment. After an update, or with a different plan, that can be another order.

> [!QUESTION] How do you find products without an expiry date?
>
> - [ ] `WHERE expires = NULL`
> - [ ] `WHERE expires = ''`
> - [x] `WHERE expires IS NULL`
>
> `NULL` means unknown. A comparison with `=` gives "unknown" as well, and `WHERE` keeps only rows for which the answer is true.

> [!QUESTION] What is wrong with `SELECT name FROM products WHERE kind = "drink"`?
>
> - [ ] `kind` must be in the `SELECT` part too
> - [x] `"drink"` is read as the name of a column
> - [ ] `WHERE` must stand before `FROM`
>
> Double quotes are for names, and single quotes are for text. With `'drink'` it works. A column in `WHERE` does not have to be in `SELECT`.

**Next:** a shop also has customers and orders, in tables of their own. Bring them together: [Joins and Grouping](/en/databases/sql-joins-and-grouping/).

**Read more:** the [SQL tutorial](https://www.postgresql.org/docs/current/tutorial-sql.html) and the chapter on [queries](https://www.postgresql.org/docs/current/queries.html) in the PostgreSQL documentation.
