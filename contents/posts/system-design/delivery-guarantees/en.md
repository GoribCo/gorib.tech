---
title: "Delivery Guarantees: At Least Once, At Most Once, Exactly Once"
description: "Between 'done' and 'noted that it is done', a process can die. Why this gap cannot be closed, what 'exactly once' really means in Kafka and elsewhere, and how to get correct results all the same."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [messaging, distributed-systems, kafka, system-design]
draft: true
---

A service reads "Order paid" from a queue and books 100 points for the customer. Every few weeks, somebody has too many points, and somebody else too few. No error in the logs. In the settings of the broker, it says "exactly once".

The reason is a tiny moment, and it is in **every** system that gets messages from one place and has an effect in another. If you understand this moment, you understand the whole topic. You need [Message Brokers](/en/backend/message-brokers/).

## The gap

A consumer does two things: it **does the work**, and it **notes** that it is done. These are two steps, in two systems. Between them, the process can die: a release, no memory left, a power cut.

```mermaid title="Two orders, two kinds of mistakes"
flowchart TD
  subgraph A["Note first"]
    A1["Note: done"] --> A2{{"dies"}} --> A3["Work: never happened"]
  end
  subgraph B["Work first"]
    B1["Work"] --> B2{{"dies"}} --> B3["Not noted:<br/>comes again, work twice"]
  end
```

There is no third order. So there are two honest guarantees:

- **At most once:** note first. Something can get lost, and nothing happens twice.
- **At least once:** work first. Nothing gets lost, and something can happen twice.

The same gap exists on the other side as well. The sender sends, and the confirmation gets lost. Did it arrive? The sender cannot know. If it sends again, there may be two. If not, there may be none.

## Try it out

1,000 events of 100 cents each. In our simulation, the process dies in 10 % of cases between the two steps, and starts again:

```python title="once.py"
import random, sqlite3

def deliver(events, commit_first, dedup, crash=0.1):
    """Read events, book them, remember the position. The process often dies between two steps."""
    random.seed(3)
    db = sqlite3.connect(":memory:", isolation_level=None)
    db.executescript("CREATE TABLE seen (id INT PRIMARY KEY); CREATE TABLE total (cents INT); INSERT INTO total VALUES (0)")

    def book(event):
        db.execute("BEGIN")
        if dedup and db.execute("INSERT OR IGNORE INTO seen VALUES (?)", (event["id"],)).rowcount == 0:
            db.execute("COMMIT")
            return                                          # already done
        db.execute("UPDATE total SET cents = cents + ?", (event["cents"],))
        db.execute("COMMIT")

    position = 0                                            # what the broker knows
    while position < len(events):
        event = events[position]
        if commit_first:
            position += 1
            if random.random() < crash: continue            # dies here: never booked
            book(event)
        else:
            book(event)
            if random.random() < crash: continue            # dies here: comes again
            position += 1
    return db.execute("SELECT cents FROM total").fetchone()[0]

events = [{"id": n, "cents": 100} for n in range(1000)]
print("should be                      ", 1000 * 100)
print("position first, then work      ", deliver(events, True, False))
print("work first, then position      ", deliver(events, False, False))
print("work first, with memory of ids ", deliver(events, False, True))
```

```text
should be                       100000
position first, then work        89700
work first, then position       111500
work first, with memory of ids  100000
```

The first line loses 10 %. The second books 11.5 % too much. The third is exactly right, although every message can **arrive** several times there too.

## The solution: twice does no harm

So nobody can guarantee you that a message **arrives** exactly once. What you can build is that its **effect** happens exactly once:

> At least once **+** an effect that is safe to repeat **=** correct result

There are three ways to do this:

**1. The work is naturally safe to repeat.** `status = 'paid'` can be set ten times. `points = points + 100` cannot. Often you can change the message: instead of "+100 points", send "Order 4711 gives 100 points", and save it with the order number as the key.

**2. Remember which ids are done**, as in the code. The decisive point: the note and the work are in the **same transaction**. If the note is in Redis and the work in PostgreSQL, you have the same gap again, only elsewhere.

**3. Send a key along**, if the work happens in a foreign system. A payment service that knows [idempotency keys](/en/backend/idempotency/) remembers for you.

If none of the three is possible (an email, an SMS, a printer), you have to decide which mistake is worse. A reminder may come twice. A payment order may not. Then better note first, and check the rest by hand.

> [!NOTE]
> The table with the ids grows. Delete entries that are older than the longest time after which a message can come again. That is **longer** than you think: if somebody resets the position in Kafka by a week, or a message comes back from the error queue after ten days, the ids must still be there.

## The other end: sending

The mirror image is in the service that sends. It saves the order in its database, and sends "Order placed". If it dies in between, one of the two is missing. The solution is the [outbox pattern](/en/backend/outbox-pattern/): the message is saved in a table in the same transaction, and a second process sends it, **at least once**.

So the complete chain is:

```mermaid title="Every connection may repeat, and every end can deal with it"
flowchart LR
  A["Order +<br/>outbox<br/>(1 transaction)"] --> B["Sender<br/>at least once"] --> C["Broker"] --> D["Consumer<br/>at least once"] --> E["Work + id<br/>(1 transaction)"]
```

## What does "exactly once" in Kafka mean?

It exists, and it is not a lie. But it has a limit that is easily overlooked:

- **Idempotent producer:** if a producer repeats because a confirmation got lost, Kafka recognises the duplicate. This has been switched on by default for years. It does not help if your **program** sends the same thing twice.
- **Transactions:** a program reads from Kafka, calculates, and writes back **to Kafka**. The new messages and the reading position are saved together, or not at all. Readers must only look at confirmed ones (`isolation.level=read_committed`).

It works because here both steps, the work and the note, are in the **same system**. As soon as the work is a row in PostgreSQL, a call to an API or an email, the guarantee ends. Then the three ways from above apply again.

The same applies to queues in the clouds that advertise "exactly once" or "FIFO": they remove duplicates within a certain time window, inside the queue. What your code does with it is your business.

## Order is a second question

"Exactly once" does not say "in the right order". If "Address changed" is processed before "Customer created", it is wrong all the same.

- Order usually only exists **within one partition** or group. So everything about one customer needs the same key.
- With repeats, it gets mixed up: message 5 fails, 6 goes through, and then 5 comes again.
- Best way out: give every message the **version** of the thing. A consumer that already has version 6 ignores version 5.

```sql
UPDATE customer SET address = $1, version = $2
WHERE id = $3 AND version < $2;      -- older news changes nothing
```

This one line solves duplicates **and** order at once, provided that each message carries the complete state.

## When something never works

A message with a mistake in it (*poison message*) fails every time. With "at least once", it comes again for ever, and blocks everything behind it. So:

1. Try a few times, with growing pauses.
2. Then put it into a separate queue (*dead letter queue*), with the reason.
3. **Set an alarm** for it. An error queue that nobody looks at is only a slow way of losing data.
4. Have a way to send them again after the repair. With safe repeats, this is harmless.

## How do you test it?

Not with the good way. Do these three things on purpose:

- Deliver **every** message twice. The result must be the same.
- Kill the consumer at random moments, as in the simulation.
- Mix up the order of messages.

The first is a single line in a test, and finds most of the mistakes.

## Common mistakes

- **Believing "exactly once" in the settings**, and then writing into another system.
- **The memory of the ids in another database** than the work.
- **Confirming automatically**, before the work is done. In many libraries, that is the default setting.
- **`+ 100` instead of a key.**
- **An error queue without an alarm.**

## Summary

- Between the work and the note, there is a gap. No order closes it.
- Note first loses, work first doubles.
- At least once plus safe repeats gives the correct result.
- Note and work belong in one transaction, or the other system knows a key.
- "Exactly once" in a broker applies inside the broker.

## Check yourself

> [!QUESTION] A consumer notes the position first, and then does the work. What can happen?
>
> - [x] A message is lost
> - [ ] A message is processed twice
> - [ ] Nothing, that is the safe order
>
> If it dies between the two, the message counts as done, although nothing was done. That is "at most once".

> [!QUESTION] The ids that are done are in Redis, and the bookings in PostgreSQL. Is that safe?
>
> - [ ] Yes, Redis is fast enough
> - [ ] Yes, if both are in the same data centre
> - [x] No, between the two steps, the process can die again
>
> The gap is only in another place. Both must be in the same transaction.

> [!QUESTION] Kafka is set to "exactly once". Your consumer sends an email for every message. How often can it arrive?
>
> - [ ] Exactly once
> - [x] Also twice, because the email is outside Kafka
> - [ ] At most once
>
> The guarantee covers what is read from Kafka and written to Kafka. An email that has been sent does not belong to its transaction.

> [!QUESTION] How do you best make "Customer moved" safe against duplicates and a wrong order?
>
> - [ ] Wait one second between two messages
> - [ ] Only use one consumer for everything
> - [x] Send a version along, and only take over a newer one
>
> A message that is the same or older changes nothing. This takes care of both problems at once.

**Next:** messages live long, and their form changes. How do you do this without breaking anybody? [Change an Event Schema](/en/system-design/event-schema-evolution/).

**Read more:** [how Kafka does it](https://www.confluent.io/blog/exactly-once-semantics-are-possible-heres-how-apache-kafka-does-it/), and what is meant by "exactly once" there.
