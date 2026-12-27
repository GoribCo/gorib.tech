---
title: "Window Functions: Compare Rows in SQL"
description: "How much did sales change since yesterday? Which was the best day of each shop? Answer questions that GROUP BY cannot, without losing a single row."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [sql, window-functions, postgresql, data-engineering]
draft: true
---

Your table has the sales of each day. The boss asks: "How much more did we sell than the day before?" and "What was the best day of each shop?"

With `GROUP BY`, you get one row for each shop, but the days are gone. And how do you get the row **before**? In a normal query, a row knows nothing about its neighbours.

**Window functions** solve this. For every row, they look at other rows, and the row stays. You need [Joins and Grouping](/en/databases/sql-joins-and-grouping/). The examples were run with PostgreSQL 19, but nearly all databases know them.

## The data

```sql
CREATE TABLE sales (
  day date NOT NULL, shop text NOT NULL, amount integer NOT NULL, PRIMARY KEY (day, shop)
);
INSERT INTO sales VALUES
  ('2026-12-01', 'Dhaka', 120), ('2026-12-02', 'Dhaka', 90),  ('2026-12-03', 'Dhaka', 150), ('2026-12-04', 'Dhaka', 150),
  ('2026-12-01', 'Lima', 80),   ('2026-12-02', 'Lima', 200), ('2026-12-03', 'Lima', 60);
```

## Group, but keep the rows

```sql
SELECT day, shop, amount,
       sum(amount) OVER (PARTITION BY shop) AS shop_total
FROM sales
ORDER BY shop, day;
```

```text
    day     | shop  | amount | shop_total
------------+-------+--------+------------
 2026-12-01 | Dhaka |    120 |        510
 2026-12-02 | Dhaka |     90 |        510
 2026-12-03 | Dhaka |    150 |        510
 2026-12-04 | Dhaka |    150 |        510
 2026-12-01 | Lima  |     80 |        340
 2026-12-02 | Lima  |    200 |        340
 2026-12-03 | Lima  |     60 |        340
```

The word **`OVER`** makes a window function out of `sum`. The brackets say which rows it may look at. `PARTITION BY shop` means: those of the same shop.

So each day stands next to the total of its shop. Now it is easy to calculate a share: `amount * 100.0 / sum(amount) OVER (PARTITION BY shop)`.

```mermaid title="GROUP BY joins the rows, a window only looks at them"
flowchart TD
  A["4 rows of Dhaka"] -->|GROUP BY| B["1 row"]
  A -->|OVER| C["4 rows, each with<br/>one more column"]
```

## The row before

```sql
SELECT day, shop, amount,
       amount - lag(amount) OVER (PARTITION BY shop ORDER BY day) AS change
FROM sales
ORDER BY shop, day;
```

```text
    day     | shop  | amount | change
------------+-------+--------+--------
 2026-12-01 | Dhaka |    120 |
 2026-12-02 | Dhaka |     90 |    -30
 2026-12-03 | Dhaka |    150 |     60
 2026-12-04 | Dhaka |    150 |      0
 2026-12-01 | Lima  |     80 |
 2026-12-02 | Lima  |    200 |    120
 2026-12-03 | Lima  |     60 |   -140
```

`lag` gets a value from the row before. "Before" makes sense only if there is an order, so `ORDER BY day` stands **inside** the brackets. The next row is `lead`.

The first day of each shop has no row before. The result is `NULL`, which is right: we do not know the change. And thanks to `PARTITION BY`, Lima does not compare its first day with the last one of Dhaka.

> [!IMPORTANT]
> `lag` takes the previous **row**, not the previous **day**. If a day is missing in the table, you compare with the day before that without noticing it.

## Add up as you go

If you give `sum` an order, you get a running total:

```sql
SELECT day, amount,
       sum(amount) OVER (ORDER BY day) AS so_far
FROM sales
WHERE shop = 'Dhaka'
ORDER BY day;
```

```text
    day     | amount | so_far
------------+--------+--------
 2026-12-01 |    120 |    120
 2026-12-02 |     90 |    210
 2026-12-03 |    150 |    360
 2026-12-04 |    150 |    510
```

You can also say exactly how far the window reaches. This is the average of three days, which makes ups and downs smoother:

```sql
SELECT day, amount,
       round(avg(amount) OVER (ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1) AS average_3_days
FROM sales
WHERE shop = 'Dhaka'
ORDER BY day;
```

```text
    day     | amount | average_3_days
------------+--------+----------------
 2026-12-01 |    120 |          120.0
 2026-12-02 |     90 |          105.0
 2026-12-03 |    150 |          120.0
 2026-12-04 |    150 |          130.0
```

On the first day, there is only one value, and on the second only two. Keep that in mind when you show such a line in a report.

## Places

```sql
SELECT day, amount,
       row_number() OVER (ORDER BY amount DESC, day) AS row_number,
       rank()       OVER (ORDER BY amount DESC) AS rank,
       dense_rank() OVER (ORDER BY amount DESC) AS dense_rank
FROM sales
WHERE shop = 'Dhaka'
ORDER BY amount DESC, day;
```

```text
    day     | amount | row_number | rank | dense_rank
------------+--------+------------+------+------------
 2026-12-03 |    150 |          1 |    1 |          1
 2026-12-04 |    150 |          2 |    1 |          1
 2026-12-01 |    120 |          3 |    3 |          2
 2026-12-02 |     90 |          4 |    4 |          3
```

Two days have 150. What now?

- **`row_number`** counts 1, 2, 3, 4. Every row gets its own number.
- **`rank`** is like in sports: two are first, and the next one is third.
- **`dense_rank`** leaves no gap: two are first, and the next is second.

With `row_number`, add something that decides between equal ones, here the day. Otherwise the database may choose differently each time.

## The best of each group

This is the question that you will meet most often, at work and in interviews. The first idea does not work:

```sql
SELECT shop, amount FROM sales WHERE row_number() OVER (ORDER BY amount DESC) = 1;
```

```text
ERROR:  window functions are not allowed in WHERE
```

`WHERE` chooses rows **before** the windows are calculated. So calculate first, and choose in a second step:

```sql
WITH ranked AS (
  SELECT day, shop, amount,
         row_number() OVER (PARTITION BY shop ORDER BY amount DESC, day) AS place
  FROM sales
)
SELECT shop, day, amount FROM ranked WHERE place = 1 ORDER BY shop;
```

```text
 shop  |    day     | amount
-------+------------+--------
 Dhaka | 2026-12-03 |    150
 Lima  | 2026-12-02 |    200
```

`WITH` gives a name to a query, so that the next one can use it like a table. This is called a **common table expression** (CTE). It makes long queries readable, because you can read them from top to bottom.

With the same pattern, you can **remove doubles**: number the rows of each order from new to old, and keep only number 1. Data engineers do this every week.

## A trap with equal values

A running total surprises people when the order has doubles. Here, day 2 appears twice:

```sql
SELECT day, amount, sum(amount) OVER (ORDER BY day) AS so_far,
       sum(amount) OVER (ORDER BY day ROWS UNBOUNDED PRECEDING) AS row_by_row
FROM points;
```

```text
 day | amount | so_far | row_by_row
-----+--------+--------+------------
   1 |     10 |     10 |         10
   2 |      5 |     20 |         15
   2 |      5 |     20 |         20
   3 |      1 |     21 |         21
```

In `so_far`, both rows of day 2 show 20. Without further information, the window goes up to the current **value**, and so includes all rows with the same day. With `ROWS UNBOUNDED PRECEDING`, it goes row by row. Neither is wrong, but you should know which one you want.

## Common mistakes

- **Forgetting `PARTITION BY`.** Then all shops are mixed.
- **Believing that `ORDER BY` in the window sorts the result.** It only decides the calculation. For the output, you need an `ORDER BY` at the end.
- **`rank` where you need exactly one row.** With equal values, you get two.
- **`lag` with missing days.**
- **A window where a simple `GROUP BY` is enough.** If you do not need the single rows, group.

## Summary

- A window function calculates over several rows and keeps every row.
- `PARTITION BY` makes groups, and `ORDER BY` inside gives an order.
- `lag` and `lead` look at the neighbours, and `sum` with an order adds up as you go.
- `row_number`, `rank` and `dense_rank` treat equal values differently.
- For the best of each group: number in a CTE, then choose number 1.

## Check yourself

> [!QUESTION] You want each day **and** the average of its month next to it. What do you use?
>
> - [ ] `GROUP BY month`
> - [x] `avg(amount) OVER (PARTITION BY month)`
> - [ ] `WHERE month = average`
>
> `GROUP BY` would leave one row for each month, and the days would be gone. A window keeps them and adds the average.

> [!QUESTION] Two runners share first place. The next one should be third. Which function fits?
>
> - [ ] `row_number`
> - [ ] `dense_rank`
> - [x] `rank`
>
> `rank` leaves a gap after equal places, as in sports. `dense_rank` would make the next one second, and `row_number` would separate the two winners.

> [!QUESTION] Why can you not write `WHERE row_number() OVER (…) = 1`?
>
> - [x] `WHERE` is applied before the windows are calculated
> - [ ] Row numbers begin at 0
> - [ ] `row_number` gives a text and not a number
>
> At the moment of `WHERE`, the number does not exist yet. Calculate it in a `WITH` part and choose afterwards.

> [!QUESTION] The table has no row for Sunday. What does `lag(amount) OVER (ORDER BY day)` give for Monday?
>
> - [ ] `NULL`
> - [x] The amount of Saturday
> - [ ] 0
>
> `lag` takes the row before, whatever its date. If that matters, first make sure that every day has a row, for example with a table of dates.

**Next:** decide yourself which tables you need: [Data Modelling](/en/databases/data-modelling/).

**Read more:** the PostgreSQL documentation has a short [introduction to window functions](https://www.postgresql.org/docs/current/tutorial-window.html) and a [list of them](https://www.postgresql.org/docs/current/functions-window.html).
