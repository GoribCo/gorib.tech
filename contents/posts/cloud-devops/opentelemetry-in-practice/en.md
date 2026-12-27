---
title: "OpenTelemetry in Practice"
description: "From zero to a trace that shows where the time goes: automatic measuring, a span of your own, the collector with rules, and the question of what you keep."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, opentelemetry, tracing, observability]
draft: true
---

"The order takes three seconds." Three services are involved, plus a database. Every team looks at its own part and says: "With us, everything is fast." All of them are right, and it still takes three seconds.

A **trace** settles it: it shows one single request on its way through everything, with the time of each step. In [Observability](/en/backend/observability/), you learned what that is. Here we build it in, and look at the questions that come up in practice: what do I name things, what do I keep, and what does it cost?

## A trace, by itself

A small service that asks for the stock before it accepts an order:

```js title="orders.js"
import http from 'node:http'
import { trace } from '@opentelemetry/api'

const tracer = trace.getTracer('orders')

http.createServer(async (req, res) => {
  if (req.url === '/stock') return setTimeout(() => res.end('{"left":3}'), 40)
  await tracer.startActiveSpan('place order', async span => {
    span.setAttribute('order.items', 2)
    const stock = await (await fetch('http://localhost:18200/stock')).json()
    span.setAttribute('stock.left', stock.left)
    span.end()
  })
  res.end('ok\n')
}).listen(18200, () => console.log('listening'))
```

```bash
npm install @opentelemetry/api @opentelemetry/auto-instrumentations-node

OTEL_SERVICE_NAME=orders \
OTEL_TRACES_EXPORTER=console \
node --experimental-loader=@opentelemetry/instrumentation/hook.mjs \
     --import @opentelemetry/auto-instrumentations-node/register orders.js
```

With `console`, the traces appear in the terminal. That is good for getting to know it. The result, put into order:

```text
GET /order                       59 ms    server (automatic)
└─ place order                   58 ms    our own span, order.items=2, stock.left=3
   └─ GET /stock                 52 ms    the outgoing call (automatic)
      └─ GET /stock              44 ms    the receiving side (automatic)
```

Three of the four are created by themselves. At once, you see: nearly all the time is in the question about the stock, and 8 ms of it are the way there and back.

> [!NOTE]
> The line with `--experimental-loader` is necessary if your project uses `import` (ES modules). Without it, the server part was missing in our test, and only the outgoing calls appeared. If your traces have holes, look there first. With `require`, it is not necessary.

## How do the parts find each other?

The outgoing call gets one more HTTP header:

```text
traceparent: 00-083b77d1be7a8b04c4d0bdb72af255a6-41fbeddf311fe48a-01
                └ the trace                      └ the span before └ is recorded
```

The receiver reads it and continues the trace. This is a standard of the W3C, so it also works between different languages.

It **breaks** where the header is not passed on: in an old proxy, or in a [queue](/en/backend/message-brokers/). For Kafka and RabbitMQ, there are packages that write it into the message. If you put jobs into a table, save `traceparent` in a column.

## Spans of your own

The automatic ones show the technology. Your own show the **meaning**: "calculate price", "check fraud". Rules that have proved themselves:

- **The name is a kind, and not a single case.** `place order`, and never `place order 4711`. Otherwise there are a million different names, and nobody can add anything up.
- **The single case is an attribute:** `order.id = 4711`.
- **Use the agreed names** (*semantic conventions*): `http.response.status_code`, `db.system.name`. Then the finished views of the tools work.
- **Report errors:** `span.recordException(error)` and `span.setStatus({ code: SpanStatusCode.ERROR })`.
- **Not every function.** 10 to 30 spans per request can be read, 2,000 cannot.
- **Nothing personal.** No email, no content of messages. The trace is seen by many.

(In our example, `span.end()` is missing if an error occurs. In real code, it belongs in a `finally`.)

## The collector in the middle

You could send the data directly from the app to the provider. Better is a **collector** in between: the app gets rid of its data quickly, and the rules are in one place.

```yaml title="collector.yaml"
receivers:
  otlp:
    protocols:
      http: { endpoint: 0.0.0.0:4318 }

processors:
  memory_limiter: { check_interval: 1s, limit_mib: 400 }
  attributes/private:
    actions:
      - { key: user.email, action: delete }
  tail_sampling:
    decision_wait: 10s
    policies:
      - { name: errors, type: status_code, status_code: { status_codes: [ERROR] } }
      - { name: slow, type: latency, latency: { threshold_ms: 1000 } }
      - { name: some, type: probabilistic, probabilistic: { sampling_percentage: 5 } }
  batch: {}

exporters:
  otlphttp/traces: { endpoint: https://traces.example.com }
  debug: { verbosity: normal }

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, attributes/private, tail_sampling, batch]
      exporters: [otlphttp/traces, debug]
```

Read it from the bottom: a pipeline has an entrance, steps in between, and an exit. Check it before you use it:

```bash
docker run --rm -v $PWD:/c otel/opentelemetry-collector-contrib:0.167.0 \
  validate --config /c/collector.yaml
```

- **`memory_limiter` first**, so that the collector does not fall over under pressure.
- **`attributes/private`** removes what must not go out, even if a team forgot it.
- **`batch` at the end** packs many into one packet.

The app then only gets `OTEL_EXPORTER_OTLP_ENDPOINT=http://collector:4318`. If you change the provider, you change one line in the collector, and no app.

## What do you keep?

With 1,000 requests per second, there are 86 million traces a day. Nobody looks at them, and you pay for all of them.

| | Head sampling | Tail sampling |
|---|---|---|
| Decides | At the start, by chance | At the end, when everything is known |
| Good about it | Simple, cheap | Keeps the errors and the slow ones |
| Bad about it | The one interesting trace is probably gone | The collector must remember everything for some seconds |

In the example above: **all** with an error, **all** over one second, and 5 % of the rest, so that you know what "normal" looks like.

Two traps:

- With tail sampling, **all parts of a trace must reach the same collector**. With several, you need one more layer in front that divides by trace ID.
- **Do not count from sampled traces.** "How many errors?" is answered by metrics, which count everything.

```mermaid title="Three signals, one way"
flowchart LR
  A["Services"] -- "OTLP" --> C["Collector:<br/>protect, filter, choose"]
  C --> T["Traces"]
  C --> M["Metrics"]
  C --> L["Logs"]
```

## The most useful step: connect them

Write the trace ID into every line of the [log](/en/backend/logging/):

```js
import { trace } from '@opentelemetry/api'

const { traceId } = trace.getActiveSpan()?.spanContext() ?? {}
log.info({ traceId, orderId }, 'order placed')
```

Then you jump from the error in the log directly to the picture of the whole request. (For Pino and Winston, the automatic packages do it by themselves.) If you add only one thing this week, take this.

And give the ID to the user in an error message: "Please mention this number: 083b77d1…". So the support finds exactly this case.

## Try it on your computer

The image `grafana/otel-lgtm` contains a collector, Prometheus, Tempo, Loki and Grafana together. It is for learning, and not for production:

```bash
docker run --rm -p 3000:3000 -p 4318:4318 grafana/otel-lgtm:0.44.0
```

Then start your app with `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318`, and look at the traces under "Explore".

## In which order?

1. Automatic measuring in **two** services that talk to each other. Look at whether the trace is connected.
2. The trace ID into the logs.
3. The collector.
4. Three to five spans of your own for what is important.
5. Tail sampling, when the amount becomes expensive.

Does it cost speed? A little: some CPU and memory. Measure it with your app, before and after, instead of believing a general number.

## Common mistakes

- **IDs in the name of a span.**
- **Measuring only one service.** The value is in the connection.
- **Building in a library of the provider**, instead of the open one.
- **Personal data in attributes.**
- **Keeping everything**, until the first bill arrives.

## Summary

- A trace shows where the time goes in one request, across all services.
- Much happens automatically. Your own spans add the meaning.
- The connection comes from the header `traceparent`. Look at where it gets lost.
- The collector protects, filters, and makes you independent.
- Keep errors, slow ones, and a small random share. Count with metrics.

## Check yourself

> [!QUESTION] Which name is good for a span?
>
> - [ ] `GET /orders/4711`
> - [x] `GET /orders/{id}`
> - [ ] `request of Amina`
>
> The name describes the kind. With the number in it, each request would be a kind of its own. The number belongs in an attribute.

> [!QUESTION] The trace ends at the queue, and the worker begins a new one. What is missing?
>
> - [ ] More spans in the worker
> - [ ] A higher sampling rate
> - [x] Passing on `traceparent` in the message
>
> The connection only arises if the ID travels along. With HTTP, this happens by itself, and with queues you need a package or a field.

> [!QUESTION] You want to keep all requests with an error, but only a few of the others. What do you need?
>
> - [x] Tail sampling in the collector
> - [ ] Head sampling in the app
> - [ ] A larger disk
>
> At the start, nobody knows yet whether something will go wrong. Only at the end can one decide by it.

> [!QUESTION] The question is: "How many requests failed yesterday?" What answers it exactly?
>
> - [ ] The traces, of which 5 % are kept
> - [x] A metric that counts every request
> - [ ] The slowest trace
>
> Traces are examples. For counting, there are counters, which leave out nothing.

**Next:** those counters, and how to question them: [Prometheus and Grafana Basics](/en/cloud-devops/prometheus-and-grafana/).

**Read more:** the documentation of [OpenTelemetry](https://opentelemetry.io/docs/).
