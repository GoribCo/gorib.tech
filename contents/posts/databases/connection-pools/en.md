---
title: "Connection Pools: Share Database Connections"
description: "Opening a connection costs far more than a small query. Measure it, find a good size for the pool, and recognise the leak that brings everything to a standstill."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [databases, postgresql, performance, nodejs]
draft: true
---

Your app is fast, the queries are fast, and yet requests pile up on a busy evening. In the log: `timeout exceeded when trying to connect`. The database is bored at 10 % load.

The bottleneck is in between: the **connections**. There are only a few of them, and everybody has to share. This post shows how that works, how many you need, and what goes wrong.

You need [Connect an API to PostgreSQL](/en/backend/connect-api-to-postgresql/).

## Why not simply open a new one?

A connection needs several steps: network, greeting, password, and in PostgreSQL a separate process on the server. Then your query comes. Measured with 200 tiny queries (`SELECT 1`), one after the other, on the same computer:

| | Time |
|---|---|
| A new connection each time | 1,969 ms |
| From a pool | 103 ms |

About ten milliseconds only for opening, although the database is on the same computer. Over a network with encryption, it is more.

A **pool** opens some connections and keeps them. Whoever needs one borrows it, and gives it back:

```mermaid title="Borrow and give back"
flowchart LR
  A["Request 1"] --> P
  B["Request 2"] --> P
  C["Request 3"] -->|waits| P
  P["Pool<br/>2 connections"] --> D[("Database")]
```

## How large?

"As many as possible" is wrong. Here are 200 queries at the same moment, each needing 10 ms in the database:

| Size of the pool | Time for all |
|---|---|
| 1 | 2,606 ms |
| 5 | 487 ms |
| 10 | 376 ms |
| 50 | 406 ms |

From 1 to 5, it helps a lot. From 10 to 50 it does not help any more, and the 40 additional connections even cost something. And these queries only slept. With real work, it gets worse earlier: a computer with 4 cores can calculate 4 things at once. The other 46 take the processor and memory from each other.

A good beginning is **5 to 10 per instance** of your app. Then measure.

And calculate everything together:

```text
4 instances × 10 connections            = 40
2 workers for background jobs × 5       = 10
Migrations, administration, monitoring  = 10
                                         ----
                                          60
```

PostgreSQL allows 100 by default. During a [deployment](/en/cloud-devops/zero-downtime-deployments/), the old and the new instances run at the same time for a moment. So plan for double the number: 40 becomes 80.

## The settings

```js title="db.mjs"
import pg from 'pg'

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  connectionTimeoutMillis: 2_000,   // wait at most this long for a free one
  idleTimeoutMillis: 30_000,        // close unused ones
  statement_timeout: 5_000,         // no query longer than this
  idle_in_transaction_session_timeout: 10_000,
})

pool.on('error', error => console.error('idle connection lost', error.message))
```

- **`connectionTimeoutMillis`** is the most important one. Without it, a request waits **for ever**. A quick error is better than a page that hangs.
- **`statement_timeout`** stops a query that has got out of hand and would block a place for minutes.
- **`pool.on('error')`**: if the database restarts, resting connections break. Without this line, that can end your whole program.

One pool for the **whole** program, created once at the start. If you write `new pg.Pool()` inside a function that runs with each request, you have built the worst of both worlds.

## The leak

For a transaction, you need the same connection several times. So you borrow it yourself:

```js
const db = await pool.connect()
await db.query('BEGIN')
await db.query('UPDATE …')     // an error here …
await db.query('COMMIT')
db.release()                   // … and this line never runs
```

With each error, one connection is lost. After ten errors, the pool is empty, and **everything** stands still, although the database is healthy. This is what the message from the beginning looks like. A restart helps, for some hours.

The solution is `finally`:

```js
const db = await pool.connect()
try {
  await db.query('BEGIN')
  await work(db)
  await db.query('COMMIT')
} catch (error) {
  await db.query('ROLLBACK')
  throw error
} finally {
  db.release()
}
```

Write this **once**, as a function `transaction(work)`, and nowhere else.

A second leak is harder to see: you do hold the connection correctly, but far too long. For example, because a request to a payment service runs inside the transaction. If this service needs 3 seconds, ten customers block the whole pool.

> [!WARNING]
> If you hold a connection and call a function that borrows a **second** one from the same pool, everything can block: ten requests hold one each, and all of them wait for a second. Pass the connection that you already have along.

## Watch it

The pool counts for you:

```js
const { totalCount, idleCount, waitingCount } = pool
```

**`waitingCount`** is the number that you want in your [monitoring](/en/cloud-devops/monitoring-basics/). If it is often above zero, there are three possible reasons, and only the last is "the pool is too small":

1. The queries are too slow. → [Query plan](/en/databases/read-a-query-plan/)
2. The connections are held for too long. → Shorter transactions
3. There really is too much to do.

A larger pool hides the first two for a while.

On the side of the database, you see who holds what:

```sql
SELECT state, count(*), max(now() - state_change) AS longest
FROM pg_stat_activity WHERE datname = current_database()
GROUP BY state;
```

`idle in transaction` with a long time is almost always a mistake in the code.

## If there are very many instances

With 50 instances, or with functions that start for each request ("serverless"), each has its own pool, and together they have too many connections. Then you put another pool **in front of** the database, for all: [PgBouncer](https://www.pgbouncer.org/) is the best known, and many hosting services have one built in ("pooled connection string").

It usually works in **transaction mode**: you have a real connection only from `BEGIN` to `COMMIT`. After that, somebody else gets it. So everything that belongs to a connection for longer no longer works, such as `SET` without `LOCAL`, or `LISTEN`. Use the direct address for migrations.

## Common mistakes

- **A pool for each request.**
- **`max: 100`**, because there were timeouts.
- **`release()` without `finally`.**
- **No time limit for waiting.**
- **Not counting all instances and workers together.**

## Summary

- Opening is expensive, so connections are kept and shared.
- 5 to 10 per instance are a good beginning. More is often slower.
- Count together everything that uses the database, also during a deployment.
- Always give back in `finally`, and hold them only briefly.
- Watch how many are waiting, and first look for the reason.

## Check yourself

> [!QUESTION] Requests wait for a connection, and the database has hardly anything to do. What do you check first?
>
> - [ ] Whether the server needs more memory
> - [x] Whether connections are held for too long or not given back
> - [ ] Whether the password is right
>
> If the pool is empty and the database is bored, the connections are held by somebody who does nothing with them. A larger pool would only delay it.

> [!QUESTION] You have 8 instances with `max: 20`. PostgreSQL allows 100. What happens under load?
>
> - [x] Some instances get no connection, because 160 are wanted
> - [ ] The database raises the limit by itself
> - [ ] Nothing, 20 is less than 100
>
> The number applies to each instance. So always multiply, and leave room for workers, migrations and the time of a deployment.

> [!QUESTION] Where does `db.release()` belong?
>
> - [ ] Directly after the `COMMIT`
> - [ ] Into the `catch`
> - [x] Into the `finally`
>
> Only there does it run in every case, with success and with an error. Otherwise each error costs one connection.

> [!QUESTION] What does a pool of 50 instead of 10 bring on a database server with 4 cores?
>
> - [ ] Five times the speed
> - [x] Usually nothing, or it even gets slower
> - [ ] An error at the start
>
> Only a few queries can really calculate at once. The others compete for the processor and memory. They can just as well wait in the pool.

**Next:** sometimes a connection waits, not for the pool but for another one: [Locks and Deadlocks](/en/databases/locks-and-deadlocks/).

**Read more:** the pages on [pools](https://node-postgres.com/features/pooling) in the documentation of `pg`.
