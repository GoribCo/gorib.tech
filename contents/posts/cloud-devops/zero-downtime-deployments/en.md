---
title: "Zero-Downtime Deployments and Migrations"
description: "Old and new code run side by side for minutes, and one harmless ALTER TABLE can stop the whole site. Release while people are using it, and nobody notices."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [deployment, postgresql, migrations, devops]
draft: true
---

Every release at 3 in the morning, with a page "We will be right back". Some teams still live like this. It is not only unpleasant. It also means that they release rarely, and therefore each time a lot at once, which goes wrong more often.

The better way: release in the middle of the day, while people are ordering, and nobody notices. For this, you need two things: changing the **program** and changing the **database** without a break. The second is harder.

You need [A Deployment Pipeline](/en/cloud-devops/deployment-pipeline/), [Database Migrations](/en/databases/database-migrations/) and [Locks](/en/databases/locks-and-deadlocks/).

## The program: one after the other

If you have two or more instances behind a [load balancer](/en/system-design/load-balancing/), you replace them one by one:

| Method | How | Good to know |
|---|---|---|
| **Rolling** | One instance after the other | Simple. Old and new run at the same time |
| **Blue-green** | Build a complete second set, then switch over | Back in seconds. Double the servers for a short time |
| **Canary** | First 5 % of the visitors, then more | Finds mistakes with little damage. Needs good [measurements](/en/backend/observability/) |

Two details decide whether really nobody notices:

**Ready?** A new instance gets requests only when it can answer. For this, the load balancer asks an address such as `/ready`, which also checks whether the database can be reached.

**Say goodbye politely.** When an old one is stopped, it gets the signal `SIGTERM`. It must finish what it has begun:

```js title="server.mjs"
let stopping = false
app.get('/ready', (req, res) => res.status(stopping ? 503 : 200).end())

process.on('SIGTERM', async () => {
  stopping = true                                      // 1. "Send me nobody new"
  await new Promise(done => setTimeout(done, 5_000))   // 2. until everybody knows
  server.close(async () => {                           // 3. finish the open ones
    await pool.end()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 25_000).unref()    // 4. but not for ever
})
```

Step 2 looks strange, but is necessary: the load balancer needs a few seconds until it notices, and still sends requests until then.

## Old and new at the same time

With **every** one of these methods, there are minutes in which both versions run and use **the same database**. From this follows the most important rule:

> [!IMPORTANT]
> Every change to the database must work with the **old** code **and** with the new one. Otherwise you break the version that is still running, and you cannot go back either.

## Rename a column, in five steps

`ALTER TABLE person RENAME COLUMN name TO full_name` takes a millisecond. In the same moment, every request of the old code fails, because it looks for `name`.

So [expand and contract](https://martinfowler.com/bliki/ParallelChange.html):

```mermaid title="Each step can go online alone"
flowchart TD
  A["1. Add the new column,<br/>empty"] --> B["2. Code writes to both,<br/>reads the old one"]
  B --> C["3. Fill the old rows,<br/>in small portions"]
  C --> D["4. Code reads the new one,<br/>still writes to both"]
  D --> E["5. Code uses only the new one,<br/>then remove the old column"]
```

Each step is a release of its own, and from each you can go back. Yes, that is five instead of one. For a small internal table at night, you do not need it. For the table that everything depends on, it is the price for not having an interruption.

And ask first: does it have to be renamed at all? Often the name in the code is enough.

**Fill in portions**, not everything at once:

```sql
UPDATE person SET full_name = name
WHERE id > $1 AND id <= $1 + 5000 AND full_name IS NULL;
```

One large `UPDATE` over ten million rows holds locks for minutes and lets the table swell. Small portions with short pauses disturb nobody.

## The trap: a quick command that stops everything

`ALTER TABLE person ADD COLUMN phone text` is done in a moment, even with a billion rows. But for this moment, it needs the table **for itself alone**. And if a long report is reading right now, it has to wait.

The bad part: **everybody who comes after it queues up behind it.** Measured with a transaction that was open for two seconds:

| | A simple `SELECT` of one row |
|---|---|
| Normally | Under 1 ms |
| While the `ALTER TABLE` waits | **2,029 ms** |

If the report takes ten minutes, your site is down for ten minutes, because of a command that needs one millisecond.

The solution is a limit for the waiting:

```sql
SET lock_timeout = '500ms';
ALTER TABLE person ADD COLUMN phone text;
-- ERROR: canceling statement due to lock timeout
```

It gives up, everybody else goes on, and you try again a little later. Put this line into **every** migration, and a loop with some attempts around it.

## Which changes are dangerous?

For PostgreSQL:

| Change | Problem | Better |
|---|---|---|
| Add a column | Only the short lock | With `lock_timeout` |
| Create an index | Blocks all **writing** while it is being built | `CREATE INDEX CONCURRENTLY` |
| `NOT NULL` on an existing column | Reads everything under a lock | First `CHECK (… IS NOT NULL) NOT VALID`, then `VALIDATE`, then `SET NOT NULL` |
| Foreign key | The same | `NOT VALID`, then `VALIDATE CONSTRAINT` |
| Change the type | Often writes the whole table anew | A new column, as above |
| Remove a column | The old code still looks for it | Only after the code no longer uses it |

With an index on 2 million rows, the difference was clear:

| | A write during that time waited |
|---|---|
| `CREATE INDEX` | 3,195 ms |
| `CREATE INDEX CONCURRENTLY` | 3 ms |

Building it took about 3.3 seconds in both cases. `CONCURRENTLY` cannot run inside a transaction, though, and if it stops, an invalid index remains that you have to remove.

## Migration and code: which first?

- **Adding** something: first the migration, and then the code that uses it.
- **Removing** something: first the code that no longer uses it, and then the migration.

So these are always two releases. Tools such as `squawk` read your migrations in the pipeline and warn of dangerous commands.

And do not let the migration run when each instance starts. With four instances, four try it at once. It is a step of its own in the pipeline, before the new code.

## Separate release and switching on

"Deployed" does not have to mean "visible". With a **feature flag**, the new code goes online switched off:

```js
if (await flags.isOn('new-checkout', user)) return newCheckout(user)
return oldCheckout(user)
```

Then you switch it on for yourself, for 5 %, for all. If something is wrong, you switch it off, in seconds and without a release. But every flag is a fork in the code. Remove it when it is on for everybody, or you will soon have forty of them.

## Can you go back?

Going back must be **practised**, and quick: the previous version, without building again. It works only as long as the database suits it. That is exactly why you wait before removing the old column: some days, until you are sure.

If something has already been deleted, only a [backup](/en/cloud-devops/backups/) helps. So go forward rather than back in the database: a new small migration that repairs it.

## And with only one instance?

Then there is always a small gap, unless your hosting service starts the new one before it stops the old one. Many do that if there is a readiness check. For a small project, a few seconds are all right. Be honest about what you really need.

## Common mistakes

- **Migration and code change in one step** that depend on each other.
- **No `lock_timeout`.**
- **Ignoring `SIGTERM`**, and cutting off orders in the middle.
- **`/ready` that always says yes.**
- **Testing migrations on an empty database.** Take a copy with real amounts.

## Summary

- Replace instances one after the other, with a readiness check and a polite goodbye.
- During a release, old and new code run on the same database. Every change must suit both.
- Change in steps: add, write to both, fill, switch over, remove.
- One waiting `ALTER TABLE` holds up everybody. Set `lock_timeout`, and use `CONCURRENTLY`.
- Separate release and switching on with flags, and practise going back.

## Check yourself

> [!QUESTION] You remove a column and the code that uses it in the same release. What happens during the release?
>
> - [x] The old instances that are still running get errors
> - [ ] Nothing, both happen at the same time
> - [ ] The database refuses the change
>
> For some minutes, old and new versions run side by side. So first release the code without the column, and remove it in a later step.

> [!QUESTION] `ALTER TABLE … ADD COLUMN` takes one millisecond. Why can the site still stand still?
>
> - [ ] Because the new column is empty
> - [x] Because the command waits for a long query and everybody else waits behind it
> - [ ] Because all rows have to be written anew
>
> It needs the table alone for a moment. While it waits, it stands at the front of the queue, and nobody gets past. A `lock_timeout` prevents that.

> [!QUESTION] What does the server do first on `SIGTERM`?
>
> - [ ] Stop at once
> - [ ] Restart
> - [x] Report that it does not want any new requests, and finish the open ones
>
> So the load balancer sends new visitors to others, and nobody's order is cut off in the middle.

> [!QUESTION] A new index is to be created on a large table during the day. How?
>
> - [ ] `CREATE INDEX`, that is quick
> - [x] `CREATE INDEX CONCURRENTLY`
> - [ ] Delete the table and fill it again
>
> The normal command blocks all writing while it is being built. With `CONCURRENTLY`, it takes a little longer, but nobody has to wait.

**Next:** the technology works. Now to working together: [Code Review](/en/career/code-review/).

**Read more:** Martin Fowler on [parallel change](https://martinfowler.com/bliki/ParallelChange.html), the idea behind the five steps.
