---
title: "Database Indexing: How It Works and When to Use It"
description: "Why a query gets slow as a table grows, how an index finds rows in a few steps, and how to check that your database really uses it."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [database, performance, sql]
draft: true
---

Your app finds a user by email in no time while the table has a thousand rows. A year later the table has a million rows, and the same [query](/glossary/#query) takes long enough for people to notice. Nothing in the code changed. The database simply has much more to read.

An **index** is usually the fix. This post explains what an index is, how it finds a row so quickly, how to check that your database uses it, and when an index is the wrong answer.

## The problem: reading every row

A table keeps its rows in no useful order for your question. To answer "which user has the email `rina@example.com`?", the database has only one way to be sure: read every row and compare. This is called a **full table scan**.

A full scan is fine for a small table. Its cost, though, grows with the table: ten times more rows, about ten times more work.

Think of a thick book with no index at the back. To find every page that mentions "Dhaka", you would have to turn every page. With an index you look up "Dhaka", read the page numbers, and go straight there.

## What an index is

A database index works like the index of that book. It is a separate structure that stores the values of one or more columns **in sorted order**, and next to each value a pointer to the row it came from.

Because the values are sorted, the database does not need to look at all of them. It can jump close to the value it needs, the way you open a dictionary near the right letter instead of starting at page one.

You create an index with one statement:

```sql
CREATE INDEX idx_users_email ON users (email);
```

`idx_users_email` is just a name for the index. From then on, the database keeps it up to date by itself every time a row is added, changed or deleted.

## How it finds a row in a few steps

Most databases store a normal index as a **B-tree** (a "balanced tree"). PostgreSQL creates B-tree indexes by default, and MySQL stores most of its indexes in B-trees.

A B-tree is a tree of small blocks called **pages**. Each page holds many sorted keys:

- The **root** page at the top tells you which page below holds the range you want.
- The pages in the middle narrow the range further.
- The **leaf** pages at the bottom hold the actual values, with the pointer to each row.

```mermaid title="Finding rina@example.com in a B-tree"
flowchart TD
  R["Root page<br/>a–h | i–p | q–z"] --> O["Pages for a–h and i–p<br/>(not read)"]
  R --> Q["Middle page for q–z<br/>q–t | u–z"]
  Q --> L["Leaf page<br/>rina@example.com<br/>→ row 1000001"]
  L --> T[("users table<br/>row 1000001")]
```

To find `rina@example.com`, the database reads the root, follows one branch to a middle page, then to a leaf page, then fetches the row. That is a handful of page reads, not a million row comparisons.

The tree also stays shallow as it grows. If each page holds a few hundred keys, three levels already cover about 300 × 300 × 300 = 27 million values. A table can grow a thousand times bigger while a lookup needs only one or two more steps. (The exact numbers depend on the database, the page size and the size of the keys.)

## See it yourself

You can try this on your own computer with Python, which comes with SQLite, a small database that lives in a single file or in memory. Nothing else needs to be installed.

This script creates a table of one million users, searches for one email, then adds an index and searches again:

```python title="index_demo.py"
import random
import sqlite3
import string
import time

random.seed(1)
db = sqlite3.connect(":memory:")
db.execute("""
    CREATE TABLE users (
        id INTEGER PRIMARY KEY,
        email TEXT,
        country TEXT,
        signed_up TEXT
    )
""")

def random_email():
    name = "".join(random.choices(string.ascii_lowercase, k=10))
    return f"{name}@example.com"

countries = ["BD", "IN", "BR", "MX", "NG", "US"]
rows = [
    (random_email(), random.choice(countries), f"2026-{random.randint(1, 12):02}-{random.randint(1, 28):02}")
    for _ in range(1_000_000)
]
db.executemany("INSERT INTO users (email, country, signed_up) VALUES (?, ?, ?)", rows)
db.execute("INSERT INTO users (email, country, signed_up) VALUES ('rina@example.com', 'BD', '2026-03-14')")

query = "SELECT id, country FROM users WHERE email = 'rina@example.com'"

def plan(sql):
    return [row[3] for row in db.execute("EXPLAIN QUERY PLAN " + sql)]

def timed(sql, runs=20):
    start = time.perf_counter()
    for _ in range(runs):
        result = db.execute(sql).fetchall()
    return result, (time.perf_counter() - start) / runs * 1000

print("Plan:", plan(query))
result, ms = timed(query)
print(f"Result: {result}, {ms:.2f} ms")

db.execute("CREATE INDEX idx_users_email ON users (email)")

print("Plan:", plan(query))
result, ms = timed(query)
print(f"Result: {result}, {ms:.3f} ms")
```

Run it with `python3 index_demo.py`. On the laptop used for this post, it printed:

```text
Plan: ['SCAN users']
Result: [(1000001, 'BD')], 49.81 ms
Plan: ['SEARCH users USING INDEX idx_users_email (email=?)']
Result: [(1000001, 'BD')], 0.002 ms
```

Your times will be different, but the pattern will be the same. Two lines matter more than the times:

- `SCAN users` means SQLite read the whole table.
- `SEARCH users USING INDEX idx_users_email` means it used the index to visit only the rows it needed.

`EXPLAIN QUERY PLAN` asks the database **how** it plans to run a query, without running it. PostgreSQL and MySQL have the same idea under the name `EXPLAIN`. Checking the plan is the only reliable way to know whether an index is used. Guessing is not.

## Indexes on several columns

An index can cover more than one column. Suppose you often ask for users from one country who signed up after a date:

```sql
CREATE INDEX idx_users_country_date ON users (country, signed_up);
```

This index is sorted by `country` first, and by `signed_up` within each country, like a phone book sorted by family name and then by first name. The order of the columns matters. Here is what SQLite planned for three queries on the table above:

```text
WHERE country = 'BD' AND signed_up >= '2026-12-01'
  → SEARCH users USING COVERING INDEX idx_users_country_date (country=? AND signed_up>?)

WHERE country = 'BD'
  → SEARCH users USING COVERING INDEX idx_users_country_date (country=?)

WHERE signed_up >= '2026-12-01'
  → SCAN users
```

The first two queries filter on `country`, the first column, so the index helps. The third filters only on `signed_up`. In a phone book sorted by family name, all the people called "Rina" are spread over every page, and the index does not help much. SQLite went back to reading the whole table.

The rule of thumb: put the columns you filter on with `=` first, and the column you search in a range (`>=`, `BETWEEN`) after them. Some databases can still use an index without its first column, but it works best when the query filters on its leading columns.

(`COVERING INDEX` means the index alone held everything the query asked for, so SQLite did not even need to read the table.)

## The cost of an index

An index is not free:

- **Writes get slower.** Every `INSERT`, `UPDATE` and `DELETE` has to update each index on the table as well as the table itself. In a quick test on the same laptop, inserting 200,000 rows took 0.12 seconds with no extra indexes and 0.50 seconds with three.
- **It takes space.** An index is a copy of the indexed columns, kept on disk and partly in memory.

So add indexes for the queries you actually run, and remove the ones nothing uses. The PostgreSQL documentation gives the same advice: indexes that are seldom or never used should be removed.

## When an index does not help

- **Small tables.** Reading a few hundred rows is already fast, and the database may ignore the index anyway.
- **Columns where one value matches a large part of the table.** In the example, `country` has only six values, so each country matches about a sixth of all rows. To return so many rows, the database may decide that reading the table is cheaper than jumping between the index and the table.
- **Tables written far more often than they are read,** such as raw logs. Every index slows down every write.
- **Queries that change the column before comparing it.** See the first mistake below.

## Common mistakes

**Wrapping the column in a function.** The index holds the original values of `email`, not their lower-case form, so this query cannot search it:

```text
WHERE LOWER(email) = 'rina@example.com'
  → SCAN users USING COVERING INDEX idx_users_email
```

The plan says `SCAN`: SQLite read every entry. "Using covering index" only means it read the smaller index instead of the table. It is still a full scan. The fix is to index the same expression the query uses. SQLite, PostgreSQL and MySQL all support this:

```sql
CREATE INDEX idx_users_email_lower ON users (LOWER(email));
```

```text
WHERE LOWER(email) = 'rina@example.com'
  → SEARCH users USING INDEX idx_users_email_lower (<expr>=?)
```

In MySQL, the expression needs its own parentheses: `CREATE INDEX idx_users_email_lower ON users ((LOWER(email)));`.

**Searching for text in the middle or at the end.** A normal index is sorted from the first letter, like a dictionary. It cannot help with `LIKE '%@example.com'`, because the beginning of the text is unknown:

```text
WHERE email LIKE '%@example.com'
  → SCAN users USING COVERING INDEX idx_users_email
```

For searching words inside text, databases have separate full-text search features.

**Indexing every column "just in case".** Each index slows down writes and uses space, and most of them will never be used. Start from slow queries, not from columns.

**Not checking the plan.** An index you created is not necessarily an index the database uses. Run `EXPLAIN` (or `EXPLAIN QUERY PLAN` in SQLite) on the query, and look for a search, not a scan.

## Summary

- Without an index, the database reads every row to answer a query. The work grows with the table.
- An index keeps the values of one or more columns sorted, usually in a B-tree, so a lookup takes a few steps even in millions of rows.
- In an index on several columns, the order matters: it works best when the query filters on the first columns.
- Indexes make writes slower and use space. Add them for real queries, and check with `EXPLAIN` that they are used.

## Check yourself

> [!QUESTION] A table has no index on `email`. What does the database do to find one email?
>
> - [ ] It looks in the primary key, which contains every column
> - [ ] It sorts the table by email, then searches
> - [x] It reads every row and compares
>
> Without an index, the rows are in no useful order for this question. This is a full table scan, and its cost grows with the table.

> [!QUESTION] You have an index on `(country, signed_up)`. Which filter does it help least?
>
> - [ ] Only `country`
> - [x] Only `signed_up`
> - [ ] `country` and `signed_up` together
>
> The index is sorted by `country` first, so the dates you want are spread over the whole index.

> [!QUESTION] Why should you not add an index to every column?
>
> - [x] Every write has to update each index, so writes get slower
> - [ ] A table can have only one index
> - [ ] Queries give wrong results when there are too many indexes
>
> Each index is extra data that must stay up to date, and it takes space too. Many of those indexes would never be used.

> [!QUESTION] How can you be sure that a query uses your index?
>
> - [ ] Create the index and trust that the database uses it
> - [x] Look at the query's plan with `EXPLAIN`
> - [ ] Read the table from the beginning and count the rows
>
> In SQLite the command is `EXPLAIN QUERY PLAN`. Look for a search, not a scan.

**Next:** an index makes the database find data faster. Often the faster answer is not to ask the database at all. That is [caching](/en/system-design/caching/).

**Read more:** SQLite on [EXPLAIN QUERY PLAN](https://www.sqlite.org/eqp.html), [the query planner](https://www.sqlite.org/queryplanner.html) and [indexes on expressions](https://www.sqlite.org/expridx.html). PostgreSQL on [index types](https://www.postgresql.org/docs/current/indexes-types.html), [multicolumn indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html) and [using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html). MySQL on [how MySQL uses indexes](https://dev.mysql.com/doc/refman/8.4/en/mysql-indexes.html) and [multiple-column indexes](https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html).
