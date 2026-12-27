---
title: "Backups: Test the Restore, Not Only the Copy"
description: "Make a backup of a PostgreSQL database, delete everything on purpose, bring it back, and turn that into a check that runs by itself."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [backups, postgresql, reliability, devops]
draft: true
---

The backup has been running for two years, every night, and the log says "done". Then somebody deletes the wrong table. You take the newest file, and it is empty. All of them are: since a change of the password, the program could not read anything any more.

Nobody needs a **backup**. What people need is a **restore**. In this post you do both, and then let a machine check regularly that it still works.

You need [SQL Basics](/en/databases/sql-basics/) and [Shell Scripts](/en/operating-systems/shell-scripts/). The commands were run with PostgreSQL 19, but the ideas apply to all data.

## What does a backup protect against?

| What happens | Does a [replica](/en/databases/replication/) help? | Does a backup help? |
|---|---|---|
| A disk breaks | Yes | Yes |
| Somebody deletes a table | **No**, it copies the deletion | Yes |
| A bug destroys data over days | **No** | Yes, if you keep old ones |
| Somebody encrypts your server and demands money | **No** | Yes, if it lies somewhere else |
| The provider closes your account | **No** | Yes, if it lies somewhere else |

## Two questions first

Before you choose a tool, ask those to whom the data belong:

1. **How much may be lost?** A day? An hour? Nothing? This is called **RPO** (recovery point objective).
2. **How long may it take** until everything runs again? This is called **RTO** (recovery time objective).

```mermaid title="Two questions about one accident"
flowchart LR
  A["Last backup<br/>02:00"] -->|"lost: 12 hours (RPO)"| B["Accident<br/>14:00"]
  B -->|"down: 3 hours (RTO)"| C["Everything runs<br/>17:00"]
```

With one backup each night, you lose up to 24 hours. For a club, that is fine. For a shop, it may be too much. The answer decides the effort.

## Make a backup

```bash
pg_dump --format=custom --file=shop.dump shop
```

`pg_dump` writes the structure and all rows into a file, while the database goes on working. The file fits to one moment, even if people are saving things in the meantime.

A look at what is in it, without restoring anything:

```text
$ pg_restore --list shop.dump
226; 1259 16386 TABLE public orders postgres
3465; 0 16386 TABLE DATA public orders postgres
3472; 0 0 SEQUENCE SET public orders_id_seq postgres
3310; 2606 16395 CONSTRAINT public orders orders_pkey postgres
```

(Shortened.) `pg_dump` saves **one** database. Users and their passwords belong to the whole server. For those, there is `pg_dumpall --globals-only`.

## Now the accident

```text
shop=# DELETE FROM orders;
DELETE 1000
```

A `WHERE` was forgotten. A thousand orders are gone.

**Do not restore over the damaged database.** Perhaps the dump is broken, and then you have nothing at all. Restore **beside** it:

```bash
createdb shop_check
pg_restore --dbname=shop_check --exit-on-error shop.dump
```

And look:

```text
$ psql shop_check -c "SELECT count(*), sum(amount), max(id) FROM orders"
 count |  sum  | max
-------+-------+------
  1000 | 24500 | 1000
```

Everything is there. Does it also work? A new order gets the right next number:

```text
$ psql shop_check -c "INSERT INTO orders (product, amount) VALUES ('Tea', 5) RETURNING id"
  id
------
 1001
```

Now you can copy the missing rows back, or let the app use the restored database. What happened after the backup is lost, unless you can find it somewhere else, for example in emails or at the payment service.

## What a broken backup looks like

We cut a dump off in the middle, as if the disk had been full:

```text
$ pg_restore --dbname=b broken.dump
pg_restore: error: could not read from input file: end of file
$ echo $?
1
```

You see it only when you **try**. The file existed, it had a date and a size, and it looked like the others.

## Let a machine try it

This script makes a backup, restores it into an empty database and asks a question. Only then does it count as a backup:

```bash title="backup-and-check.sh"
#!/usr/bin/env bash
set -euo pipefail

file="shop-$(date +%Y-%m-%d).dump"
pg_dump --format=custom --file="$file.part" shop

dropdb --if-exists shop_check
createdb shop_check
pg_restore --dbname=shop_check --exit-on-error "$file.part"

newest=$(psql -At shop_check -c "SELECT count(*) FROM orders")
if [[ "$newest" -lt 1 ]]; then
  echo "The backup contains no orders" >&2
  exit 1
fi

mv "$file.part" "$file"
echo "$file is good: $newest orders"
```

Choose a question that would notice real trouble. "Is there an order from the last 24 hours?" is even better than "Are there any?", because it also notices a backup that has been old for weeks.

Run the check on **another** machine, if you can. In that way you also learn whether everything is there that one needs for a restore.

And let somebody know if it does **not** run. A service that [expects a sign of life](/en/data-engineering/schedule-a-pipeline/) is the best way.

## Where to put it? 3-2-1

An old rule that is still good:

- **3** copies of the data (the original counts),
- on **2** different systems,
- **1** of them in another place.

Today, one adds: one of them should be **unchangeable**. Many object storages can lock a file for a certain time, so that nobody can delete it, not even an administrator. This protects against attackers, who look for the backups first.

So the backup needs its **own account** with its own access. If your server may only write new files there, and not delete any, an attacker on this server cannot destroy the old ones.

Encrypt it if it leaves your hands, and keep the key **not only** on the server that you want to rescue.

## How long?

Mistakes are often noticed late. A usual plan is: 7 daily, 4 weekly, 12 monthly ones. But also consider the law: personal data that must be deleted may not live on in backups forever. Set an end, and write it down.

## When a day is too much

`pg_dump` gives you single points in time. PostgreSQL can also save every change continuously. Then you can go back to **any** moment, for example to 13:59, one minute before the accident. This is called **point-in-time recovery**, and is [described here](https://www.postgresql.org/docs/current/continuous-archiving.html).

Most database services offer it with one click. Look: is it switched on? For how many days? And does the service delete the backups **together with the database** if somebody deletes that? Then you need one outside as well.

## It is not only the database

What else would you need if everything burned down tonight?

- Uploaded files
- Settings and secrets (in a password manager)
- The description of the servers ([as code](/en/cloud-devops/infrastructure-as-code/))
- Access to the domain, the cloud and GitHub
- **The instructions.** And they may not lie only on the server that is gone

Once or twice a year, play it through: a new empty server, only the instructions and the backup. Take the time. This number is your real RTO, and usually it is larger than you thought.

## Common mistakes

- **Never having restored anything.**
- **The backup on the same disk**, or in the same account.
- **No alarm when it stops.**
- **Only the newest one.** If the mistake is two days old, it is in there too.
- **Restoring over the original** before the backup has been checked.
- **Only one person knows how it works.**

## Summary

- A backup is good only when the restore has been tested.
- First ask how much may be lost, and how long it may take.
- Restore beside the damaged database, and check before you switch.
- Keep a copy in another place, with its own access.
- Practise the whole case regularly, and measure the time.

## Check yourself

> [!QUESTION] The backup program has reported "done" every night for a year. What do you know?
>
> - [ ] That you can restore the data
> - [x] Only that the program ended without an error
> - [ ] That no data were lost
>
> Whether the file is complete and contains the right things, you see only when you restore it. Do that automatically.

> [!QUESTION] The backup runs at 2:00. At 14:00, somebody deletes all orders. What is lost at most?
>
> - [x] The orders since 2:00
> - [ ] Nothing
> - [ ] All orders of the last week
>
> Up to 2:00, everything is in the backup. If 12 hours are too much, you need more frequent backups, or continuous saving of the changes.

> [!QUESTION] You have the dump and the damaged database. What is the first step?
>
> - [ ] Delete the damaged database
> - [ ] Restore over the damaged database
> - [x] Restore into a new database, and check it there
>
> If the dump is broken, you still have what remains of the original. Only when the copy is good do you switch.

> [!QUESTION] An attacker has taken over your server. Which backup is still safe?
>
> - [ ] The one on a second disk of the server
> - [x] The one in another account, where the server cannot delete anything
> - [ ] The replica
>
> What can be reached and deleted from the server, the attacker can delete too. The replica takes over every change, also the bad ones.

**Next:** you now have all the pieces. Put them together: [Build a DevOps Portfolio Project](/en/cloud-devops/devops-portfolio-project/).

**Read more:** the chapter on [backup and restore](https://www.postgresql.org/docs/current/backup.html) in the PostgreSQL documentation.
