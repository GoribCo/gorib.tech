---
title: "Orchestration with Apache Airflow"
description: "Fetch, load, check, calculate, every night in the right order, with repetition and an alarm. Your first DAG in Airflow 3, and the habits that let you sleep."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, airflow, orchestration, python]
draft: true
---

Five jobs in cron. The first fetches at 2:00, the second loads at 2:30, the third calculates at 3:00. For months, it works. Then the first takes 40 minutes one night. The second loads half a file, and the third calculates wrong numbers with it. All five report "successful".

cron knows **times**. What you need is **dependencies**: the third only when the second is finished and right. And if something fails: try again, then wake somebody. That is what an **orchestrator** does. **Apache Airflow** is the most widespread.

You need [Schedule a Pipeline](/en/data-engineering/schedule-a-pipeline/) and [Python](/en/programming/python-basics/). The example ran with Airflow 3.4.

## A DAG

The jobs and their dependencies are a **DAG**, a "directed acyclic graph": arrows that never lead in a circle. You have seen such a thing in [Trees and Graphs](/en/programming/trees-and-graphs/).

```python title="dags/daily_sales.py"
from datetime import datetime, timedelta
from airflow.sdk import dag, task

@dag(
    schedule='0 5 * * *',
    start_date=datetime(2027, 3, 1),
    catchup=False,
    max_active_runs=1,
    default_args={'retries': 3, 'retry_delay': timedelta(minutes=5), 'retry_exponential_backoff': True},
)
def daily_sales():
    @task
    def extract(ds=None):
        print(f'fetch the orders of {ds}')
        return f'raw/orders/{ds}.parquet'

    @task
    def load(path, ds=None):
        print(f'replace the day {ds} with {path}')

    @task
    def check(ds=None):
        print(f'is {ds} complete?')

    load(extract()) >> check()

daily_sales()
```

- `@task` turns a function into a task.
- `load(extract())` says: `load` needs the result of `extract`. This gives the arrow.
- `>> check()` adds: and only then `check`.
- `ds` is filled in by Airflow: the **date** for which this run is. This is the most important word in the file.

```mermaid title="What Airflow makes of it"
flowchart LR
  E["extract"] --> L["load"] --> C["check"]
```

Try it on your own computer, without a server:

```bash
pip install "apache-airflow==3.4.1" \
  --constraint "https://raw.githubusercontent.com/apache/airflow/constraints-3.4.1/constraints-3.12.txt"
export AIRFLOW_HOME=$PWD/airflow          # here belongs the folder dags/
airflow db migrate
airflow dags reserialize
airflow dags test daily_sales 2027-03-01
```

```text
fetch the orders of 2027-03-01
replace the day 2027-03-01 with raw/orders/2027-03-01.parquet
is 2027-03-01 complete?
```

The file with "constraints" fixes the versions of all the packages. Without it, the installation often fails. With `airflow standalone`, you get the web page with the overview.

## The day is an input

Never write `datetime.now()` into a task. If the run for 1 March fails and you repeat it on 3 March, it must process **1 March**. With `ds`, that is automatically right, and calculating a whole month anew is one command:

```bash
airflow backfill create --dag-id daily_sales --from-date 2027-02-01 --to-date 2027-02-28
```

It only works if each task [can run twice](/en/data-engineering/safe-reruns/). An orchestrator repeats all the time, that is its job.

Take care with the times: `0 5 * * *` means 5:00 **UTC**, unless you say otherwise. And ask which day a run at 5:00 on 2 March is meant for. In Airflow 3, with a simple cron schedule, `ds` is the day of the run. If you want **yesterday**, calculate it from this, or use a schedule with data intervals. Test it before you rely on it, because this has changed between the versions.

## Good settings

| Setting | Why |
|---|---|
| `retries=3` with a growing pause | Most failures are gone after five minutes |
| `catchup=False` | Otherwise a new DAG with an old start date begins hundreds of runs |
| `max_active_runs=1` | Two days do not get in each other's way |
| `execution_timeout` | A task that hangs for ever must end |
| A callback for failures | Send a message to your team |

## Airflow directs, and does not play

The most important habit: **the heavy work happens elsewhere.** Airflow tells the warehouse to run the SQL. It tells [dbt](/en/data-engineering/dbt-basics/) to build. It starts a [Spark](/en/data-engineering/spark-basics/) job. If you load 20 GB with pandas in a task, you slow down all the other DAGs.

From this, two rules follow:

- **Tasks pass on only small things.** The return value (`XCom`) is stored in Airflow's database. So pass on the **path** to the file, and not its contents. That is exactly what `extract` does.
- **No work at the top level of the file.** Airflow reads the file again and again, in order to see whether something has changed. A database query outside of a task would run constantly.

And keep the logic out of the DAG: put it into normal functions that you can [test](/en/data-engineering/test-a-data-pipeline/) without Airflow.

## Waiting for something

"Begin when the file is there." There are two ways:

- A **sensor** asks regularly. Use the deferrable kind (`deferrable=True`), otherwise it occupies a place the whole time.
- **Assets:** a DAG says "I produce the table `sales`", and another "I start when `sales` is new". Then the second needs no time at all:

```python
from airflow.sdk import Asset, dag, task

sales = Asset('warehouse://shop/sales')

@dag(schedule=[sales])           # starts when somebody has renewed sales
def report(): ...
```

In the first DAG, the task then gets `@task(outlets=[sales])`. This is better than "the first is surely finished by 4:00".

## One night in operation

At 5:12, `load` fails, for the third time. What do you do?

1. Open the run, click on the red task, **read the log**.
2. Repair the cause.
3. "**Clear**" on this task. Airflow runs it and everything after it again, with the **same** `ds`. What was green stays.

That is the reason for dividing into tasks: you repeat a third, and not everything. So cut at places where something is **saved**. But not too finely: 60 tasks of two seconds each are nothing but administration.

## Does it have to be Airflow?

| Tool | Character |
|---|---|
| **Airflow** | Most widespread, connections to everything, some effort to operate |
| **Dagster** | Thinks in tables ("assets") instead of tasks, easy to test locally |
| **Prefect** | Close to normal Python, light |
| **Of the cloud** | Step Functions, Workflows, Data Factory: nothing to operate, bound to the provider |
| **cron or GitHub Actions** | For one to three jobs without dependencies, completely enough |

The ideas (the day as an input, repetition, dependencies) are the same everywhere. If you do use Airflow: a managed service saves you from operating a database, a scheduler and several workers. If you are reading an old guide with `from airflow.models import DAG` and `execution_date`, it is for version 2, which is no longer supported since 2026.

## Common mistakes

- **`datetime.now()` in a task.**
- **Large data through XCom.**
- **`catchup` forgotten**, and 400 runs start.
- **One DAG with everything.** Better several that are connected by assets.
- **Repetitions without repeatable tasks.** Then you have the same order three times.

## Summary

- An orchestrator knows dependencies, repeats and reports. cron knows only times.
- A DAG consists of tasks with arrows. The day comes in as an input.
- Airflow gives the orders, and the heavy work is done elsewhere.
- Pass on paths and not data.
- Divide where something is saved, so that you only have to repeat part of it.

## Check yourself

> [!QUESTION] The run for 1 March failed. On 4 March, you start it again. Which day should it process?
>
> - [x] 1 March, because the date comes from Airflow
> - [ ] 4 March, that is today
> - [ ] All days since then
>
> The run belongs to its day, no matter when it is carried out. That is only true if the code uses `ds` and not the clock.

> [!QUESTION] `extract` fetches 3 GB. How does `load` get them?
>
> - [ ] As a return value of the function
> - [ ] Through a global variable
> - [x] `extract` saves a file and passes on its path
>
> Return values land in Airflow's own database and must be small. In addition, the tasks can run on different computers.

> [!QUESTION] Why does no database query belong outside of the tasks in the DAG file?
>
> - [ ] It is forbidden in Python
> - [x] Airflow reads the file again and again, and the query would run each time
> - [ ] It would be too fast
>
> The file only describes the plan. Everything that does something belongs in a task.

> [!QUESTION] The second DAG should run as soon as the first has renewed a table. What is best?
>
> - [ ] Start it one hour later
> - [ ] Put both into one file
> - [x] An asset that the first produces and on which the second waits
>
> A fixed time is a guess that will be wrong one night. With the asset, the finishing itself is the starting signal.

**Next:** the pipeline runs. But is it right? [Test a Data Pipeline](/en/data-engineering/test-a-data-pipeline/).

**Read more:** Airflow's own [good habits](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html).
