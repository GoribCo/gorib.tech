---
title: "Data Modelling: Design Your First Tables"
description: "Turn one messy list into clear tables: find the things, connect them with keys, and let the database refuse data that makes no sense."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [data-modelling, sql, postgresql, database]
draft: true
---

You organise workshops and keep the sign-ups in one list:

| workshop | date | seats | person | email |
|---|---|---|---|---|
| Repair a bike | 2027-02-14 | 8 | Amina | amina@example.com |
| Bake bread | 2027-03-01 | 5 | Amina | amina@example.com |
| Repair a bike | 2027-02-14 | 8 | Rafael | rafael@example.com |

It works for a week. Then Amina gets a new email address, and you change it in one row and forget the other. Which one is right? Then Rafael cancels, and you delete his row. If he had been the only one for that workshop, the workshop would be gone too.

The list mixes different things in one row. **Data modelling** means deciding which tables you need, what each one contains, and how they are connected. A good model makes such mistakes impossible. You need [SQL Basics](/en/databases/sql-basics/) and [Joins and Grouping](/en/databases/sql-joins-and-grouping/).

## Step 1: find the things

Describe your project in a few sentences, and underline the nouns:

> A **person** signs up for a **workshop**. A workshop has a title, a start and a number of seats. A person has a name and an email address.

Persons and workshops are things that exist on their own. Each becomes a table. "Title" and "email" are not things but facts about them, and become columns.

The most important rule fits in one sentence: **store each fact in exactly one place.** Amina's email is a fact about Amina, so it belongs in her row in `people`, and nowhere else.

## Step 2: find the connections

Ask in both directions:

- Can one person sign up for several workshops? **Yes.**
- Can one workshop have several people? **Yes.**

| Kind | Example | How to store it |
|---|---|---|
| **One to many** | A customer has many orders, and each order has one customer | A foreign key in the table on the "many" side: `orders.customer_id` |
| **Many to many** | People and workshops | A third table with two foreign keys |
| **One to one** | A person and their settings | Often just more columns in the same table |

Ours is many to many. The third table is not just a trick. It has a name in real life: a **sign-up**. And it can have facts of its own, such as when it was made.

```mermaid title="Three tables instead of one"
erDiagram
  people ||--o{ signups : makes
  workshops ||--o{ signups : has
  people {
    integer id PK
    text name
    text email
  }
  workshops {
    integer id PK
    text title
    timestamptz starts_at
    integer seats
  }
  signups {
    integer person_id FK
    integer workshop_id FK
    timestamptz created_at
  }
```

Lines that end in a fork mean "many": one person makes many sign-ups.

## Step 3: write the tables

```sql title="workshops.sql"
CREATE TABLE people (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text NOT NULL,
  email text NOT NULL UNIQUE
);

CREATE TABLE workshops (
  id        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title     text NOT NULL,
  starts_at timestamptz NOT NULL,
  seats     integer NOT NULL CHECK (seats > 0)
);

CREATE TABLE signups (
  person_id   integer NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  workshop_id integer NOT NULL REFERENCES workshops (id),
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (person_id, workshop_id)
);

CREATE INDEX signups_workshop_id ON signups (workshop_id);
```

What the new parts do:

- **`UNIQUE`**: no two rows may have the same value.
- **`CHECK (seats > 0)`**: a rule that you write yourself.
- **`timestamptz`**: a moment in time that knows its time zone. Prefer it to `timestamp`, which does not.
- **`DEFAULT now()`**: the current time, if you give none.
- **`PRIMARY KEY (person_id, workshop_id)`**: here, two columns together identify a row. So the same person cannot sign up twice for the same workshop.
- **`ON DELETE CASCADE`**: when a person is deleted, their sign-ups go too.
- **`CREATE INDEX`**: helps to find the sign-ups of one workshop quickly. PostgreSQL makes an [index](/en/databases/database-indexing/) for a primary key, but not for a foreign key. The primary key starts with `person_id`, so it helps to search by person, but not by workshop.

## See the rules at work

Add some data:

```sql
INSERT INTO people (name, email) VALUES
  ('Amina', 'amina@example.com'), ('Rafael', 'rafael@example.com');
INSERT INTO workshops (title, starts_at, seats) VALUES
  ('Repair a bike', '2027-02-14T09:00Z', 8), ('Bake bread', '2027-03-01T17:00Z', 5);
INSERT INTO signups (person_id, workshop_id) VALUES (1, 1), (1, 2), (2, 1);
```

The old list is still there when you need it. You ask for it:

```text
SELECT w.title, p.name
FROM signups AS s
JOIN people AS p ON p.id = s.person_id
JOIN workshops AS w ON w.id = s.workshop_id
ORDER BY w.title, p.name;

     title     |  name
---------------+--------
 Bake bread    | Amina
 Repair a bike | Amina
 Repair a bike | Rafael
(3 rows)
```

Now try to break it:

```text
INSERT INTO signups (person_id, workshop_id) VALUES (1, 1);
ERROR:  duplicate key value violates unique constraint "signups_pkey"

INSERT INTO people (name, email) VALUES ('Amina B.', 'amina@example.com');
ERROR:  duplicate key value violates unique constraint "people_email_key"

INSERT INTO workshops (title, starts_at, seats) VALUES ('Nothing', '2027-01-01T10:00Z', 0);
ERROR:  new row for relation "workshops" violates check constraint "workshops_seats_check"

DELETE FROM workshops WHERE id = 1;
ERROR:  update or delete on table "workshops" violates foreign key constraint "signups_workshop_id_fkey" on table "signups"
```

The last one protects you from losing a workshop for which people have signed up.

Your program should [check its input](/en/backend/validating-input/) as well, because it can explain the problem in a friendly way. But the database is the last guard. It also stops a second program, a script written in a hurry, or two requests that arrive at exactly the same moment.

One rule is still missing: nothing stops a ninth person from joining a workshop with eight seats. A simple `CHECK` cannot see other rows. The program has to count, inside a transaction, and that is a subject for later.

## Which key?

Our tables use a number that the database counts up. Why not use the email address as the key? Because it can change, and then it would have to change in every table that points to it. A key should have **no meaning**, so that there is never a reason to change it.

A common alternative is a **UUID**, a long random value such as `0198f5c2-…`. It is useful when several systems create rows on their own, or when nobody should guess the next number from an address such as `/orders/1042`. It needs more space. For a first project, numbers are fine. In both cases, an id that is hard to guess does not replace a check of who may see the row.

## When storing something twice is right

"Each fact in one place" has an exception that is none. Think of an order in a shop. The product costs 4.00 today and 5.00 next month. What did the customer pay? If the order only points to the product, the old bill suddenly says 5.00.

So the order gets its own column with **the price at that time**. That is not the same fact twice. "The price now" and "the price that Amina paid" are two facts.

Some systems also copy data to make reading faster. It works, but you must then keep the copies equal. Do it only when you have measured a real problem.

## Common mistakes

- **Several values in one column**, such as `"bike, bread"`. You cannot search, count or protect them well. Make a row for each.
- **Numbered columns**, such as `person1`, `person2`, `person3`. The fourth person will come. This is a table that wants to be born.
- **Everything is `text`.** Then `'2027-02-30'` is accepted, and `'10'` sorts before `'9'`. Use real types.
- **No constraints, "because the program checks it".** Programs have bugs, and data lives longer than programs.
- **Planning for every possible future.** Model what you need now. Tables can be changed.
- **Storing what you can calculate**, such as an age. Store the date of birth.

## Summary

- Things become tables, and facts about them become columns.
- Store each fact in one place.
- One to many needs a foreign key. Many to many needs a third table.
- Use types and constraints, so that wrong data cannot get in.
- Use keys without a meaning.

## Check yourself

> [!QUESTION] A book can have several authors, and an author can write several books. How do you store that?
>
> - [ ] A column `authors` in `books` with all names, separated by commas
> - [x] A third table with `book_id` and `author_id`
> - [ ] A column `book_id` in `authors`
>
> It is many to many, so each pair gets its own row. With `book_id` in `authors`, an author could have only one book.

> [!QUESTION] Why does an order store the price of each product, although `products` has a price?
>
> - [x] Because the price that was paid must not change later
> - [ ] Because a `JOIN` cannot read prices
> - [ ] Because each table needs a column with numbers
>
> The current price and the price at the time of the order are two different facts. If the shop changes its prices, old bills have to stay as they were.

> [!QUESTION] Your program already checks that an email address is used only once. Is `UNIQUE` still useful?
>
> - [ ] No, it only makes the database slower
> - [ ] Only if you use several databases
> - [x] Yes, because two requests at the same moment can both pass the check
>
> Both requests look, find nothing, and then both insert. The database decides one after the other and refuses the second one. It also protects against other programs and mistakes.

> [!QUESTION] Which column is a sign that something should be a table of its own?
>
> - [ ] `starts_at`
> - [x] `phone2`
> - [ ] `price`
>
> A number in the name means "several of the same kind". A person with three phones would need `phone3`. In a table `phones`, everyone can have as many as they need.

**Next:** use these tables from a program: [Connect an API to PostgreSQL](/en/backend/connect-api-to-postgresql/).

**Read more:** the PostgreSQL documentation on [constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) and [data types](https://www.postgresql.org/docs/current/datatype.html).
