---
title: "Joins and Grouping: Combine Tables in SQL"
description: "Bring customers and their orders together with JOIN, find what is missing with LEFT JOIN, and count and add up per customer with GROUP BY."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [sql, postgresql, database, joins]
draft: true
---

Who are our best customers? The names are in one table and the orders in another. Each table alone cannot answer the question.

Data is split over several tables on purpose, so that nothing is stored twice. SQL puts it together again when you ask. In this post you learn the two tools for that: **joins** combine tables, and **grouping** adds things up.

You need [SQL Basics](/en/databases/sql-basics/) and a PostgreSQL database to try the examples.

## Two tables

```sql title="setup.sql"
CREATE TABLE customers (
  id   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  city text NOT NULL
);

CREATE TABLE orders (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers (id),
  ordered_on  date NOT NULL,
  total       numeric(8, 2) NOT NULL
);

INSERT INTO customers (name, city) VALUES
  ('Amina', 'Dhaka'), ('Rafael', 'Recife'), ('Lucía', 'Lima'), ('Tom', 'Leeds');

INSERT INTO orders (customer_id, ordered_on, total) VALUES
  (1, '2026-11-03', 12.50), (1, '2026-12-10', 30.00),
  (2, '2026-12-11',  8.00), (3, '2026-12-15', 21.00), (1, '2026-12-20', 5.50);
```

`customer_id` in `orders` says to whom an order belongs. It contains the `id` of a customer. Such a column is called a **foreign key**, and `REFERENCES` makes the database protect it. An order for a customer who does not exist is refused:

```text
INSERT INTO orders (customer_id, ordered_on, total) VALUES (99, '2026-12-21', 10);
ERROR:  insert or update on table "orders" violates foreign key constraint "orders_customer_id_fkey"
```

Look at the data for a moment. Amina has three orders, Rafael and Lucía have one each, and Tom has none. Tom will be important.

## JOIN: put matching rows side by side

```text
SELECT orders.id, customers.name, orders.total
FROM orders
JOIN customers ON customers.id = orders.customer_id
ORDER BY orders.id;

 id |  name  | total
----+--------+-------
  1 | Amina  | 12.50
  2 | Amina  | 30.00
  3 | Rafael |  8.00
  4 | Lucía  | 21.00
  5 | Amina  |  5.50
(5 rows)
```

For each order, the database looks for the customer that fits the condition after `ON`, and makes one row from both. Amina appears three times, because three orders fit to her.

Both tables have a column `id`, so you write `orders.id` to say which one you mean. Short names save typing: after `FROM orders AS o`, you can write `o.id`.

If you forget the condition, for example with `FROM customers, orders`, the database combines **every** customer with **every** order. Four customers and five orders make 20 rows. With real tables it can be millions.

## LEFT JOIN: keep those without a match

Tom was not in the result, because a `JOIN` keeps only rows that have a partner. If you want **all** customers, use `LEFT JOIN`. It keeps every row of the table on the left, which is the one after `FROM`:

```text
SELECT c.name, o.id AS order_id, o.total
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
ORDER BY c.name, o.id;

  name  | order_id | total
--------+----------+-------
 Amina  |        1 | 12.50
 Amina  |        2 | 30.00
 Amina  |        5 |  5.50
 Lucía  |        4 | 21.00
 Rafael |        3 |  8.00
 Tom    |          |
(6 rows)
```

Tom has no order, so the columns from `orders` are `NULL`. That is also how you find him. "Which customers have never ordered?" becomes:

```text
SELECT c.name
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
WHERE o.id IS NULL;

 name
------
 Tom
(1 row)
```

| Kind | What you get |
|---|---|
| `JOIN` (also `INNER JOIN`) | Only pairs that match |
| `LEFT JOIN` | All rows from the left table, with `NULL` where nothing matches |
| `RIGHT JOIN` | The same for the right table. Most people swap the tables and write `LEFT JOIN` |
| `FULL JOIN` | All rows from both |

## GROUP BY: one row per group

`count` and `sum` make one number from all rows. With `GROUP BY`, you get one number **per group**:

```text
SELECT customer_id, count(*) AS orders, sum(total) AS spent
FROM orders
GROUP BY customer_id
ORDER BY customer_id;

 customer_id | orders | spent
-------------+--------+-------
           1 |      3 | 48.00
           2 |      1 |  8.00
           3 |      1 | 21.00
(3 rows)
```

```mermaid title="GROUP BY customer_id"
flowchart LR
  A["5 orders"] --> B["Customer 1<br/>12.50, 30.00, 5.50"]
  A --> C["Customer 2<br/>8.00"]
  A --> D["Customer 3<br/>21.00"]
  B --> E["48.00"]
  C --> F["8.00"]
  D --> G["21.00"]
```

Each group becomes one row. So every column in `SELECT` must either be part of the grouping or be inside a function such as `sum`. Otherwise the database does not know which of the many values to show:

```text
SELECT name, city, count(*) FROM customers GROUP BY city;
ERROR:  column "customers.name" must appear in the GROUP BY clause or be used in an aggregate function
```

## Both together

Now we can answer the question from the beginning, with names and with Tom:

```text
SELECT c.name, count(o.id) AS orders, coalesce(sum(o.total), 0) AS spent
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id
ORDER BY spent DESC;

  name  | orders | spent
--------+--------+-------
 Amina  |      3 | 48.00
 Lucía  |      1 | 21.00
 Rafael |      1 |  8.00
 Tom    |      0 |     0
(4 rows)
```

Two details make Tom's line right:

- **`count(o.id)` and not `count(*)`.** `count(*)` counts rows, and Tom has one row, the one with the empty columns. It would say 1. `count(o.id)` counts only values that are not `NULL`.
- **`coalesce(…, 0)`** takes the first value that is not `NULL`. The sum of nothing is `NULL` in SQL, and we want to see 0.

We group by `c.id`, because two customers can have the same name. PostgreSQL lets you show `c.name` too, since each id has exactly one name.

### Choose groups with HAVING

`WHERE` chooses rows **before** grouping. `HAVING` chooses groups **after** it. Who ordered at least twice in December?

```text
SELECT c.name, count(*) AS orders
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.id
WHERE o.ordered_on >= '2026-12-01'
GROUP BY c.id
HAVING count(*) >= 2;

 name  | orders
-------+--------
 Amina |      2
(1 row)
```

## When a sum is too large

Suppose there is a third table with notes about customers, and Amina has two notes. If you join customers with orders **and** with notes, each of her orders is paired with each of her notes. That makes six rows instead of three, and her sum is 96.00 instead of 48.00. There is no error.

This is one of the most common mistakes in reports. Each join can multiply rows. So look at the rows without `GROUP BY` first. If there are more than you expect, add up one table on its own and join the result:

```sql
SELECT c.name, s.spent
FROM customers AS c
JOIN (
  SELECT customer_id, sum(total) AS spent
  FROM orders
  GROUP BY customer_id
) AS s ON s.customer_id = c.id;
```

The part in brackets is a **subquery**: a question inside a question. Its result works like a table.

## Common mistakes

- **`JOIN` where you need `LEFT JOIN`.** Customers without orders disappear without a word.
- **A condition on the right table in `WHERE` after a `LEFT JOIN`.** `WHERE o.total > 10` also removes the rows with `NULL`, so Tom is gone again. Put it after `ON` with `AND`.
- **`count(*)` after a `LEFT JOIN`** when you want to count matches.
- **Sums over several joins**, as above.
- **Joining by name** instead of by id. Names change, and two people can share one.

## Summary

- A foreign key connects a row to a row in another table.
- `JOIN` shows pairs, and `LEFT JOIN` also keeps rows without a partner.
- `GROUP BY` makes one row per group.
- `WHERE` filters rows before grouping, and `HAVING` filters groups after it.
- Check the number of rows after a join before you trust a sum.

## Check yourself

> [!QUESTION] You want a list of all customers with their number of orders, also those with zero. What do you need?
>
> - [ ] `JOIN` and `count(*)`
> - [ ] `LEFT JOIN` and `count(*)`
> - [x] `LEFT JOIN` and `count(o.id)`
>
> `LEFT JOIN` keeps customers without orders. `count(o.id)` ignores the empty value in their row and gives 0, while `count(*)` would count the row itself.

> [!QUESTION] What is the difference between `WHERE` and `HAVING`?
>
> - [x] `WHERE` filters rows before grouping, `HAVING` filters groups after it
> - [ ] `HAVING` is only a newer name for `WHERE`
> - [ ] `WHERE` works with numbers and `HAVING` with text
>
> A condition such as `count(*) >= 2` can only be checked when the groups exist, so it belongs in `HAVING`. Everything about single rows belongs in `WHERE`.

> [!QUESTION] After you add another `JOIN`, the total per customer has doubled. What is the likely reason?
>
> - [ ] The database has saved the orders twice
> - [x] The new table has several rows per customer, so each order appears several times
> - [ ] `sum` cannot be used with a `JOIN`
>
> A join makes one row for every matching pair. With two rows in the new table, each order is counted twice. Add up the orders on their own first.

> [!QUESTION] What does `REFERENCES customers (id)` do in the table `orders`?
>
> - [ ] It copies the customer's name into each order
> - [ ] It makes every `JOIN` automatic
> - [x] It refuses orders for customers that do not exist
>
> The database checks the value whenever an order is added or changed. You still write the `JOIN` yourself when you want to see the name.

**Next:** here the tables were given. How do you decide which tables you need? [Data Modelling: Design Your First Tables](/en/databases/data-modelling/).

**Read more:** the PostgreSQL documentation on [joined tables](https://www.postgresql.org/docs/current/queries-table-expressions.html) and on [aggregate functions](https://www.postgresql.org/docs/current/tutorial-agg.html).
