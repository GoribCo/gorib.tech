---
title: "Prometheus and Grafana Basics"
description: "Counters, gauges, histograms, and the five queries that you need all the time. Why one label can bring down the server, and what a good dashboard leaves out."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, prometheus, grafana, monitoring]
draft: true
---

The dashboard has 48 charts. All of them are green, and the customers are complaining. You scroll, and scroll, and do not know which of the 48 you should be looking at.

Prometheus collects numbers, and Grafana draws them. Both are quickly installed. The difficult part is asking the **right question**, and showing the answer so that somebody understands it at three in the morning.

In [Monitoring Basics](/en/cloud-devops/monitoring-basics/), you built a first example. Here comes what you need after that.

## Four kinds of metric

| Kind | Behaviour | Example | You ask |
|---|---|---|---|
| **Counter** | Only goes up | Requests, errors | How **fast** does it rise? |
| **Gauge** | Goes up and down | Memory, queue | How high is it now? |
| **Histogram** | Counts by steps | Response time | How many are slower than …? |
| **Summary** | Finished percentiles | (rare) | Cannot be added up, better a histogram |

The current value of a counter says nothing: 4,812,330 requests since when? If the program restarts, it begins at 0. That is why you always wrap a counter in `rate()`, which also understands the restart.

By convention, names end with the unit: `http_request_duration_seconds`, `http_requests_total`. Always the basic unit: seconds and bytes, and not milliseconds and megabytes.

## Labels divide, and they cost

```text
http_requests_total{route="/pay", method="POST", status="500"}
```

With labels, you can ask afterwards: only errors, only `/pay`. But **every combination is a time series of its own** that takes memory:

```text
20 routes × 4 methods × 8 statuses × 10 pods      =         6,400
… and with the user ID, at 100,000 users          =   640,000,000
```

The second line brings down any Prometheus. So never put into a label: user, email, order number, the full address with an ID, the text of an error. For the single case, there are [logs and traces](/en/cloud-devops/opentelemetry-in-practice/).

If memory rises suddenly, look for the culprit:

```text
topk(10, count by (__name__) ({__name__=~".+"}))
```

## Five queries for every day

Imagine a shop with 10 successful requests a second on `/`, and 2 on `/pay`, of which some fail.

**1. How much is going on?**

```text
sum(rate(http_requests_total[5m]))                    → 12
```

**2. Where?**

```text
sum by (route) (rate(http_requests_total[5m]))        → "/" 10, "/pay" 2
```

**3. What share fails?**

```text
  sum by (route) (rate(http_requests_total{status=~"5.."}[5m]))
/ sum by (route) (rate(http_requests_total[5m]))      → "/pay" 0.05
```

**4. How long do 95 % wait at most?**

```text
histogram_quantile(0.95,
  sum by (le) (rate(http_request_duration_seconds_bucket[5m])))   → 0.35
```

**5. When will the disk be full?**

```text
predict_linear(node_filesystem_avail_bytes[6h], 24 * 3600) < 0
```

(The numbers of 1 to 4 come from a test with made-up data, with `promtool test rules`. You can check your own queries in the same way.)

### Three rules that save hours

- **First `rate`, then `sum`.** The other way round, the restart of one pod looks like a drop of the whole.
- **The window at least four times the scrape interval.** With one value every 15 seconds, take `[1m]` or more, otherwise there are gaps.
- **No error is not 0, but nothing.** If there was no 500, there is no time series, and the division gives an empty result. In query 3, `/` is therefore missing completely. If you need a 0, add `or vector(0)` (with a single number).

## Do not take the average, and not the average of percentiles

On average, 200 ms: that can mean that 95 of 100 wait for 50 ms, and 5 wait for 3 seconds. So use percentiles.

But you cannot add percentiles up or average them. If each pod reports its own p95, the average of these is **not** the p95 of all. That is why the histogram is the better kind: one adds up the steps of all the pods, and calculates **afterwards** (query 4).

The steps have to be around the limit that matters. If your goal is 300 ms, you need a step at 0.3. Newer Prometheus versions also have *native histograms*, which choose fine steps by themselves.

## Calculate in advance

If a query is slow, and is on a dashboard that ten people open, let Prometheus calculate it once a minute:

```yaml title="rules.yml"
groups:
  - name: shop
    rules:
      - record: route:http_requests:rate5m
        expr: sum by (route) (rate(http_requests_total[5m]))
```

Then the dashboard only asks for `route:http_requests:rate5m`. For alarms, this is useful too.

## A dashboard that answers something

Think of the person who looks at it: just woken up, on a telephone. Three levels, each with its own page:

```mermaid title="From the large to the small"
flowchart LR
  A["1. Are the users fine?<br/>4 charts"] --> B["2. Which service?<br/>requests, errors, time"] --> C["3. Why?<br/>CPU, memory, database"]
```

**The first page has four charts** at most: requests, share of errors, response time (p50, p95, p99), and one number of your business, such as orders per minute.

For each **service**, take RED: **R**ate, **E**rrors, **D**uration. For each **resource** (disk, CPU, connections), take USE: **U**tilisation, **S**aturation, **E**rrors.

Rules for good charts:

- The title is a **question**, or at least a sentence: "Share of failed payments", and not "http_requests_total".
- **Units** on the axis, and the axis for shares from 0 to 100 %.
- A **line for the goal**. Without it, nobody knows whether 340 ms is good.
- **Mark the releases.** "Since 14:05" and "release at 14:04" side by side save half of the search.
- The same colour always means the same thing. Red only for bad.
- **At most about six lines** in a chart. For more, only the worst five: `topk(5, …)`.

What nobody has looked at in three months is deleted.

## Dashboards belong in Git

If somebody clicks a dashboard together and somebody else changes it, nobody knows the old state. Grafana can load dashboards and data sources from files. Click it, export it as JSON, put it into the repository. After that, changes only go through a pull request. See [GitOps](/en/cloud-devops/gitops/).

## How long, and how much?

Prometheus normally keeps data for 15 days on one disk. This is enough for operation. If you want to see years, or have several clusters, you add long-term storage (Thanos, Mimir, VictoriaMetrics), or take a managed service. Do not begin with it.

Who watches Prometheus? If it is down, there are no alarms either, and the silence looks like peace. So let one alarm **always** fire (`vector(1)`), and let a service outside of your system report when this one stays away.

## Common mistakes

- **Looking at the raw counter.**
- **User IDs in labels.**
- **Averaging percentiles.**
- **50 charts, "just in case".**
- **Taking a finished dashboard from the internet** without understanding what is in it.

## Summary

- Use a counter only with `rate`, a histogram with `histogram_quantile`.
- Every combination of labels is a series. No single cases in labels.
- First `rate`, then `sum`. No data is not zero.
- The first page answers "are the users fine?" with four charts.
- Dashboards are code. And somebody outside watches Prometheus.

## Check yourself

> [!QUESTION] `http_requests_total` is at 4,812,330. What does that tell you?
>
> - [ ] The server is overloaded
> - [x] By itself, nothing: only the rise over time is useful
> - [ ] There were that many requests today
>
> A counter grows since the last start. With `rate(…[5m])`, it becomes requests per second.

> [!QUESTION] Somebody wants to add the email address as a label. What happens?
>
> - [x] A new time series for each user, until the memory is full
> - [ ] The queries become more exact, without a disadvantage
> - [ ] Prometheus encrypts it
>
> In addition, personal data then lie in the monitoring. Single cases belong in logs or traces, without an email there too.

> [!QUESTION] Three pods report a p95 of 100, 120 and 900 ms. What is the p95 of all the requests?
>
> - [ ] 373 ms, the average
> - [ ] 900 ms, the highest
> - [x] It cannot be calculated from this, one needs the histograms
>
> It depends on how many requests each pod had. The steps of a histogram can be added up, and percentiles cannot.

> [!QUESTION] The chart of the error share is empty. What does that mean?
>
> - [ ] The error share is certainly 0
> - [x] Either there were no errors, or no data arrive at all
> - [ ] Grafana is broken
>
> Empty is ambiguous. So also look at whether requests are counted at all, or use `up`.

**Next:** nobody looks at a dashboard all day. When should the phone ring? [Alerts That Deserve to Wake You Up](/en/cloud-devops/good-alerts/).

**Read more:** Prometheus on [naming metrics and labels](https://prometheus.io/docs/practices/naming/).
