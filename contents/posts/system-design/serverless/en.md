---
title: "Serverless: Where It Fits"
description: "Only a function, no server, and a bill per call. What you really give up, why the database suddenly has 800 connections, and a calculation that shows when a normal server is cheaper."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud, serverless, architecture, costs]
draft: true
---

You write a function, upload it, and it runs. No server, no updates, no cluster. If nobody comes, it costs nothing. If 10,000 come, there are 10,000 of them. It sounds as if operation had been abolished.

Six months later: the first request in the morning takes three seconds. The database refuses connections. A process runs through 14 functions, and nobody can say where order 4711 got stuck. And the bill is higher than that for the old server.

Serverless is wonderful, in the right place. This post helps you to find the place.

## What does it mean?

Of course there are servers. You only do not see them. Four properties make it up:

- You **do not manage** any machines.
- It **scales by itself**, down to zero as well.
- You pay for **use**, and not for waiting.
- Instances are **short-lived**, and keep nothing.

This applies to more than functions (AWS Lambda, Cloudflare Workers, Google Cloud Run functions, Azure Functions). Storage for files, queues and many databases also work like this. And in between there are services that run **containers** and scale to zero, such as Cloud Run. They take a whole program, several requests at the same time, and lock you in less. For many teams, that is the better entrance.

## How a function lives

```mermaid title="The first request pays for the start"
sequenceDiagram
  participant U as User
  participant P as Platform
  participant F as Instance
  U->>P: request 1
  P->>F: start: fetch code, start language, run your setup
  Note over F: cold start: 0.1 s to several seconds
  F-->>U: answer
  U->>P: request 2, shortly afterwards
  P->>F: the same instance
  F-->>U: answer, fast
  Note over F: 10 minutes without work, gone
```

With classic functions, **one** instance processes **one** request at a time. If 300 come at the same moment, there are 300 instances, and each has its own start, its own memory and its own connection to the database.

Three rules follow from this:

- **Setup outside, work inside.** Create clients and read settings once per instance, and not with every request.
- **Small packages.** Whoever loads 80 MB of libraries waits for them at each cold start.
- **Do not remember anything in memory** that must not be lost. It is good as a small cache, and nothing more.

## Four limits that you should know beforehand

**1. Time.** With most providers, a function may only run for a few minutes (with Lambda, 15). Long work must be divided into steps, or needs a container.

**2. The database.** 800 instances = 800 connections. PostgreSQL typically has a limit of 100. So put a [connection pooler](/en/databases/connection-pools/) in between, or take a database that is addressed over HTTP. And limit the number of instances. This is the most common nasty surprise.

**3. Repeats.** With events, functions are called **at least once**. Your code must be able to deal with it: [Delivery Guarantees](/en/system-design/delivery-guarantees/).

**4. No limit upwards.** What scales by itself also scales the mistake. A function that writes a file and is started by new files calls itself for ever. Always set a **maximum** for instances, and an alarm on the costs.

## What does it cost?

Let us calculate, with rounded prices that you have to replace with those of your provider: 0.20 dollars per million calls, and 0.0000167 dollars per GB of memory and second. The function needs 0.5 GB and 0.1 seconds.

```text
per call:        0.5 GB × 0.1 s × 0.0000167  = 0.00000083 dollars
per million:     0.83 + 0.20                 = about 1 dollar

100,000 calls a month       →  0.10 dollars
10 million a month          →  10 dollars       (4 per second on average)
1,000 million a month       →  1,035 dollars    (380 per second on average)
```

380 requests per second with 0.1 seconds each are 38 at the same time. If this is mostly waiting for a database, two or three small servers can do it, for perhaps 100 to 200 dollars.

So: with **little or irregular** load, serverless is almost free. With **constant high** load, you pay several times as much. Somewhere in between, it tips over, and you can calculate the point in five minutes.

But put the working time on the scale as well. If a team of three does not have to look after any servers, 200 dollars more a month are a good deal.

## Where it fits

**Well:**

- Reacting to events: file uploaded → make a small picture. Message arrives → process it
- Webhooks and small interfaces with irregular load
- Scheduled jobs that take a few minutes
- Prototypes, and tools for inside the company
- Short, high waves: tickets go on sale at 10 o'clock
- Work close to the user (*edge*): redirects, languages, checking a login

**Badly:**

- Constant high load
- Long calculations, large files in memory
- Permanent connections ([WebSockets](/en/system-design/polling-sse-websockets/)), unless the platform has something special for them
- When every millisecond counts, and cold starts are not acceptable
- Much state in memory

A mixture is normal: the main program in containers, and next to it functions for pictures, webhooks and reports.

## Do not build a machine out of 60 functions

A function for each endpoint sounds tidy. But then you have 60 parts, each with its own rights, logs and releases, and they call each other. If function A waits for B, which waits for C, you pay for the waiting **three times**, and the cold starts add up.

Better:

- **One function per area**, with several paths inside. That is only a small web app.
- **Functions do not call each other** directly, but through a queue, or a workflow service that remembers where the process is.
- The [border](/en/system-design/domain-driven-design/) follows the business, and not the technology.

And look at it from the very beginning with [traces](/en/backend/observability/). In 14 functions with 14 separate logs, you find nothing without a common id.

## And dependence on the provider?

Your code is usually only a few lines apart from being portable:

```ts title="handler.ts"
import { makeThumbnail } from './core.ts';            // knows no cloud

export async function handler(event: S3Event) {       // the adapter for this provider
  for (const record of event.Records) {
    await makeThumbnail(record.s3.bucket.name, decodeURIComponent(record.s3.object.key.replace(/\+/g, ' ')));
  }
}
```

See [Hexagonal Architecture](/en/system-design/hexagonal-architecture/). The real dependence is elsewhere: in the queues, rights, events and workflows around it. That is what would have to be rebuilt.

Is that bad? Weigh it up honestly. Most companies never change the provider. But they pay for the possibility of doing so every day, if they do without everything convenient. Containers that scale to zero are a good middle way, since they run almost everywhere.

## Common mistakes

- **Serverless everywhere, because it is modern.** Or nowhere, because of one bad experience.
- **Without a pooler to the database.**
- **No maximum**, and no alarm for the costs.
- **Rights for everything**, because it is convenient. Each function should only be able to do what it needs.
- **Functions that wait for each other.**
- **Not being able to run it on your own computer.** Then each attempt takes minutes.

## Summary

- Serverless means: no machines to manage, scales to zero, payment per use, no memory.
- Cold starts, time limits, database connections and repeats are the prices.
- Cheap with little or irregular load, and expensive with constant high load. Calculate it.
- Ideal for events, webhooks, jobs and waves. Containers that scale to zero are often the simpler beginning.
- Always limit the maximum, and keep the core free of the provider.

## Check yourself

> [!QUESTION] 500 requests come at the same moment to a classic function. Suddenly the database refuses connections. Why?
>
> - [x] There are up to 500 instances, each with its own connection
> - [ ] The database does not like functions
> - [ ] The functions have too little memory
>
> One instance processes one request at a time. A connection pooler and a maximum for instances protect the database.

> [!QUESTION] When is serverless usually more expensive than a server?
>
> - [ ] With 1,000 calls a month
> - [ ] For a job that runs once at night
> - [x] With constant high load around the clock
>
> You pay for each piece of use. If it never stops, a server that is always there is cheaper.

> [!QUESTION] What is a cold start?
>
> - [ ] A mistake in the function
> - [x] The time until a new instance has started and is ready
> - [ ] A server in a cold country
>
> It affects the first request after a pause, and each additional instance in a wave. Small packages make it shorter.

> [!QUESTION] A function saves a picture in the same folder whose new files start it. What happens?
>
> - [ ] Nothing, the platform recognises it
> - [ ] The picture gets better each time
> - [x] It calls itself again and again, and the bill rises
>
> Write into another folder. And a maximum and an alarm for costs belong to every function.

**Next:** many servers, each with its own clock. What came first? [Time and Order in Distributed Systems](/en/system-design/time-and-order/).

**Read more:** [Serverless Architectures](https://martinfowler.com/articles/serverless.html), a thorough consideration of benefits and drawbacks.
