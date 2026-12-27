---
title: "Schedule a Pipeline: From cron to an Orchestrator"
description: "Let your pipeline run every night without you: a first schedule with cron, the traps that wait there, and what a tool like Airflow adds."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [data-engineering, scheduling, airflow, python]
draft: true
---

Your pipeline works. Every morning you start it, wait, and look at the result. Then you go on holiday, and for two weeks there is no report.

A computer should do that. But "every night at five" raises questions that you do not have when you are sitting in front of it: Who notices if it fails? What if yesterday's run is not finished yet? What about the night when the computer was off?

You need [Your First Data Pipeline](/en/data-engineering/first-data-pipeline/) and the [command line](/en/operating-systems/command-line-basics/).

## cron: the simple clock

Linux and macOS have a program that starts others at fixed times, **cron**. You open your list of tasks with:

```bash
crontab -e
```

Each line is a time and a command:

```text
0 5 * * * /home/amina/shop/run.sh
```

The five fields mean:

| Field | Here | Meaning |
|---|---|---|
| Minute | `0` | At minute 0 |
| Hour | `5` | At 5 o'clock |
| Day of the month | `*` | Every |
| Month | `*` | Every |
| Day of the week | `*` | Every (0 is Sunday) |

More examples: `*/15 * * * *` is every 15 minutes, `0 7 * * 1` is each Monday at 7. On [crontab.guru](https://crontab.guru/), you can type a line and see what it means. On Windows, the **Task Scheduler** does this job.

## Why it works by hand, but not in cron

This happens to everybody once. cron starts your program in a very empty surrounding:

- It does not start in your project folder. `orders.csv` is not found.
- It does not know your settings, for example `SHOP_API_KEY`, and has only a short list of places where it looks for programs.
- Nobody sees the output.

So put everything that is needed into a small script:

```bash title="run.sh"
#!/usr/bin/env bash
set -euo pipefail

cd /home/amina/shop
source .env
.venv/bin/python pipeline.py >> pipeline.log 2>&1
```

- `set -euo pipefail` stops at the first mistake, instead of going on.
- `source .env` reads the settings. The lines in this file need `export` in front. The file belongs to you alone, and does not go into Git.
- `.venv/bin/python` is the Python of the [environment](/en/programming/python-environments/). You do not have to activate it.
- `>> pipeline.log 2>&1` writes the output and the errors to the end of a file.

Make it executable with `chmod +x run.sh`, and try it from another folder before you trust cron.

## What cron does not know

cron starts your program. That is all:

- **It does not notice failures.** The program ends with an error, and cron tries again tomorrow.
- **It does not wait.** If a run takes longer than the pause, two run at the same time. On Linux, `flock -n /tmp/shop.lock ./run.sh` prevents that.
- **It does not catch up.** If the computer was off at five, this day is missing.
- **It does not know what depends on what.** "Make the report when all three files are there" is not possible. People then write "report at 6, because the files are usually ready by then". One day they are not.
- **It has no history.** What ran when, and for how long?

For the first point, there is an easy help: let a **monitoring service** expect a sign of life. At its end, your script calls an address. If the call does not come, you get a message. This also notices when the whole computer is off, and that no program on it can report.

For one or two small pipelines, that is enough. Really.

## What an orchestrator adds

If you have ten pipelines whose steps depend on each other, you want a tool that manages them, an **orchestrator**. The best known is [Apache Airflow](https://airflow.apache.org/docs/apache-airflow/stable/). Others are [Dagster](https://docs.dagster.io/) and [Prefect](https://docs.prefect.io/).

You describe the steps and their order. Such a plan is called a **DAG**: a graph in which the arrows have a direction and never go in a circle.

```mermaid title="Steps with dependencies"
flowchart LR
  A["Get orders"] --> C["Check"]
  B["Get customers"] --> C
  C --> D["Load"]
  D --> E["Report"]
  D --> F["Export"]
```

The orders and the customers can be fetched at the same time. The check waits for both. If the check fails, nothing is loaded.

This is what it looks like in Airflow 3:

```python title="dags/shop_orders.py"
from datetime import timedelta

import pendulum
from airflow.sdk import dag, task


@dag(
    schedule="0 5 * * *",
    start_date=pendulum.datetime(2026, 12, 1, tz="UTC"),
    catchup=False,
    default_args={"retries": 3, "retry_delay": timedelta(minutes=5)},
)
def shop_orders():
    @task
    def extract(ds):
        print(f"getting the orders of {ds}")
        return [{"id": 1, "amount": 20}, {"id": 2, "amount": 35}]

    @task
    def check(orders):
        if not orders:
            raise ValueError("no orders: something is wrong")
        return orders

    @task
    def load(orders):
        print(f"loaded {len(orders)} orders")

    load(check(extract()))


shop_orders()
```

- `schedule` uses the same five fields as cron.
- `retries` and `retry_delay`: if a step fails, try it again up to three times, with five minutes between.
- `catchup=False`: do not make up for all the days since `start_date` at once.
- `extract(ds)`: `ds` is the day of this run, as text. Airflow fills it in. More about this in a moment.
- The last line inside is the order: `load(check(extract()))`.

You can try out the whole plan without waiting for five o'clock:

```bash
airflow dags test shop_orders 2026-12-05
```

Between the messages of Airflow, you find the output of our steps, such as `loaded 2 orders`.

In the web page of Airflow, you see each run and each step, green or red. You can read its output and start only the failed step again.

(For the installation, follow the [official guide](https://airflow.apache.org/docs/apache-airflow/stable/). The version of Python matters: Airflow 3.4, with which this was tested, does not yet run on Python 3.15.)

## The most important idea: the day is an input

Many pipelines contain "yesterday":

```python
day = date.today() - timedelta(days=1)
```

That works until something fails on Friday and you repeat it on Monday. Now "yesterday" is Sunday, and Friday is lost.

So give the day to the program from outside:

```bash
python pipeline.py 2026-12-05
```

Then you can repeat **any** day at any time. This is why Airflow hands over `ds`. Without an orchestrator, you can do it just as well: yesterday is only the default if nobody says anything.

Together with [safe reruns](/en/data-engineering/safe-reruns/), this makes repairs boring. And boring is good.

## Think about time zones

Is "five o'clock" in Dhaka or in London? In many countries, the clock changes twice a year. Then the time between 2 and 3 exists twice in one night, and in another one not at all. Airflow uses UTC unless you say something else, cron uses the time of the computer.

Two rules: do not plan anything between midnight and 4 in local time if the clocks change where you are, and write down which time zone you mean.

## Which should you take?

| Situation | Take |
|---|---|
| One or two scripts, one computer | cron and a sign of life |
| The code is on GitHub, the run is short | A scheduled workflow there. It can start late |
| Many steps that depend on each other, a team | An orchestrator |
| You do not want to run it yourself | An orchestrator as a service |

An orchestrator is a system of its own: with a database, a web page and updates. For one script, that is more work than use.

## Common mistakes

- **Relative paths** in a program that cron starts.
- **Nobody hears about a failure.** Test it: let the program fail on purpose. Does the message arrive?
- **"Yesterday" fixed in the code.**
- **Waiting by the clock** instead of for the step before.
- **Everything at midnight.** All the other systems also start then. Take 3:17.

## Summary

- cron starts a program at fixed times, and does nothing else.
- Use full paths, load the settings, and write a log.
- Let a sign of life tell you when nothing happened.
- An orchestrator knows dependencies, tries again and keeps a history.
- Hand over the day from outside, so that you can repeat every run.

## Check yourself

> [!QUESTION] Your script works by hand, but in cron it does not find `orders.csv`. Why?
>
> - [x] cron starts it in another folder
> - [ ] cron cannot read CSV files
> - [ ] The file is locked at night
>
> A relative path begins in the folder in which the program was started. With `cd` in the script or a full path, it works.

> [!QUESTION] Friday's run failed. You repeat it on Monday, and it calculates "yesterday". What do you get?
>
> - [ ] The data of Friday
> - [x] The data of Sunday, and Friday is still missing
> - [ ] An error
>
> The program asks for the current day. If the day is an input, you can say "2026-12-04" and get exactly this one.

> [!QUESTION] The server on which cron runs was off all night. Which method notices it?
>
> - [ ] An email that the script sends when it fails
> - [ ] A log file on the server
> - [x] A service outside that expects a sign of life
>
> A computer that is off can send nothing. Only somebody who waits for a sign and does not get it can notice.

> [!QUESTION] You have a single script that runs once a week. What do you need?
>
> - [ ] Airflow, because it is the standard
> - [x] cron, and a message if it fails
> - [ ] Several orchestrators, so that one can fail
>
> There are no dependencies, and hardly anything to manage. An orchestrator would be more work than the script itself.

**Next:** the run was successful, but were the data right? [Data Quality Checks](/en/data-engineering/data-quality-checks/).

**Read more:** Airflow's own [tutorial](https://airflow.apache.org/docs/apache-airflow/stable/tutorial/taskflow.html) and [best practices](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html).
