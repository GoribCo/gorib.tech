---
title: "Transactions and Isolation Levels"
description: "Two people withdraw money at the same moment, and 30 euros appear from nowhere. See three such accidents in PostgreSQL, and learn which level prevents which."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [databases, postgresql, transactions, concurrency]
draft: true
---

An account has 100 euros. Two programs withdraw at the same moment: one 30, the other 50. There should be 20 left. There are **50**.

No error, no crash, nothing in the log. On your computer it never happens, because you are alone there. This post shows three such accidents and how the database prevents them, if you ask it to.

You need [SQL Basics](/en/databases/sql-basics/) and [an API with PostgreSQL](/en/backend/connect-api-to-postgresql/). To try it, open **two** windows with `psql`.

## All or nothing

A **transaction** puts several commands together:

```sql
BEGIN;
UPDATE account SET balance = balance - 30 WHERE id = 'amina';
UPDATE account SET balance = balance + 30 WHERE id = 'shared';
COMMIT;
```

If the power fails after the second line, neither of them has happened. This is half of the work, and most people know it. The other half is the question: **what do two transactions see of each other while both are running?**

## Accident 1: the lost change

Both programs read, calculate, and write:

| | Program A | Program B |
|---|---|---|
| 1 | reads 100 | |
| 2 | | reads 100 |
| 3 | writes 100 − 30 = 70 | |
| 4 | | writes 100 − 50 = **50** |

B has overwritten the change of A. This is called a **lost update**. `BEGIN` and `COMMIT` around it do **not** help at the normal level.

Three ways out:

**Let the database calculate.** The simplest one, if it is possible:

```sql
UPDATE account SET balance = balance - 30
WHERE id = 'amina' AND balance >= 30;
```

The second program waits for a moment, and then sees the new value. If no row was changed, there was not enough money.

**Lock when reading.** If the calculation needs your code:

```sql
SELECT balance FROM account WHERE id = 'amina' FOR UPDATE;
```

Whoever comes second waits already here. More about it in [Locks and Deadlocks](/en/databases/locks-and-deadlocks/).

**A version number.** Change only if nobody was faster: `… WHERE id = $1 AND version = $2`. This is good when a person thinks for ten minutes in between.

## Accident 2: two truths in one transaction

You make a report: first the single amounts, and then the sum. In between, somebody books something:

```sql
BEGIN;
SELECT balance FROM account WHERE id = 'amina';   -- 100
-- another program withdraws 50 and finishes
SELECT balance FROM account WHERE id = 'amina';   -- 50
COMMIT;
```

The same question, in the same transaction, two answers. At the normal level of PostgreSQL, **Read Committed**, each **command** sees the newest finished state.

With **Repeatable Read**, the transaction sees a photo from its beginning:

```sql
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT balance …   -- 100
-- another program withdraws 50
SELECT balance …   -- still 100
```

Your report is consistent. And if you now try to **change** the same row, which somebody else has changed since the photo, PostgreSQL refuses:

```text
ERROR: 40001 could not serialize access due to concurrent update
```

So this level also prevents accident 1, but with an error instead of waiting.

## Accident 3: everybody is right, and it is still wrong

In a hospital, at least one doctor must be on call. Amina and Tom both are. Both want to go home at the same moment. Each program checks: "Is there still somebody else? Yes, two." And each writes only its **own** row:

```sql
-- Amina                                       -- Tom
SELECT count(*) FROM doctor WHERE on_call;     SELECT count(*) FROM doctor WHERE on_call;
-- 2                                           -- 2
UPDATE doctor SET on_call = false              UPDATE doctor SET on_call = false
  WHERE name = 'Amina';                          WHERE name = 'Tom';
COMMIT;                                        COMMIT;
```

The result with Repeatable Read:

```text
on call: 0
```

No row was changed by both. Therefore Repeatable Read sees no conflict. This is called **write skew**. The same thing happens with "one room, two bookings" and "at most three devices for each account".

The highest level, **Serializable**, recognises it:

```text
Amina: COMMIT
Tom:   40001 could not serialize access due to read/write dependencies among transactions
on call: 1
```

Serializable promises: the result is as if all transactions had run **one after the other**. If that is not possible, one is stopped.

## The levels

| Level | Lost update | Two truths | Write skew | Price |
|---|---|---|---|---|
| **Read Committed** (normal) | Possible | Possible | Possible | Hardly any |
| **Repeatable Read** | Error 40001 | No | Possible | You must repeat |
| **Serializable** | Error 40001 | No | Error 40001 | You must repeat more often |

> [!NOTE]
> This is how PostgreSQL does it. The names come from the SQL standard, but each database understands them a little differently. In MySQL, Repeatable Read is the normal level, and it behaves differently when changing something. Read the [page](https://www.postgresql.org/docs/current/transaction-iso.html) for your database.

## With a high level, you must repeat

Error `40001` is not a breakdown. It means: "Bad timing, please again." So your code needs a loop:

```js title="transaction.mjs"
export async function transaction(pool, work, { level = 'SERIALIZABLE', attempts = 5 } = {}) {
  for (let n = 1; ; n++) {
    const db = await pool.connect()
    try {
      await db.query(`BEGIN ISOLATION LEVEL ${level}`)
      const result = await work(db)
      await db.query('COMMIT')
      return result
    } catch (error) {
      await db.query('ROLLBACK')
      const again = ['40001', '40P01'].includes(error.code)
      if (!again || n === attempts) throw error
      await new Promise(done => setTimeout(done, Math.random() * 20 * 2 ** n))
    } finally {
      db.release()
    }
  }
}
```

The **whole** function `work` runs again, including the reading. So it must not contain anything that cannot be repeated: no email, no payment. That comes after the `COMMIT`, or into an [outbox](/en/backend/outbox-pattern/).

(`level` goes directly into the SQL here. That is only allowed because it comes from your own code and never from a user.)

## Often there is something simpler

Before you raise the level, ask whether a **rule in the database** is enough. It always applies, at every level, and nobody can forget it:

- One vote per person: `UNIQUE (poll_id, person_id)`
- No negative balance: `CHECK (balance >= 0)`
- No room booked twice at the same time: an exclusion constraint, or `WITHOUT OVERLAPS` in newer versions of PostgreSQL

A good order to try: a rule in the database, then calculating in one command, then `FOR UPDATE`, and then Serializable for the places where a rule concerns several rows.

## Keep them short

While a transaction is open, it holds its locks, and the database cannot clean up old rows. So:

- No request to another service inside it.
- Do not wait for a person.
- Fetch everything that you need beforehand, then open, change, and close.

And set a limit in case somebody forgets it: `SET idle_in_transaction_session_timeout = '30s'`.

## Common mistakes

- **"We use transactions, so we are safe."** At the normal level, only against half-finished work.
- **Read, calculate in the code, write back.**
- **Serializable without a loop for repeating.**
- **An HTTP request in the middle of a transaction.**
- **Testing alone.** Write a test that starts both at the same moment.

## Summary

- A transaction makes several commands one: all or nothing.
- What parallel transactions see is decided by the isolation level.
- Lost update: calculate in the database, or lock.
- Rules about several rows need Serializable or a constraint.
- With the higher levels, your code must be able to repeat.

## Check yourself

> [!QUESTION] You read the balance, calculate in your code and write the result, all within `BEGIN` and `COMMIT` at the normal level. Is that safe with two users at the same time?
>
> - [ ] Yes, that is what transactions are for
> - [x] No, the second one can overwrite the change of the first
> - [ ] Only if both have the same amount
>
> At Read Committed, both may read the same old value. Calculate directly in the `UPDATE`, or read with `FOR UPDATE`.

> [!QUESTION] You get the error `40001`. What do you do?
>
> - [ ] Show it to the user
> - [ ] Repeat only the last command
> - [x] Repeat the whole transaction
>
> Everything that was read may be out of date. So begin from the start. The error is part of normal operation at the higher levels.

> [!QUESTION] Why does Repeatable Read not prevent the case of the two doctors?
>
> - [x] Each changes a different row, so there is no direct conflict
> - [ ] It works only with numbers
> - [ ] The level applies only to reading reports
>
> The mistake lies in what both have **read**. Only Serializable also watches that.

> [!QUESTION] Each person may vote only once. What is the simplest safe solution?
>
> - [ ] Check beforehand with `SELECT`
> - [x] `UNIQUE (poll_id, person_id)`
> - [ ] Serializable for all transactions
>
> The database checks it itself, at every level and for every program. The check beforehand has a gap in which two can both hear "no".

**Next:** the data are right now. Are they also fast? [Read a Query Plan](/en/databases/read-a-query-plan/).

**Read more:** the PostgreSQL documentation on [isolation](https://www.postgresql.org/docs/current/transaction-iso.html).
