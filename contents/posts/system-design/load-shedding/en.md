---
title: "Load Shedding and Backpressure"
description: "At 20 % too much load, a service without a limit does not do 100 % of the work, but 10 %. Why that is, how to refuse in time, what to refuse first, and how to slow the sender down. With a simulation."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [reliability, performance, distributed-systems, system-design]
draft: true
---

A service manages 100 requests per second. Because of an advert, 120 come. What do you expect? That 100 are answered, and 20 have to wait?

What really happens: after a minute, almost **nobody** gets a usable answer. The service is working at full speed all the while. The processor is at 100 %. And nearly all of the work is for the bin.

## Why does it collapse?

A simulation: one worker, 10 ms per request, so 100 per second at most. The users give up after one second.

```python title="shed.py"
import random
from collections import deque

def run(per_second, limit=None, patience=1.0, seconds=60, work=0.010):
    """One worker, 10 ms per request. Users give up after `patience` seconds."""
    random.seed(1)
    now, free_at, queue, good, late, refused = 0.0, 0.0, deque(), 0, 0, 0
    while now < seconds:
        now += random.expovariate(per_second)
        while queue and free_at <= now:                 # the worker takes the oldest one
            came = queue.popleft()
            free_at = max(free_at, came) + work
            if free_at - came <= patience: good += 1
            else: late += 1                             # done, but nobody is waiting any more
        if limit and len(queue) >= limit: refused += 1
        else: queue.append(now)
    return good / seconds, late / seconds, refused / seconds, len(queue)

print("requests/s   without a limit: useful, too late, queue at the end    limit 50: useful, too late, refused")
for rate in (50, 90, 100, 120, 200):
    a, b = run(rate), run(rate, limit=50)
    print(f"{rate:9}   {a[0]:22.0f} {a[1]:9.0f} {a[3]:9}   {b[0]:30.0f} {b[1]:9.0f} {b[2]:9.0f}")
```

```text
requests/s   no limit: useful, too late, queue at the end    limit 50: useful, too late, refused
       50                 50         0         1                      50         0         0
       90                 89         0         1                      89         0         0
      100                 99         0        30                      99         0         0
      120                 10        90      1152                     100         0        18
      200                  3        97      5975                     100         0        99
```

Look at the line with 120. Without a limit, only **10** answers per second are useful, and 90 arrive too late. The queue grows by 20 every second. After five seconds, everybody waits for more than a second. From then on, the worker only processes requests whose users have already left.

With a limit of 50 places in the queue, it is 100 useful answers per second, and 18 are refused at once. The service does its full work, **because** it says no.

In reality, it is even worse than in the simulation. Whoever gets no answer presses "reload". And programs repeat by themselves. So 120 quickly become 300. And if the load goes back to 90, the queue of 1,152 is still there: the service does not recover by itself.

```mermaid title="The spiral"
flowchart LR
  A["A little too much load"] --> B["Queue grows"] --> C["Answers come<br/>too late"] --> D["Users and programs<br/>try again"] --> A
```

## Load shedding: say no in time

Refuse a request **before** you put work into it, quickly and clearly:

```text
HTTP/1.1 503 Service Unavailable
Retry-After: 5
```

(`429 Too Many Requests` means: **you** are sending too much. `503` means: **I** cannot do any more at the moment.)

### How do you recognise "full"?

Not by the processor. A service that waits for a slow database is full at 5 % processor load. Better signs:

- **Requests being processed at the same time.** Simple, and works almost everywhere.
- **Waiting time in the queue.** If the oldest one has been waiting for more than 200 ms, it is too much.

```ts title="limit.ts"
export function limitConcurrency(max: number) {
  let running = 0;
  return (req, res, next) => {
    if (running >= max) {
      res.set('Retry-After', '2').status(503).json({ error: 'overloaded, please try again' });
      return;
    }
    running += 1;
    res.once('close', () => { running -= 1; });
    next();
  };
}
```

How large should `max` be? There is a formula for it, *Little's law*: requests at the same time = requests per second × duration in seconds. With 200 per second and 0.05 seconds, that is 10. Take two to three times as much, so that small waves fit in, and check it with a [load test](/en/backend/load-testing/).

There are methods that find the limit by themselves: if the response times rise, they lower it. Useful, but begin with a fixed number.

### What do you refuse first?

Not everybody is equally important. A shop under full load should rather leave out recommendations than payments:

| Class | Example | At 70 % | At 90 % | At 100 % |
|---|---|---|---|---|
| Critical | Paying, logging in | Yes | Yes | Yes, as long as possible |
| Normal | Searching, looking | Yes | Yes | Refuse |
| Can wait | Recommendations, reports | Yes | Refuse | Refuse |
| Machines | Exports, crawlers | Refuse | Refuse | Refuse |

The class should be decided at the **entrance**, and passed on with the request. Otherwise the gateway lets the payment through, and a service in the third row refuses it.

Two further things that are worth it:

- **Refuse the same people**, not random ones each time. If a page needs 20 requests and 10 % are refused at random, then almost nobody gets a complete page. If you refuse 10 % of the **users** completely (by a hash of the id), 90 % have an undisturbed service.
- **Newest first** under overload. The oldest in the queue have probably given up. It feels unfair, but it helps more people.

And throw away what is too late: if the [deadline](/en/system-design/tail-latency/) of a request has passed, do not even start.

### Refusing has to be cheap

If "no" needs a login check, two database queries and a log entry, then it costs almost as much as "yes". So refuse as far to the front as possible: in the load balancer, in the gateway, before the body has been read.

## Backpressure: slow the sender down

Shedding is for strangers whom you cannot influence. **Inside** a system, there is something better: tell the sender that it should send more slowly.

You know it from a file: `write()` returns `false` when the buffer is full, and you wait for `drain`. With `pipeline`, Node.js does this by itself:

```ts
import { pipeline } from 'node:stream/promises';
await pipeline(readRows(), toCsv(), response);   // reads only as fast as the client takes it
```

If you read a million rows into memory instead, the program dies when a client is slow.

The most important rule: **no queue without a limit.** That applies to lists in memory, to channels, to thread pools, to everything. If there is a limit, you must decide what happens when it is reached. There are only four answers:

1. **Wait** (backpressure): the sender is stopped.
2. **Refuse** (shedding): the sender gets an error.
3. **Throw away** the oldest or the newest: good for measurements and positions, where only the latest counts.
4. **Move** to a disk: only postpones it, but can bridge a short wave.

"It grows until the memory is full" is not on the list. But that is the answer that most programs give if nobody has decided.

With a [message broker](/en/backend/message-brokers/) in between, the wave is stored there, and consumers take as much as they manage. That is wonderful for short waves. But if more comes in than goes out permanently, the delay grows for days, and nobody notices because there are no errors. So watch the **age of the oldest message**.

## On the side of the caller

Those who receive a `503` decide whether it gets better or worse:

- **Wait before repeating**, longer each time, and with chance in it. See [Retries](/en/backend/timeouts-retries-backoff/).
- **A budget:** at most 10 % additional requests through repeats, over all requests. Three attempts per request sound harmless, but triple the load exactly when there is none to spare.
- **[Circuit breaker](/en/system-design/circuit-breaker/):** after many errors, do not ask at all for a while.
- **Have something else ready:** the old value from the cache, or a page without this part.

## Is more hardware not enough?

[Autoscaling](/en/cloud-devops/requests-limits-autoscaling/) helps against a load that rises over minutes. A wave that is there in seconds is faster than any new server. In addition, new servers with cold caches put even more load on the database at first.

So you need both: scaling for the growth, and shedding for the minutes until then, and for what lies above your maximum.

And sometimes scaling makes it worse. If the database is the limit, 20 instead of 10 servers only bring it down faster.

## Practise it

A limit that has never taken effect does not work. It is wrong by a factor of ten, or counts the wrong thing. So:

1. In the test environment, go to 150 % and 300 % of the capacity.
2. Check: does the number of **useful** answers stay at the maximum? Does it stay there for ten minutes?
3. Go back to 80 %. Does it recover **by itself**, and how quickly?
4. Refused requests need their own curve and an alarm.

The third question is the one at which most fail.

## Common mistakes

- **Queues without a limit**, often hidden in a library.
- **Measuring load by the processor** when the service is waiting for something else.
- **Refusing after the expensive work.**
- **Everybody equally**, so that reports push payments out.
- **Repeating at once.**
- **Counting requests instead of useful answers.** The curve looks great during the collapse.

## Summary

- Above its limit, a service without protection does not do its best, but almost nothing useful.
- Limit how many are processed at the same time, and refuse the rest quickly.
- Refuse the unimportant first, and whole users rather than random requests.
- Inside, slow the sender down. No queue without a limit.
- Test with three times the load, and whether it recovers by itself.

## Check yourself

> [!QUESTION] In the simulation, 120 requests per second arrive, and 100 can be done. Without a limit, only 10 are useful. Why?
>
> - [ ] The worker becomes slower
> - [x] The queue grows, and it works on requests whose users have already given up
> - [ ] 110 requests get lost on the network
>
> It works at full speed all the time. Only the results are too late for almost everybody.

> [!QUESTION] What is a good sign that a service is full?
>
> - [x] The number of requests at the same time, or the waiting time in the queue
> - [ ] The processor is above 80 %
> - [ ] The number of log lines
>
> A service that waits for a database hardly uses the processor, and can be completely full all the same.

> [!QUESTION] A page needs 20 requests, and you have to refuse 10 %. What is better?
>
> - [ ] Refuse every tenth request at random
> - [ ] Refuse all requests a little later
> - [x] Refuse 10 % of the users completely
>
> With random refusal, only 0.9 to the power of 20, about 12 % of the pages, would be complete. This way, it is 90 %.

> [!QUESTION] What does backpressure mean?
>
> - [ ] The receiver throws everything away
> - [x] The sender is slowed down to what the receiver can manage
> - [ ] The server presses the client to buy more
>
> Within a system, this is better than refusing, since nothing has to be done twice.

**Next:** what if not a service is overloaded, but a whole region is gone? [Multi-Region Systems](/en/system-design/multi-region/).

**Read more:** [Using load shedding to avoid overload](https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload), from practice at Amazon.
