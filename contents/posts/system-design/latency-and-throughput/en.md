---
title: "Latency and Throughput: Two Meanings of Fast"
description: "One is how long a person waits, the other is how many people you can serve. See why a busy server suddenly becomes slow, and why the average hides the problem."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [performance, latency, system-design, beginners]
draft: true
---

"Our server is fast, it handles a thousand requests per second." "It is terribly slow, I wait three seconds for a page." Both can be true, at the same time, about the same server.

They talk about different things. In this post you learn the two meanings of "fast", why they influence each other, and why one popular number, the average, can hide that your users are unhappy.

## A bakery

Think of a bakery with one person behind the counter. Serving a customer takes one minute.

- **Latency** is how long **one** customer waits until they have their bread, from entering to leaving.
- **Throughput** is how many customers are served **per hour**. Here it is at most 60.

A second person behind the counter doubles the throughput. But your own order still takes one minute. The latency gets better only if there was a queue.

| | Latency | Throughput |
|---|---|---|
| Question | How long does one take? | How many in a given time? |
| Unit | Milliseconds (ms) | Requests per second |
| Who notices it | Each user | The owner, and everybody when it is too small |
| Improved by | Less work, a shorter way, a cache | More servers, less work for each request |

## Where the time goes

When you open a page, the latency is a sum: finding the address, travelling to the server, waiting there, the work itself, the database, and the way back.

The distance has a limit that no money can change. In a glass fibre, light travels about 200,000 kilometres per second. To a server 10,000 kilometres away and back, that is **at least 100 ms**, and real cables are not straight. A page often needs several such trips, one after the other.

This is why [caches](/en/system-design/caching/) and copies near the user help so much. A trip that does not happen is the fastest one.

## Why a busy server becomes slow

You might expect: at half load, everything is normal, and at full load, it is twice as slow. It is not like that. This program simulates one worker that needs 100 ms for each task, while people arrive at random times:

```js title="queue.mjs"
// One worker, 100 ms per task. How long do people wait if more of them arrive?
function simulate(perSecond, seconds = 600) {
  let freeAt = 0
  const waits = []
  let now = 0
  while (now < seconds) {
    now += -Math.log(1 - random()) / perSecond // the next person comes at a random time
    const start = Math.max(now, freeAt)
    freeAt = start + 0.1
    waits.push((freeAt - now) * 1000)
  }
  waits.sort((a, b) => a - b)
  const at = share => Math.round(waits[Math.floor(waits.length * share)])
  return { perSecond, busy: `${perSecond * 10}%`, median: at(0.5), p95: at(0.95), p99: at(0.99) }
}

// A random generator with a fixed start, so that everybody gets the same numbers
let seed = 42
function random() {
  seed = (seed * 1103515245 + 12345) % 2147483648
  return seed / 2147483648
}

console.table([2, 5, 8, 9, 9.5].map(n => simulate(n)))
```

```text
┌─────────┬───────────┬───────┬────────┬──────┬──────┐
│ (index) │ perSecond │ busy  │ median │ p95  │ p99  │
├─────────┼───────────┼───────┼────────┼──────┼──────┤
│ 0       │ 2         │ '20%' │ 100    │ 189  │ 249  │
│ 1       │ 5         │ '50%' │ 109    │ 321  │ 514  │
│ 2       │ 8         │ '80%' │ 225    │ 856  │ 1691 │
│ 3       │ 9         │ '90%' │ 392    │ 1456 │ 1869 │
│ 4       │ 9.5       │ '95%' │ 805    │ 4894 │ 5688 │
└─────────┴───────────┴───────┴────────┴──────┴──────┘
```

(The columns `median`, `p95` and `p99` are explained in the next part. All times are in milliseconds.)

The task itself always takes 100 ms. At 20% load, most people wait exactly that long. At 95%, half of them wait more than 800 ms, and some more than five seconds. **The rest is waiting in the queue.**

The reason is chance. Sometimes three people arrive at once. If the worker has free time, it catches up quickly. If it is almost always busy, the queue has no chance to become shorter.

So plan with room to spare. A server that is 95% busy does not use its money well. It is about to become very slow. And if more people arrive than it can serve, the queue grows without end, until somebody gives up.

## The average lies

A hundred requests: 98 take 50 ms, and two take three seconds.

```js title="percentiles.mjs"
const times = [...Array(98).fill(50), 3000, 3000] // milliseconds of 100 requests
const sorted = times.toSorted((a, b) => a - b)
const percentile = p => sorted[Math.ceil(sorted.length * p) - 1]

console.log('average:', times.reduce((sum, t) => sum + t, 0) / times.length)
console.log('median: ', percentile(0.5))
console.log('p95:    ', percentile(0.95))
console.log('p99:    ', percentile(0.99))
```

```text
average: 109
median:  50
p95:     50
p99:     3000
```

The average says 109 ms. **Nobody** had this experience: almost all waited 50 ms, and two people waited for three seconds. So use **percentiles** instead:

- The **median**, or p50: half of the requests were faster than this.
- **p95**: 95 of 100 were faster or equally fast.
- **p99**: 99 of 100 were.

"One in a hundred is slow" sounds harmless. But a page often makes 20 or 50 requests. Then many visits contain at least one slow request. The slowest ones are also often those of your best customers, because they have the most data.

A good goal looks like this: *95 of 100 searches take less than 300 ms, and 99 of 100 less than one second.*

## When the two are in conflict

Often one gets better at the cost of the other:

- **Collecting.** Saving 100 rows in one command is much more efficient than 100 commands. Throughput goes up. But the first row has to wait for the other 99, so its latency gets worse.
- **Doing things at the same time.** More tasks at once use the machine better, until they get in each other's way.

What matters depends on the job. A person in front of a screen needs low latency. A program that sends a million invoices at night needs throughput, and nobody cares whether one invoice takes two seconds.

## What you can do

For lower **latency**:

1. Do less: fewer requests, less data, an [index](/en/databases/database-indexing/) for a slow query.
2. Do it closer: a cache or a CDN.
3. Do it at the same time, if two things do not depend on each other.
4. Do it later: answer first, and send the email afterwards.

For more **throughput**:

1. Make each request cheaper. This helps the latency too.
2. Add servers.
3. Collect small tasks into larger ones.

Before all of that: **measure**. Your [log](/en/backend/logging/) can tell you which requests are slow. Without it, you are repairing by guessing.

## Common mistakes

- **Looking only at the average.**
- **Testing with one user.** The queue appears only when many come at once.
- **Measuring only on the server.** The user also waits for the network and the browser.
- **Testing next to the server.** Your users have a mobile connection, and may be on another continent.
- **Buying a larger server for a slow query.** It may get a little faster. An index can make it a thousand times faster.

## Summary

- Latency is how long one request takes. Throughput is how many you can handle in a given time.
- Distance costs time, and nothing can change that.
- When a server gets close to its limit, waiting times rise sharply.
- Percentiles such as p95 and p99 show what people really experience. The average does not.
- Measure first, then do less, do it closer, or do it later.

## Check yourself

> [!QUESTION] You add a second, identical server. No request had to wait in a queue before. What changes for one user?
>
> - [ ] The page becomes twice as fast
> - [x] Almost nothing, but you can serve more users
> - [ ] The page becomes slower
>
> A second server raises the throughput. Each request still needs the same work. It would help the individual user only if they had been waiting in a queue.

> [!QUESTION] The average response time is 120 ms, and the p99 is 4 seconds. What does that mean?
>
> - [x] One request in a hundred takes 4 seconds or longer
> - [ ] All requests take between 120 ms and 4 seconds
> - [ ] The measurement must be wrong
>
> Most requests are quick, and a few are very slow. The average hides them. Many page visits will meet such a slow request, because a page makes many.

> [!QUESTION] A server is 95% busy, and the answers are slow. Each task alone is quick. What is the reason?
>
> - [ ] The processor becomes slower when it is warm
> - [ ] The network is too far away
> - [x] Requests wait in a queue, which hardly ever gets empty
>
> People arrive at random times. With little free time, the server cannot catch up after a busy moment, so most of the time is spent waiting.

> [!QUESTION] Which job needs throughput more than latency?
>
> - [ ] Search results while somebody types
> - [x] Creating 500,000 monthly reports at night
> - [ ] Opening a door with a phone
>
> Nobody waits for a single report. What counts is that all of them are ready in the morning. In the other two, a person is waiting.

**Next:** before a request can travel, the client must find out where to: [DNS](/en/networking/dns/).

**Read more:** Google's free book on [Site Reliability Engineering](https://sre.google/sre-book/table-of-contents/) has a chapter on service level objectives, with more about percentiles.
