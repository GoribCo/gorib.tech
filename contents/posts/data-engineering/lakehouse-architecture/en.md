---
title: "Lakehouse Architecture in Depth"
description: "Files in cheap storage that behave like a database: how a commit works with nothing but files, why 200 small files are far slower than one, and which decision ties you down more than the format."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, lakehouse, iceberg, architecture]
draft: true
---

Your data lies as files in object storage. Cheap, open, as much as you like. Then two jobs write at the same time, and somebody who is just reading sees half of the one and half of the other. That is what a data lake was like for years.

A lakehouse solves this with an idea that fits into one sentence: **a table is not a folder, but a list of files, and whoever changes the table exchanges the list.** The introduction with first examples is in [Iceberg and Delta Lake](/en/data-engineering/iceberg-and-delta-lake/). Here we look inside, because the design decisions follow from it.

## Four layers

```mermaid title="From the name to the data, using Iceberg as an example"
flowchart TB
  C["Catalogue<br/><b>orders → metadata 42</b>"] --> M["Metadata file<br/>columns, partitions, snapshots"]
  M --> L["List of the snapshot<br/>with ranges per part"]
  L --> F["Manifests: which files,<br/>with smallest and largest values"]
  F --> D1["data-1.parquet"]
  F --> D2["data-2.parquet"]
```

- The **catalogue** knows only one thing: which metadata file is the current one.
- Everything else is **files that are never changed**, only added.

### A commit

A writer first writes its data files. Nobody sees them. Then new lists and a new metadata file. Still nobody sees anything. At the very end, it asks the catalogue: "If `orders` still points to 42, set it to 43." That is **one** small, indivisible step.

If somebody else was faster, the answer is no. The writer then looks at what the other one changed. Do they not get in each other's way? Then only the lists are written again. Do they affect the same files? Then the work has to be repeated.

From this, three properties follow without any further effort: readers see either everything or nothing, old states can still be read, and nobody waits for a lock. And one weakness: **many writers on the same table** constantly get in each other's way. Fifty commits a second are not what this was made for.

### A read

The reader compares the query with the smallest and largest values in the lists, and skips everything that cannot match. The best performance comes from files that are **not opened**. That is why sorting and partitioning matter more than the size of the machine.

## The price: it needs care

Because nothing is changed but only added, a table gets fuller and slower. How much? This program writes 200 times ten rows, as a small stream would do:

```python title="small_files.py"
import glob, os, shutil, time
import pyarrow as pa
from pyiceberg.catalog.sql import SqlCatalog

shutil.rmtree("lake", ignore_errors=True); os.makedirs("lake")
catalog = SqlCatalog("demo", uri="sqlite:///lake/catalog.db", warehouse="file://" + os.path.abspath("lake"))
catalog.create_namespace("shop")

schema = pa.schema([("id", pa.int64()), ("country", pa.string()), ("cents", pa.int64())])
orders = catalog.create_table("shop.orders", schema=schema)

for minute in range(200):                       # a stream that writes every minute
    rows = [{"id": minute * 10 + i, "country": "BD", "cents": 500} for i in range(10)]
    orders.append(pa.Table.from_pylist(rows, schema=schema))

def measure(label):
    start = time.perf_counter()
    rows = orders.scan().to_arrow().num_rows
    print(f"{label}: {rows} rows, {len(orders.inspect.files())} data files, "
          f"read in {(time.perf_counter() - start) * 1000:.0f} ms")

measure("before")
before = orders.current_snapshot().snapshot_id
orders.overwrite(orders.scan().to_arrow())      # write everything again, as one file
measure("after ")
print("snapshots:", len(orders.history()), "| files on disk:", len(glob.glob("lake/**/*.parquet", recursive=True)))
print("the old state can still be read:", orders.scan(snapshot_id=before).to_arrow().num_rows, "rows")
```

```text
before: 2000 rows, 200 data files, read in 427 ms
after : 2000 rows, 1 data files, read in 4 ms
snapshots: 202 | files on disk: 201
the old state can still be read: 2000 rows
```

The same 2,000 rows, and one read takes around a hundred times as long as the other. (A second run gave 60 times. The exact factor varies, the direction does not.) In object storage, each file is also a request over the network. And look at the last lines: after the clean-up, there are **more** files on the disk than before, since the old states are kept.

So four regular jobs belong to each table:

| Job | What it does | How often |
|---|---|---|
| **Compact** | Many small files become a few large ones (128 to 512 MB) | Hourly to daily, for streams |
| **Expire snapshots** | Old states go away, for example after 7 days | Daily |
| **Remove orphans** | Files from crashed jobs that no list mentions | Weekly, only older than a few days |
| **Rewrite lists** | Fewer, better sorted manifests | If needed |

Many providers now do this automatically. Check whether it is switched on, and what it costs.

> [!WARNING]
> Expiring snapshots is also **deletion**. As long as an old snapshot exists, the row that a customer had deleted is still in a file. If you have to delete within 30 days, snapshots must not live for 90. See [Personal Data in Pipelines](/en/data-engineering/personal-data-in-pipelines/).

## Changing individual rows

A Parquet file cannot be changed. So there are two ways of deleting one row:

- **Copy on write:** the whole file is written again without the row. Reading stays fast, and writing is expensive.
- **Merge on read:** a small extra file notes "row 4,711 in file 8 is gone". Writing is fast, and reading has to do more.

A table that is loaded once a night and read a thousand times: the first. A table that receives changes from a database every few minutes: the second, with frequent compacting. Version 3 of the Iceberg format does this with *deletion vectors*, compact bitmaps, one per data file, just as Delta Lake does. In 2026, the large providers introduced support for version 3, but not everybody can do **everything** with it. Before you upgrade a table, check each engine that reads or writes it. There is no way back.

## The format matters less than you think

Iceberg, Delta Lake, Hudi: the ideas have become very similar, and there are bridges between them. Take the one that your main engine **writes** best.

The decision with more weight is the **catalogue**. It holds the pointer, so whoever controls it controls the table:

- Who may write through it? Some providers' catalogues allow foreign engines only to **read**.
- Does it speak an open interface? For Iceberg, there is a REST specification that many engines understand.
- Are the **rights** there, and do they apply to every engine? If one engine respects "do not show emails" and the other reads the files directly, there is no protection.
- Can you get the tables out again if you change?

"Open format" alone therefore does not mean "independent". Ask about the catalogue.

And then a rule without exceptions: **nobody writes past the catalogue** into the folders, and nobody deletes files there by hand. Neither do lifecycle rules of the storage that remove files after 90 days. It has happened more than once that such a rule ate a table.

## Layers of meaning

Most divide the tables into three stages, often called bronze, silver and gold:

| Stage | Content | Who reads |
|---|---|---|
| **Raw** | As it came, with the time of arrival | Only pipelines |
| **Cleaned** | Correct types, no duplicates, uniform names | Engineers, data scientists |
| **Finished** | Answers questions, business language | Everybody |

That is a convention, not a law. If a source needs no cleaning, two stages are enough. What helps is the promise behind it: people may only build reports on the finished stage, so that you can change the two others at any time.

## One storage, several engines

This is the real reason for a lakehouse. The nightly large job runs with Spark, analysts ask with a warehouse, somebody works with DuckDB on their laptop, and training reads the files directly. All of them the same table, no copies.

If you only have **one** engine, and it is a good warehouse, then you gain little and get four care jobs. A normal warehouse table is then the better choice. ([Warehouse, Lake or Lakehouse?](/en/data-engineering/warehouse-lake-lakehouse/))

Middle ground, and very common: the large and shared tables open, and the small, finished ones for reports inside the warehouse, because they are fastest there.

## Checklist for the design

- [ ] Who are the engines, and which of them write?
- [ ] Which catalogue, and does it enforce the rights for everybody?
- [ ] Partitioned by what, sorted by what? Derived from the real queries
- [ ] How many commits an hour for each table?
- [ ] Who compacts, and who sees if it fails?
- [ ] How long do snapshots live? Does it match the deadlines for deletion?
- [ ] Is the storage protected against deletion by accident? ([Recover a Data Platform](/en/data-engineering/recover-a-data-platform/))

## Common mistakes

- **A commit for each event.** Better once a minute, or every five.
- **Never compacting**, and then buying larger machines.
- **Partitions that are too fine.** Each one creates small files.
- **Touching files directly.**
- **Choosing the format for weeks**, and the catalogue in passing.
- **A lakehouse with a single engine**, because it sounds modern.

## Summary

- A table is a list of files. A commit exchanges one pointer in the catalogue.
- That gives consistent reading and old states, but does not suit very many simultaneous writers.
- Small files are the main enemy. Compacting and expiring belong to the design.
- Few changes: copy on write. Many: merge on read.
- The catalogue decides about independence and rights, more than the format.

## Check yourself

> [!QUESTION] When do readers see the new data of a job?
>
> - [ ] As soon as the first file has been written
> - [x] Only when the catalogue points to the new metadata file
> - [ ] After the next compacting
>
> Until then, the files are lying there, but nobody knows about them. That is why there are no half results.

> [!QUESTION] A table with few rows gets slower every day. What is the most likely reason?
>
> - [x] A stream writes many small files, and nobody compacts them
> - [ ] The storage is full
> - [ ] The format is out of date
>
> Each file costs opening and reading of its header, no matter how little is in it. In the example, 200 files needed around a hundred times as long as one.

> [!QUESTION] You have deleted a customer from the table. Is the data gone?
>
> - [ ] Yes, immediately
> - [ ] Yes, after a restart
> - [x] Only when the snapshots that still contain it have expired and their files are removed
>
> Old states remain readable, which is otherwise an advantage. For deletion requests, the lifetime of the snapshots has to fit.

> [!QUESTION] What ties you to a provider the most, even with an open format?
>
> - [ ] The Parquet files
> - [x] The catalogue, if only their engine may write through it
> - [ ] The names of the columns
>
> It holds the pointer to the current state. If others can only read, you cannot change the engine for writing.

**Next:** how fresh does it all have to be? [Batch, Streaming or Both](/en/data-engineering/batch-or-streaming/).

**Read more:** the [Iceberg specification](https://iceberg.apache.org/spec/). It is easier to read than you would think.
