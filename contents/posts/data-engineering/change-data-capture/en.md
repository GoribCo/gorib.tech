---
title: "Change Data Capture: Follow a Database as It Changes"
description: "Every database keeps a diary of all changes. Read it instead of asking 'anything new?', and you see deletions, intermediate states and everything in the right order."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, cdc, debezium, postgresql]
draft: true
---

Every night, you ask the shop database: "What has changed since yesterday?" It answers with everything whose `updated_at` is newer. But an order that was **deleted** cannot answer. One that was "open", then "paid", then "cancelled" shows only the last. And somebody corrected 200 prices by hand and forgot `updated_at`.

The database knows it all, though. Before it changes anything, it writes it into its **diary**, the log. It needs this for itself, to survive a crash and for its [replicas](/en/databases/replication/). **Change data capture** (CDC) means: reading along in this diary.

You need [Incremental Loads](/en/data-engineering/incremental-loads-and-backfills/) and [Transactions](/en/databases/transactions-and-isolation/).

## Look into the diary

PostgreSQL shows you, without any additional program. It only has to be started with `wal_level = logical`:

```sql title="look.sql"
CREATE TABLE product (id int PRIMARY KEY, name text, price int);
ALTER TABLE product REPLICA IDENTITY FULL;       -- also write down the OLD values

SELECT pg_create_logical_replication_slot('demo', 'test_decoding');

INSERT INTO product VALUES (1, 'Tea', 450);
UPDATE product SET price = 480 WHERE id = 1;
BEGIN; INSERT INTO product VALUES (3, 'x', 1); ROLLBACK;
DELETE FROM product WHERE id = 1;

SELECT data FROM pg_logical_slot_peek_changes('demo', NULL, NULL);
```

```text
BEGIN 676
table public.product: INSERT: id:1 name:'Tea' price:450
COMMIT 676
BEGIN 677
table public.product: UPDATE: old-key: id:1 name:'Tea' price:450 new-tuple: id:1 name:'Tea' price:480
COMMIT 677
BEGIN 680
table public.product: DELETE: id:1 name:'Tea' price:480
COMMIT 680
```

(Shortened by the types.) Look at what is in there:

- The change of the price with the old **and** the new value.
- The **deletion**.
- The order, exactly as it happened.
- And what is **not** there: the row with the `ROLLBACK`. Only what was confirmed appears.

## Three ways to capture changes

| | Ask by `updated_at` | Triggers | Read the log |
|---|---|---|---|
| Deletions | No | Yes | Yes |
| Intermediate states | No | Yes | Yes |
| Load on the source | A large query each time | Each write becomes slower | Small |
| Delay | Until the next run | None | Seconds |
| Effort | Small | Medium | Large |

When people say "CDC" today, they usually mean the last one.

## The usual way

```mermaid title="From the diary to the warehouse"
flowchart LR
  P[("PostgreSQL")] -->|log| D["Debezium"]
  D --> K[["Kafka:<br/>one topic per table"]]
  K --> W[("Warehouse")]
  K --> S["Search index"]
  K --> C["Clear cache"]
```

[Debezium](https://debezium.io/documentation/reference/stable/architecture.html) is the best-known open program for this. It reads the logs of PostgreSQL, MySQL, SQL Server, MongoDB and others, and sends each change as a message, usually to [Kafka](/en/data-engineering/kafka-basics/):

```json title="A change (shortened)"
{
  "op": "u",
  "before": { "id": 1, "name": "Tea", "price": 450 },
  "after":  { "id": 1, "name": "Tea", "price": 480 },
  "source": { "table": "product", "lsn": 25055472, "ts_ms": 1803891600000 }
}
```

`op` is `c` (create), `u` (update), `d` (delete) or `r` (read at the beginning).

Kafka is not always necessary. The large clouds and many loading services offer CDC directly from a database into a warehouse. If that is all you need, take it.

### The beginning: a snapshot

The log does not reach back to the beginning of time. So at first, **everything** is read once (the snapshot), and from exactly this place, the log is followed. A good tool does that without a gap and without blocking the database.

## From changes to a table

In the warehouse, you now have a list of changes. Most people want the **current state**. Take the last one for each key:

```sql title="current.sql"
SELECT * EXCLUDE (rn, op)
FROM (
  SELECT *, row_number() OVER (PARTITION BY id ORDER BY lsn DESC) AS rn
  FROM product_changes
)
WHERE rn = 1 AND op <> 'd';
```

(`EXCLUDE` exists in DuckDB and Snowflake, and is called `EXCEPT` in BigQuery.) Sort by the **position in the log** (`lsn`), and not by the time: several changes can have the same millisecond.

Keep the list of changes, too. From it, you can build the [history of each row](/en/data-engineering/slowly-changing-dimensions/), without having asked for it beforehand.

Messages can arrive [twice](/en/backend/idempotency/). With "the last one wins, by position", that does no harm.

## The danger that brings the source down

The database keeps its diary until **every** reader has read it. If your reader is switched off, it keeps **everything**. In the test, a forgotten slot held 960 bytes, and after 300,000 further rows, 40 MB. In a busy shop, that is many gigabytes a day, until the disk is full and **the shop stands still**, because of your analysis!

```sql
SELECT slot_name, active,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS waiting
FROM pg_replication_slots;
```

> [!WARNING]
> Set an alarm on this number, and an upper limit with `max_slot_wal_keep_size`. If it is exceeded, your reader loses its place and has to begin with a new snapshot. That is annoying, but the shop goes on running. And delete slots that nobody needs any more.

## You are reading somebody's inside

With CDC, you see the **tables** as they are. If the shop team renames a column, your pipeline breaks. They did nothing wrong: these tables were never meant for you.

Two ways out:

- **Talk to each other**, and agree on what is stable: a [data contract](/en/data-engineering/data-contracts/).
- **The [outbox](/en/backend/outbox-pattern/):** the shop writes deliberate events (`order.paid`) into a table of its own, and CDC reads only that one. So the inside remains free to change. For events between services, this is the better way.

What happens with new columns and changed types? Test this case before you go into operation. It **will** come.

## Personal data

CDC takes everything along, including the column with the phone number, and it lands in Kafka, in files, in backups. Decide for each table **which columns** you need, and leave out the rest at the first step. More in [Personal Data in Pipelines](/en/data-engineering/personal-data-in-pipelines/).

## Do you need it?

| Question | If yes |
|---|---|
| Must it be there within seconds or minutes? | CDC |
| Do deletions or intermediate states matter? | CDC |
| Does the source groan under your queries? | CDC |
| Is once a day enough, and is the table small? | Read everything. Simpler |
| Does `updated_at` work reliably? | Incremental |

CDC is one more system that must run day and night. If a nightly load is enough, sleep better.

## Common mistakes

- **No monitoring of the waiting log.**
- **Capturing all tables**, "just in case".
- **Sorting by the time** instead of the position in the log.
- **Forgetting deletions when building the state.**
- **Taking the main database without asking the team that operates it.**

## Summary

- Databases write down every change in a log. CDC reads along.
- So you see deletions, intermediate states and the exact order, with little load.
- Begin with a complete snapshot, and then follow the log.
- The last change per key gives the current state.
- An unread log fills the disk of the source. Watch it.

## Check yourself

> [!QUESTION] What does CDC through the log see that a query with `updated_at` does not?
>
> - [ ] New rows
> - [x] Deleted rows and intermediate states
> - [ ] The names of the columns
>
> A deleted row is no longer in the table, but the deletion is in the log. And each step is there, not only the last.

> [!QUESTION] Your CDC reader has been switched off for a week. What is the danger?
>
> - [x] The log piles up at the source, and its disk fills up
> - [ ] The source becomes read-only at once
> - [ ] None, the changes are simply missing
>
> The database keeps everything for the reader. Without a limit and an alarm, your analysis can bring down the shop.

> [!QUESTION] By what do you sort in order to find the newest change of a row?
>
> - [ ] By the time of arrival in the warehouse
> - [ ] By the primary key
> - [x] By the position in the log
>
> It gives the exact order in the source. Messages can arrive later or twice, and several can have the same time.

> [!QUESTION] The shop team wants to be able to change its tables freely. What do you suggest?
>
> - [ ] They must ask you before each change
> - [x] They write agreed events into an outbox, and you read only those
> - [ ] You copy the whole database every hour
>
> The events are a deliberate interface. Behind it, the team can rebuild its tables without breaking your pipeline.

**Next:** where all these changes flow: [Apache Kafka Basics](/en/data-engineering/kafka-basics/).

**Read more:** PostgreSQL on [logical decoding](https://www.postgresql.org/docs/current/logicaldecoding.html).
