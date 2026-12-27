---
title: "Kimball, Data Vault and One Big Table Compared"
description: "Three schools, three kinds of trouble. The same small shop built three times, what each way is good at, and why most good platforms use two of them at once."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, data-modelling, warehouse, architecture]
draft: true
---

Ask three experienced data people how to build a warehouse. The first draws a star. The second says that this is not flexible enough and draws hubs and links. The third shrugs: "Storage is cheap. Put everything in one wide table."

All three have seen it work. They just had different problems. If you know which problem each one solves, the argument is quickly over.

## The example

A shop with customers, products and orders. Then two things happen, as always:

- Customer Amina moves from Dhaka to Chittagong. What is the turnover in Dhaka **last year**?
- The company buys another shop, with its own customer numbers.

## Kimball: the star

Facts in the middle (what happened), dimensions around them (who, what, where, when). The details are in [Star Schemas](/en/data-engineering/star-schemas/).

```sql title="star.sql"
SELECT c.city, sum(f.cents)
FROM fact_order_lines f
JOIN dim_customer c ON c.customer_key = f.customer_key   -- the version valid at that time
WHERE f.date_key BETWEEN 20260101 AND 20261231
GROUP BY c.city;
```

**Good at:** people understand it. Every question looks the same: a fact, a few dimensions, group. Reporting tools love it. The move is solved by a [new version of the customer row](/en/data-engineering/slowly-changing-dimensions/).

**Difficult:** you have to decide beforehand what a row means and which dimensions exist. The second shop means: change the dimension, load it again, check all reports. And the business rules sit in the loading, so if a rule changes, you need the raw data again.

## Data Vault: stored as it was

Here, three kinds of tables are separated:

- **Hub:** only the keys of a thing. "There is a customer A17."
- **Link:** a connection. "Order 900 belongs to customer A17."
- **Satellite:** the properties, with time and source. "From 3 May, A17 lives in Chittagong, says the shop."

```mermaid title="Properties hang on the keys, one table for each source"
flowchart LR
  S1["Satellite<br/>customer from shop 1"] --- H1(("Hub<br/>customer"))
  S2["Satellite<br/>customer from shop 2"] --- H1
  H1 --- L["Link<br/>customer – order"]
  L --- H2(("Hub<br/>order"))
  H2 --- S3["Satellite<br/>order"]
```

Nothing is ever changed, only added. The second shop is **a new satellite**, and none of the existing tables is touched. And for every value, you can prove where it came from and when.

**Good at:** many sources that change constantly, and duties of proof, such as with banks and insurance companies. Many teams can load at the same time. The pattern is so regular that the loading is generated.

**Difficult:** nobody can ask questions of it directly. A simple question needs eight joins. So you **always** need a second layer on top, mostly stars. Many tables, a lot to learn, and without a generator hardly bearable.

## One big table: already joined

Everything that belongs to a question in **one** wide row:

| ordered_at | order_id | customer_id | customer_city_then | customer_city_now | product | category | cents |
|---|---|---|---|---|---|---|---|

**Good at:** simple and fast. No joins, no mistakes when joining. In a [column store](/en/data-engineering/columnar-databases/), 200 columns do no harm, since only those are read that you ask for, and repeated values are compressed to almost nothing. Good for data science, for dashboards with one topic, and for language models that write SQL, since there are fewer ways to go wrong.

**Difficult:** what if the category of a product changes? Then you write a lot of rows again. If you need the customers **without** an order, they are missing. And with the fifth wide table, "turnover" is calculated in five places.

A particular trap: if one row is an **order line**, then the shipping cost of the order is in it several times. A sum over it is wrong, and nobody notices. So for each wide table, write at the top **what a row is**, and leave out what does not belong to this level.

## Side by side

| | Star | Data Vault | One big table |
|---|---|---|---|
| A new source | Work on the dimension | Add a table | Build again |
| History | Version per row | Everything, always | Only what you built in |
| People ask directly | Very well | No | Very well, one topic |
| Number of tables | Medium | Very many | Few |
| Proof of origin | Limited | Complete | Hardly |
| Effort at the beginning | Medium | High | Small |
| Typical home | Finished layer | Middle layer | On top of the star |

## So which one?

**Usually: a star, with wide tables on top.** The star is the truth, in which every rule exists exactly once. The wide table is a **finished view** of it for one purpose, and is calculated from it. Then storage and calculation are not a second truth, but a copy that you can throw away.

```sql title="orders_wide.sql"
CREATE TABLE orders_wide AS          -- one row = one order line
SELECT f.ordered_at, f.order_id, f.cents,
       then_.city AS customer_city_then,
       now_.city  AS customer_city_now,
       p.name AS product, p.category
FROM fact_order_lines f
JOIN dim_customer then_ ON then_.customer_key = f.customer_key
JOIN dim_customer now_  ON now_.customer_id = then_.customer_id AND now_.is_current
JOIN dim_product  p     ON p.product_key = f.product_key;
```

"City then" and "city now" next to each other answers both questions, and the name makes it clear which one you are asking.

**Data Vault underneath**, if at least two of these apply:

- More than about ten sources for the same things, and new ones keep coming
- You must be able to prove what you knew on a certain day
- Several teams load at the same time
- There is somebody who has done it before, and a tool that generates the loading

**Only wide tables**, if you have one source, one topic and a small team, or need training data. Many begin like this, and that is fine. The sign for the star: the same calculation appears in the third table.

> [!NOTE]
> With cheap storage, you do not need a vault only to be able to rebuild. If you keep the raw data unchanged with the time of arrival, you can calculate a star again from the beginning. That has taken away one of the strongest reasons for Data Vault from many companies. What remains is integration and proof.

## What matters in all three

The style is less important than these four:

1. **What is a row?** One sentence above each table. If you cannot write it, the table is not finished.
2. **Common keys.** The customer has the same key everywhere, no matter from which source.
3. **When was it valid, and when did we learn it?** Two times. Amina moved on 3 May, and we got to know about it on 20 May. For reports that already went out, this difference is important.
4. **Every rule in one place.** What "turnover" is, is decided once. ([The Semantic Layer](/en/data-engineering/semantic-layer/))

## How to change

From wide tables to a star, without a project of a year: take the **one** term that is argued about the most, usually the customer. Build **one** dimension for it. Let the existing wide tables take their customer data from there. Then the next one. After a few months, the wide tables are only views on a star, and nobody had to change a report.

## Common mistakes

- **Choosing by school** instead of by problem.
- **Data Vault without a layer on top**, and analysts who give up.
- **Wide tables with mixed levels**, so that sums count twice.
- **Copying the tables of the source** and calling it a model.
- **Overwriting properties** without thinking about the past.
- **Three styles because three people built it.**

## Summary

- A star is the best understandable form for people and tools.
- Data Vault integrates many sources and proves everything, but needs a second layer.
- One big table is simple and fast, but is a result and not a truth.
- Usual and good: a star as the truth, wide tables from it, and a vault only if sources and proofs demand it.
- More important than the style: what is a row, common keys, two times, and every rule once.

## Check yourself

> [!QUESTION] An insurance company has 25 sources, new ones every year, and has to prove what it knew when. What fits for the middle layer?
>
> - [ ] One big table
> - [x] Data Vault, with stars on top for the users
> - [ ] Copies of the source tables
>
> New sources only add tables, and each value carries its origin and its time. For questions, there is still a simpler layer on top.

> [!QUESTION] In a wide table with one row per order line, there is also the shipping cost of the order. What happens with `sum(shipping)`?
>
> - [x] Orders with several lines are counted several times
> - [ ] The database reports an error
> - [ ] Nothing, the sum is right
>
> The shipping cost belongs to the order, and not to the line. Every column has to fit the level of the row.

> [!QUESTION] What is a good relationship between the star and wide tables?
>
> - [ ] Both are maintained separately
> - [ ] The star is calculated from the wide tables
> - [x] The wide tables are calculated from the star, and can be thrown away
>
> Then every rule exists once. The wide table is only a convenient view.

> [!QUESTION] What should be the first sentence for every table?
>
> - [ ] Who created it
> - [x] What exactly one row is
> - [ ] How many columns it has
>
> Almost all mistakes with sums and joins come from two people having imagined different things for one row.

**Next:** the tables are right, and still two reports show different turnover. [The Semantic Layer](/en/data-engineering/semantic-layer/).

**Read more:** the [Kimball Group](https://www.kimballgroup.com/) has put its articles about dimensional modelling online for free.
