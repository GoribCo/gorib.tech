---
title: "Timeouts, Retries and Backoff"
description: "Another service does not answer. How long do you wait, how often do you try again, and why do well-meant retries bring a whole system down?"
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [reliability, backend, distributed-systems, nodejs]
draft: true
---

Your service asks another one for the shipping costs. Usually that takes 50 ms. Today, it does not answer at all. Your request waits. So does the next one. After two minutes, 3,000 are waiting, your memory is full, and **your** service is down, although it has no fault.

"Then we simply try again!" Now the other service gets three times as many requests at the moment when it is weakest.

Waiting and repeating look simple. This post shows how to do both so that they help.

You need [HTTP](/en/backend/http-for-backend-developers/) and [Idempotency](/en/backend/idempotency/).

## Never wait without a limit

Each call over the network needs a **timeout**. In Node.js, that is one line:

```js
const response = await fetch(url, { signal: AbortSignal.timeout(1000) })
```

Without it, `fetch` can wait for minutes. The same applies to the database, to Redis, and to every library. Look for the setting, because the default is often "very long" or "for ever".

**How long?** Not a round number from your head. Look at how long it normally takes: if 99 % of the answers are there after 200 ms, one second is a good value. Too short, and you cut off good answers. Too long, and you do not protect anybody.

And think from the outside to the inside:

```mermaid title="The time gets smaller towards the inside"
flowchart LR
  U["Person<br/>waits 3 s"] --> A["Your API<br/>2.5 s in total"]
  A --> B["Service B<br/>1 s"]
  A --> D[("Database<br/>1 s")]
```

If your API gives up after 2.5 seconds, but asks service B for up to 10 seconds, B still works for somebody who left long ago. Therefore some systems pass on the time that is **left**: gRPC does it by itself, and otherwise you can use a header of your own.

## May I try again?

Two questions, and both must be answered with yes.

**1. Can it help?**

| Answer | Try again? |
|---|---|
| No connection, timeout | Yes |
| `503`, `502`, `504` | Yes |
| `429` | Yes, but wait as long as `Retry-After` says |
| `400`, `401`, `403`, `404`, `422` | **No.** It will be just as wrong the next time |
| `500` | It depends. Often it is a bug that stays |

**2. Is it safe?** After a timeout, you do not know whether the other side has done it. `GET` is harmless. A payment without an [idempotency key](/en/backend/idempotency/) is not.

## Wait longer and longer

If you ask again at once, the other side is probably still broken. So double the pause after each attempt: 200 ms, 400 ms, 800 ms. This is called **exponential backoff**.

But there is still a problem. A service fails for a moment, and 1,000 clients notice it **at the same time**. All of them wait exactly one second. All of them come back at the same instant. You have built a hammer.

The solution is chance. Each one waits a **random** time between 0 and the limit. With 1,000 clients and one second, counted in tenths of a second:

| | Most in one tenth of a second |
|---|---|
| All wait exactly 1 s | 1,000 |
| Random between 0 and 1 s | about 110 |

This chance is called **jitter**. It costs one `Math.random()`, and is perhaps the most effective word in this whole post.

## Put together

```js title="retry.mjs"
const RETRY = new Set([408, 429, 502, 503, 504])
const wait = ms => new Promise(done => setTimeout(done, ms))

export async function getWithRetry(url, { attempts = 4, timeout = 1000, total = 5000 } = {}) {
  const end = Date.now() + total
  for (let n = 1; ; n++) {
    let problem, pause
    try {
      const left = end - Date.now()
      const response = await fetch(url, { signal: AbortSignal.timeout(Math.min(timeout, left)) })
      if (!RETRY.has(response.status)) return response
      problem = response.status
      pause = Number(response.headers.get('retry-after')) * 1000
      await response.body?.cancel()
    } catch (error) {
      problem = error.name
    }
    const ceiling = 200 * 2 ** (n - 1)                 // 200, 400, 800 …
    pause ||= Math.random() * ceiling                  // full jitter
    if (n === attempts || Date.now() + pause >= end) throw new Error(`Gave up after ${n} attempts: ${problem}`)
    console.log(`attempt ${n}: ${problem}, waiting ${Math.round(pause)} ms`)
    await wait(pause)
  }
}
```

Against a server that does not answer the first time, says `503` twice, and then works:

```text
attempt 1: TimeoutError, waiting 75 ms
attempt 2: 503, waiting 199 ms
attempt 3: 503, waiting 414 ms
200 after 1716 ms
```

There are **three** limits in it: for one attempt (`timeout`), for the number (`attempts`), and for **everything together** (`total`). The last one is forgotten most often. Four attempts of 5 seconds each, plus pauses, are more than 20 seconds, and nobody is still sitting in front of the screen.

Before you write this yourself: many libraries can already do it. Look at whether yours does, so that you do not repeat twice.

## How retries bring everything down

Suppose A calls B, B calls C, and C calls the database. Each of them tries up to 3 times. If the database fails:

```text
A tries 3 times → B tries 3 times each → C tries 3 times each
3 × 3 × 3 = 27 requests to the database, for one person
```

At the very moment when it needs rest, it gets 27 times the load. When it comes back, it is knocked over again at once. This is a **retry storm**, and many large failures lasted for hours because of one.

What helps:

1. **Repeat at only one level**, best of all the one closest to the problem, or the outermost. Not everywhere.
2. **A budget.** "At most 10 % of our requests may be repetitions." In normal times, you never notice it. In a failure, it stops the storm.
3. **A [circuit breaker](/en/system-design/circuit-breaker/).** If almost everything fails, do not ask at all for a while.
4. **Say honestly that you are full.** A quick `503` with `Retry-After` is better than a slow answer. This is called **load shedding**.

## And if it still does not work?

Then you need an answer that is better than an error page:

- **Leave out** what is not essential: the page without recommendations.
- **Something older** from the [cache](/en/system-design/caching/): "Shipping costs as of this morning."
- **Later:** accept the order, and calculate the shipping in the [background](/en/backend/background-jobs-and-queues/).
- **An honest message**, quickly.

Decide this **beforehand**, together with those who know the business. What is the shop allowed to do without shipping costs? That is not a technical question.

## Hedging: ask a second one

A special case, for reading only: 99 % of the answers come in 50 ms, but 1 % needs 2 seconds. If there is no answer after 60 ms, you ask a second server and take whichever is faster. That smooths out the slow ones with only a little more load. But only with a budget, and never as a first measure.

## Test it

Nobody finds out on their own computer whether this works. So break it on purpose:

- A small test server that does not answer, answers slowly, or says `503`. Like the one that made the output above.
- In a test system: switch off the other service. What does the person see? For how long?
- Look into the log: write down **every** repetition, with a reason. If 20 % of the requests are repeated and nobody knows it, you have a hidden problem.

## Common mistakes

- **No timeout.** The most frequent and most expensive one.
- **Repeating everything**, also `400` and payments.
- **Fixed pauses** without chance.
- **Repeating at every level.**
- **Only a limit for each attempt**, and none for the whole.

## Summary

- Every call over the network needs a time limit that fits the usual duration.
- Repeat only if it can help and is safe.
- Growing pauses with chance, a few attempts, and a limit for everything.
- Repetitions multiply from level to level. Do it in one place, with a budget.
- Decide beforehand what happens if it does not work.

## Check yourself

> [!QUESTION] The other service answers with `400`. Do you try again?
>
> - [ ] Yes, three times
> - [x] No, the same request will be wrong again
> - [ ] Yes, but with a longer pause
>
> `400` says that something is wrong with your request. Repeating it changes nothing and only creates load.

> [!QUESTION] What is the random part of the pause good for?
>
> - [ ] So that attackers cannot predict it
> - [ ] So that the average pause is shorter
> - [x] So that not all clients come back at the same moment
>
> After a failure, everybody has noticed the error at the same time. With fixed pauses, they would hit the service together again and again.

> [!QUESTION] Four services in a row each try up to 3 times. How many requests can reach the last part for one request at the beginning?
>
> - [x] Up to 81, if all four repeat
> - [ ] 12
> - [ ] 3
>
> The attempts multiply: 3 × 3 × 3 × 3. That is why you should repeat at only one level.

> [!QUESTION] A `POST` for a payment runs into a timeout. What do you need for a safe second attempt?
>
> - [ ] A longer timeout
> - [x] An idempotency key that is the same as with the first
> - [ ] A second payment service
>
> The payment may already have gone through. With the same key, the other side recognises it and does not carry it out twice.

**Next:** if the other service stays broken, do not even ask any more: [Circuit Breaker](/en/system-design/circuit-breaker/).

**Read more:** the article by Amazon on [timeouts, retries and jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).
