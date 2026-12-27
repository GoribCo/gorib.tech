---
title: "Star Schemas: Facts and Dimensions"
description: "The most common way to arrange tables for reports: what happened goes in the middle, and who, what, when and where around it."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [data-engineering, data-modelling, sql, data-warehouse]
draft: true
---

"Sales by month and category." "By weekday and country." "Only food, only the last quarter, only Peru." Every day, somebody has a new combination. If you build a table for each, you soon have two hundred, and their numbers do not agree.

There is an arrangement that can answer all of these with the same few tables. It is called a **star schema**, it is decades old, and you will find it in most companies.

You need [Joins and Grouping](/en/databases/sql-joins-and-grouping/) and [Data Modelling](/en/databases/data-modelling/).

## Two kinds of tables

Take a sentence that describes what you want to measure:

> On **5 December**, the shop **Harbour** sold **2** bags of **lentils** for **6.00**.

- The **numbers** are what you measure: 2 bags, 6.00.
- The rest **describes** it: when, where, what.

A **fact table** holds what happened, one row for each event. A **dimension table** describes one thing: the days, the products, the shops.

```mermaid title="Facts in the middle, descriptions around it"
flowchart TD
  D["dim_date<br/>day, month, weekend"] --- F["fact_sales<br/>quantity, amount"]
  P["dim_product<br/>name, category"] --- F
  S["dim_shop<br/>name, country"] --- F
```

With a little imagination, it looks like a star.

## Decide first: what is one row?

This is the most important sentence of the whole design, the **grain**:

> One row is one product on one receipt.

If you do not decide this, one row will be a receipt, another a day, and a third a refund. Then every sum is wrong. Take the finest grain that you can get. From single products, you can always calculate days. The other way round, it is impossible.

## The tables

```sql title="star.sql"
CREATE TABLE dim_date (
  date_key   integer PRIMARY KEY,
  day        date NOT NULL UNIQUE,
  month      text NOT NULL,
  is_weekend boolean NOT NULL
);

CREATE TABLE dim_product (
  product_key integer PRIMARY KEY,
  name        text NOT NULL,
  category    text NOT NULL
);

CREATE TABLE dim_shop (
  shop_key integer PRIMARY KEY,
  name     text NOT NULL,
  country  text NOT NULL
);

CREATE TABLE fact_sales (
  date_key    integer NOT NULL REFERENCES dim_date,
  product_key integer NOT NULL REFERENCES dim_product,
  shop_key    integer NOT NULL REFERENCES dim_shop,
  receipt_id  integer NOT NULL,
  quantity    integer NOT NULL,
  amount      numeric(10, 2) NOT NULL,
  PRIMARY KEY (receipt_id, product_key)
);
```

Why is it like this?

**The fact table** is narrow and very long: only keys and numbers. It gets new rows every day.

**The dimensions** are short and wide. They may have many columns: category, brand, colour, supplier. Everything by which somebody wants to filter or group belongs here.

**In a dimension, things may be repeated.** In `dim_product`, "food" stands many times. In a database for an app, we would make a table for categories. Here we do not: fewer joins are easier to read, and nobody changes the data by hand.

**`dim_date`** looks unnecessary at first, because the database can calculate with dates. But "weekend", "holiday in Peru" or "business year" are different everywhere, and here they are written down once for everybody.

You fill it once, for many years:

```sql
INSERT INTO dim_date
SELECT to_char(d, 'YYYYMMDD')::integer, d::date, to_char(d, 'YYYY-MM'), extract(isodow FROM d) IN (6, 7)
FROM generate_series(DATE '2026-11-01', DATE '2026-12-31', INTERVAL '1 day') AS d;
```

And a few products, shops and sales:

```sql
INSERT INTO dim_product VALUES (1, 'Rice 5 kg', 'food'), (2, 'Lentils 1 kg', 'food'), (3, 'Notebook', 'office');
INSERT INTO dim_shop VALUES (1, 'Old Market', 'Bangladesh'), (2, 'Harbour', 'Peru');

INSERT INTO fact_sales VALUES
  (20261128, 1, 1, 501, 2, 26.00), (20261128, 3, 1, 501, 1, 3.00), (20261130, 2, 2, 502, 4, 12.00),
  (20261205, 1, 2, 503, 1, 13.00), (20261205, 2, 2, 503, 2, 6.00), (20261207, 3, 1, 504, 10, 30.00);
```

## Every question has the same shape

By month and category:

```sql
SELECT d.month, p.category, sum(f.amount) AS amount
FROM fact_sales AS f
JOIN dim_date AS d USING (date_key)
JOIN dim_product AS p USING (product_key)
GROUP BY d.month, p.category
ORDER BY d.month, p.category;
```

```text
  month  | category | amount
---------+----------+--------
 2026-11 | food     |  38.00
 2026-11 | office   |   3.00
 2026-12 | food     |  19.00
 2026-12 | office   |  30.00
```

By weekend and country:

```sql
SELECT d.is_weekend, s.country, sum(f.amount) AS amount
FROM fact_sales AS f
JOIN dim_date AS d USING (date_key)
JOIN dim_shop AS s USING (shop_key)
GROUP BY d.is_weekend, s.country
ORDER BY s.country, d.is_weekend;
```

```text
 is_weekend |  country   | amount
------------+------------+--------
 f          | Bangladesh |  30.00
 t          | Bangladesh |  29.00
 f          | Peru       |  12.00
 t          | Peru       |  19.00
```

Fact table, join the dimensions that you need, group, sum. Whoever has understood one of these queries can write all of them. Tools for reports work in exactly this way when somebody drags "country" into a chart.

(In our table, the weekend is Saturday and Sunday. In Bangladesh it is Friday and Saturday. This is a good example of why such rules belong in a table and not in every query.)

## Numbers that you may not add

`amount` and `quantity` can be summed over everything. Not all numbers can:

- **A price** cannot. Three products for 5 are not a price of 15. Store the quantity and the amount, and calculate the price from them.
- **A percentage** cannot, and the average of averages is usually wrong too. Store the two numbers from which it is made.
- **A stock level** can be added over shops, but not over days. 10 in the store on Monday and 10 on Tuesday are not 20.

## When a description changes

The notebook moves from "office" to "school" in January. What should the report for December say?

| Way | What happens | Good when |
|---|---|---|
| **Overwrite** | The old sales also appear under "school" | It was a correction, or the past does not matter |
| **A new row** | Old sales stay with "office", new ones get "school" | You want to know how it was then |

For the second way, the product gets a new row in the dimension, with its own `product_key` and the time in which it is valid. Therefore, the dimension has a **key of its own**, and not only the number from the shop system: this number would then be there twice.

People call these two "type 1" and "type 2" of **slowly changing dimensions**. Ask those who read the report which one they need. It is a question about their work, not about technology.

## Is it always needed?

- **For an app, no.** There, each thing should be stored only once. The star is for questions.
- **For three questions about one table, no.** Ask the table.
- Some teams put everything into **one wide table**, with the category and the country in every row. For warehouses that store by column, that can be quick and comfortable. But when a category changes, you have to rebuild it. Often it is built from the star.

## Common mistakes

- **Different things in one fact table**, such as single sales and totals of days.
- **Text in the fact table** that belongs into a dimension.
- **Sales without a match.** With `JOIN`, a sale whose product is missing in the dimension disappears from the report, without an error. Use a row "unknown" with the key 0, and [check](/en/data-engineering/data-quality-checks/) for it.
- **Two fact tables joined directly.** The rows multiply. Sum each one first, and then join the results.
- **Everybody calculates "sales" in their own way**, with or without tax. Decide it once and write it down.

## Summary

- Facts are what happened, with numbers. Dimensions describe who, what, when and where.
- First write down what one row is.
- Each question is the same query: join, group, sum.
- Store numbers that can be added.
- Decide on purpose what happens to the past when a description changes.

## Check yourself

> [!QUESTION] Where does the colour of a product belong?
>
> - [ ] In the fact table
> - [x] In the product dimension
> - [ ] In a separate table for each colour
>
> It describes the product, and people want to filter by it. In the fact table, it would be repeated for every single sale.

> [!QUESTION] What does "one row is one product on one receipt" describe?
>
> - [x] The grain of the fact table
> - [ ] The primary key of a dimension
> - [ ] The order of the rows
>
> It says exactly what a row stands for. Only when this is clear do sums make sense.

> [!QUESTION] A shop moves from Lima to Cusco. The report for last year should still show it in Lima. What do you do?
>
> - [ ] Overwrite the city in the dimension
> - [ ] Change all the old sales
> - [x] Add a new row for the shop, with a new key
>
> The old sales point to the old row, the new ones to the new row. Overwriting would move the past to Cusco as well.

> [!QUESTION] The fact table contains the discount in percent. Why is that a problem?
>
> - [ ] Percentages need too much storage
> - [x] They cannot be added or simply averaged
> - [ ] SQL cannot calculate with percentages
>
> 10% of 5 euros and 10% of 500 euros are very different. Store the amount before and the amount of the discount, and calculate the percentage from the sums.

**Next:** to run a database and a pipeline in the same way everywhere, use containers: [Docker Basics](/en/cloud-devops/docker-basics/).

**Read more:** the short [descriptions of the techniques](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/) by the Kimball Group, from which most of these names come.
