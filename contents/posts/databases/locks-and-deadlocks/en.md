---
title: "Locks and Deadlocks in a Database"
description: "Two transactions wait for each other, for ever. Make a deadlock yourself, read the message, and learn the simple rule that prevents most of them."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [databases, postgresql, concurrency, transactions]
draft: true
---

Tom transfers money from A to B. At the same moment, Amina transfers from B to A. Tom holds A and waits for B. Amina holds B and waits for A. Neither will ever let go.

This is a **deadlock**. Your database notices it after a second and throws one of them out. In the log, there is a long message that hardly anybody can read. After this post, you can, and will also know why it happened.

You need [Transactions and Isolation Levels](/en/databases/transactions-and-isolation/).

## What a lock is

If you change a row, PostgreSQL locks it until the end of your **transaction**. Others can still **read** it, and see the old state. But whoever also wants to change it must wait.

| | Somebody reads | Somebody changes |
|---|---|---|
| **I read** | Both go on | Both go on |
| **I change the same row** | Both go on | The second waits |

This is important: normal reading blocks nobody, and is blocked by nobody. Locks are only about those who write.

Sometimes you want to lock **before** you change, because you have to calculate first:

```sql
BEGIN;
SELECT balance FROM account WHERE id = 'amina' FOR UPDATE;
-- think, calculate
UPDATE account SET balance = 70 WHERE id = 'amina';
COMMIT;
```

`FOR UPDATE` says: "I will change this row, please wait." This is called **pessimistic** locking. The other way, with a version number, is called **optimistic**: change it and see whether somebody was faster.

| | Pessimistic | Optimistic |
|---|---|---|
| How | `FOR UPDATE` | `… AND version = 3` |
| Good for | Often a conflict, short work | Rarely a conflict, or a person thinks in between |
| In case of a conflict | The second waits | The second must begin again |

## Make a deadlock

Two windows with `psql`, line by line, alternating:

| Window A | Window B |
|---|---|
| `BEGIN;` | `BEGIN;` |
| `UPDATE account … WHERE id = 'amina';` | |
| | `UPDATE account … WHERE id = 'shared';` |
| `UPDATE account … WHERE id = 'shared';` (waits) | |
| | `UPDATE account … WHERE id = 'amina';` (deadlock) |

```mermaid title="Each has what the other needs"
flowchart LR
  A["Transaction A"] -->|holds| R1["Row amina"]
  B["Transaction B"] -->|holds| R2["Row shared"]
  A -->|waits for| R2
  B -->|waits for| R1
```

After one second (`deadlock_timeout`), PostgreSQL looks for circles and finds one:

```text
ERROR: 40P01 deadlock detected
Process 75 waits for ShareLock on transaction 679; blocked by process 76.
Process 76 waits for ShareLock on transaction 678; blocked by process 75.
```

Read it like a sentence: 75 waits for 76, and 76 waits for 75. One of them was thrown out, and the other can go on. In the log of the **server**, there are also the two commands. That is where you should look.

## The rule that helps most

**Everybody locks in the same order.** If both first take `amina` and then `shared`, the second already waits at the first row, and there is no circle.

```js
async function transfer(db, from, to, amount) {
  // Lock both, always sorted by id
  await db.query(
    'SELECT id FROM account WHERE id = ANY($1) ORDER BY id FOR UPDATE', [[from, to]])
  await db.query('UPDATE account SET balance = balance - $2 WHERE id = $1', [from, amount])
  await db.query('UPDATE account SET balance = balance + $2 WHERE id = $1', [to, amount])
}
```

The same applies when you change many rows in a loop: sort them first. Two imports with the same products in a different order are a classic.

In addition:

- **Short transactions.** What is locked for a tenth of the time gets into the way a tenth as often.
- **Repeat.** A deadlock can never be excluded completely. `40P01` is a reason to try the **whole** transaction again, as with `40001`.
- **An index on foreign keys.** If you delete a customer, the database has to look whether there are still orders. Without an index, it goes through the whole table and holds locks for longer.

## Waiting without a deadlock

Much more frequent than deadlocks is simple **waiting**. Somebody has begun a transaction and gone to lunch. All others who want the same row are waiting, without any message.

**Do not wait for ever:**

```sql
SET lock_timeout = '500ms';
UPDATE account SET balance = 0 WHERE id = 'amina';
-- ERROR: 55P03 canceling statement due to lock timeout
```

**Do not wait at all:** `FOR UPDATE NOWAIT` gives an error at once. "Somebody is already working on this."

**Take something else:** `FOR UPDATE SKIP LOCKED` leaves out locked rows. This is how several workers share a [queue](/en/backend/background-jobs-and-queues/) without getting in each other's way.

**Who is blocking whom?**

```sql
SELECT pid, pg_blocking_pids(pid) AS blocked_by, state,
       now() - xact_start AS since, left(query, 60) AS query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0
   OR state = 'idle in transaction';
```

Save this query. At three in the morning, you will not want to put it together. With `SELECT pg_terminate_backend(75);` you end the one that blocks. First look at what it is.

## Locks on whole tables

Changes to the structure lock more than one row. `ALTER TABLE` and a normal `CREATE INDEX` can stop a whole table. And there is a trap: if an `ALTER TABLE` has to **wait** for a long report, everybody who comes after it waits too, even simple readers. More about this, with measured times, in [Zero-Downtime Deployments](/en/cloud-devops/zero-downtime-deployments/).

## If it is not about a row

"Only one server may create the monthly report." There is no row that you could lock. For this, PostgreSQL has locks with a freely chosen number:

```sql
SELECT pg_try_advisory_lock(4711);   -- true: you have it. false: somebody else does
```

If the connection breaks, it is released. That makes it safer than a row `running = true`, which remains for ever after a crash. Be careful with a [pool in transaction mode](/en/databases/connection-pools/). There, use `pg_try_advisory_xact_lock`.

## The hot row

A counter for the whole site: `UPDATE stats SET views = views + 1 WHERE id = 1`. **Every** request changes the same row, and so all of them stand in one queue. There is no deadlock, but at some point, nothing goes faster any more.

Solutions: write each event as a row of its own and add them up now and then, spread them over ten rows and add those, or count in Redis. And ask whether the number has to be exact this second.

## Common mistakes

- **Locking in the order in which the user entered something.**
- **Waiting for a foreign service** while holding a lock.
- **Hiding the deadlock** by only repeating. If it comes often, look for the reason.
- **Locking the whole table**, to be on the safe side.
- **No `lock_timeout`** with changes to the structure.

## Summary

- Whoever changes a row locks it until the end of the transaction. Readers are not disturbed.
- A deadlock is a circle of waiting. The database ends one of them.
- Lock in the same order everywhere, and keep it short.
- Set limits for waiting, and know the query that shows who blocks.
- One row that everybody changes is a bottleneck.

## Check yourself

> [!QUESTION] What prevents most deadlocks?
>
> - [ ] A larger database server
> - [x] Always locking in the same order
> - [ ] More connections in the pool
>
> Then nobody can hold something that the other needs first. The second already waits at the first row, and no circle comes into being.

> [!QUESTION] Somebody changes a row and has not finished yet. You read it with a normal `SELECT`. What happens?
>
> - [ ] You wait
> - [ ] You get an error
> - [x] You see the old, finished state
>
> In PostgreSQL, readers and writers do not block each other. Only a second writer, or `FOR UPDATE`, would wait.

> [!QUESTION] Three workers are to share the open jobs without waiting for each other. What do you use?
>
> - [x] `FOR UPDATE SKIP LOCKED`
> - [ ] `lock_timeout = '1h'`
> - [ ] One lock on the whole table
>
> Each one takes the next free row and leaves out what the others are already working on.

> [!QUESTION] Your code gets the error `40P01`. What is the right reaction?
>
> - [ ] Report it to the user as a mistake of theirs
> - [x] Repeat the whole transaction, and look for the cause if it happens often
> - [ ] Repeat only the last command
>
> The transaction was undone completely, so it has to begin again. If it is frequent, two places in the code lock in a different order.

**Next:** which database for which task? [SQL or NoSQL](/en/databases/sql-or-nosql/). After that, messages leave the database: [Message Brokers](/en/backend/message-brokers/).

**Read more:** the PostgreSQL documentation on [locks](https://www.postgresql.org/docs/current/explicit-locking.html).
