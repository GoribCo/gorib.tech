---
title: "Data Observability: Freshness, Volume and Schema"
description: "Every job is green and the report is still from Tuesday. The five signals that show whether data are healthy, with a small program and queries you can use tomorrow."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, observability, data-quality, monitoring]
draft: true
---

"The dashboard still shows Tuesday." The message comes from the sales team, on Thursday. You look: all jobs are green. The job ran, found no new file, and ended successfully.

Your monitoring watches the **programs**. Nobody watches the **data**. The worst thing about it is not the error, but that the others noticed it first. After the third time, nobody believes the numbers any more.

[Tests](/en/data-engineering/test-a-data-pipeline/) find what you expect. **Observability** helps with what nobody thought of.

## Five signals

| Signal | Question |
|---|---|
| **Freshness** | How old is the newest entry? |
| **Volume** | Are there about as many as usual? |
| **Schema** | Have columns or types changed? |
| **Distribution** | Do the values look as usual? (share of empty ones, average) |
| **Lineage** | Where does it come from, and who uses it? |

Begin with the first two. They need little work, and they find most of it.

## Freshness

```sql
SELECT max(ordered_at) AS newest,
       now() - max(ordered_at) AS age
FROM orders;
```

If `age` is greater than what you have promised, there is an alarm. Two details:

- Look at the time **in the data**, and not at when the job ran. The job was green, after all.
- Look at both: when was it loaded (`loaded_at`), and when did it happen (`ordered_at`)? If only the second is old, the source delivers nothing.

In dbt, two lines at the source are enough, and `dbt source freshness` checks it:

```yaml
sources:
  - name: shop
    tables:
      - name: orders
        config:
          loaded_at_field: loaded_at
          freshness:
            warn_after: { count: 2, period: hour }
            error_after: { count: 6, period: hour }
```

## Volume

"Fewer than 1000 rows" as a fixed limit quickly becomes wrong: the shop grows, and on Sundays there is less. Compare with the **usual** instead, and Monday with Mondays.

```python title="volume.py"
from statistics import median

def unusual(history, today, factor=5):
    """Is today's number far away from the usual one? Compare with the same weekday."""
    usual = median(history)
    spread = median(abs(n - usual) for n in history) or usual * 0.02
    return abs(today - usual) > factor * spread, usual

mondays = [10_120, 9_870, 10_340, 10_050, 2_100, 9_990, 10_200, 10_410]   # one was a holiday
for today in (10_600, 5_200, 0):
    alarm, usual = unusual(mondays, today)
    print(f'{today:>6}  usual {usual:.0f}  {"ALARM" if alarm else "ok"}')
```

```text
 10600  usual 10085  ok
  5200  usual 10085  ALARM
     0  usual 10085  ALARM
```

Why the **median** and not the average? One of the Mondays was a holiday with 2,100 orders. It would pull the average down and make the usual spread seem huge, and then half of the orders could be missing without an alarm. The median does not care about the one strange day.

This is simple, and often enough. Ready-made tools learn patterns by themselves (weekday, season), and in return give more false alarms, which someone has to look at.

## Schema

Save the columns and types at each run, and compare with the last:

```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'orders'
ORDER BY column_name;
```

New column: tell somebody. Column gone, or another type: stop. Better still is knowing about it beforehand, with [data contracts](/en/data-engineering/data-contracts/).

## Distribution

The number of rows is right, but suddenly 40 % have no country. For the important columns, record each day: share of empty values, number of different values, smallest, largest, average.

```sql
SELECT count(*)                                        AS rows,
       avg(CASE WHEN country IS NULL THEN 1.0 ELSE 0 END) AS without_country,
       count(DISTINCT country)                         AS countries,
       avg(cents)                                      AS average
FROM orders WHERE day = '2027-03-01';
```

Write the result into a small table, `quality_history`. Then you can later answer: "Since when has it been like this?" This one question saves hours.

## Lineage

The revenue is wrong. Which tables are involved? And who must be warned?

```mermaid title="Up to find the cause, down to warn the people"
flowchart LR
  A["Shop database"] --> B["raw.orders"] --> C["stg_orders"] --> D["daily_sales"]
  D --> E["Dashboard of the sales team"]
  D --> F["Payments to partners"]
```

- **Upstream** (to the left): where could it have come from?
- **Downstream** (to the right): who is affected? Here you see that the matter is urgent, because of the payments.

dbt draws this picture from `ref()` by itself. Between different tools, **OpenLineage** is an open standard: Airflow, Spark and others report in the same form what they read and write.

## An alarm that is taken seriously

Technically, all of this is easy. What fails is the alarm: 40 messages a day, and after a week, the channel is muted. Rules:

1. **Every alarm needs an action.** If there is nothing to do, it belongs in a report, not in an alarm.
2. **Every table needs an owner**, and the message goes to them.
3. **One cause, one message.** If `raw.orders` is missing, 30 tables behind it are old. Report the first.
4. **Three levels:** at night by phone only what does damage at night. The rest in the morning.
5. **Write what is known:** which table, since when, what is usual, who is affected, link to the run.

```text title="A good message"
daily_sales is 9 hours old (promised: 2).
Last load: today 05:12, 0 new rows. Usual on Mondays: about 10,085.
Affected: sales dashboard, payments to partners (today 14:00).
Run: … · What to do: …
```

Once a month, look: which alarms led to an action? Delete or change the others.

## Say it to the readers

Show how fresh the data are **on the dashboard itself**: "As of: today, 05:12". And when something is broken, put a note there before the first person asks. An honest "The numbers for Wednesday are still missing" costs no trust. A wrong number does.

## Promise something

What is "fresh enough"? Agree on it with those who use the data, and write it down as a goal: "On 99 % of the working days, the revenue of the previous day is there by 7:00." That is an [SLO](/en/system-design/availability/) for data. Now you can measure how good you are, and you know which table does **not** need an alarm at night.

## After an incident

Write briefly: what was wrong, since when, how was it noticed, who was affected, what do we change? And one question above all: **which signal would have shown it sooner?** Build that one. So the monitoring grows where it is needed.

## Tools

For the beginning: SQL, a table for the history, and a message into the chat. Then the open ones: dbt tests with Elementary, Soda or Great Expectations. Large companies buy platforms that watch everything automatically. Only buy when you know which alarms you would really act on.

## Common mistakes

- **Watching only the jobs.** Green means: no error in the program.
- **Fixed limits** for something that grows.
- **Watching everything the same.** Begin with the five tables on which decisions depend.
- **Alarms without an owner.**
- **Repairing quietly.** Those who already used the wrong number must learn of it.

## Summary

- Watch the data and not only the programs.
- Freshness and volume first, then schema, distribution, lineage.
- Compare with what is usual on the same weekday, with the median.
- An alarm needs an owner and an action.
- Tell the readers how fresh the data are, and when something is broken.

## Check yourself

> [!QUESTION] The job was green, and yet the data are two days old. How is that possible?
>
> - [x] It found nothing new and ended without an error
> - [ ] It is not possible
> - [ ] The database has the wrong time
>
> For the program, "nothing to do" is a success. Only the age of the newest entry shows the problem.

> [!QUESTION] Why does the program compare a Monday with the last Mondays?
>
> - [ ] Because there are fewer data then
> - [x] Because the number depends on the weekday
> - [ ] Because the median only works with eight numbers
>
> A normal Sunday would look like an alarm if you compared it with a Friday.

> [!QUESTION] You see that `daily_sales` is wrong. For what do you look downstream in the lineage?
>
> - [ ] For the cause
> - [ ] For the types of the columns
> - [x] For who uses the wrong numbers
>
> Upstream is the cause, downstream are the affected. You need both, and often warning comes first.

> [!QUESTION] The channel gets 40 alarms a day, and nobody reads them any more. What helps?
>
> - [x] Remove alarms without an action, and combine those with the same cause
> - [ ] A second channel with the same alarms
> - [ ] Send each alarm twice
>
> An alarm only works if it is rare and means something. The rest belongs in a report.

**Next:** many of these alarms come from the same reason: another team has changed something. [Data Contracts](/en/data-engineering/data-contracts/).

**Read more:** [OpenLineage](https://openlineage.io/), the open standard for where data come from.
