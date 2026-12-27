---
title: "Observability: Logs, Metrics and Traces"
description: "'It is slow for some people.' Three kinds of signals that lead you from this sentence to the line of code, and one id that connects them."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [observability, monitoring, opentelemetry, backend]
draft: true
---

A customer writes: "Ordering takes ages." On your screen, it takes 200 ms. The average on the dashboard is fine. The log has 40,000 lines from this hour. Where do you begin?

**Monitoring** tells you **that** something is wrong with things that you thought of beforehand. **Observability** means: you can find answers to questions that you did **not** think of beforehand. For this, you need three kinds of signals.

You need [Logging](/en/backend/logging/) and [Monitoring Basics](/en/cloud-devops/monitoring-basics/).

## The three signals

| | Answers | Example | Cost |
|---|---|---|---|
| **Metrics** | How much? How often? Since when? | 3 % errors since 14:02 | Small |
| **Traces** | Where on the way? | 300 ms in the payment service | Medium |
| **Logs** | What exactly happened? | "Card refused: expired" | Large |

One usually goes from the top to the bottom: a metric wakes you up, a trace shows the place, and a log shows the reason.

## Metrics: do not look at the average

100 requests: 95 take 20 ms, and five take 300, 400, 900, 1,500 and 3,000 ms:

```text
average 80 ms   p50 20 ms   p95 20 ms   p99 1500 ms
```

- **p50**: half are faster than this. The normal experience.
- **p99**: 99 of 100 are faster. That is what your unhappy customers live with.

The average of 80 ms is a number that **nobody** has experienced. And if a page makes 30 requests, many visitors meet at least one of the slow ones.

For each service, begin with three numbers, known as **RED**: **R**ate (requests per second), **E**rrors and **D**uration (p50, p95, p99). For everything that can become full, such as [connection pools](/en/databases/connection-pools/), memory and queues, also **how full** it is.

> [!WARNING]
> Never use the id of a user or an order as a label in a metric. For each value, a series of its own is stored. With 100,000 customers, that is 100,000 series, and your monitoring breaks down or becomes very expensive. Such details belong in traces and logs.

## Traces: the way of one request

A **trace** is the story of one request through all parts. Each step is a **span**, with a beginning, a duration and its parent:

```js title="trace.mjs"
import { SpanStatusCode, trace } from '@opentelemetry/api'
import { NodeSDK } from '@opentelemetry/sdk-node'

// Collect the spans in a list. In operation, an exporter sends them to a server
const spans = []
const sdk = new NodeSDK({ serviceName: 'shop', traceExporter: {
  export(batch, done) { spans.push(...batch); done({ code: 0 }) },
  async forceFlush() {},
  async shutdown() {},
} })
sdk.start()

const tracer = trace.getTracer('shop')
const wait = ms => new Promise(done => setTimeout(done, ms))

const step = (name, work) => tracer.startActiveSpan(name, async span => {
  try {
    return await work(span)
  } catch (error) {
    span.recordException(error)
    span.setStatus({ code: SpanStatusCode.ERROR })
    throw error
  } finally {
    span.end()
  }
})

await step('POST /orders', async span => {
  span.setAttribute('order.items', 3)
  await step('check stock', () => wait(20))
  await step('payment service', () => wait(300))
  await step('save order', () => wait(15))
})
await sdk.shutdown()

const at = ([seconds, nanos]) => seconds * 1000 + nanos / 1e6
const start = Math.min(...spans.map(span => at(span.startTime)))
for (const span of spans.toSorted((a, b) => Math.round(at(a.startTime) - at(b.startTime)) || at(b.duration) - at(a.duration))) {
  const from = at(span.startTime) - start
  const length = at(span.duration)
  console.log(span.name.padEnd(16) + ' '.repeat(from / 10) + '█'.repeat(Math.max(1, length / 10)), Math.round(length), 'ms')
}
```

```text
POST /orders    █████████████████████████████████ 339 ms
check stock     ██ 21 ms
payment service   ██████████████████████████████ 301 ms
save order                                      █ 16 ms
```

One look, and you know: 301 of 339 ms are the payment service. No discussion about the database is needed.

You will often recognise patterns:

- **One long bar**: this part is slow.
- **A staircase of many equal small ones**: 100 single queries, the N+1 problem.
- **Steps one after the other that do not need each other**: do them at the same time.
- **A gap** in which nothing is drawn: your own code is calculating, or something is missing in the measurement.

### Over several services

How does the payment service know that it belongs to the same trace? The id travels along in a [standard header](https://www.w3.org/TR/trace-context/):

```text
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
```

Version, number of the trace, number of the span, and whether it is being recorded. With messages in a [broker](/en/backend/message-brokers/), put it into the message. Otherwise the trace ends there.

## OpenTelemetry: one language for all

In the past, each provider had its own package, and changing meant rewriting everything. **OpenTelemetry** is an open standard for all three signals. You build it in once, and decide by a setting where the data go: to an open system of your own (Prometheus, Grafana, Jaeger) or to a paid service.

The best part: for the usual libraries, you need no code. It hooks itself into HTTP, Express, `pg` and many others:

```bash
npm install @opentelemetry/api @opentelemetry/auto-instrumentations-node

OTEL_SERVICE_NAME=shop \
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318 \
node --require @opentelemetry/auto-instrumentations-node/register server.js
```

Add spans of your own only for what matters in your business, such as "calculate price".

```mermaid title="From the app to the picture"
flowchart LR
  A["Your services<br/>with OpenTelemetry"] --> C["Collector<br/>filters, bundles"]
  C --> M["Metrics"]
  C --> T["Traces"]
  C --> L["Logs"]
  M --> G["One dashboard"]
  T --> G
  L --> G
```

The **collector** in the middle is a program of its own. It takes the load off your app, and there you can remove private data before they go out.

## The connection is worth the most

Three separate tools are three islands. They become useful when you can jump:

- **Write the trace id into every log line.** Then you find all lines of this one request, across all services.
- **Give it to the user** in case of an error: "Please mention the number 4bf92f35." From the support message, you get directly to the trace.
- **Put your version into every signal.** "Slow since version 1.8.2" answers half of all questions at once.

## Not everything

If you store every trace, it can cost more than the servers. So one takes a **sample**:

- **At the beginning** (head sampling): 5 % at random. Simple, but the one with the error is probably missing.
- **At the end** (tail sampling): the collector waits until the trace is finished, and keeps all with errors, all slow ones, and 1 % of the rest. Better, but more work.

And for logs: how long do you really need them? Often 14 to 30 days are enough.

## A way through a real problem

"Ordering takes ages for some people."

1. **Metric:** p50 is 200 ms as always, but p99 is 4 s, since 14:02. So it concerns few.
2. **What changed at 14:02?** Version 1.8.2. Interesting.
3. **Traces** from `POST /orders` with more than 2 s: all have a staircase of 80 queries for `product`.
4. **What do they have in common?** In the attributes: `order.items` is above 50. Large orders!
5. **The code** of 1.8.2: somebody loads each product on its own.

Five minutes, without guessing. Notice step 4: because somebody had written `order.items` into the span, the answer was there. Therefore give spans the properties by which you will ask later: number of items, type of customer, country, payment method. But no names, addresses or card numbers.

## With what do you start?

If you have nothing at all: structured logs with a request id, and the three RED numbers. This is an afternoon, and helps in most cases. Traces are worth it as soon as a request goes through **more than one** service, or when you often ask "where does the time go?".

## Common mistakes

- **Looking only at the average.**
- **A hundred dashboards** that nobody opens. One for each service, with the most important numbers.
- **Alarms for causes** ("processor at 80 %") instead of effects ("customers cannot pay").
- **Private data in attributes.**
- **Building it in only when there is a fire.**

## Summary

- Metrics show that something is wrong, traces show where, and logs show why.
- Look at p95 and p99, and not at the average.
- A trace shows the way of one request, with the duration of each step.
- OpenTelemetry is the common language, and does much without code.
- Connect everything with the trace id, and add the version.

## Check yourself

> [!QUESTION] The average is fine, but some customers complain. Which number do you look at?
>
> - [ ] The number of requests
> - [x] p99
> - [ ] The minimum
>
> The average hides the few very slow requests among the many quick ones. p99 shows what one in a hundred experiences.

> [!QUESTION] A request goes through five services and takes 3 seconds. What shows you quickest where?
>
> - [x] A trace
> - [ ] The logs of all five, one after the other
> - [ ] The load of the processors
>
> It shows all the steps with their duration in one picture. In the logs, you would have to collect the lines by hand and calculate.

> [!QUESTION] You want to know how many orders each customer makes. Do you put the customer id as a label into a metric?
>
> - [ ] Yes, that is what labels are for
> - [ ] Yes, if there is enough memory
> - [x] No, this creates a series of its own for each customer
>
> Metrics are for few, fixed groups. For single customers, there are the database, logs and traces.

> [!QUESTION] What connects the log lines of several services?
>
> - [ ] The time
> - [x] The id of the trace in every line
> - [ ] The name of the server
>
> At the same second, hundreds of other requests are running. Only the common id shows which lines belong together.

**Next:** now you can see what happens. Create the load yourself before your users do: [Load Testing](/en/backend/load-testing/).

**Read more:** OpenTelemetry on the [signals](https://opentelemetry.io/docs/concepts/signals/), and the [beginning with Node.js](https://opentelemetry.io/docs/languages/js/getting-started/nodejs/).
