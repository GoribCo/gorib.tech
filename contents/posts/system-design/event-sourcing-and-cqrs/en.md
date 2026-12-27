---
title: "Event Sourcing and CQRS: Benefits and Costs"
description: "Do not store the balance, but every booking. What you gain, what becomes much harder, and why the two ideas are often used together but are quite independent. With a small ledger in SQLite."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, event-sourcing, databases, system-design]
draft: true
---

In the database, it says: `balance = 4000`. The customer calls: "Yesterday it was 5,000, and I haven't done anything!" You look. In the table, it says 4000. **Why** it is 4000, nobody knows any more. The old value was overwritten.

A bank would never work like that. It does not store the balance, but every booking. The balance is only the sum. This is the idea of *event sourcing*, and it is older than computers.

## Two ideas that are often mixed up

- **Event sourcing:** you store what **happened**, and not what **is**. The current state is calculated from it.
- **CQRS** (*command query responsibility segregation*): writing and reading use **different models** of the same data.

Each works without the other. They are often seen together, because event sourcing is bad at answering questions, and therefore almost always needs a separate side for reading.

## A small ledger

```python title="events.py"
import json, sqlite3

db = sqlite3.connect(":memory:", isolation_level=None)
db.executescript("""
CREATE TABLE event (
  account TEXT, version INT, kind TEXT, data TEXT,
  PRIMARY KEY (account, version)               -- two writers cannot both be number 5
);
CREATE TABLE balance (account TEXT PRIMARY KEY, cents INT, version INT);   -- the read side
""")

def load(account):
    cents, version = 0, 0
    for version, kind, data in db.execute(
            "SELECT version, kind, data FROM event WHERE account = ? ORDER BY version", (account,)):
        amount = json.loads(data)["cents"]
        cents += amount if kind == "paid_in" else -amount
    return cents, version

def append(account, version, kind, **data):
    db.execute("INSERT INTO event VALUES (?, ?, ?, ?)", (account, version + 1, kind, json.dumps(data)))

def pay_in(account, cents):
    _, version = load(account)
    append(account, version, "paid_in", cents=cents)

def withdraw(account, cents):
    balance, version = load(account)
    if cents > balance:
        raise ValueError(f"only {balance} there")
    append(account, version, "withdrawn", cents=cents)

def project():
    """Build the read side again from nothing."""
    db.execute("DELETE FROM balance")
    for (account,) in db.execute("SELECT DISTINCT account FROM event").fetchall():
        db.execute("INSERT INTO balance VALUES (?, ?, ?)", (account, *load(account)))
```

```text
(1, 'paid_in',   '{"cents": 5000}')
(2, 'withdrawn', '{"cents": 1200}')
(3, 'paid_in',   '{"cents": 300}')

load("amina")              → 4100 cents, version 3
withdraw("amina", 9000)    → refused: only 4100 there
```

There are three things in here that make up the whole pattern:

1. **Load:** read all events of one account in order, and calculate the state.
2. **Decide:** may this happen? The rules are checked with this state.
3. **Append:** write down a new event. **Never** change or delete an old one.

And the primary key `(account, version)` is more than a number. Imagine two withdrawals at the same moment. Both read version 3, both see enough money, and both want to write number 4. The second one fails:

```text
UNIQUE constraint failed: event.account, event.version
```

It has to load again and decide again. This is [optimistic locking](/en/databases/locks-and-deadlocks/), and it is here for free.

## The side for reading

"Show me all accounts with more than 1,000 euros." For this, you would have to add up all the events of all accounts. So you build a second table that is made for this question: a **projection**.

```mermaid title="One truth, several views of it"
flowchart LR
  C["Command:<br/>withdraw 12 euros"] --> D["Check rules"] --> E[("Events<br/>the truth")]
  E --> P1[("Balances")]
  E --> P2[("Monthly report")]
  E --> P3[("Search")]
  Q["Question"] --> P1
```

A projection may be thrown away. The function `project()` above deletes it and builds it again. That is a real superpower: you want a new report that nobody thought of two years ago? You build it from the events, **for the past as well**. In an ordinary system, this data would no longer exist.

But the projection usually runs a little **behind**. You pay in, look at the list, and the money is not there yet. More about this below.

## What do you gain?

- **A complete history**, that is not a second log but the truth itself. For money, contracts and medicine, this is often required anyway.
- **"What did it look like on 3 March?"** Read up to this day, and stop.
- **Mistakes can be understood.** You see what happened, in which order.
- **New views from old data.**
- **It fits** [events between services](/en/system-design/event-driven-architecture/).

## What does it cost?

This part is short in many talks. It is the longer one in reality:

- **Every question needs a projection.** No quick `SELECT` in the live data to see what is wrong.
- **Old events stay for ever**, also in their old form. In year five, your code has to understand what somebody wrote down in year one. See [Change an Event Schema](/en/system-design/event-schema-evolution/).
- **A mistake in an event cannot be corrected**, only balanced by a second one. As in bookkeeping: cancel and book again.
- **Deleting personal data** contradicts the principle "never delete". One way out: personal data is stored encrypted, with a key for each person, and to delete it, you throw away the key. Better: keep it out of the events, and only refer to an id. Decide this **on the first day**.
- **Rebuilding a projection** takes hours with hundreds of millions of events. And it must not send all the emails again.
- **New people** need weeks until they think in this way.

> [!IMPORTANT]
> Events are not messages for others. What you store internally should be allowed to change. If other services read your internal events directly, it is the same as if they read your tables. For the outside, publish separate, stable events.

## Snapshots

An account with 200,000 bookings: do you have to add up all of them for each withdrawal? No. Every few hundred events, you store the calculated state with its version. Then read this, and only the events after it.

But first measure. A thousand small events are read and added up in milliseconds. Many teams build snapshots that they never needed. Better is often a natural cut, as in bookkeeping: a new year, a new account with an opening balance.

## CQRS alone

Separate models for writing and reading are useful without any events. There are steps:

1. **In the code:** for writing, there are objects with rules. For lists, there is a simple query that does not go through them. The same database. That is cheap, and almost always good.
2. **A second table or view** for reading, updated in the same transaction. No delay.
3. **A second system** for reading, such as a search engine, updated through events. Fast and flexible, but behind.

Most projects need step 1, some step 2. Go to step 3 only if there is a question that your database cannot answer well.

### Living with the delay

If the reading side is behind, a user sees their own change missing. What helps:

- After saving, show the result **from the answer** of the command, and not from the list.
- Send the version along: "Show me the list, but at least version 4", and wait briefly.
- Or read your **own** data from the writing side, and the data of others from the projection.

More: [Consistency Models](/en/system-design/consistency-models/).

## When yes, when no?

**Good:** ledgers, stock movements, bookings, insurance claims, everything where "How did this come about?" is an everyday question. Always for **one part** of the system.

**Not good:** user profiles, settings, product texts, anything with "change field, save". And never for the whole system "for consistency".

If you only want to know who changed what, take the simple solution: an ordinary table for the state, and next to it a table `history`, filled in the **same transaction**. That gives you 80 % of the benefit with 10 % of the effort.

```sql
BEGIN;
UPDATE account SET cents = cents - 1200 WHERE id = 'amina' AND cents >= 1200;
INSERT INTO account_history (account_id, change, reason, by_user, at)
VALUES ('amina', -1200, 'withdrawal', 'amina', now());
COMMIT;
```

(Check that the `UPDATE` really changed a row, before you write the second one.)

## Common mistakes

- **Event sourcing for everything.**
- **Events that only describe fields:** `NameChanged`, `Field7Updated`. Better is what happened in the business: `CustomerMoved`.
- **Personal data in events** that may never be deleted.
- **Sending emails in the projection.** At the next rebuild, all of them go out again.
- **Letting others read the internal events.**
- **Beginning without anybody in the team who has run it before.**

## Summary

- Event sourcing stores what happened. The state is calculated from it.
- Appending with a version number protects against two writers at once.
- Questions need projections. They can be thrown away and built again.
- The price: old formats for ever, difficult deletion, delay, much to learn.
- CQRS also works alone. And a history table is often enough.

## Check yourself

> [!QUESTION] In event sourcing, what happens if a wrong amount was booked?
>
> - [ ] The event is corrected in the table
> - [ ] The event is deleted
> - [x] A further event balances it
>
> As in bookkeeping, the past is not changed. This way, you can also see later that there was a mistake.

> [!QUESTION] Two processes read an account at version 3, and both want to append version 4. What happens?
>
> - [x] The second one fails at the primary key, and has to load and decide again
> - [ ] Both are stored with the same number
> - [ ] The database waits until both agree
>
> This prevents both from spending the same money. The key makes sure of the order.

> [!QUESTION] You only want to know who changed a price, and when. What is the simplest solution?
>
> - [ ] Event sourcing for the whole shop
> - [x] A history table, written in the same transaction
> - [ ] A second database for reading
>
> You get the history, without calculating the state from events and without projections.

> [!QUESTION] After paying in, the user does not see the new amount in the list. Why?
>
> - [ ] The event was lost
> - [ ] The browser is broken
> - [x] The projection for reading is a little behind the events
>
> This is normal with separate models. Show the result from the answer of the command, or wait for the version.

**Next:** events travel through a broker, and sometimes arrive twice or not at all. [Delivery Guarantees](/en/system-design/delivery-guarantees/).

**Read more:** [CQRS](https://martinfowler.com/bliki/CQRS.html) by Martin Fowler, with a clear warning about when not to use it.
