---
title: "Stream Processing: Windows, Late Data and State"
description: "'Orders in the last five minutes' sounds easy. Then a phone comes out of a tunnel with an order from ten minutes ago. How to calculate with data that never end."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, streaming, flink, kafka]
draft: true
---

With a table, adding up is simple: everything is there. With a **stream**, nothing is ever finished. "How many orders were there between 12:00 and 12:05?" At 12:05, you say 4. At 12:07, a phone that was in a tunnel sends an order from 12:02. Was 4 wrong? How long should you have waited?

This question is the core of stream processing. The rest is technology.

You need [Kafka Basics](/en/data-engineering/kafka-basics/).

## First: does it have to be live?

| Somebody decides on the basis of it … | Take |
|---|---|
| Within seconds (fraud, a machine that is getting too hot) | Stream |
| Within minutes (stock, delivery) | Small batches every few minutes |
| Tomorrow morning in a meeting | One batch at night |

"Real time" is easily wished for. Ask: "What would you do differently if the number were one hour old?" If the answer is "nothing", you save yourself a system that must run day and night and is harder to test. Every five minutes, a small [incremental load](/en/data-engineering/incremental-loads-and-backfills/) is often live enough.

## Two clocks

- **Event time:** when did it happen? It is in the message.
- **Processing time:** when does it reach us?

Between them lie milliseconds, or two days. **Nearly always, you want the event time.** Otherwise your numbers show how good the network was: if your system was down for an hour and then catches up, a peak appears at 15:00 that never existed.

## Windows

To add something up, you divide the endless stream into pieces:

| Kind | Example |
|---|---|
| **Tumbling** | 12:00–12:05, 12:05–12:10. Each event is in exactly one |
| **Sliding** | "The last 5 minutes", calculated anew every minute. An event is in several |
| **Session** | As long as somebody is active. It ends after 30 minutes of silence |

## When is a window finished?

Here is the trick: the **watermark**. It is a statement of the system: "I believe that everything up to 12:05 has arrived." It is calculated simply: the newest event time seen so far, minus the time that you are willing to wait.

```python title="windows.py"
from collections import defaultdict

MINUTE = 60

class WindowCount:
    """Counts events per 5 minutes of event time and waits for late ones."""

    def __init__(self, size=5 * MINUTE, wait=2 * MINUTE):
        self.size, self.wait = size, wait
        self.open = defaultdict(int)
        self.newest = 0

    def add(self, event_time):
        self.newest = max(self.newest, event_time)
        watermark = self.newest - self.wait
        start = event_time - event_time % self.size
        if start + self.size <= watermark:
            return [('too late', start, event_time)]
        self.open[start] += 1
        ready = sorted(s for s in self.open if s + self.size <= watermark)
        return [('finished', s, self.open.pop(s)) for s in ready]
```

Windows of 5 minutes, and we wait for 2 minutes. The events arrive like this (event time):

```text
12:01 12:03 12:04 12:05 12:04 12:06 12:07 12:02 12:11 12:12
```

The output:

```text
event 12:07 -> finished window 12:00 4
event 12:02 -> too late window 12:00 12:02
event 12:12 -> finished window 12:05 3
```

Go through it once:

- The second 12:04 arrives after 12:05, so out of order. No problem, the window is still open.
- When 12:07 arrives, the watermark is at 12:05. The window from 12:00 to 12:05 is finished: 4.
- Then 12:02 arrives. Too late.

```mermaid title="Wait longer, or deliver sooner?"
flowchart LR
  A["Wait briefly"] --> B["Quick result,<br/>some events are missing"]
  C["Wait for long"] --> D["Complete,<br/>but late, and more memory"]
```

There is **no** right value. You choose, and you measure: how late are 99.9 % of our events?

### What about those that are too late?

1. **Drop them, but count them.** Without this number, you do not know what you are losing.
2. **Correct:** publish the window again with a new result. Then the receiver must be able to **replace** results.
3. **Put them aside**, and calculate everything exactly at night in a batch.

Many combine: a quick, approximate number live, and the exact one the next day. That is not a makeshift, but often the best solution. Tell the readers which one they are looking at.

### If nothing comes

If no event arrives at night, the watermark stands still, and the last window never closes. The same happens if one of several [partitions](/en/data-engineering/kafka-basics/) is empty, because the slowest one decides. Tools have a setting for this ("idleness"). Think of it, because it is a frequent riddle: "Why are the results not coming?"

## State

`self.open` in the program is the **state**: what the program must remember. With 10 million customers and a window of 24 hours, that becomes gigabytes. And what if the program crashes?

So a real tool regularly saves its state **together with the position in Kafka** (a **checkpoint**). After a crash, it goes back to both, and continues as if nothing had happened. Within the system, everything thus counts exactly once. Outwards (an email, another database), it can still happen [twice](/en/backend/idempotency/).

State must also **end**. "Remember each customer for ever" grows without a limit. Set a lifetime.

## Joins

Joining two streams, such as orders and payments, means: remember one until the other comes. For how long? Again, you must choose a limit: "a payment belongs to the order if it comes within 30 minutes."

Joining a stream with a **table** (orders with customers) is simpler: keep a copy of the table in the state, and keep it up to date with [CDC](/en/data-engineering/change-data-capture/).

## With a tool

Do not write this yourself. In Flink SQL, our example looks like this:

```sql title="Flink SQL"
CREATE TABLE orders (
  order_id   BIGINT,
  cents      BIGINT,
  ordered_at TIMESTAMP(3),
  WATERMARK FOR ordered_at AS ordered_at - INTERVAL '2' MINUTE
) WITH ('connector' = 'kafka', 'topic' = 'orders', …);

SELECT window_start, count(*) AS orders, sum(cents) AS cents
FROM TABLE(TUMBLE(TABLE orders, DESCRIPTOR(ordered_at), INTERVAL '5' MINUTES))
GROUP BY window_start, window_end;
```

You see the same three things again: the event time, the waiting, the window. (This one is for reading. It needs a running Flink.)

| Tool | Suits |
|---|---|
| **Apache Flink** | Large, demanding streams. The most capable, and the most effort |
| **Spark Structured Streaming** | If you already use [Spark](/en/data-engineering/spark-basics/), and seconds are enough |
| **Kafka Streams** | A library in your own Java program |
| **Materialize, RisingWave** | Views in SQL that are always up to date |
| Your warehouse | Many can take in streams and refresh tables every minute |

## Correct the past

You have found a mistake in the calculation. With a batch, you run it again. With a stream, you need the old events: does Kafka still have them? Otherwise from the [raw data](/en/data-engineering/etl-or-elt/) in storage, which you therefore also write **always**. The new version runs beside the old one until it has caught up, and then you switch over.

## Test

Because the time is in the events, you can test everything without waiting: give in a list with times, and look at what comes out, as above. Test at least: out of order, too late, double, a long silence.

## Common mistakes

- **Using the arrival time**, because it is simpler.
- **Dropping late events without counting them.**
- **State without an end.**
- **A stream for a report that is read once a day.**
- **Comparing the live number with that of the night** and being surprised about a difference. Explain it beforehand.

## Summary

- A stream never ends. So one calculates in windows, by the time of the event.
- The watermark says when a window is regarded as complete.
- Waiting longer means more complete, and later. You choose.
- The program must save its state, and state needs an end.
- Often a batch every few minutes is enough.

## Check yourself

> [!QUESTION] Your system was down for one hour and then processes everything within five minutes. Which time prevents a false peak in the chart?
>
> - [x] The event time
> - [ ] The processing time
> - [ ] The time of the restart
>
> It says when the orders really happened. By arrival time, all of them would have happened in the same five minutes.

> [!QUESTION] The newest event has the time 12:20, and you wait for 5 minutes. What does the watermark say?
>
> - [ ] Everything up to 12:20 is there
> - [x] Everything up to 12:15 is probably there
> - [ ] The next event comes at 12:25
>
> Newest time minus waiting time. Windows that end by 12:15 are now closed.

> [!QUESTION] What do you gain and lose if you wait 30 minutes instead of 2?
>
> - [ ] Faster and more exact
> - [ ] Slower and less exact
> - [x] More complete, but the result comes later and needs more memory
>
> More late events still find their window. In return, everybody waits for longer, and more windows stay open.

> [!QUESTION] The management wants "real time" for the monthly report. What do you ask?
>
> - [ ] Which streaming tool they would like
> - [x] What they would decide differently if the data were a day old
> - [ ] How many events there are per second
>
> If nothing depends on the minutes, a nightly run is simpler, cheaper and more exact.

**Next:** now there are ten jobs with dependencies. Who starts them, and in which order? [Orchestration with Apache Airflow](/en/data-engineering/airflow-basics/).

**Read more:** Flink on [event time and watermarks](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/).
