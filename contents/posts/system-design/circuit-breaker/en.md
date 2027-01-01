---
title: "Circuit Breaker: Stop One Failing Service from Taking Down the Rest"
description: "How one slow or failing service can bring down a whole system, how a circuit breaker prevents it with three states, a working example, and libraries to use."
author: gorib-tech
date: 2026-12-18
level: intermediate
tags: [microservices, resilience, architecture, backend]
---

Your checkout service calls a payment service. One evening the payment service starts to hang: every call waits two seconds and then times out. Checkout keeps calling it. Each waiting request holds a connection and some memory. Soon checkout has no connections left, and now pages that have nothing to do with payments stop loading too.

One slow service brought down a service that depends on it, and then everything that depends on that. This is called a **cascading failure**. The **circuit breaker** pattern is a common defence against it.

## The idea

The name comes from the circuit breaker in a building's electrical panel. When too much current flows, the breaker trips and cuts the circuit, so the wires do not overheat. Someone fixes the problem, then switches it back on.

A software circuit breaker sits around calls to another service. When too many calls fail, it **trips** and stops calling that service for a while. During that time it answers at once with an error, instead of waiting for a timeout. Then it carefully tries again.

This helps both sides:

- **The caller** fails fast instead of piling up waiting requests, so it stays healthy and can show a useful message or a fallback.
- **The failing service** gets a break from traffic, which often gives it the room it needs to recover.

## The three states

```mermaid title="Circuit breaker states"
stateDiagram-v2
  state "Half-open" as HalfOpen
  [*] --> Closed
  Closed --> Open: too many failures
  Open --> HalfOpen: wait time is over
  HalfOpen --> Closed: trial call succeeds
  HalfOpen --> Open: trial call fails
```

- **Closed:** the normal state. Calls go through to the service. The breaker counts failures. (As with an electrical circuit, "closed" means current flows.)
- **Open:** too many failures. Calls are refused immediately, without calling the service.
- **Half-open:** after a waiting time, the breaker lets a trial call through. If it succeeds, the service seems healthy again and the breaker closes. If it fails, the breaker opens again and waits once more.

## A circuit breaker in code

This JavaScript class wraps any async function. After 3 failures in a row it opens for 10 seconds, then tries one call:

```js title="circuit-breaker.mjs"
// A circuit breaker with three states:
//   closed    - calls go through; failures are counted
//   open      - calls are refused at once, without calling the service
//   half-open - one trial call is running; it decides: closed again, or open again
export class CircuitBreaker {
  constructor(call, { failureThreshold = 3, openSeconds = 10 } = {}) {
    this.call = call
    this.failureThreshold = failureThreshold
    this.openSeconds = openSeconds
    this.state = 'closed'
    this.failures = 0
    this.openedAt = 0
  }

  // `now` is passed in (in seconds) so that the example is easy to follow
  async fire(now) {
    const resting = this.state === 'open' && now - this.openedAt < this.openSeconds
    if (resting || this.state === 'half-open') {
      throw new Error('circuit open: not calling the service')
    }
    if (this.state === 'open') this.state = 'half-open' // this call is the trial
    const isTrial = this.state === 'half-open'

    try {
      const result = await this.call()
      if (isTrial || this.state === 'closed') this.close()
      return result
    } catch (error) {
      if (isTrial || this.state === 'closed') this.countFailure(isTrial, now)
      throw error
    }
  }

  close() {
    this.state = 'closed'
    this.failures = 0
  }

  countFailure(isTrial, now) {
    this.failures += 1
    if (isTrial || this.failures >= this.failureThreshold) {
      this.state = 'open'
      this.openedAt = now
    }
  }
}
```

Two lines are easy to get wrong, because many requests run at the same time:

- While the trial call is running, **all other calls are still refused**. Without this check, every request that arrives in that moment would go through, and the weak service would get the full load at once.
- A call that started **before** the breaker opened can finish late. Its result no longer counts, so one late success does not close the breaker.

To see it work, here is a pretend payment service that is down for the first 15 seconds. The demo sends requests at chosen times and counts how often the service was really called:

```js title="breaker-demo.mjs"
import { CircuitBreaker } from './circuit-breaker.mjs'

// A pretend payment service that is down from second 0 to second 14
let clock = 0
let serviceCalls = 0
async function paymentService() {
  serviceCalls += 1
  if (clock < 15) throw new Error('timeout after 2 s')
  return 'payment accepted'
}

const breaker = new CircuitBreaker(paymentService, { failureThreshold: 3, openSeconds: 10 })

for (const t of [0, 1, 2, 3, 4, 12, 13, 23, 24]) {
  clock = t
  let outcome
  try {
    outcome = await breaker.fire(t)
  } catch (error) {
    outcome = `failed (${error.message})`
  }
  console.log(`t=${String(t).padStart(2)}s  ${outcome.padEnd(48)} state: ${breaker.state}`)
}
console.log(`The service was called ${serviceCalls} times for 9 requests.`)
```

Run it with `node breaker-demo.mjs`:

```text
t= 0s  failed (timeout after 2 s)                       state: closed
t= 1s  failed (timeout after 2 s)                       state: closed
t= 2s  failed (timeout after 2 s)                       state: open
t= 3s  failed (circuit open: not calling the service)   state: open
t= 4s  failed (circuit open: not calling the service)   state: open
t=12s  failed (timeout after 2 s)                       state: open
t=13s  failed (circuit open: not calling the service)   state: open
t=23s  payment accepted                                 state: closed
t=24s  payment accepted                                 state: closed
The service was called 6 times for 9 requests.
```

Step by step:

- **0 s to 2 s:** three calls time out. On the third failure the breaker opens.
- **3 s and 4 s:** the breaker refuses at once. The service is not called, and the caller does not wait two seconds.
- **12 s:** 10 seconds have passed since the breaker opened, so it lets one trial call through (half-open). The service is still down, so the breaker opens again and starts a new 10-second wait.
- **13 s:** refused at once again.
- **23 s:** the next trial call succeeds, because the service recovered at 15 s. The breaker closes, and normal traffic flows.

The service received 6 calls instead of 9, and the three refused requests got their answer immediately. In a real system with thousands of requests a second, that difference is what keeps the caller alive.

## What to do when the circuit is open

An open circuit gives you an error quickly. What you show the user is a separate decision, called the **fallback**:

- **Show an older copy.** A product page can show a cached price or a cached list of recommendations (see [Caching](/en/system-design/caching/)).
- **Use a default.** No personal recommendations? Show the most popular products.
- **Do the work later.** Save the order and process the payment when the service is back, telling the user it is pending.
- **Fail clearly.** Sometimes there is no good substitute. Then say so: "Payments are not available right now, please try again in a few minutes" is much better than a page that loads for 30 seconds and then breaks.

How to choose a substitute that does no harm, and how to keep a slow part from taking everything, is in [Keep Working When a Part Fails](/en/system-design/graceful-degradation/).

## Choosing the settings

The example counts failures in a row. Production libraries usually look at a recent **window** of calls, for example the failure **rate** over the last 100 calls or the last 60 seconds, and only decide after a minimum number of calls, so that two failures out of two calls at night do not open the breaker.

Things to decide:

- **What counts as a failure.** Timeouts and server errors (5xx) usually yes. A `404 Not Found` or a validation error usually no: the service answered correctly, and the request was wrong.
- **The threshold.** Too low, and the breaker opens on normal noise. Too high, and it opens too late.
- **How long to stay open.** Long enough for the service to recover, short enough not to keep users waiting for a service that is already fine.
- **A timeout on every call.** A breaker counts failures, and a call that never ends never counts as one. Always set a timeout on calls to other services.

## Circuit breakers and retries

Retrying a failed call is often right: many failures are brief. But retries and breakers must work together:

- Retries multiply traffic. If every caller retries three times, a struggling service gets four times the load at the worst moment.
- Send **every attempt through the breaker**, so that each failed retry is counted. And when the breaker says "open", stop retrying: more attempts cannot help until the waiting time is over.
- Wait longer between each retry (for example 1, 2, 4 seconds) and add some randomness, so that many callers do not retry at the same moment.

## Libraries

You rarely need to write your own. Libraries handle the windows, the thread-safety and the metrics:

- **Java:** [Resilience4j](https://resilience4j.readme.io/docs/circuitbreaker). Its breaker has the states CLOSED, OPEN and HALF_OPEN, and uses a count-based or time-based sliding window.
- **.NET:** [Polly](https://www.pollydocs.org/strategies/circuit-breaker.html). You configure, for example, a `FailureRatio`, a `SamplingDuration`, a `MinimumThroughput` and a `BreakDuration`.
- **Node.js:** libraries such as `opossum` wrap a function in a breaker in the same way as our example.
- **Service meshes and gateways:** tools such as Istio and Envoy can apply similar protection, often called outlier detection, outside your code.

For the history and background of the pattern, Martin Fowler's article [CircuitBreaker](https://martinfowler.com/bliki/CircuitBreaker.html) is a good read.

## Common mistakes

- **No timeout.** The breaker waits forever on a hung call and never trips. If the trial call hangs, it even stays half-open and refuses everybody.
- **Counting the client's mistakes.** If `400 Bad Request` counts as a failure, one buggy client can open the breaker for everyone.
- **One breaker for everything.** Use one breaker per dependency (and sometimes per endpoint), so a failing payment service does not block calls to the stock service.
- **No fallback.** The breaker makes the error fast, but users still need a clear message or a useful substitute.
- **Not watching it.** Log and graph every state change. An open breaker is an early, precise alarm: it tells you which dependency is failing.

## Summary

- A slow or failing service can bring down the services that call it: a cascading failure.
- A circuit breaker stops calling a failing service for a while and fails fast instead.
- It has three states: closed (normal), open (refuse at once) and half-open (one trial call).
- Pair it with timeouts, a fallback and careful retries, and use a library in production.

## Check yourself

> [!QUESTION] The circuit is open. What happens to a new request?
>
> - [ ] It waits until the service is back
> - [x] It gets an error at once, and the service is not called
> - [ ] It is sent to the service, but with a shorter timeout
>
> Failing fast is the point: nothing piles up at the caller, and the weak service can recover. A fallback can then give the user something useful.

> [!QUESTION] Why does the half-open state let only one call through?
>
> - [x] To test the service without giving it the full load again
> - [ ] Because a service can answer only one call at a time
> - [ ] To give one user priority
>
> A service that has just come back is easily knocked over again. One trial call is enough to find out whether it works. (Some libraries allow a small number.)

> [!QUESTION] Which answer should normally **not** count as a failure?
>
> - [ ] A timeout
> - [ ] `503 Service Unavailable`
> - [x] `404 Not Found`
>
> With a 404, the service is healthy and has answered correctly: the thing does not exist. If it counted, one client with wrong addresses could open the breaker for everybody.

> [!QUESTION] Calls to a service have no timeout. What does that mean for the breaker?
>
> - [ ] Nothing, the breaker notices slow calls by itself
> - [x] Calls that hang never count as failures, so it does not open
> - [ ] It opens too early
>
> Our breaker learns about a failure only when a call ends with an error. A hanging call does not end. The timeout turns it into an error that can be counted.

This post ends a small set on making systems fast and safe: [Database Indexing](/en/databases/database-indexing/), [Caching](/en/system-design/caching/), [Rate Limiting](/en/backend/rate-limiting/), [API Gateway](/en/system-design/api-gateway/) and this one.

**Read more:** [Resilience4j CircuitBreaker](https://resilience4j.readme.io/docs/circuitbreaker), [Polly circuit breaker strategy](https://www.pollydocs.org/strategies/circuit-breaker.html), and Martin Fowler's [CircuitBreaker](https://martinfowler.com/bliki/CircuitBreaker.html).
