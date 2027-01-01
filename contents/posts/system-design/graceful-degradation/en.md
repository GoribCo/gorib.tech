---
title: "Keep Working When a Part Fails: Bulkheads, Fallbacks and Graceful Degradation"
description: "The suggestions are down, and suddenly nobody can pay. How to separate what is required from what is extra, give each its own limit, and choose a substitute that does no harm."
author: gorib-tech
date: 2027-01-01
level: intermediate
tags: [resilience, architecture, backend, microservices]
draft: true
---

On the product page of a shop, there is a small box: "You may also like". One evening, the service behind it becomes slow. It is not down, just slow. Ten minutes later, nobody can **pay** any more.

What have suggestions got to do with payments? Nothing, except that both use the same connections, and the suggestions are holding on to all of them.

A good system loses an extra in such a moment, and keeps its core. This is called **graceful degradation**. It does not come by itself. You have to decide beforehand what may be missing, and build walls.

You need [Timeouts, Retries and Backoff](/en/backend/timeouts-retries-backoff/) and [Circuit Breaker](/en/system-design/circuit-breaker/).

## First decide: what is required?

Go through a page or a request, and ask about each part: **if this is missing, is the whole thing still useful?**

| Part of the product page | Required? | If it is missing |
|---|---|---|
| Name, price, "Buy" | Yes | The page fails, and says so |
| Stock | Depends | "We will check when you order" |
| Reviews | No | "Reviews are not available right now" |
| Suggestions | No | Leave out the box |

This is not a technical table. Talk about it with the people who know the business. They often surprise you: for a pharmacy, the warnings about a medicine are required, and without them, the product may **not** be sold.

What remains required is what you have to protect. AWS calls this turning [hard dependencies into soft ones](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_mitigate_interaction_failure_graceful_degradation.html).

## Fallback: what do you show instead?

A **fallback** is the substitute when the first choice does not work. In code, it needs two things: a time limit, and a value that takes its place.

```js title="limit.mjs"
// The answer of `call`, or `substitute` if it fails or takes longer than `ms`
export async function orElse(substitute, ms, call) {
  let timer
  const timeUp = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('too slow')), ms)
  })
  try {
    return await Promise.race([call(), timeUp])
  } catch (error) {
    console.warn(`using the substitute: ${error.message}`)
    return substitute
  } finally {
    clearTimeout(timer)
  }
}
```

Now the page. In this example, the suggestions take 3 seconds today, and the reviews answer with an error:

```js title="page.mjs"
import { orElse } from './limit.mjs'

const wait = ms => new Promise(done => setTimeout(done, ms))
const loadProduct = async () => ({ name: 'Rice, 5 kg', price: 799 })
const loadSuggestions = async () => { await wait(3000); return ['Lentils', 'Oil'] }
const loadReviews = async () => { throw new Error('reviews answered 503') }

export async function productPage() {
  const [product, suggestions, reviews] = await Promise.all([
    loadProduct(),                                  // required: if this fails, the page fails
    orElse([], 200, loadSuggestions),               // optional: leave it out
    orElse(null, 200, loadReviews),                 // optional: say that it is missing
  ])
  return { product, suggestions, reviews }
}

const start = performance.now()
console.log(await productPage())
console.log(`${Math.round(performance.now() - start)} ms`)
```

```text
using the substitute: reviews answered 503
using the substitute: too slow
{
  product: { name: 'Rice, 5 kg', price: 799 },
  suggestions: [],
  reviews: null
}
203 ms
```

Two services are in trouble, and the visitor gets a page in 0.2 seconds on which they can buy.

Notice the difference between `[]` and `null`. "There are no reviews" and "We cannot load the reviews" are two different statements. If you mix them up, a good product suddenly looks as if nobody had ever bought it.

> [!NOTE]
> `orElse` stops **waiting**, but it does not stop the call. It goes on in the background and keeps its connection. In real code, also cancel it, for example with [`AbortSignal.timeout()`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static) in `fetch`.

### Good and bad substitutes

| Substitute | Good for | Dangerous if |
|---|---|---|
| Leave it out | Extras | It was a warning |
| An older copy | Texts, pictures, rates that change slowly | The price or the stock has changed |
| A general value | The most popular products | Somebody takes it for a personal one |
| Do it later | Emails, invoices | The user believes that it is already done |
| A second provider | SMS, payment | It is never tested, or the first one did the work after all |

Be careful with the last line. The first provider did not answer **in time**. Has it charged the money or not? If you now simply go to the second one, the customer may pay twice. With payments, clarify the state first ([Idempotency](/en/backend/idempotency/)).

And there are parts for which there is no substitute. If the permission check is down, "then let everybody in" is not a fallback but a security hole. There, the answer is **no**.

### A fallback that makes it worse

The cache fails, so all requests go straight to the database. It sounds sensible. But the database has never seen that much traffic, and now it falls too. Out of a small failure, the substitute has made a large one.

Such a path is dangerous because it runs so rarely. It is hardly tested, and then it starts at the worst moment, under full load. Amazon describes this in [Avoiding fallback in distributed systems](https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/), and often prefers to do without.

A rule of thumb: a good fallback does **less** work than the normal way, and not more.

## Bulkhead: walls between the parts

Ships are divided into chambers by walls, called **bulkheads**. If one fills with water, the ship still floats.

In software, the water is waiting requests. They fill what all share: connections, threads, memory. A bulkhead gives each part its own, limited share.

```mermaid title="Without a wall, suggestions hold every place. With one, they get 3 at most"
flowchart LR
  subgraph one["One pool for all"]
    P1["Payment"] --> A["10 places<br/>all held by<br/>suggestions"]
    S1["Suggestions"] --> A
  end
  subgraph two["With a bulkhead"]
    S2["Suggestions"] --> L["At most 3<br/>at a time"]
    L --> B["10 places<br/>at least 7 free<br/>for others"]
    P2["Payment"] --> B
  end
```

In the code, that is a counter. Whoever finds no free place is refused **at once**, and does not queue:

```js title="limit.mjs (continued)"
// At most `places` calls at the same time. Whoever finds no place is refused at once
export function bulkhead(places, call) {
  let busy = 0
  return async (...args) => {
    if (busy >= places) throw new Error('no place free')
    busy += 1
    try {
      return await call(...args)
    } finally {
      busy -= 1
    }
  }
}
```

Does it help? An experiment: a pool of 10 connections. 30 visitors want suggestions, each of which takes 3 seconds today. Just after that, one customer wants to pay, which takes 50 ms.

```js title="shop.mjs"
import { bulkhead } from './limit.mjs'

const wait = ms => new Promise(done => setTimeout(done, ms))

// A pool: at most `size` calls at once, and the others wait in a queue
function pool(size) {
  let free = size
  const waiting = []
  return async work => {
    if (free > 0) free -= 1
    else await new Promise(go => waiting.push(go))
    try {
      return await work()
    } finally {
      if (waiting.length > 0) waiting.shift()()
      else free += 1
    }
  }
}

const payment = () => wait(50)
const suggestions = () => wait(3000)        // hangs today

async function run(name, limitSuggestions) {
  const connections = pool(10)
  const suggest = () => connections(suggestions)
  const limited = limitSuggestions ? bulkhead(3, suggest) : suggest
  let refused = 0
  const visitors = Array.from({ length: 30 }, () => limited().catch(() => { refused += 1 }))
  await wait(10)
  const start = performance.now()
  await connections(payment)
  console.log(`${name}: payment took ${Math.round(performance.now() - start)} ms, ${refused} suggestions refused`)
  await Promise.all(visitors)
}

await run('One pool for all ', false)
await run('With a bulkhead  ', true)
```

```text
One pool for all : payment took 9041 ms, 0 suggestions refused
With a bulkhead  : payment took 51 ms, 27 suggestions refused
```

The payment itself was healthy all the time. Without the wall, it waited 9 seconds behind suggestions that nobody needed. With the wall, 27 visitors see no suggestions, and the customer pays.

### Where else can you put walls?

- **A pool of connections for each dependency**, instead of one for all.
- **Separate workers** for quick and slow jobs, so that a large export does not hold up the emails.
- **Separate servers** for the public website and the internal reports.
- **Limits for memory and CPU** for each [container](/en/cloud-devops/requests-limits-autoscaling/).
- **Whole copies of the system** for groups of customers: [Cell-Based Architecture](/en/system-design/cell-based-architecture/).

### How many places?

Measure first. How many calls run at the same time on a normal day? As a rough estimate: calls per second × duration in seconds. 20 calls per second of 100 ms each are 2 at the same time. With some room for peaks, take perhaps 5.

If you choose it too small, you refuse healthy requests. If you choose it too large, the wall protects nothing. So look afterwards at how often something is refused.

Every wall has a price: reserved places may stand empty while others are waiting. So do not put a wall around everything. Start with what is **slow, optional or foreign**.

## How it all fits together

```mermaid title="What happens to a call to an optional part"
flowchart TD
  A["Call"] --> B{"Place free?<br/>(bulkhead)"}
  B -->|no| F["Fallback"]
  B -->|yes| C{"Circuit closed?"}
  C -->|no| F
  C -->|yes| D{"Answer in time?<br/>(timeout)"}
  D -->|no| F
  D -->|yes| E["Real answer"]
```

| Building block | Protects against |
|---|---|
| [Timeout](/en/backend/timeouts-retries-backoff/) | One call that waits for ever |
| Bulkhead | Many slow calls that take everything |
| [Circuit breaker](/en/system-design/circuit-breaker/) | Calls that will very probably fail |
| Fallback | An empty or broken page |
| [Load shedding](/en/system-design/load-shedding/) | Too much work for the whole system |

You do not have to write them yourself. [Resilience4j](https://resilience4j.readme.io/docs/bulkhead) (Java) and [Polly](https://www.pollydocs.org/) (.NET) contain all of the first four.

If you start from nothing, begin with timeouts. Without them, the rest does not help much.

## Switch off by hand

Sometimes you know beforehand that it will get tight: a sale, an exam result, an election evening. Then it helps to be able to switch off extras yourself, with a [feature flag](/en/cloud-devops/canary-and-feature-flags/). Write down in which order, and who may do it. In the middle of a failure, nobody wants to discuss whether the suggestions are important.

## Practise it

An emergency way that has never been used does not work. So:

- **In tests:** let each optional service answer slowly, with an error, and not at all. Does the page still come?
- **In a test environment, later also in production:** switch one off on purpose ([Chaos Engineering](/en/cloud-devops/chaos-engineering/)).
- **Measure how often the fallback is used.** Otherwise it can happen that the suggestions have been gone for three weeks, and nobody has noticed because the page looks so nice.

The last one is important. Graceful degradation hides failures from the users. It must not hide them from **you**.

## Common mistakes

- **Only thinking of "down".** "Slow" is worse, because it holds on to everything.
- **Treating all parts as equally important.**
- **A fallback that does more work** than the normal way.
- **Showing old or missing data without a word**, where it matters.
- **No alarm when the substitute is running.**
- **"Let everybody in" when the permission check fails.**

## Summary

- Decide with the business what is required and what may be missing.
- A fallback needs a time limit and a substitute that does no harm.
- A bulkhead gives each part a limited share, so that one cannot take everything.
- A good fallback does less work than the normal way.
- Measure and practise it, or it will not work when you need it.

## Check yourself

> [!QUESTION] The service for reviews is slow, and soon the checkout is hanging as well. What was missing?
>
> - [ ] A faster server for the checkout
> - [x] A limit on how many places the reviews may take
> - [ ] More attempts when loading the reviews
>
> Both share the same connections or threads. With a bulkhead, the reviews fill only their own share. More attempts would fill everything even faster.

> [!QUESTION] The reviews cannot be loaded. What do you show?
>
> - [ ] "0 reviews"
> - [ ] An error page for the whole product
> - [x] "Reviews are not available right now"
>
> "0 reviews" is a false statement and harms the product. And the page is still useful without reviews, so it should not fail because of them.

> [!QUESTION] The service that checks permissions does not answer. Which fallback is right?
>
> - [x] Refuse access and say that it is not possible at the moment
> - [ ] Let everybody in until it is back
> - [ ] Let in those who have been here before
>
> With security, the safe way is "no". An attacker could otherwise bring down the service on purpose, in order to get in.

> [!QUESTION] The cache is down, and all requests go to the database instead. Why is this fallback dangerous?
>
> - [ ] The database does not have the data
> - [x] It gets far more work than usual, and may fail as well
> - [ ] The answers are out of date
>
> The cache was there because the database could not carry this load. A substitute should do less work, and not more. Limit how many requests may get through.

**Next:** when the whole system has too much to do: [Load Shedding and Backpressure](/en/system-design/load-shedding/).

**Read more:** the [Bulkhead pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead) in the Azure Architecture Center, and [Avoiding fallback in distributed systems](https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/) in the Amazon Builders' Library.
