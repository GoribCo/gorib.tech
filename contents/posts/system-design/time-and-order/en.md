---
title: "Time and Order in Distributed Systems"
description: "Two servers write at 14:05:00.120 and 14:05:00.118. Which came first? You cannot know from this. Why clocks lie, how counters bring order, and what to use in practice."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [distributed-systems, time, system-design, architecture]
draft: true
---

A customer changes their address on the phone, and shortly afterwards corrects a typing mistake on the laptop. The two requests land on two servers. Both write the time next to it, and "the last one wins".

The corrected address disappears. The clock of the second server was 200 milliseconds slow. According to the data, the correction came **before** the mistake.

Nobody did anything wrong. The mistake is the assumption that there is **one** time on which all computers agree. There is not.

## Why clocks lie

Every computer has a small quartz. It runs a little too fast or too slow, and differently with heat. So the computers regularly ask a time server (NTP) and correct themselves. In a data centre, they usually differ by a few milliseconds or less. But:

- The time can **jump back** when it is corrected. An event then gets an earlier time than the one before it.
- A server without a connection drifts away slowly, and nobody notices.
- A virtual machine that was paused wakes up with the time of yesterday.
- Phones and laptops of users can show **anything**.

So there are two kinds of clocks in every computer, and mixing them up is a common mistake:

| | Time of day | Monotonic clock |
|---|---|---|
| Question | What time is it? | How much time has passed? |
| Can jump back | Yes | No |
| Comparable between computers | Roughly | Not at all |
| Node.js | `Date.now()` | `performance.now()` |
| Python | `time.time()` | `time.monotonic()` |

**Measure durations with the monotonic clock.** Otherwise, one day a request will have taken −40 ms, or a timeout an hour.

## What does "before" mean?

In 1978, Leslie Lamport had a thought that solves the problem: often we do not need the time at all. We need to know **what could have influenced what**.

*A* came before *B* if

- both happened on the same computer, A first, or
- A sent a message, and B is its arrival, or
- there is a chain of such steps between them.

If there is no chain, then **neither knew of the other**. They are *concurrent*. That has nothing to do with the clock: one can have happened three hours before the other.

```mermaid title="The laptop knows of the first change. The second one on the phone happened without knowing"
sequenceDiagram
  participant P as Phone
  participant L as Laptop
  P->>P: 1. address "Main Str 5"
  P->>L: is copied
  L->>L: 2. correct to "Main Str. 5"
  Note over P: no connection
  P->>P: 3. change to "Park Road 9"
  Note over P,L: 2 and 3 did not know of each other: conflict
```

## Counting instead of looking at the clock

**Lamport clock:** each computer has a counter. Before each event: +1. With each message, the counter travels along, and the receiver takes the larger one, + 1. If A came before B, then A has the smaller number. Cheap: a single number. But the reverse does not hold: from "5 is smaller than 7", it does **not** follow that 5 influenced 7.

**Version vector:** if you want to **recognise** conflicts, each one remembers a counter for **everybody**:

```python title="clocks.py"
class Node:
    """Counts its own events, and remembers what it has heard of the others."""
    def __init__(self, name):
        self.name, self.seen = name, {}

    def event(self):
        self.seen[self.name] = self.seen.get(self.name, 0) + 1
        return dict(self.seen)

    def receive(self, stamp):
        for name, count in stamp.items():
            self.seen[name] = max(self.seen.get(name, 0), count)
        return self.event()

def compare(a, b):
    names = a.keys() | b.keys()
    a_knows_b = all(a.get(n, 0) >= b.get(n, 0) for n in names)
    b_knows_a = all(b.get(n, 0) >= a.get(n, 0) for n in names)
    if a_knows_b and b_knows_a: return "the same"
    if a_knows_b: return "b came before a"
    if b_knows_a: return "a came before b"
    return "at the same time: neither knew of the other"
```

The situation from above, tried out:

```text
first   = phone changes                      {'phone': 1}
second  = laptop has received it, changes    {'phone': 1, 'laptop': 1}
offline = phone changes without a connection {'phone': 2}

first  / second :  a came before b
second / offline:  at the same time: neither knew of the other
```

The first pair is harmless: the laptop knew the old version and changed it. The second is a real conflict. No clock in the world could tell you who is "right". But now you **know** that there is one, instead of silently losing a change.

## What do you do with a conflict?

1. **Last one wins** (by the clock). Simple, and one change is lost. Fine for "last seen". Not for addresses, and never for money.
2. **Join:** two lists of tags become one. There are data structures that can be built so that joining always gives the same result (CRDTs), for texts, counters and sets.
3. **Ask:** "There are two versions. Which one is right?" As in Git.
4. **Avoid:** each piece of data has **one** place that decides about it. Then there is an order, because everything goes past there.

The fourth is the right one in most cases. It is also the reason why a database with **one** leader is so convenient: the order is that of the log.

## In practice

You rarely have to build a vector clock. But you make decisions about time almost every week:

**A number instead of a time.** If a row changes, count a `version` up. Whoever writes says which one they have seen:

```sql
UPDATE customer SET address = $1, version = version + 1
WHERE id = $2 AND version = $3;     -- 0 rows: somebody was faster
```

This is a clock for one row, and it never lies. (See [Locks](/en/databases/locks-and-deadlocks/).)

**Let one place give the time.** If times have to be comparable, take them from the database (`now()`), and not from ten app servers. Never trust the time of a phone. Store it as well if you like, but under a name such as `client_time`.

**Do not order by time alone.** Two rows with the same millisecond have no order. Add something that is unique: `ORDER BY created_at, id`.

**Ids that can be sorted** (UUIDv7) contain the time at the beginning. That is practical for the [index](/en/databases/database-indexing/), and gives a *rough* order. Do not derive from it that one thing really happened before another.

**A gap for "everything since".** "Give me all rows with `changed_at` > last time" loses rows. A transaction that began earlier can become visible **later**, with an older time. Go back a few minutes and accept duplicates, or read the log ([change data capture](/en/data-engineering/change-data-capture/)).

**In logs and traces**, the times of different computers are only roughly in order. If an answer arrives "before" the question, it is a clock. The trace knows the real order, because each step names its parent.

## Locks with a time limit

A dangerous classic. A process gets a lock for 30 seconds ("I am processing invoice 7"). Then it stands still for 40 seconds, because of garbage collection or a paused machine. In the meantime, the lock has expired, and somebody else has it. The first one wakes up, **notices nothing**, and writes.

The time limit cannot prevent this, since the first process does not know how long it slept. What helps is a number again: with each lock comes a number that keeps growing (*fencing token*). Whoever writes shows it, and the storage refuses smaller numbers than it has already seen.

```mermaid title="The number protects, not the clock"
sequenceDiagram
  participant A as Process A
  participant L as Lock service
  participant S as Storage
  A->>L: lock?
  L-->>A: yes, number 33
  Note over A: stands still for 40 s
  participant B as Process B
  B->>L: lock?
  L-->>B: yes, number 34
  B->>S: write, 34
  S-->>B: fine
  A->>S: write, 33
  S-->>A: refused, I have seen 34
```

## And very precise clocks?

Some databases use hardware with atomic clocks and GPS, and know for each time **how imprecise** it is at most (Google's Spanner does this, and there are offers in the clouds). They wait for this small uncertainty to pass, and can then really order by time. Others combine clock and counter (*hybrid logical clocks*). That is good to know when you choose a database. You do not want to build it yourself.

## Common mistakes

- **"The last one wins"** without knowing who loses.
- **Measuring durations with the time of day.**
- **Trusting the time of the user's device.**
- **Fetching "everything since the last time"** without an overlap.
- **Locks with a time limit** as the only protection.
- **Reading causes from log times** of different servers.

## Summary

- There is no common time. Clocks drift, and can jump back.
- "Before" means: could have known of it. Without a chain of messages, two events are concurrent.
- Counters and version vectors show order and conflicts, and clocks do not.
- In practice: version numbers, one place that decides, and an additional unique column when sorting.
- Protect locks with increasing numbers, and not only with a time limit.

## Check yourself

> [!QUESTION] Server A notes 14:05:00.120, and server B 14:05:00.118. What came first?
>
> - [ ] The event on B
> - [ ] The event on A
> - [x] You cannot know from this
>
> The clocks may differ by more than two milliseconds. You need a chain of messages, or one place that decides.

> [!QUESTION] What do you measure the duration of a request with?
>
> - [x] With a monotonic clock, such as `performance.now()`
> - [ ] With `Date.now()`
> - [ ] With the time of the user
>
> The time of day can be corrected in between, even backwards. The monotonic clock only runs forwards.

> [!QUESTION] Two versions have the vectors {phone: 2} and {phone: 1, laptop: 1}. What does this mean?
>
> - [ ] The first is newer, because 2 is larger than 1
> - [x] Neither knew of the other. It is a conflict
> - [ ] Both are the same
>
> The first knows more of the phone, and the second more of the laptop. So neither contains the other.

> [!QUESTION] A process has a lock for 30 seconds, and stands still for 40. What reliably prevents harm?
>
> - [ ] A lock for 60 seconds
> - [ ] Checking the clock before writing
> - [x] A growing number that the storage checks when writing
>
> Between the look at the clock and the writing, it can stand still again. The storage decides at the moment of writing.

**Next:** how do several servers agree on an order, even if some of them fail? [Consensus: How Raft Keeps Servers in Agreement](/en/system-design/consensus-and-raft/).

**Read more:** Lamport's paper [Time, Clocks, and the Ordering of Events](https://lamport.azurewebsites.net/pubs/time-clocks.pdf), from 1978, and surprisingly readable.
