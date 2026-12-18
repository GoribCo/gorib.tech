---
title: "Rate Limiting: Protect Your API from Too Many Requests"
description: "Why APIs limit requests, how the token bucket and other algorithms work, how to answer with 429 and Retry-After, and where to put the limit."
author: gorib-tech
date: 2026-12-18
level: intermediate
tags: [api, backend, security, performance]
draft: true
---

One [client](/glossary/#client) has a [bug](/glossary/#bug) and calls your [API](/glossary/#api) in a tight loop: a thousand requests a second. Your server slows down for everyone. Or someone tries every password for one account. Or a scraper downloads your whole catalogue in a minute.

**Rate limiting** stops this. It counts the requests each client makes and refuses the ones above an agreed limit, so that one client cannot use up the service for all the others.

This post explains the main algorithms, builds a working limiter in Node.js, and shows how to answer a refused request properly.

## What a rate limit is

A rate limit is a rule like "each API key may make **100 requests per minute**". It has three parts:

- **Who is counted.** Usually an API key or a logged-in user. For anonymous traffic, often the [IP address](/glossary/#ip-address), which is weaker: many users can share one IP address (an office, a mobile network), and one attacker can use many.
- **How many requests.**
- **In what time window.**

Limits are not only for attackers. They also protect you from honest mistakes, keep costs predictable, and let you offer different plans: 1,000 requests per day on the free plan, more on a paid one.

## The algorithms

There are several ways to count. Each one handles **bursts**, many requests at the same moment, differently.

### Fixed window

Count requests per clock minute: 12:00 to 12:01, 12:01 to 12:02, and so on. When the count passes the limit, refuse until the next minute starts.

It is the simplest: one counter per client, reset every minute. The weakness is the edge between two windows. With a limit of 100 per minute, a client can send 100 requests at 12:00:59 and 100 more at 12:01:00: 200 requests in two seconds, and both windows are within the limit.

### Sliding window

Instead of clock minutes, look at the **last 60 seconds** from now. This removes the edge problem. Keeping the time of every request costs memory, so most systems use an approximation: they combine the count of the current window with a share of the previous one.

### Token bucket

Picture a bucket that holds a fixed number of tokens, for example 5:

- Each request takes one token out. No token, no request.
- Tokens are added back at a steady rate, for example one per second, until the bucket is full again.

```mermaid title="Token bucket"
flowchart TD
  R[Refill: 1 token<br/>per second] --> B[(Bucket<br/>up to 5 tokens)]
  Q[Request] --> C{A token<br/>in the bucket?}
  B -.-> C
  C -->|Yes: take it| OK[Allow]
  C -->|No| NO[Refuse with 429]
```

The size of the bucket is the **burst** a client may send at once. The refill rate is the **average** speed allowed over time. This matches how real clients behave: an app opening a screen may send a few requests together, then nothing for a while. The token bucket allows that and still caps the average.

### Leaky bucket

Requests go into a queue that is emptied at a fixed speed, like water leaking from a hole at the bottom of a bucket. When the queue is full, new requests are refused. The output is perfectly smooth, which suits work that must run at a steady pace. NGINX's [`limit_req`](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html) module uses this method.

### Which one to choose

For most APIs, the **token bucket** is a good default: it allows short bursts, it needs only two numbers per client (the tokens left and the time of the last request), and it is easy to explain to API users. The rest of this post builds one.

## A token bucket in code

The bucket only needs to remember how many tokens it has and when it last added some. It does not need a timer: when a request comes in, it works out how many tokens have come back since the last request.

```js title="token-bucket.mjs"
// Token bucket: each client has a bucket that holds up to `capacity` tokens.
// Every request takes one token. Tokens come back at `refillPerSecond`.
export class TokenBucket {
  constructor(capacity, refillPerSecond) {
    this.capacity = capacity
    this.refillPerSecond = refillPerSecond
    this.tokens = capacity
    this.last = 0 // time of the last refill, in seconds
  }

  // `now` is passed in (in seconds) so that the example is easy to test
  take(now) {
    const elapsed = now - this.last
    this.tokens = Math.min(this.capacity, this.tokens + elapsed * this.refillPerSecond)
    this.last = now
    if (this.tokens >= 1) {
      this.tokens -= 1
      return { allowed: true }
    }
    // How long until one whole token is back
    const wait = (1 - this.tokens) / this.refillPerSecond
    return { allowed: false, retryAfter: Math.ceil(wait) }
  }
}
```

The time is passed in as a number, so we can test it without waiting. This demo sends 8 requests at the same moment, then 2 more three seconds later, to a bucket of 5 tokens that refills one token per second:

```js title="demo.mjs"
import { TokenBucket } from './token-bucket.mjs'

const bucket = new TokenBucket(5, 1) // bursts of 5, then 1 request per second

// 8 requests at the same moment, then 2 more, 3 seconds later
const times = [0, 0, 0, 0, 0, 0, 0, 0, 3, 3]
times.forEach((t, i) => {
  const r = bucket.take(t)
  console.log(`t=${t}s request ${i + 1}: ${r.allowed ? 'allowed' : `refused, retry after ${r.retryAfter}s`}`)
})
```

```text
t=0s request 1: allowed
t=0s request 2: allowed
t=0s request 3: allowed
t=0s request 4: allowed
t=0s request 5: allowed
t=0s request 6: refused, retry after 1s
t=0s request 7: refused, retry after 1s
t=0s request 8: refused, retry after 1s
t=3s request 9: allowed
t=3s request 10: allowed
```

The first five use up the bucket. The next three are refused, and each refusal says when to try again. Three seconds later, three tokens have come back, so requests 9 and 10 pass.

## Answering a refused request: 429 and Retry-After

[HTTP](/glossary/#http) has a status code for this: **`429 Too Many Requests`**, defined in [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585.html). With it, the server may send a **`Retry-After`** header: either a number of seconds to wait, or a date ([RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3)).

Here is a small server that gives each API key its own bucket of 3 tokens, refilled at one per second:

```js title="server.mjs"
import { createServer } from 'node:http'
import { TokenBucket } from './token-bucket.mjs'

const apiKeys = new Set(['alice', 'bob']) // in real life: from a database
const buckets = new Map() // one bucket per client

createServer((req, res) => {
  const client = req.headers['x-api-key']
  if (!apiKeys.has(client)) {
    res.writeHead(401, { 'Content-Type': 'text/plain' })
    return res.end('Unknown API key\n')
  }
  if (!buckets.has(client)) buckets.set(client, new TokenBucket(3, 1))
  const result = buckets.get(client).take(performance.now() / 1000)

  if (!result.allowed) {
    res.writeHead(429, { 'Retry-After': String(result.retryAfter), 'Content-Type': 'text/plain' })
    return res.end('Too many requests. Try again later.\n')
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' })
  res.end('OK\n')
}).listen(8080, () => console.log('Listening on http://localhost:8080'))
```

Start it with `node server.mjs`, then send five quick requests with the same key:

```bash
for i in 1 2 3 4 5; do
  curl -s -o /dev/null -w "%{http_code}\n" -H 'x-api-key: alice' http://localhost:8080/
done
```

```text
200
200
200
429
429
```

A refused response looks like this (the `Date` and connection headers are left out):

```text
HTTP/1.1 429 Too Many Requests
Retry-After: 1
Content-Type: text/plain
Transfer-Encoding: chunked

Too many requests. Try again later.
```

A request with another key, `bob`, still gets `200`: each client has its own bucket, so Alice's loop does not block Bob.

The check of the key comes first for a reason. If the server made a bucket for **any** text in the header, a client could invent a new key for each request and would never reach the limit. The list of buckets would also grow until the memory is full. If you count by IP address, where you cannot know the values beforehand, remove buckets that have not been used for a while.

(In real life, keys are long random values and not names.)

Many APIs also send headers that tell the client its limit and how much is left, so a well-written client can slow down before it is refused. Names vary between APIs (for example `X-RateLimit-Limit` and `X-RateLimit-Remaining`), so document the ones you use.

## Where to put the limit

- **In the application,** as above. Easy to start with, and you can use anything you know about the request, such as the user's plan.
- **In a reverse proxy or load balancer** such as NGINX, before the request reaches your code. Refused requests then cost your application nothing.
- **In an API gateway,** the single entry point in front of several services. Every service gets the same limits without each one writing its own. (The post on the [API gateway](/en/system-design/api-gateway/) shows how.)

### More than one server

The example keeps the buckets in the server's memory. That works for one server. With three servers behind a load balancer, each one has its own buckets, so a client could make three times its limit, and a restart forgets every count.

The usual fix is to keep the counters in a shared store such as **Redis**, which every server reads and updates. The read-and-update must happen as one step (in Redis, a Lua script or an atomic command such as `INCR`), otherwise two servers can read the same count at the same moment and both allow a request.

## Common mistakes

- **Limiting only by IP address.** Users behind one office or mobile network share an address and block each other, while an attacker with many addresses is barely slowed. Use the API key or user when you have one.
- **Trusting the wrong IP address.** Behind a proxy, every request seems to come from the proxy. The original address is usually in `X-Forwarded-For`, but a client can write anything in that header. Only trust the value your own proxy adds.
- **No `Retry-After`.** Without it, clients guess, and many retry at once, which makes the overload worse.
- **Clients that retry immediately.** On your side as a client: when you get a 429, wait at least the `Retry-After` time. If there is none, wait longer after each failure (for example 1, 2, 4, 8 seconds), with a little randomness so that many clients do not retry together.
- **The same limit for everything.** A login or password-reset endpoint deserves a much stricter limit than reading a public product list.

## Summary

- Rate limiting counts requests per client and refuses those above a limit, so one client cannot overload the service.
- Fixed window is simple but allows double bursts at the edge; sliding window fixes that; the token bucket allows short bursts and caps the average; the leaky bucket smooths output.
- Answer with `429 Too Many Requests` and a `Retry-After` header.
- With several servers, keep the counters in a shared store and update them atomically.

## Check yourself

> [!QUESTION] The limit is 100 requests per minute, with a fixed window. How many requests can a client send within two seconds?
>
> - [ ] 100
> - [x] 200
> - [ ] As many as it wants
>
> 100 just before the minute changes and 100 just after. Both windows are within the limit. A sliding window or a token bucket avoids this.

> [!QUESTION] A token bucket holds 10 tokens and gets 2 back per second. It is empty. What can the client do after three seconds?
>
> - [x] Send 6 requests at once
> - [ ] Send 10 requests at once
> - [ ] Nothing, until the bucket is full again
>
> Three seconds bring back 6 tokens, and each request takes one. The size of the bucket only limits how many can be saved up.

> [!QUESTION] You have three servers, and each keeps its own counters in memory. The limit is 100. What is the real limit?
>
> - [ ] 100, because the servers share the client
> - [ ] 33, because the limit is divided
> - [x] Up to 300, because each server counts for itself
>
> No server knows about the requests at the others. A shared store such as Redis gives them one common count.

> [!QUESTION] Your program gets a `429` with `Retry-After: 30`. What should it do?
>
> - [ ] Try again at once, and quickly, until it works
> - [x] Wait at least 30 seconds, then try again
> - [ ] Use another API key
>
> The server has said when it makes sense. Trying earlier only brings more refusals and more load.

**Next:** rate limits, authentication and routing are often handled in one place in front of all your services: an [API gateway](/en/system-design/api-gateway/).

**Read more:** MDN on [429 Too Many Requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429). The standards: [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585.html) (429) and [RFC 9110, Retry-After](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3). NGINX [`limit_req`](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html).
