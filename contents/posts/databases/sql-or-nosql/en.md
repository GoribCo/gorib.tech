---
title: "SQL or NoSQL: How to Choose"
description: "Four families of databases that are not relational, what each is good at, and a few questions that lead you to a choice you will not regret."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [database, nosql, sql, system-design]
draft: true
---

You start a new project and search for "best database". One article says that SQL is old and does not grow. The next one says that NoSQL was a fashion. Both sound sure, and you still do not know what to install.

The question "SQL or NoSQL?" is a little unfair, because **NoSQL** is not one thing. It is a name for everything that is not a classical relational database. This post shows the families, what each is good at, and how to choose.

It helps to know [SQL Basics](/en/databases/sql-basics/) and [Data Modelling](/en/databases/data-modelling/).

## Relational databases (SQL)

PostgreSQL, MySQL, MariaDB, SQLite, SQL Server and Oracle keep data in **tables** with fixed columns, connected by keys. Their strengths:

- **Any question.** You can ask things that you did not think of when you made the tables.
- **Rules.** Types, unique values and foreign keys keep wrong data out.
- **Transactions.** Several changes succeed or fail together. If money leaves one account, it arrives in the other.

Their price: you have to think about the structure before, and [change it with care](/en/databases/database-migrations/) later. And if one machine is no longer enough for all the **writing**, spreading the data over several machines is hard work.

## Four families of NoSQL

| Family | How it stores data | Examples | Good for |
|---|---|---|---|
| **Key-value** | A name and a value, nothing else | Redis, Valkey, DynamoDB | Caches, sessions, counters |
| **Document** | Whole objects, similar to JSON | MongoDB, Firestore | Things that are read as a whole and look different from each other |
| **Wide-column** | Rows spread over many machines, sorted within a group | Cassandra, ScyllaDB | Enormous numbers of writes, such as measurements |
| **Graph** | Points and the connections between them | Neo4j | "Friends of friends", routes, finding fraud |

(DynamoDB fits into more than one family.) There are also databases made for one task, such as text search or data over time.

What most of them have in common: they gain something, often speed or size, by **giving something up**. Often it is the ability to ask any question.

```mermaid title="The same order, stored in two ways"
flowchart LR
  subgraph R["Relational"]
    O["orders"] --> I["order_items"]
    I --> P["products"]
    O --> C["customers"]
  end
  subgraph D["Document"]
    X["One document:<br/>customer name, address,<br/>all items with prices"]
  end
```

In the document, everything about the order is in one place. You read it with one step, and no `JOIN`. But "How many lamps did we sell in May?" means looking into every document, unless you prepared for this question.

## Think about the questions first

This is the most important difference:

- **Relational:** first you model the **things**. The questions can come later.
- **Many NoSQL databases:** first you collect the **questions**, and then you store the data in the form in which it will be asked for, sometimes several times.

So NoSQL is not "without a plan". It needs more of a plan about how the data will be read. If you do not know your questions yet, as in most new projects, this is hard.

## You may not have to choose

The two worlds have moved towards each other. PostgreSQL can store JSON in a column of the type `jsonb`, and search in it:

```text
CREATE TABLE products (
  id      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name    text NOT NULL,
  price   numeric(8, 2) NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'
);

INSERT INTO products (name, price, details) VALUES
  ('Lamp',  18.00, '{"color": "red", "watts": 9}'),
  ('Shirt', 12.00, '{"color": "blue", "size": "M"}'),
  ('Mug',    6.00, '{"color": "red"}');

SELECT name, price FROM products WHERE details @> '{"color": "red"}';
 name | price
------+-------
 Lamp | 18.00
 Mug  |  6.00
(2 rows)
```

(`@>` means "contains".) What all products have are normal columns, with rules. What is different for each kind goes into `details`. For many projects, that is all the flexibility they need.

On the other side, MongoDB has transactions and can check the structure of documents. So "SQL is strict, NoSQL is loose" is only half true today.

## Questions that lead to a choice

1. **Are the data connected with each other?** Customers, orders, products: relational.
2. **Must several changes happen together?** Money, stock, bookings: relational, or a database whose transactions you have checked.
3. **Do you know all questions already?** If not: relational.
4. **Is it only "give me the value for this key", very often and very quickly?** Key-value, usually **beside** the main database.
5. **Do you write more than one large machine can handle?** Measure it. If yes, look at wide-column databases, or at relational ones that are spread over several machines.
6. **What does your team know?** A database that somebody understands at three in the morning is worth a lot.

> [!TIP]
> If nothing speaks clearly against it, start with a relational database such as PostgreSQL. It is free, it can do many things well enough, and you can add a special database later, when a real problem asks for it.

"Does it grow?" is rarely the right first question. A relational database on one good machine, with [indexes](/en/databases/database-indexing/), a [cache](/en/system-design/caching/) and [copies for reading](/en/databases/replication/), carries far more than most projects will ever need.

## Several databases in one system

Large systems often use more than one: orders in PostgreSQL, sessions in Redis or Valkey, and text search in a search engine. Each does what it is good at.

But each one must be run, updated and backed up, and somebody has to know it. The same data in two places can also disagree. So decide for each fact **which database is right** when they differ. The others are only copies.

## A word about "eventually"

Some databases that are spread over many machines promise only that all copies will be the same **after a while**. This is called *eventual consistency*. For the number of likes, nobody minds. For the last seat in a cinema, two people would be sitting on one chair. Many such databases let you choose for each request. Read what the default is.

## Common mistakes

- **Choosing NoSQL to avoid thinking about the structure.** The structure is then hidden in your code, and old documents look different from new ones.
- **Choosing by the size of a famous company.** You have your data, not theirs.
- **Tables in a document database.** If every question needs three documents, you are rebuilding `JOIN` by hand.
- **Everything in one `jsonb` column.** Then you lose types, rules and good statistics. What every row has should be a column.
- **A cache as the main database.** Check what is lost if it restarts.

## Summary

- NoSQL is a name for several very different families.
- Relational databases can answer questions that you did not plan. Many others need the questions first.
- Each kind gains something and gives something up.
- When in doubt, start relational, and add a special database when a real problem needs it.

## Check yourself

> [!QUESTION] You build a shop with customers, products and orders. You do not know yet which reports the owner will want. What fits best?
>
> - [x] A relational database
> - [ ] A key-value store
> - [ ] A wide-column database
>
> The data are connected, orders need transactions, and unknown questions will come. Exactly these are the strengths of a relational database.

> [!QUESTION] What do you usually need to know before you design the data for a document or wide-column database?
>
> - [ ] The programming language of the app
> - [ ] The names of all customers
> - [x] How the data will be read
>
> You store the data in the form in which it is asked for. A question that you did not prepare for can be slow or impossible.

> [!QUESTION] Products have a name and a price, and besides that very different properties. What is a good solution in PostgreSQL?
>
> - [ ] A table with 200 columns, most of them empty
> - [x] Columns for name and price, and a `jsonb` column for the rest
> - [ ] One table for each product
>
> The common facts get types and rules, and the special ones stay flexible. You can still search in the JSON.

> [!QUESTION] For which of these is "all copies are the same after a while" a problem?
>
> - [x] Selling the last ticket for a concert
> - [ ] Showing the number of likes
> - [ ] Suggesting articles to read
>
> If two copies both say "one ticket left", two people can buy it. If the number of likes is a second old, nobody notices.

**Next:** whichever you choose, one copy of your data is not enough: [Replication](/en/databases/replication/).

**Read more:** the PostgreSQL documentation on [JSON types](https://www.postgresql.org/docs/current/datatype-json.html), MongoDB on [data modelling](https://www.mongodb.com/docs/manual/data-modeling/), and the [data types of Redis](https://redis.io/docs/latest/develop/data-types/).
