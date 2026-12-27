---
title: "Open Table Formats: Apache Iceberg and Delta Lake"
description: "A folder full of Parquet files is not a table. What a small layer of metadata adds: transactions, changes of columns, travel through time, and one table for several tools."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, iceberg, delta-lake, lakehouse]
draft: true
---

Your data lie as Parquet files in a folder in the cloud. Cheap, open, and every tool can read them. Then a job that replaces yesterday crashes in the middle. Half of the files are new, and half are old. At this moment, a report is reading. What does it see? Both. Nobody knows which files belong together.

A folder is not a table. It has no transactions, no rules, and no memory. **Open table formats** add exactly that, with a clever idea: a **list** that says which files belong to the table right now.

You need [File Formats](/en/data-engineering/file-formats/) and [Partitioning](/en/data-engineering/partitioning-and-clustering/).

## The idea: a list of files

```mermaid title="Readers follow the pointer, and never the folder"
flowchart TD
  C["Catalog:<br/>'orders' → version 3"] --> M3["Version 3:<br/>files A, C"]
  M2["Version 2:<br/>files A, B"] -.-> A
  M3 --> A["A.parquet"]
  M3 --> F["C.parquet"]
  M2 -.-> B["B.parquet"]
```

- Data files are **never changed**, only added.
- Each change writes a new list (a **snapshot**).
- At the end, **one** pointer is moved: "The current version is now 3."

Moving the pointer is one step. Either it has happened or not. So a reader always sees a complete version, even if ten jobs are writing. A crash leaves behind a few files that nobody knows, and otherwise nothing. This is a [transaction](/en/databases/transactions-and-isolation/) on simple files.

If two writers want to move the pointer at the same time, one wins, and the second has to look again and try once more.

## Try it, without a cluster

```bash
pip install 'pyiceberg[sql-sqlite,pyarrow]'
```

```python title="orders.py"
import os
import pyarrow as pa
from pyiceberg.catalog.sql import SqlCatalog
from pyiceberg.types import StringType

os.makedirs('lake', exist_ok=True)
catalog = SqlCatalog('local', uri='sqlite:///lake/catalog.db',
                     warehouse='file://' + os.path.abspath('lake'))
catalog.create_namespace('shop')

first = pa.table({'id': [1, 2, 3], 'country': ['BD', 'BR', 'ES'], 'cents': [1200, 800, 2500]})
orders = catalog.create_table('shop.orders', schema=first.schema)
orders.append(first)
version_1 = orders.current_snapshot().snapshot_id

orders.append(pa.table({'id': [4], 'country': ['BD'], 'cents': [300]}))
orders.delete("country = 'BR'")

print(orders.scan().to_arrow().num_rows, 'rows now')
print(orders.scan(snapshot_id=version_1).to_arrow().num_rows, 'rows in version 1')

with orders.update_schema() as change:
    change.add_column('channel', StringType())
print(orders.scan().to_arrow().to_pylist()[0])
```

```text
3 rows now
3 rows in version 1
{'id': 1, 'country': 'BD', 'cents': 1200, 'channel': None}
```

Both times 3, but **different** ones: now 1, 3 and 4, and at that time 1, 2 and 3. Look into the folder `lake`: under `data` lie three Parquet files, and under `metadata` the lists. No server was started.

## What you get from it

**Transactions.** Replace a day, change rows, delete: all or nothing.

**`UPDATE`, `DELETE`, `MERGE`.** With bare Parquet files, you had to build that yourself. Important for [corrections](/en/data-engineering/incremental-loads-and-backfills/) and for [deleting a person's data](/en/data-engineering/personal-data-in-pipelines/).

**Travel through time.** "What did the table look like yesterday morning?" And if a job has destroyed something: put the pointer back. That takes seconds and not hours.

**Change columns.** Add, rename, reorder, without rewriting old files. Every column has a number internally, so that a rename does not break anything.

**Hidden partitions** (Iceberg). You say "divided by the day of `ordered_at`", and queries on `ordered_at` use it by themselves. Nobody has to know an extra column `day`. And the division can be changed later, for new data.

**Faster planning.** The list contains the smallest and largest values of each file. So the engine knows at once which it does not need, without having to list folders with 100,000 entries.

**Several tools, one table.** Spark writes, Trino and DuckDB read, the warehouse too. The data belong to **you** and not to a provider. That is probably the most important reason for the success of these formats.

## Which one?

| | Apache Iceberg | Delta Lake | Apache Hudi |
|---|---|---|---|
| Comes from | Netflix, now Apache | Databricks, now Linux Foundation | Uber, now Apache |
| Strength | Support by very many tools and clouds | Very good in Databricks and Spark | Many small changes |

The basic idea is the same in all of them, and they are getting closer to each other. So choose by your surroundings: what does your warehouse, your engine, your cloud support best? In Databricks, Delta is natural. If you begin without ties, Iceberg is supported most widely at the moment. Do not lose weeks over this question.

### And the catalog

Somebody must keep the pointer. That is the **catalog**: a service that knows "table `orders` → this list". For Iceberg, there is an open interface for it (REST), and several programs and cloud services that offer it. In our example, it was a SQLite file. The catalog also controls who may see what. So it is more important than it sounds, and the actual place where one can be tied to a provider again.

## The care that it needs

As nothing is ever overwritten, everything collects:

| Problem | Remedy |
|---|---|
| Many small files | **Merge** them regularly (compaction) |
| Old versions take up space | **Expire snapshots**, for example after 7 days |
| Files left behind by crashes | Remove orphan files |
| Many small deletions slow down reading | Included in merging |

Plan these jobs from the **first day**. Many services do it automatically. Look at whether yours does.

> [!WARNING]
> Never delete files in the folder by hand, and do not copy any in. The list then says something different from reality, and the table is broken. Always use the commands of the format.

Another consequence: a deleted row is still in the old files until the old versions have expired. For a [duty to delete](/en/data-engineering/personal-data-in-pipelines/), it is not enough to write `DELETE`.

## When do you need it?

**Not** if a warehouse or a PostgreSQL holds all your data and that works. They have all of this inside.

**Yes** if you have a [data lake](/en/data-engineering/warehouse-lake-lakehouse/) with files that change, if several tools should use the same data, or if a warehouse becomes too expensive for the large raw amounts. This is what people mean by "lakehouse".

For files that are only ever added and never changed, bare Parquet with folders by day is still enough.

## Common mistakes

- **No maintenance.** After three months, everything is slow.
- **Writing every five seconds.** Each write is a new version with small files. Collect for some minutes.
- **Keeping snapshots for ever** as a "backup". It is none: if the bucket is gone, all the versions are gone too.
- **Partitioning too finely**, here too.
- **A tool that writes past the format.**

## Summary

- A table format is a list that says which files belong to the table, and a pointer to the current list.
- From this come transactions, changes, travel through time and changing columns.
- Iceberg, Delta and Hudi share the idea. Choose by what your tools support.
- Several engines can use the same table, and the data stay yours.
- Merge files and expire old versions regularly.

## Check yourself

> [!QUESTION] A job writes 50 new files and crashes before the end. What do readers see?
>
> - [ ] The files that are finished
> - [x] The old version, as if nothing had happened
> - [ ] An error
>
> Readers follow the list, and it has not been changed. The 50 files are orphans, which are cleared up later.

> [!QUESTION] You have deleted all rows of a person with `DELETE`. Are the data gone?
>
> - [ ] Yes, at once
> - [ ] Yes, after the next query
> - [x] Only when the old versions have expired and their files are removed
>
> The old files are still there so that one can go back. For legal deletion, the expiry must be planned as well.

> [!QUESTION] The table is written every minute, and reading becomes slower and slower. What is missing?
>
> - [x] Regular merging of the small files
> - [ ] More memory
> - [ ] Another format
>
> 1,440 writes a day make thousands of tiny files. A compaction job turns them into a few large ones.

> [!QUESTION] Your company has 80 GB in PostgreSQL, and everybody is satisfied. Should you introduce Iceberg?
>
> - [ ] Yes, it is the standard
> - [x] No, the database already offers transactions and changes
> - [ ] Yes, because Parquet is smaller
>
> The format solves problems of files in a lake. Without such files, it only brings more parts that need care.

**Next:** how do changes get out of a database without asking it all the time? [Change Data Capture](/en/data-engineering/change-data-capture/).

**Read more:** the [specification of Iceberg](https://iceberg.apache.org/spec/) is surprisingly readable, and [PyIceberg](https://py.iceberg.apache.org/) for trying it out.
