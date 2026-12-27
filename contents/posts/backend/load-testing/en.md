---
title: "Load Testing: Find the Limit Before Your Users Do"
description: "Increase the load step by step, until more visitors no longer mean more answers. Read the numbers correctly, and avoid the mistakes that make a test worthless."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [performance, load-testing, backend, k6]
draft: true
---

On Monday at 10, ticket sales open. Usually you have 5 visitors at the same time. How many can your server manage? 50? 5,000? If you do not know, you will find out on Monday at 10.

A **load test** finds it out beforehand: a program plays many visitors, and you watch where it begins to hurt.

You need [Latency and Throughput](/en/system-design/latency-and-throughput/) and [Observability](/en/backend/observability/).

> [!WARNING]
> Test only systems that belong to you. Load on a foreign server is an attack. If your server is with a provider, read its rules, and be careful with everything behind it: a payment service or an email provider does not want your test either.

## A first attempt

A small server asks the database, which needs 20 ms. The [pool](/en/databases/connection-pools/) has 10 connections. The tool `autocannon` sends as many requests as it can, with more and more users:

```bash
npx autocannon -c 50 -d 10 http://localhost:4000/
```

| Users at once | Answers per second | p50 | p99 |
|---|---|---|---|
| 5 | 185 | 25 ms | 66 ms |
| 10 | 355 | 25 ms | 89 ms |
| 20 | 400 | 47 ms | 192 ms |
| 50 | 423 | 116 ms | 139 ms |
| 100 | 422 | 235 ms | 256 ms |

Read it from top to bottom:

- **From 5 to 10**: twice as many users, almost twice as many answers. The server still has room.
- **From 20**: hardly any more answers. The limit has been reached.
- **From 50 to 100**: exactly as many answers, but **each one waits twice as long**. The additional users only stand in the queue.

The bend at 10 to 20 is the most important place in every load test. Beyond it, more load brings nothing but waiting time.

Is that right? Calculate: 10 connections, each busy for about 23 ms, make 10 ÷ 0.023 ≈ 430 per second. So the pool is the limit, and not the processor. This little formula (**Little's law**) helps everywhere:

```text
at the same time = per second × duration
```

If you expect 300 requests per second and each takes 0.2 s, 60 are being worked on at once.

## Several questions, several tests

```mermaid title="Four shapes of load"
flowchart LR
  A["Load:<br/>the expected amount,<br/>for some minutes"] ~~~ B["Stress:<br/>more and more,<br/>until it breaks"]
  B ~~~ C["Spike:<br/>suddenly ten times<br/>as much"]
  C ~~~ D["Soak:<br/>normal, but<br/>for hours"]
```

| Test | Finds |
|---|---|
| **Load** | Do we manage what we expect? |
| **Stress** | Where is the limit, and **how** does it break? |
| **Spike** | Does it recover after a rush? |
| **Soak** | Memory leaks, full disks, lost connections |

For ticket sales, the spike is the most important, and for a shop the first.

## A realistic test

Nobody calls only the start page. With [k6](https://grafana.com/docs/k6/latest/), you describe the behaviour in JavaScript:

```js title="shop.js"
import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  scenarios: {
    visitors: {
      executor: 'ramping-arrival-rate',
      startRate: 5, timeUnit: '1s', preAllocatedVUs: 200,
      stages: [
        { target: 50, duration: '2m' },
        { target: 50, duration: '5m' },
        { target: 0, duration: '1m' },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
}

export default function () {
  const list = http.get('https://test.shop.example/products?limit=20')
  check(list, { 'list is there': response => response.status === 200 })
  sleep(1 + Math.random() * 3)
  const product = list.json('items')[Math.floor(Math.random() * 20)]
  http.get(`https://test.shop.example/products/${product.id}`)
}
```

**`thresholds`** say in advance what "good" means: under 1 % errors, and 95 % faster than half a second. If they are not met, the test ends with an error, and your pipeline notices it.

**`arrival-rate`** is important. There are two ways to create load:

- **Fixed number of users** (as with `autocannon`): each waits for the answer before asking again. If the server gets slow, they automatically ask **less**. The test is gentle exactly when it should be hard.
- **Fixed number per second**: new visitors come, no matter how the others are doing. As in real life.

For finding the limit, the first is all right. For "Do we manage Monday?", take the second.

## So that the result is worth something

1. **The same conditions as in operation:** the same size of server, the same settings. A test on your laptop only shows the relation of two variants, and not the real limit.
2. **Real amounts of data.** With 100 products in the table, everything is fast.
3. **Different requests.** If all ask for product 1, you are testing the [cache](/en/system-design/caching/).
4. **Warm up.** The first seconds are always slower. Do not count them.
5. **Test from another computer.** Otherwise the tool takes the power from the server. And check whether the **tool** is the limit.
6. **Several runs.** If the numbers vary by 20 %, an improvement of 5 % proves nothing.
7. **Write everything down:** version, setting, amount of data, result.

## What limits it?

While the test is running, look at your monitoring. What is full first?

| Full | Next step |
|---|---|
| Processor of the app | More instances, or faster code |
| Processor of the database | [Slow queries](/en/databases/read-a-query-plan/), indexes |
| Connection pool waits | Shorter transactions, then a larger pool |
| Memory grows and grows | A leak. Soak test |
| Nothing is full, and still slow | A lock, or a foreign service |

Repair **one** thing and test again. The next limit is then somewhere else. That is normal: there is always one. You are finished when it is far enough above what you need.

How far? Two to three times the highest expected amount is a good reserve.

## How does it break?

Look closely at this in a stress test. A good system becomes slower, refuses some requests with a quick `503`, and recovers as soon as the load decreases. A bad one stands still completely and has to be started again by hand. The difference is made by [time limits and refusing in time](/en/backend/timeouts-retries-backoff/).

## Common mistakes

- **Testing in operation, without telling anybody.**
- **Looking only at the average.**
- **Counting errors as fast answers.** An error page is often very quick. Always look at the errors too.
- **Sending real emails and payments.**
- **Testing once**, before the opening. A small test after each large change finds it while it is still easy.

## Summary

- Increase the load until more users no longer bring more answers. There is the limit.
- Per second × duration = at the same time.
- Decide beforehand what counts as good, and use a fixed arrival rate.
- Test with real amounts of data and different requests.
- Find what becomes full first, repair one thing, and test again.

## Check yourself

> [!QUESTION] You double the users from 50 to 100. The answers per second stay the same, and the waiting time doubles. What does this mean?
>
> - [ ] The server has become twice as slow
> - [x] The limit has been reached, and the others wait in the queue
> - [ ] The network is broken
>
> The server works as fast as before. But it cannot do more at once, so everybody waits longer for their turn.

> [!QUESTION] You expect 200 requests per second, and each takes 0.5 seconds. How many run at the same time?
>
> - [x] 100
> - [ ] 400
> - [ ] 200
>
> 200 × 0.5 = 100. If only 50 can run at the same time, the queue grows from second to second.

> [!QUESTION] Why is a fixed number of users unsuitable for testing a rush?
>
> - [ ] It needs too much memory
> - [ ] It works only with HTTP/2
> - [x] When the server gets slower, they automatically ask less often
>
> Real visitors do not wait for the others. With a fixed arrival rate, the load stays the same, even if the server is struggling.

> [!QUESTION] The test shows very fast answers, but 30 % have the status 500. How good is the result?
>
> - [ ] Good, the speed is what counts
> - [x] Bad, errors are often quick and make the times look better
> - [ ] Good, because 70 % is more than half
>
> Whoever stops working early is finished early. So always look at time and errors together.

**Next:** the new version should go online without anybody noticing: [Zero-Downtime Deployments](/en/cloud-devops/zero-downtime-deployments/).

**Read more:** the documentation of [k6](https://grafana.com/docs/k6/latest/), and [autocannon](https://github.com/mcollina/autocannon) for quick measurements.
