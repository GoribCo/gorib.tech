---
title: "Exactly-Once Processing in Streams"
description: "The process dies after the calculation and before the note about it. After the restart, 700 cents are counted twice. What 'exactly once' really promises, where it ends, and the two ways that work."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, streaming, kafka, reliability]
draft: true
---

Your stream adds up the turnover. In the night, a machine dies, and another one takes over. Everything is green. In the morning, the turnover is 1.3 % too high, and nobody can say why.

Here is the same thing, small enough to look at. Four events, one crash at the worst moment:

```python title="once.py"
import sqlite3

events = [("e1", 500), ("e2", 700), ("e3", 300), ("e4", 900)]

class Crash(Exception): pass

def run(db, together, crash_after):
    """Reads from the stored position. Crashes once, at the worst moment."""
    position = db.execute("SELECT position FROM progress").fetchone()[0]
    for number in range(position, len(events)):
        _, cents = events[number]
        db.execute("UPDATE revenue SET cents = cents + ?", (cents,))
        if not together: db.commit()                       # the result is saved ...
        if number == crash_after: raise Crash
        db.execute("UPDATE progress SET position = ?", (number + 1,))
        db.commit()                                        # ... and the position separately

def demo(together):
    db = sqlite3.connect(":memory:")
    db.executescript("CREATE TABLE revenue(cents); INSERT INTO revenue VALUES (0);"
                     "CREATE TABLE progress(position); INSERT INTO progress VALUES (0);")
    try: run(db, together, crash_after=1)
    except Crash: db.rollback()                            # the process is gone, open work is lost
    run(db, together, crash_after=None)                    # restart
    return db.execute("SELECT cents FROM revenue").fetchone()[0]

print("right would be:                    ", sum(cents for _, cents in events))
print("result and position separately:    ", demo(together=False))
print("result and position in one commit: ", demo(together=True))
```

```text
right would be:                     2400
result and position separately:     3100
result and position in one commit:  2400
```

700 cents too many. The event `e2` was added up, then the process died **before** it could note "I have got this far". After the restart, it began again at `e2`.

The third line shows the way out. But first, what is really happening here.

## Three promises

- **At most once:** note first, then process. If it crashes in between, something is **missing**.
- **At least once:** process first, then note. If it crashes in between, something is there **twice**.
- **Exactly once:** the result is as if everything had been processed exactly once.

Read the last sentence carefully. *As if.* No system can guarantee that your code **runs** only once for each event, because after a crash it has to repeat something. What it can guarantee is that the repetition leaves **no trace**. Many therefore call it more precisely *effectively once*. The general basics are in [Delivery Guarantees](/en/system-design/delivery-guarantees/).

## The core: result and position together

The mistake above came into being because two things were saved separately: the **result** and the **position** in the stream. Between two steps, there is always a gap into which a crash can fall.

If both are in **one** transaction, there is no gap any more. Either both are there or neither of them. That is the whole secret, and every "exactly once" system is a variant of it.

```mermaid title="Something can only go wrong between two separate steps"
flowchart LR
  subgraph A["Separate"]
    A1["Save result"] -->|"gap"| A2["Save position"]
  end
  subgraph B["Together"]
    B1["Result + position<br/>in one commit"]
  end
```

## Way 1: Make repeating harmless

The simplest and most robust way. The target is built so that writing twice does no damage:

```sql title="sink.sql"
-- every event has a unique id
INSERT INTO payments (event_id, cents, paid_at) VALUES ($1, $2, $3)
ON CONFLICT (event_id) DO NOTHING;
```

Or write a **complete result** instead of a change: not "plus 700", but "window 14:05 has 12,300". If it is written twice, it is still 12,300.

```sql title="window_sink.sql"
INSERT INTO revenue_by_minute (minute, cents) VALUES ($1, $2)
ON CONFLICT (minute) DO UPDATE SET cents = excluded.cents;
```

With this, *at least once* in the stream is enough, and the result is still exact. It works with almost every database, and is easy to understand at 3 a.m. **Take this one as long as you can.** ([Idempotency](/en/backend/idempotency/))

Where it does not fit: if there is no unique id, or the target can only append, such as files or another topic.

## Way 2: Let the system do it

Large stream processors, such as Flink, combine two things.

### Inside: checkpoints

At regular intervals, the system sends a **marker** through the stream. When it reaches an operator, that one saves its state (sums, windows). When the marker has got through everywhere, there is a consistent picture: "state after event 1,000,000, everywhere". After a crash, everything is set back to the last complete picture, and the source is read from there again.

What was calculated in between is calculated again. But since the **state** was also set back, nothing is counted twice.

### Outside: write in two steps

The state is set back. But what has already gone **out** cannot be taken back. That is why the target takes part:

1. Write the results, but **not visibly** (an open transaction, or files that no table lists yet).
2. If the checkpoint is complete, make them visible.
3. If there was a crash before that, throw them away.

This works with Kafka (transactions), with [lakehouse tables](/en/data-engineering/lakehouse-architecture/) (a commit exchanges the list) and with some databases.

The price: results only become visible **with the checkpoint**. If one runs every 60 seconds, your reader waits for up to 60 seconds. More often means fresher, but more work and more small files.

And two things that are easily forgotten:

- **The reader must take part.** In Kafka, open transactions are only hidden if the consumer sets `isolation.level=read_committed`. By default, it is not set, and then it sees everything, including what was thrown away.
- **Timeouts.** If the transaction in the target expires (for example after 15 minutes) before the job is back up again, the results are **lost**. The timeout has to be longer than your longest failure.

## Where the promise ends

"Exactly once" applies from the source system to the target system, **if both take part**. It does not apply to:

- **Emails, payments, calls to other services.** Sent is sent. Here, only a unique key helps, by which the other side recognises a repetition.
- **Duplicates at the source.** If the app sends the same click twice, because the network was slow, those are two events for the stream. Exactly once processes both of them, exactly once each. You need an id from the **origin** and a step that sorts them out.
- **Your own code with side effects.** A function that increases a counter in Redis runs again after a crash.
- **Playing it again.** If you start the job from the beginning after a change to the logic, the old results are still in the target.

### Sort out duplicates

```sql title="dedup.sql"
-- Flink SQL: keeps the first row for each event_id
SELECT event_id, customer_id, cents, paid_at
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY arrived_at) AS n
  FROM payments
)
WHERE n = 1;
```

For this, the system has to **remember** every id. For ever would be infinite memory. So set a limit, for example 24 hours, and make it a conscious decision: a duplicate that comes after two days gets through.

## How do you know that it is right?

Do not believe it, count:

- **Compare with the source every day:** the number and sum for yesterday, in the source system and in the target. A difference of zero is the goal, and any other is an alarm.
- **Count ids:** `count(*)` against `count(DISTINCT event_id)`.
- **Test the crash.** In a test environment, kill the job in the middle, ten times, and compare. Whoever has never done this has a hope, and not a guarantee.
- Watch how long checkpoints take, and whether they fail. If they get slower and slower, the next restart will be long.

## Do you need it?

| Case | Is enough |
|---|---|
| Clicks for a trend | At least once. 0.1 % too many changes no decision |
| Dashboard for today | At least once, corrected at night by a [batch](/en/data-engineering/batch-or-streaming/) |
| Turnover, invoices, stock | Exact, best by way 1 |
| Transfer from topic to topic without a database | Way 2 |

A nightly job that calculates the last three days again from the raw data and **overwrites** repairs all duplicates and gaps, whatever they came from. For many companies, this is the more honest guarantee than a setting.

## Common mistakes

- **Switching on "exactly once" and believing that it applies everywhere.**
- **Adding up instead of overwriting.**
- **Not setting `read_committed`.**
- **Sending emails from the stream** without a key.
- **No id from the origin.**
- **Never having tested a crash.**

## Summary

- After a crash, something is always repeated. The goal is that the repetition has no effect.
- Result and position must be saved together, or the result must be repeatable.
- Way 1: unique ids and complete values with overwriting. Simple and almost always enough.
- Way 2: checkpoints and targets with transactions. The reader has to take part.
- The promise ends at emails, foreign services and duplicates from the source. Compare every day.

## Check yourself

> [!QUESTION] What does "exactly once" really mean?
>
> - [ ] The code runs only once for each event
> - [x] The result is as if every event had been processed once, even after a crash
> - [ ] Every message is only sent once over the network
>
> Repetitions happen. They are only made harmless through state that is set back, or through writing that can be repeated.

> [!QUESTION] Why was the turnover in the example too high?
>
> - [x] The result was saved, but the position was not, when the process died
> - [ ] The event was in the stream twice
> - [ ] Rounding errors
>
> After the restart, it began at the old position and counted `e2` a second time. In one commit, this cannot happen.

> [!QUESTION] What is the simplest protection when writing to a database?
>
> - [ ] Longer pauses between the writes
> - [ ] A second database
> - [x] A unique id per event, and ignoring those already there
>
> Then the stream may deliver as often as it likes. The second time changes nothing.

> [!QUESTION] Your Flink job has exactly-once switched on and sends an email for each order. Can customers get two?
>
> - [ ] No, exactly once applies to everything
> - [x] Yes, after a crash, the step is repeated, and an email cannot be taken back
> - [ ] Only if Kafka is not up to date
>
> The guarantee includes state and targets with transactions. For everything else, you need a key by which the repetition is recognised.

**Next:** a crash is one thing. And if somebody deletes the whole table? [Recover a Data Platform After a Disaster](/en/data-engineering/recover-a-data-platform/).

**Read more:** [Fault Tolerance](https://nightlies.apache.org/flink/flink-docs-stable/docs/learn-flink/fault_tolerance/) in the Flink documentation, with pictures of the markers.
