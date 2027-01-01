---
title: "Replication: Keep Copies of Your Data"
description: "Copy a database to a second machine, watch the copy fall behind, let it take over, and learn why a replica is not a backup."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [database, replication, postgresql, system-design]
---

You have three app servers, and one of them can fail without anybody noticing. But all three ask **one** database. If its disk breaks tonight, your whole app is down, and perhaps your data is gone.

**Replication** means that a second machine always keeps a copy of the database and follows every change. It helps when a machine fails, and it can share the work of reading. It also brings a surprise: for a moment, the copies can say different things.

You need [SQL Basics](/en/databases/sql-basics/).

## One writes, the others follow

In the most common form, there is one **primary** and one or more **replicas**:

```mermaid title="One primary, two replicas"
flowchart TD
  A["App servers"] -->|write| P[("Primary")]
  P -->|stream of changes| R1[("Replica 1")]
  P -->|stream of changes| R2[("Replica 2")]
  A -->|read| R1
  A -->|read| R2
```

- All **changes** go to the primary. So there is one place that decides the order.
- The primary writes each change into a log, and the replicas read this log and do the same.
- **Reading** is possible from all of them.

In other databases, you will find the words *leader* and *follower*, or in older texts *master* and *slave*.

## See it yourself

These outputs come from two PostgreSQL 19 servers, where the second follows the first. On the primary:

```sql
CREATE TABLE notes (id integer, text text);
INSERT INTO notes VALUES (1, 'Buy rice');
```

A moment later, on the replica, where nobody created a table:

```text
SELECT * FROM notes;
 id |   text
----+----------
  1 | Buy rice
(1 row)

INSERT INTO notes VALUES (2, 'Tea');
ERROR:  cannot execute INSERT in a read-only transaction
```

The table and the row have arrived. Writing is refused, because otherwise the two would go different ways.

(How to set it up is described in the [PostgreSQL documentation](https://www.postgresql.org/docs/current/warm-standby.html). With a database service, it is usually one click.)

## The copy is a little behind

Normally, a change reaches the replica in a few milliseconds. But a busy machine or a slow network can make it longer. To see this, the replica was told to stop applying changes. Then a second note was written on the primary. On the replica:

```text
SELECT * FROM notes;
 id |   text
----+----------
  1 | Buy rice
(1 row)
```

The tea is missing. When the replica goes on, it appears. This delay is called **replication lag**.

What does it mean for your app? Amina changes her name, and the page loads again. The change went to the primary, but the page reads from a replica that is half a second behind. She sees her old name and thinks that it did not work. So she does it again.

Ways to deal with it:

- **Read your own changes from the primary.** After somebody has saved something, send their reading to the primary for a few seconds.
- **Read what is important from the primary always**, such as the balance of an account.
- **Accept it** where nobody minds, such as the number of views.
- **Watch the lag**, and take a replica out if it is too far behind.

## Wait for the copy, or not?

When does the primary say "saved"?

| | **Asynchronous** | **Synchronous** |
|---|---|---|
| It answers | As soon as it has the change itself | When a replica has it too |
| Speed | Fast | Slower, each change waits for the network |
| The primary dies | The last changes may be lost | Nothing that was confirmed is lost |
| The replica dies | Nobody notices | Writing stops, unless there is another replica |

PostgreSQL is asynchronous unless you change it. For many apps, losing the last half second in a rare accident is acceptable. For payments, it may not be. You can also decide it for single transactions.

## When the primary fails

Then a replica is **promoted**: it stops following and becomes the new primary. In our test, the primary was stopped, and this was run on the replica:

```text
SELECT pg_promote();
 pg_promote
------------
 t
(1 row)

INSERT INTO notes VALUES (3, 'Salt');
INSERT 0 1
```

Now it accepts changes. This switch is called a **failover**. The command is easy, but the questions around it are not:

- **Is the primary really dead**, or is only the network between the two broken?
- **What if it comes back?** Then two machines believe that they are the primary, and both accept changes. This is called **split brain**, and putting the data together again is very painful. So the old one must be stopped reliably before the new one starts.
- **How does the app find the new one?** The address must point to it.
- **What was lost?** With asynchronous replication, perhaps the last changes.

This is why most teams should not build it themselves. Database services do it for you, usually within a minute or two. Whatever you use, **practise it once**, before it happens at night.

## A replica is not a backup

This is the most expensive misunderstanding. Somebody runs this on the primary by mistake:

```text
DELETE FROM notes;
DELETE 2
```

And on the replica, less than half a second later:

```text
SELECT count(*) FROM notes;
 count
-------
     0
(1 row)
```

The replica did its job perfectly. It copied the mistake too.

| | Replica | Backup |
|---|---|---|
| Protects from | A broken machine | Mistakes, bugs, attacks |
| How old is it? | Milliseconds | Hours, or any moment that you choose |
| Ready to use | At once | After it has been restored |

You need both. Good backups let you go back to **one particular moment**, such as 14:03, just before the mistake. Keep them in another place, and with another account than the database. And restore one regularly, or you do not know whether it works.

## Does it make the database faster?

For **reading**, yes. If your app reads much more than it writes, as most do, replicas can share this work. Writing to the primary and reading from the replicas is called **read-write splitting**. Somebody has to decide for each query where it goes: your code, the database library or a proxy in between. And then the delay from above becomes your business.

For **writing**, no. Every replica has to do all the changes as well. If one machine cannot handle the writes any more, you have to split the data over several machines, so that each has only a part. This is called **sharding**, and it is much more work. Before that, try the simpler things: [indexes](/en/databases/database-indexing/), a [cache](/en/system-design/caching/), a larger machine.

There are also systems in which several machines accept writes. They must then solve conflicts: what if two people change the same row in two places? Use them only if you have a good reason.

## Common mistakes

- **"We have a replica, so we need no backup."**
- **All reading goes to replicas**, and people do not see what they have just saved.
- **A failover that nobody has ever tried.**
- **The replica in the same rack or building** as the primary. One power cut stops both.
- **A replica that is too small.** After a failover, it has to carry everything.

## Summary

- A replica follows every change of the primary, so that a second machine is ready.
- Replicas can share the reading, but not the writing.
- They can be behind, so read your own changes from the primary.
- A failover makes a replica the new primary, and there must never be two.
- A replica copies mistakes too. You still need backups.

## Check yourself

> [!QUESTION] Somebody deletes a table by mistake. You have two replicas. What helps you?
>
> - [ ] The first replica
> - [ ] The second replica, because it is always slower
> - [x] A backup
>
> The replicas have deleted the table as well, usually within milliseconds. Only a copy from before the mistake can bring it back.

> [!QUESTION] A user saves a new address, and the next page shows the old one. A few seconds later it is right. What happened?
>
> - [x] The page was read from a replica that was behind
> - [ ] The address was saved twice
> - [ ] The primary has failed
>
> The change was on the primary, and had not reached the replica yet. After a change, read this user's data from the primary for a short time.

> [!QUESTION] Your app writes so much that the database cannot keep up. Do more replicas help?
>
> - [ ] Yes, they share all the work
> - [x] No, each of them has to do all the writes too
> - [ ] Only if they are synchronous
>
> Replicas share the reading. Synchronous ones even make writing slower, because the primary waits for them.

> [!QUESTION] Why is it dangerous if the old primary comes back after a failover?
>
> - [ ] It deletes the data of the new one
> - [ ] It makes the network slower
> - [x] Both could accept changes, and the data goes two ways
>
> Some orders would be in one database and some in the other. Therefore the old one must be shut out reliably, before the new one takes over.

**Next:** not everything has to happen while a person waits: [Background Jobs and Queues](/en/backend/background-jobs-and-queues/).

**Read more:** the chapter on [high availability and replication](https://www.postgresql.org/docs/current/high-availability.html) in the PostgreSQL documentation compares the possible ways.
