---
title: "Tail Latency: Why the Slowest Requests Matter"
description: "One server is slow in 1 of 100 cases. If a page asks 100 servers, more than half of all visitors wait. A simulation, the causes, and what helps: a second try, less fan-out and deadlines."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [performance, latency, distributed-systems, system-design]
draft: true
---

The dashboard says: average response time 20 ms. The customers say: "The page is slow." Both are right.

The average hides the slow ones. And in a system of many parts, exactly these slow ones decide what people feel. This post shows why, with a simulation of 30 lines, and what you can do about it. The basics about percentiles are in [Latency and Throughput](/en/system-design/latency-and-throughput/).

## The arithmetic of waiting

A server usually answers in about 10 ms. In 1 of 100 cases, it takes about a second. That does not sound dramatic.

Now a page asks ten servers at the same time, and needs **all** the answers. It is as slow as the **slowest** of them. The probability that at least one of the ten is slow is 1 − 0.99¹⁰, about 10 %. With 100 servers, it is 63 %.

```python title="tail.py"
import random
random.seed(4)

def server():
    """Usually about 10 ms, but 1 of 100 answers takes about a second."""
    return random.expovariate(1 / 10) + (random.uniform(500, 1500) if random.random() < 0.01 else 0)

def report(name, times):
    times.sort()
    at = lambda p: round(times[int(len(times) * p)])
    print(f"{name:32} p50 {at(.50):5} ms   p95 {at(.95):5} ms   p99 {at(.99):5} ms")

N = 100_000
report("1 server", [server() for _ in range(N)])
for parts in (10, 50, 100):
    report(f"waits for all of {parts}", [max(server() for _ in range(parts)) for _ in range(N // 10)])

def hedged(after):
    first = server()
    return first if first <= after else min(first, after + server())

extra = sum(server() > 50 for _ in range(N)) / N
report("1 server, second try after 50 ms", [hedged(50) for _ in range(N)])
report("100 servers, each with second try", [max(hedged(50) for _ in range(100)) for _ in range(N // 10)])
print(f"extra requests: {extra:.1%}")
```

```text
1 server                          p50     7 ms   p95    32 ms   p99    85 ms
waits for all of 10               p50    29 ms   p95   991 ms   p99  1390 ms
waits for all of 50               p50    56 ms   p95  1405 ms   p99  1492 ms
waits for all of 100              p50   829 ms   p95  1456 ms   p99  1500 ms
```

Look at the first column. With 100 servers, **half of all visitors** wait more than 0.8 seconds, although each single server is fast in 99 % of cases. What was a rare exception for one server has become the normal case for the user.

```mermaid title="The slowest one decides"
flowchart LR
  U["Page"] --> A["Server 1: 8 ms"]
  U --> B["Server 2: 6 ms"]
  U --> C["Server 3: 940 ms"]
  U --> D["Server 4: 11 ms"]
  A --> R["Answer after<br/>940 ms"]
  B --> R
  C --> R
  D --> R
```

A second effect: active users make many requests. Somebody who loads 50 things in a session meets the slowest 1 % with a probability of about 40 %. And those with the most data (your largest customers) are often **always** in the slow part.

## Where do the slow ones come from?

Rarely is "the server too weak". Usually something is in the way:

- **Queues.** By far the most frequent. The request itself takes 5 ms, but it stands behind others. The fuller the server, the longer: at 90 % load, waiting grows many times over compared with 50 %.
- **Pauses:** garbage collection, a page that has to be read from the disk, a backup at 3 o'clock.
- **Locks** in the database, or a [connection pool](/en/databases/connection-pools/) that is empty.
- **Cold starts:** a new server without a cache, a connection that first has to be established.
- **Differences in the data:** 3 orders for most customers, and 80,000 for one.
- **Neighbours** on the same machine.
- **Retries**: a packet gets lost, and the network waits before it sends again.

This is why it helps to look at **single** slow requests with a [trace](/en/backend/observability/), rather than at curves. In a trace of 940 ms, you usually see at once: 900 ms of them are waiting for a connection.

## Measure correctly

- **Percentiles, not averages.** p50, p95, p99, and with a high load p99.9.
- **Percentiles cannot be averaged.** The p99 of ten servers is **not** the mean of the ten p99 values. Collect histograms, and calculate from the sum. ([Prometheus](/en/cloud-devops/prometheus-and-grafana/) does this with buckets.)
- **Measure where the user is**, and not only in the server. Time in the queue before your code does not appear in your own measurement.
- **Beware in load tests:** if the tool waits for the slow answer before it sends the next request, it leaves out exactly the requests that would have been slow (*coordinated omission*). Take a tool with a fixed rate. See [Load Testing](/en/backend/load-testing/).

## What helps

### 1. Ask fewer

The most effective means. If a page asks 40 services one by one, no trick helps. Join requests together, bring data together beforehand, keep copies. From 100 to 10 lowers the share of slow pages from 63 to 10 %.

### 2. Do not wait for everybody

Does the page really need **all** the parts? The price yes, the recommendations no. Give each part a time limit, and show the page without what is missing. A search engine can answer with 98 of 100 parts, and nobody notices.

### 3. A second try, before the first is finished

If an answer has not come after a time in which it usually does, ask a **second** server the same thing, and take whichever is faster (*hedged request*):

```text
1 server, second try after 50 ms   p50     7 ms   p95    32 ms   p99    54 ms
100 servers, each with second try  p50    57 ms   p95    82 ms   p99   131 ms
extra requests: 1.7%
```

Compare this with above: with 100 servers, p95 falls from 1,456 to 82 ms. The price: 1.7 % more requests. That is one of the best deals in the whole field. But there are conditions:

- Only for requests that may be repeated, so mostly **reading**.
- Only after about the p95 time, and not at once. Otherwise you double the load.
- With an **upper limit**, such as 5 % additional requests. If everything is slow because of overload, then second tries make it worse.
- It only helps if the slowness is **random**. If the request itself is heavy, it is slow on the second server too.

### 4. Shorter queues

- Do not run servers at 90 %. For low waiting times, 50 to 70 % is a better target.
- Separate quick and slow work. A report that takes 20 seconds must not stand in the same queue as a login.
- Rather refuse than queue for ever: [Load Shedding](/en/system-design/load-shedding/).
- Give new requests to the server with the shortest queue, and not simply in turn. Or look at two random ones and take the emptier one, which is surprisingly good. See [Load Balancing](/en/system-design/load-balancing/).

### 5. Pass the deadline on

The user gives up after 3 seconds. If your service still calculates for ten, it does it for nobody. Pass the **remaining time** along with every call:

```ts title="deadline.ts"
export async function getWithDeadline(url: string, deadline: number) {
  const left = deadline - Date.now();
  if (left <= 0) throw new Error('deadline passed, not even asked');
  return fetch(url, {
    headers: { 'x-deadline': String(deadline) },
    signal: AbortSignal.timeout(left),
  });
}
```

The next service does the same. This way, everybody stops working when nobody is waiting any more. (Clocks of different computers are not quite the same. So some systems pass on the remaining milliseconds instead of the time of day. gRPC has this built in.)

## A budget for the time

"The page should be fast" helps nobody. Divide the target:

```text
Target: 95 % of all pages in under 500 ms, on the server's side

  gateway and login          30 ms
  orders (p99!)             150 ms
  stock and prices, parallel 120 ms
  put together the page      50 ms
  reserve                   150 ms
```

For the parts, you calculate with **p99**, because several come together. Each team then knows what it has to keep to, and you see at once if a new call does not fit in any more.

## How far do you have to go?

Each further nine costs more than the one before. From p95 to p99 is often a matter of days. From p99.9 to p99.99 can take a team a year. Ask: who are these 0.01 %, and what do they lose? For the button "Buy", a lot is worth it. For the export at night, nothing.

## Common mistakes

- **Showing the average** and being satisfied.
- **Averaging percentiles** of several servers.
- **Repeating at once and without a limit**, when things are slow.
- **Every service with its own fixed timeout of 30 seconds**, one after another.
- **Making the fast 50 % faster**, while the slow 1 % stays as it is.

## Summary

- Whoever waits for many is as slow as the slowest. A 1 % exception becomes the normal case.
- Slow requests usually wait: in queues, for locks, for connections.
- Measure percentiles from histograms, from the user's point of view.
- Ask fewer, leave out what is unimportant, and try a second time in a controlled way.
- Pass on deadlines, and divide the time as a budget.

## Check yourself

> [!QUESTION] A page asks 100 servers and needs all the answers. Each one is slow in 1 % of cases. How many pages are slow?
>
> - [ ] 1 %
> - [ ] 10 %
> - [x] About 63 %
>
> 1 − 0.99 to the power of 100 is about 0.63. With many parts, the exception becomes the rule.

> [!QUESTION] Three servers have p99 values of 100, 200 and 900 ms. What is the p99 of all together?
>
> - [x] It cannot be calculated from these three numbers
> - [ ] 400 ms
> - [ ] 900 ms
>
> It depends on how many requests each one had, and how they are distributed. You need the histograms.

> [!QUESTION] When is a second try after a short time (hedging) a good idea?
>
> - [ ] For payments, so that they go through certainly
> - [x] For reading, if single servers are randomly slow and there is still capacity
> - [ ] If all servers are overloaded
>
> Repeating must do no harm. With general overload, it only adds more work.

> [!QUESTION] What is a deadline that is passed on good for?
>
> - [ ] The servers calculate faster
> - [ ] The user has to wait longer
> - [x] No service goes on working for somebody who has already given up
>
> This work is lost in any case, and takes capacity away from the others. Especially with overload, that matters.

**Next:** and if there simply are more requests than you can manage? [Load Shedding and Backpressure](/en/system-design/load-shedding/).

**Read more:** [The Tail at Scale](https://research.google/pubs/the-tail-at-scale/) by Jeffrey Dean and Luiz André Barroso, the text that made this topic known.
