---
title: "Consistency Models: What Readers Can Expect to See"
description: "You save a comment, reload the page, and it is gone. Five promises between 'always the newest' and 'some time or other', and how to keep the ones that people notice."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, distributed-systems, databases, consistency]
draft: true
---

You write a comment and click "Send". The page reloads. Your comment is not there. You write it again. Now there are two.

The database works correctly. You wrote to the primary, and the reloaded page read from a [replica](/en/databases/replication/) that was 200 milliseconds behind. Technically, all is fine. For you, the app is broken.

A **consistency model** is a promise: what may a reader see after somebody has written? Between "always the newest" and "some time or other", there are useful steps, and each costs a different amount.

You need [The CAP Theorem and PACELC](/en/system-design/cap-and-pacelc/).

## The two ends

**Strong** (linearizable): the system behaves as if there were only **one** copy. As soon as a write has been confirmed, everybody sees it, everywhere. The simplest for programmers, and the most expensive, because the copies must agree each time.

**Eventual:** if nobody writes any more, all the copies are the same **some time or other**. Until then, everything is possible: old values, and even a newer one first and then an older one. Cheap and quick. "Some time or other" is usually milliseconds, and minutes on a bad day.

Between them lies what people really notice.

## Four promises for one person

These four apply to **one** person. They say nothing about others, and that is why they are cheap.

| Promise | Without it, this happens |
|---|---|
| **Read your own writes** | Your comment is gone after reloading |
| **Never back in time** (monotonic reads) | 5 comments, reload, 4 comments, reload, 5 |
| **Writes in order** (monotonic writes) | You write "Hello" and "Correction: Hi", and "Hello" wins |
| **Writes follow what was read** | An answer appears for somebody who cannot see the question |

```mermaid title="Back in time: two copies, one a little slower"
sequenceDiagram
  participant A as You
  participant R1 as Copy 1 (up to date)
  participant R2 as Copy 2 (behind)
  A->>R1: Show comments
  R1->>A: 5 comments
  A->>R2: Reload
  R2->>A: 4 comments
  Note over A: "Was one deleted?"
```

**Causal consistency** takes the last promise further, for everybody: if B happened **because of** A, nobody sees B without A. A question before its answer. For things that have nothing to do with each other, the order does not matter. For chats and comments, that is often exactly what one wants.

## How to keep them

You rarely need a special database. These ways are enough in most apps:

### After writing, read from the primary for a while

```js title="choose.mjs"
const JUST_NOW = 5_000

export function chooseDatabase(session, { primary, replica }) {
  const justWrote = Date.now() - (session.lastWrite ?? 0) < JUST_NOW
  return justWrote ? primary : replica
}
```

With each write, `session.lastWrite` is set. Whoever has just changed something reads from the primary for 5 seconds. Everybody else reads from the copy. Since few people write, the primary is hardly loaded more. The weakness: if the copy is 10 seconds behind, it is not enough.

### Remember the position

More exact: after writing, the database tells you how far its log has got. In PostgreSQL, this is `pg_current_wal_lsn()`. You save this position in the session. Before reading from a copy, you ask whether it has already got that far (`pg_last_wal_replay_lsn()`). If not: wait briefly, or go to the primary. From PostgreSQL 19 on, there is a command for the waiting:

```sql
WAIT FOR LSN '0/306EE20' WITH (TIMEOUT '200ms');
```

### Always the same copy

If one person always gets the same replica (chosen by a hash of their id), they never go back in time. If it fails, they change to another, and it can happen once.

### Show what you know anyway

The browser **knows** what the person has just written. So show it at once, without asking the server again. This is the cheapest solution, and it feels fastest. But mark it if the saving fails.

### Return the new state

If `POST` answers with the complete new comment, the page need not read it again.

## Which one where?

| Situation | Needs |
|---|---|
| Last ticket, account balance, unique user name | Strong |
| Own profile, own comment | Read your own writes |
| Lists that one reloads | Never back in time |
| Chat, comments with answers | Causal |
| Number of likes, "people also bought" | Eventual |
| A right was withdrawn | Strong, or at most seconds |

Notice: only the first and the last line need the expensive thing. And there it is only about **deciding**. The number of free tickets on the overview page may be old, as long as the booking itself checks with the primary.

> [!IMPORTANT]
> Never decide on the basis of a value from a copy. Displaying is all right. "Is there still one free?" before the booking must be asked where it is written, best of all in the [same command](/en/databases/transactions-and-isolation/).

## When two write at the same time

With several places that accept changes (two data centres, or an app that works offline), there is one more question: **who wins?**

- **The last one wins.** Simple, but one of the two is silently lost. And "last" depends on clocks that never run exactly the same.
- **Notice it and ask.** Each version has a number. If both have changed version 5, that is a conflict, and a person decides. This is how Git does it.
- **Put it together by rules.** With a basket, take everything from both. For this, there are special data types, called **CRDTs**, which always lead to the same result, no matter in which order the changes arrive. Many tools for writing together work like this.

The simplest: avoid it. For each piece of data, let only **one** place accept changes.

## Clocks lie

It is tempting to decide the order by the time. But the clocks of two servers differ by milliseconds, and sometimes by seconds. A message that arrived later can have the earlier time. For the order, use **numbers** that one place gives out, and use the time only for showing it.

## Say it in the interface

Honest texts often cost less than technology:

- "Your change will be visible to everybody in a few minutes."
- "As of 14:05."
- "In progress" instead of "Done", as long as it is not certain.

People accept a delay if they know about it. They do not accept surprises.

## Test it

On your own computer, the copy is never behind. Therefore nobody notices the mistake until operation. PostgreSQL can slow down a replica on purpose:

```text title="postgresql.conf of the replica"
recovery_min_apply_delay = '3s'
```

Click through your app with it for ten minutes. You will find every place that relies on fresh data.

## Common mistakes

- **Sending all reads to replicas** without thinking about one's own changes.
- **Demanding strong consistency for everything.**
- **Deciding on the basis of a cache.**
- **Ordering by the clocks of different servers.**
- **"Eventually" without measuring** how long it takes. Watch the delay, and set an alarm.

## Summary

- A consistency model says what readers may see after a write.
- Four promises for one person cover most of what people notice.
- After writing: read from the primary for a while, remember the position, or show what is already known.
- Strong consistency is needed where something is decided.
- For the order, use numbers and not clocks.

## Check yourself

> [!QUESTION] Somebody changes their name, reloads, and sees the old one. Which promise is broken?
>
> - [ ] Never back in time
> - [x] Read your own writes
> - [ ] Causal consistency
>
> Their own change is not visible to them. It would help to read from the primary for some seconds after a write.

> [!QUESTION] The overview shows "3 seats free" from a copy that is 2 seconds old. Is that a problem?
>
> - [x] No, as long as the booking itself checks at the primary
> - [ ] Yes, nobody may ever see an old value
> - [ ] No, bookings may be based on it as well
>
> For displaying, a small delay is fine. The decision needs the current value, best of all in the same command as the change.

> [!QUESTION] A person sees 5 comments, then 4, then 5 again. What helps most simply?
>
> - [ ] A larger database
> - [ ] A more exact clock
> - [x] Always send this person to the same copy
>
> The copies are at different points. Whoever always asks the same one sees time only go forward, although perhaps a little late.

> [!QUESTION] Why should you not order messages by the time of the sender's device?
>
> - [ ] The time needs too much storage
> - [x] Clocks run differently, and one may be wrong by minutes
> - [ ] Times cannot be sorted
>
> An answer could then stand before its question. One place that gives out ascending numbers creates a clear order.

**Next:** the copy that is most often old is the cache: [Cache Problems](/en/system-design/cache-problems/).

**Read more:** the [map of consistency models](https://jepsen.io/consistency) by Jepsen, for when you want to know it exactly.
