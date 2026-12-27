---
title: "Large Data Migrations Without Downtime"
description: "One UPDATE over a million rows blocked a single customer for six seconds. In small pieces, it was a tenth of a second. How to fill, check and switch over large tables while people are working with them."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [databases, postgresql, migration, reliability]
draft: true
---

The price is stored as a decimal number, and is to become a whole number of cents. You write one line:

```sql
UPDATE item SET price_cents = (price * 100)::bigint;
```

In the test, with 1,000 rows, it takes 3 milliseconds. In production, there are 200 million. After ten minutes, the phone rings: nobody can change anything any more.

The basics of changing a table that is in use are in [Database Migrations](/en/databases/database-migrations/). This post is about the part that is only dangerous with a lot of data: **moving the data**.

## What is so bad about a large UPDATE?

- **Locks:** every changed row stays locked until the end of the transaction. Whoever wants to change one of them waits.
- **Copies:** PostgreSQL does not overwrite a row, but writes a new version of it. The table can grow to twice its size for a time.
- **Replicas** fall behind, because they have to repeat everything.
- **Interruption:** if it breaks off after three hours, everything was for nothing.

We measured it, with one million rows in PostgreSQL 19 on a laptop. While it was running, another connection repeatedly tried to change **one single** row:

| | Total | Longest wait of the other one |
|---|---|---|
| One `UPDATE` for everything | 12.0 s | **6.2 s** |
| Pieces of 5,000 rows, with short pauses | 13.5 s | **0.1 s** |

Hardly slower, but the customers notice nothing. And with 200 million rows, the 6 seconds would become many minutes.

## The five phases

```mermaid title="At every point, there is a way back"
flowchart LR
  A["1. Create<br/>the new<br/>place"] --> B["2. New<br/>changes go<br/>to both"] --> C["3. Fill in<br/>the old<br/>rows"] --> D["4. Compare"] --> E["5. Switch<br/>reading, then<br/>remove the old"]
```

The order of 2 and 3 is decisive. If you fill first and catch new changes only afterwards, then exactly those that happened in between are missing.

### 1. Create the new place

```sql
ALTER TABLE item ADD COLUMN price_cents bigint;     -- empty, so done at once
```

### 2. New changes go to both

Either in the code, in the **same transaction**, or with a trigger. The trigger has the advantage that it also catches the forgotten script that writes directly into the database:

```sql
CREATE FUNCTION fill_cents() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.price_cents := (NEW.price * 100)::bigint;
  RETURN NEW;
END $$;

CREATE TRIGGER item_cents BEFORE INSERT OR UPDATE OF price ON item
FOR EACH ROW EXECUTE FUNCTION fill_cents();
```

### 3. Fill in the old rows, in small pieces

```sql title="backfill.sql"
CREATE PROCEDURE backfill(batch int, pause float) LANGUAGE plpgsql AS $$
DECLARE
  last bigint := (SELECT done_to FROM backfill_state WHERE name = 'price');
  top  bigint := (SELECT max(id) FROM item);
BEGIN
  WHILE last < top LOOP
    UPDATE item SET price_cents = (price * 100)::bigint
    WHERE id > last AND id <= last + batch AND price_cents IS NULL;
    last := last + batch;
    UPDATE backfill_state SET done_to = last WHERE name = 'price';
    COMMIT;                       -- locks are released after every piece
    PERFORM pg_sleep(pause);
  END LOOP;
END $$;
```

```sql
CREATE TABLE backfill_state (name text PRIMARY KEY, done_to bigint NOT NULL);
INSERT INTO backfill_state VALUES ('price', 0);
CALL backfill(5000, 0.02);
```

What matters in it:

- **By primary key**, not with `OFFSET` and not with "the next 5,000 that are still empty". Otherwise it has to search longer and longer.
- **`COMMIT` after each piece.** The locks are gone, and vacuum can clean up.
- **The state is saved**, in the same transaction. After an interruption, simply call it again.
- **`AND price_cents IS NULL`** makes it safe to repeat, and does not overwrite what the trigger has already filled in.
- **A pause**, so that others get their turn.

In reality, you let the pause depend on how the database is doing: if a replica is more than a few seconds behind, wait. If the response times of the app rise, wait. A backfill has time. And there should be a **switch** to stop it, without somebody having to look for a process at night.

Calculate beforehand: 200 million rows ÷ 5,000 = 40,000 pieces. With 0.1 seconds each, that is a bit over an hour. With 1 second, it is 11 hours. Both are fine, if you know it beforehand.

### 4. Compare

"No error" is not proof. Count and calculate:

```sql
SELECT count(*) FILTER (WHERE price_cents IS NULL)                         AS missing,
       count(*) FILTER (WHERE price_cents <> (price * 100)::bigint)        AS different
FROM item;
```

Both must be zero. For large tables, do this in pieces too, or on a replica. When moving into **another** system: compare the number and a sum for each day or each range of ids, and then single random rows, field by field.

After this, make it binding, without locking for long:

```sql
ALTER TABLE item ADD CONSTRAINT cents_there CHECK (price_cents IS NOT NULL) NOT VALID;
ALTER TABLE item VALIDATE CONSTRAINT cents_there;     -- checks while others go on working
ALTER TABLE item ALTER price_cents SET NOT NULL;      -- fast, since the check proves it
ALTER TABLE item DROP CONSTRAINT cents_there;
```

In our test, the check took a third of a second for a million rows, and the `SET NOT NULL` afterwards 17 milliseconds.

### 5. Switch over

1. The code **reads** the new column, first for 1 % (flag). The old one is still being filled.
2. After a week without complaints: for everybody.
3. Stop writing the old one. **From here on, the way back becomes difficult**, so wait long enough beforehand.
4. Remove the trigger and the column. In PostgreSQL, `DROP COLUMN` is quick, since it only marks it.

## If a whole table moves

Sometimes a column is not enough: another key, a division into [partitions](/en/data-engineering/partitioning-and-clustering/), another server. The phases remain the same, but "changes go to both" is done by a stream:

- **Into a new table in the same database:** triggers or logical replication. There are finished tools, for MySQL for example `gh-ost`, which reads the changes from the log and swaps the tables at the end.
- **Onto a new server or a new version:** logical replication. Copy everything, then let it follow, and then switch over in seconds.
- **Into another system:** [change data capture](/en/data-engineering/change-data-capture/). Note the position in the log **first**, then copy, and then play back from this position. Then nothing can fall into the gap.

For the actual switch, there is usually a short moment in which nobody may write: stop writing, wait until the last change has arrived, compare, switch. If it is well prepared, that is a matter of seconds. Say so honestly, instead of promising "zero".

And plan the **way back** before you switch: from now on, let the changes flow in the opposite direction, from the new one to the old one. Otherwise, after an hour, there is new data that is missing in the old one, and nobody dares to go back any more.

## Practise with real data

- On a **copy of production**, with the real amount. 1,000 test rows show none of these problems. (Personal data must be protected or replaced in it.)
- With **load** at the same time. An empty database is always fast.
- Look for the **strange rows:** prices with three decimal places, negative ones, empty texts instead of `NULL`, dates from the year 0201. In 14 years, everything has got in there. Decide what happens to them **before** the real run.

For the cent example: `19.995 * 100` is 1999.5. Rounded, it is 2000, and in accounting somebody will ask about the half cent.

## Common mistakes

- **One transaction for everything.**
- **First filling, then catching the changes.**
- **`WHERE price_cents IS NULL LIMIT 5000`** without a range: each round takes longer.
- **Not looking at the replicas.**
- **Deleting the old column on the day of the switch.**
- **Comparing only the number of rows.** Equal number, different contents.

## Summary

- A large update locks, grows and loses everything if it breaks off. Small pieces with a commit do not.
- First catch new changes, then fill in the old ones.
- Save the progress, make each piece safe to repeat, and slow down when the database is suffering.
- Compare contents, and not only numbers.
- Switch reading in steps, and keep the way back open until you are certain.

## Check yourself

> [!QUESTION] Why does one large `UPDATE` disturb others so much?
>
> - [ ] It deletes the table and creates it again
> - [x] All changed rows stay locked until the end of the transaction
> - [ ] It switches the database off
>
> Whoever wants to change one of these rows waits. In our test, this was 6 seconds, and with more data it would be minutes.

> [!QUESTION] What has to happen **before** you fill in the old rows?
>
> - [x] New changes must already be going into the new place too
> - [ ] The old column must be deleted
> - [ ] The app must be switched off
>
> Otherwise, changes made while filling in are missing. That is a gap which nobody notices for a long time.

> [!QUESTION] The backfill breaks off after 60 %. What makes sure that this is not a problem?
>
> - [ ] A large transaction around everything
> - [ ] Beginning again from the start
> - [x] The progress is saved with each piece, and repeating does no harm
>
> Then you call it again, and it continues. That is also what lets you stop it on purpose when the load is high.

> [!QUESTION] You move to a new server. How do you keep the way back open after the switch?
>
> - [ ] Keep an old backup
> - [x] Let new changes flow back to the old server
> - [ ] Switch only at night
>
> A backup does not contain the orders since the switch. Only if the old one keeps up can you really go back.

**Next:** such decisions should still be understood in three years. [Architecture Decision Records](/en/system-design/architecture-decision-records/).

**Read more:** [gh-ost](https://github.com/github/gh-ost) describes how GitHub changes large tables without triggers.
