---
title: "Monitoring Basics: Know Before Your Users Do"
description: "Four things to measure, a small setup with Prometheus, and alarms that people still take seriously after half a year."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [monitoring, prometheus, alerts, devops]
draft: true
---

At eleven in the morning, a customer writes: "Your shop has not worked since yesterday evening." You look, and they are right. Nobody noticed, because nobody was looking.

**Monitoring** means that a program looks for you, all the time, and tells you when something is wrong. In this post you learn what to measure, build a small example, and write alarms that do not drive anybody crazy.

You need [Compose](/en/cloud-devops/docker-compose/), and it helps to know [Latency and Throughput](/en/system-design/latency-and-throughput/).

## Begin from outside

The first and most important measurement costs nothing: a service that opens your page every minute **from somewhere else**, and writes to you when it does not answer. There are many, and some have free plans.

It must come from outside. A monitor on the same server dies together with it.

Let it open a page that really does something, and not only a file. And check the [certificate](/en/networking/https-and-tls/) too. For a small project, that is already half of it.

## Three kinds of data

| Kind | Answers | Example |
|---|---|---|
| **Metrics** | Is something wrong? How much? | 5% of the requests fail |
| **[Logs](/en/backend/logging/)** | What exactly happened? | `payment refused, order 4711` |
| **Traces** | Where in the system? | 2.1 of 2.3 seconds were spent in the stock service |

Metrics are numbers over time. They need little space and are good for alarms. Logs tell the story. You need traces when a request goes through many services.

## What should you measure?

A server has hundreds of numbers. Google's book about reliability recommends [four signals](https://sre.google/sre-book/monitoring-distributed-systems/) to begin with:

1. **Latency:** how long does an answer take?
2. **Traffic:** how many requests are coming?
3. **Errors:** how many of them fail?
4. **Saturation:** how full is it? Disk, memory, connections to the database.

The first three show what **users** feel. The fourth tells you what will soon happen: a disk that is 90% full is no problem today, but perhaps on Thursday.

## Build it

[Prometheus](https://prometheus.io/docs/introduction/overview/) collects metrics. It asks your app every few seconds at the address `/metrics`, and stores the numbers.

A small server that measures itself:

```js title="server.mjs"
import { createServer } from 'node:http'
import client from 'prom-client'

client.collectDefaultMetrics()
const duration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Time to answer a request',
  labelNames: ['route', 'status'],
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5],
})

createServer(async (req, res) => {
  if (req.url === '/metrics') {
    res.setHeader('Content-Type', client.register.contentType)
    return res.end(await client.register.metrics())
  }

  const stop = duration.startTimer({ route: '/orders' })
  await new Promise(done => setTimeout(done, Math.random() * 200))
  res.statusCode = Math.random() < 0.1 ? 500 : 200
  res.end()
  stop({ status: res.statusCode })
}).listen(4000)
```

(`npm install prom-client` first. For the exercise, the server is slow at random, and one of ten answers is an error.) A **histogram** counts how many requests were faster than 0.05 seconds, faster than 0.1, and so on:

```text
$ curl localhost:4000/metrics
# HELP http_request_duration_seconds Time to answer a request
# TYPE http_request_duration_seconds histogram
http_request_duration_seconds_bucket{le="0.05",route="/orders",status="200"} 451
http_request_duration_seconds_bucket{le="0.1",route="/orders",status="200"} 895
http_request_duration_seconds_bucket{le="0.25",route="/orders",status="200"} 1742
```

Prometheus has to know where to look:

```yaml title="prometheus.yml"
global:
  scrape_interval: 5s

rule_files:
  - alerts.yml

scrape_configs:
  - job_name: shop
    static_configs:
      - targets: ["web:4000"]
```

```mermaid title="Prometheus asks, and does not wait to be told"
flowchart LR
  P["Prometheus"] -->|every 5 s: /metrics| W["Your app"]
  P --> R{"Rules"}
  R -->|broken| A["Alarm to a person"]
  G["Grafana"] -->|draws| P
```

Because Prometheus asks, it also notices when nobody answers. For this, there is a metric called `up`: 1 or 0.

You start both with Compose: your app as `web`, and Prometheus with the image `prom/prometheus` and your folder at `/etc/prometheus`. Its web page is on port 9090.

## Ask questions

The counters only go up. What is interesting is how fast. That is what `rate` calculates. After 40 seconds of traffic, the answers in our example were:

**How many requests per second?**

```text
sum(rate(http_request_duration_seconds_count[1m]))
→ 29.7
```

**What share fails?**

```text
sum(rate(http_request_duration_seconds_count{status=~"5.."}[1m]))
  / sum(rate(http_request_duration_seconds_count[1m]))
→ 0.108, about 11%
```

**How long do 95 of 100 requests take at most?**

```text
histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[1m])))
→ 0.235 seconds
```

(In reality, our server never needs much more than 0.2 seconds. The value is estimated from the steps, and between 0.1 and 0.25 it cannot see more exactly. Choose the steps close to the limit that matters to you.)

Do not use the average. It hides the few who wait for a long time.

## Alarms

```yaml title="alerts.yml"
groups:
  - name: shop
    rules:
      - alert: ShopIsDown
        expr: up{job="shop"} == 0
        for: 2m
        annotations:
          summary: The shop does not answer
      - alert: TooManyErrors
        expr: |
          sum(rate(http_request_duration_seconds_count{status=~"5.."}[5m]))
            / sum(rate(http_request_duration_seconds_count[5m])) > 0.05
        for: 5m
        annotations:
          summary: More than 5% of the requests fail
```

`for: 5m` is an important line: the state must last for five minutes. A short hiccup wakes nobody.

A second program, Alertmanager, sends the alarms on: by email, chat or telephone. With `promtool check config prometheus.yml`, you check both files before you use them.

### What deserves an alarm?

An alarm wakes a person. So ask three questions about each one:

1. **Do users notice it**, or will they soon?
2. **Can somebody do something about it now?**
3. **Is it urgent?**

| Situation | Reaction |
|---|---|
| 10% of the requests fail | Alarm |
| The disk will be full in 4 hours | Alarm |
| The disk will be full in 2 weeks | A task for tomorrow |
| The processor is at 90%, everything is fast | Nothing |
| One of three servers was restarted | Look at it in the morning |

So alarms should be about **symptoms** (people wait, requests fail) and not about every possible cause.

An alarm that comes every night and means nothing is worse than none. People learn to click it away, also on the night when it is real. If somebody has ignored an alarm three times, change it or delete it.

And write into each one **what to do**: a link to a page with the first steps. At three in the night, nobody has good ideas.

## A page to look at

[Grafana](https://grafana.com/docs/) draws curves from the numbers. For the beginning, one page with the four signals is enough, the most important at the top. Mark releases in it. "Since when has it been slow?" is then often answered at once: since the release at 14:10.

Do not build twenty pages. Nobody looks at them.

## Do I need all this?

| Project | Enough |
|---|---|
| Your portfolio | A check from outside |
| A small app with customers | A check from outside, logs, an alarm for errors and for a full disk |
| Several services, a team | Metrics, a page, alarms, perhaps traces |

Many clouds and platforms have this built in. If you begin something new, look at [OpenTelemetry](https://opentelemetry.io/docs/). It is a common standard for all three kinds of data, so that you can change the tool behind it later.

## Common mistakes

- **Monitoring only on the same server.**
- **Alarms for everything that can be measured.**
- **Only averages.**
- **User ids as labels.** Each combination of labels becomes a series of its own, and Prometheus runs out of memory. Use few, fixed values such as the route and the status.
- **`/metrics` open to the whole internet.** Allow only Prometheus to ask it.
- **Never testing the alarm.** Switch off the app once. Does the message arrive?

## Summary

- First a check from outside, and then everything else.
- Latency, traffic, errors, saturation: these four come first.
- Metrics show that something is wrong, logs show what.
- An alarm needs an effect on users and something that one can do.
- Test your alarms, and delete those that nobody takes seriously.

## Check yourself

> [!QUESTION] Your monitoring runs on the same server as the app. What is the problem?
>
> - [ ] It makes the app twice as slow
> - [x] If the server fails, nobody can report it
> - [ ] It can only read logs
>
> The most important failure is then exactly the one that it does not notice. Have at least one check from another place.

> [!QUESTION] Which of these deserves an alarm at night?
>
> - [x] 15% of the payments have failed for five minutes
> - [ ] The processor has been at 85% for an hour, and pages are fast
> - [ ] The disk will be full in ten days
>
> People are losing something right now, and somebody can act. The second is not a problem, and the third has time until the morning.

> [!QUESTION] The average time is 100 ms, but users complain. What do you look at?
>
> - [ ] The average of a longer time
> - [ ] The number of servers
> - [x] The slowest 5% or 1%
>
> A few very slow answers hardly change the average. With a percentile, you see what the unlucky ones experience.

> [!QUESTION] An alarm rings every night, and it is never anything. What do you do?
>
> - [ ] Switch off the sound of the telephone
> - [x] Change it so that it rings only when something is wrong, or delete it
> - [ ] Send it to the whole team, so that somebody looks
>
> Otherwise everybody gets used to ignoring alarms. A longer time in `for` or another limit often helps.

**Next:** some failures cannot be repaired, only undone: [Backups](/en/cloud-devops/backups/).

**Read more:** the chapter on [monitoring](https://sre.google/sre-book/monitoring-distributed-systems/) in Google's free book.
