---
title: "Recover a Data Platform After a Disaster"
description: "Somebody deletes the wrong folder, or a faulty job has been writing nonsense for six weeks. Which parts you need to save, which you only calculate again, and in what order everything comes back."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, reliability, backup, disaster-recovery]
draft: true
---

A script is to delete old test data. A variable is empty, and so it deletes everything. "No problem", says somebody, "the storage has three copies." All three are empty. Copies protect against broken disks. They carry out a deletion in all three places very reliably.

The second kind of disaster is quieter: a job has been calculating the discount wrongly for six weeks. Nothing is missing, everything is there, and everything built on it is wrong.

For apps, there is a lot of experience with [backups](/en/cloud-devops/backups/). A data platform is different: larger, but much of it can be **calculated again**. If you know what, you save a fortune.

## What can happen?

| Case | How likely | What helps |
|---|---|---|
| Somebody deletes or overwrites something | Very | Snapshots, versions, separate rights |
| A job writes nonsense for weeks | Very | Raw data, calculate again |
| Account taken over, everything encrypted or deleted | Rare, fatal | Copy in **another** account, unchangeable |
| A cloud region is down | Rare | Second region, or wait |
| Provider blocks the account | Very rare | Copy elsewhere |

The first two make up almost all real cases. Many plans are only about the fourth.

## Not everything is equally important

Go through the parts, and ask one question: **if it is gone, where does it come from again?**

```mermaid title="Only what cannot be made again needs a real backup"
flowchart LR
  A["Raw data"] -->|"calculate"| B["Cleaned"] -->|"calculate"| C["Finished"]
  A -.- A1["Cannot be fetched again?<br/><b>Must be saved</b>"]
  B -.- B1["Code in Git<br/>+ raw data = back"]
  C -.- C1["Snapshots are enough"]
```

| Part | From where? | So |
|---|---|---|
| Raw data that the source still has | Fetch again | Keep, no expensive backup |
| **Raw data that no longer exists anywhere** (clicks, sensors, old API states) | Nowhere | **The most important backup** |
| Cleaned and finished tables | Calculate again | Snapshots for the fast way |
| Transformations | Git | Git at a second place |
| **Catalogue and metadata** | Without them, the lakehouse is a heap of files | Back up daily |
| **Rights, roles, masks** | Often nowhere | As code |
| Dashboards | Often only in the tool | Export them automatically |
| State of the orchestrator: what has already run? | Hard to reconstruct | Back up daily |
| Positions of the streams | Checkpoints | Keep several |
| **Entries by hand** (budget, assignments) | Nowhere | Easily forgotten! |

The bold rows are those that are missing in most plans.

But beware of "we'll just calculate it again". **How long does it take**, and what does it cost? Three years of history on a warehouse can take two weeks and cost five figures. Work it out: take one month, measure, multiply. If it takes too long, that table does need a backup too.

## How quickly, how much?

Two numbers for each important table, decided by those who use it:

- **How long** may it be missing? (*RTO*)
- **How much** may be lost? (*RPO*)

Put it into classes, not a value for each table:

| Class | Example | Back in | Loss |
|---|---|---|---|
| A | Orders of the day, data for the monthly report | 4 hours | 1 hour |
| B | Marketing, product analysis | 2 days | 1 day |
| C | Experiments, old reports | When there is time | Everything |

Usually less than a tenth of the tables is in class A. More about these two numbers: [Disaster Recovery](/en/cloud-devops/disaster-recovery/).

## Protection against your own people

Against the most frequent case, simple things help:

- **Time travel:** warehouses and lakehouse tables keep old states. For the important ones, set the time to at least 7 days, because many mistakes are only noticed after the weekend.
- **Versions in the object storage**, so that deleting only hides.
- **Separate rights:** the job that writes may not delete files for good. Clean-up jobs have their own role.
- **A lock:** for the backup, *Object Lock* or something similar. Nobody can delete it before the deadline, not even an administrator.
- **Another account** for the backup, with other passwords. Otherwise, whoever takes over the first one also has the copy.
- **Protection in scripts:** if the variable is empty, stop. If more than 5 % of the rows would disappear, stop and ask.

```sql title="guard.sql"
-- before the exchange: is the new table plausible?
SELECT CASE
  WHEN (SELECT count(*) FROM orders_new) < 0.95 * (SELECT count(*) FROM orders)
  THEN error('orders_new is more than 5 % smaller than orders, stopped')
END;
```

> [!IMPORTANT]
> Backups also contain personal data. They need a deadline, encryption, and a list "deleted after this date", which is applied after every restore. Otherwise you bring back customers who had asked to be deleted.

## The quiet disaster

For six weeks, the discount was wrong. Nothing crashed. The way back:

1. **Stop** what continues to spread it. Reports get a notice: "Turnover since 14 November is wrong, we are working on it." This notice is more important than speed.
2. **Limit it:** since when? Which commit? Which columns?
3. **Follow it:** which tables, reports, exports and models depend on it? Without [lineage](/en/data-engineering/data-catalogues-and-lineage/), this takes days.
4. **Repair** the logic, with a test that would have found the mistake.
5. **Calculate again beside it**, not over it: `orders_fixed`. Compare with the old one: where does it differ, and is it **only** where it should?
6. **Exchange** and work through everything that depends on it, in order. ([Backfills](/en/data-engineering/incremental-loads-and-backfills/))
7. **Inform** whoever has already used the wrong numbers. What has left the house (invoices, reports to authorities, prices) needs its own correction.

This only works if the raw data is still there, unchanged. That is the reason for keeping it.

## The order

If everything is gone, everything calls at once. Decide beforehand:

1. Access and rights. Without them, nobody can do anything, or everybody can do everything.
2. Storage and catalogue.
3. Raw data, and **switch on taking in again**, so that nothing further gets lost.
4. Orchestrator, with all jobs **stopped**. If it starts with 400 overdue jobs, that is the second disaster.
5. Class A, from the source to the report, one path after another.
6. Check: number of rows, sums, comparison with the source.
7. Then B. Tell C that it will take a while.

The third point is easily forgotten: sources often only keep their data for a few days. Kafka for seven, for example. Whoever takes ten days to repair loses three for ever.

## Practise it

A backup that has never been restored is a rumour. Twice a year:

- **Small:** one important table is "gone". Somebody who did **not** build it brings it back, only with the instructions. With a stopwatch.
- **Large, once a year:** a class A path into an empty account.

Afterwards, you know the real time, and which password was only on the laptop of a colleague. Write it into the instructions, and keep the instructions somewhere that is **not** down at the same time.

And check automatically: does last night's backup exist, is it about as large as yesterday's, and can a sample be read?

## Second region: do you need it?

It doubles a large part of the costs. Ask: what happens to the company if the reports are missing for a day? For most, it is annoying, not fatal. Then a copy of the irreplaceable data in another region is enough, and the rest is set up from code within days.

It is different if machines decide with the data: prices, fraud, delivery. Then this **one** path deserves more, but not the whole platform.

## Common mistakes

- **Confusing copies with backups.**
- **Backing up everything equally**, and paying for things that can be calculated in an hour.
- **Forgetting the catalogue, the rights and the manual entries.**
- **The backup in the same account.**
- **Repairing over the wrong data**, without a comparison.
- **Never having practised.**

## Summary

- Ask for each part where it would come from again. Only what is irreplaceable needs a strong backup.
- Raw data without a source, the catalogue, rights and entries by hand are the forgotten ones.
- Mistakes by people and jobs are the normal case: snapshots, separate rights, checks before the exchange.
- In case of wrong data: stop, limit, follow, calculate beside it, compare, exchange, inform.
- An order for the return, taking in again early, and practise twice a year.

## Check yourself

> [!QUESTION] The object storage keeps three copies of every file. Somebody deletes a folder. What do you have?
>
> - [ ] Two remaining copies
> - [x] Nothing, unless versions or a separate backup exist
> - [ ] A copy in the other region, always
>
> Copies protect against broken hardware. A command to delete applies to all of them.

> [!QUESTION] Which data needs the best backup?
>
> - [ ] The tables behind the most-used dashboard
> - [ ] The largest tables
> - [x] Raw data that no source can deliver again
>
> Finished tables can be calculated from it. What was never stored elsewhere is lost for ever.

> [!QUESTION] A job has been calculating wrongly for six weeks. How do you repair the table?
>
> - [x] Calculate it again beside the old one, compare, and then exchange it
> - [ ] Correct the wrong rows by hand
> - [ ] Overwrite it immediately, as every minute counts
>
> The comparison shows whether only the wrong rows change. And if your repair is wrong too, the old state is still there.

> [!QUESTION] After a total failure, you start the orchestrator. What do you pay attention to?
>
> - [ ] That all jobs start immediately
> - [x] That the jobs are stopped at first, and are switched on in order
> - [ ] That it is the newest version
>
> Otherwise, hundreds of overdue jobs start at the same time, on tables that are not back yet, and write empty results.

**Next:** in step three, you had to know what depends on what. [Data Catalogues and Lineage](/en/data-engineering/data-catalogues-and-lineage/).

**Read more:** [Safe Reruns](/en/data-engineering/safe-reruns/), the property without which no recovery works.
