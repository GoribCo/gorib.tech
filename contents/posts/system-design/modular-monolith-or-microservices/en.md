---
title: "Modular Monolith or Microservices: How to Choose"
description: "Splitting a system does not make it simpler. It moves the difficulty into the network. What you gain, what you pay, how to build clear borders in one program, and the signs that a part should really leave."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, microservices, backend, system-design]
draft: true
---

The code has grown for five years. A change to the invoices breaks the search. A release takes two days of coordination. Somebody says: "We need microservices." A year later, there are 30 services, and one change to the invoices needs releases in four of them, in the right order. It has not become better. It has become **slower, and distributed**.

The mistake was in the question. The problem was never that everything ran in one program. It was that everything knew everything.

## Three words

- **Monolith:** one program, released as a whole. That says nothing about its quality.
- **Modular monolith:** one program with strict inner borders. Each module has a public door, and nobody goes through the wall.
- **Microservices:** many programs, each with its own data, that talk over the network and are released **independently**.

```mermaid title="The same borders, once inside and once with a network between them"
flowchart LR
  subgraph M["Modular monolith: one program"]
    A["Orders"] -- "function call" --> B["Stock"]
    A -- "function call" --> C["Invoices"]
  end
  subgraph S["Microservices"]
    D["Orders"] -- "network" --> E["Stock"]
    D -- "network" --> F["Invoices"]
  end
```

The borders are the same. If you do not manage to draw them inside one program, you will not manage it between thirty either. Only that then a wrong border costs months instead of an afternoon.

## What does splitting cost?

A function call takes nanoseconds and always arrives. A call over the network takes about a thousand to a hundred thousand times longer, and has a third result besides "worked" and "failed": **"I don't know."**

| In one program | Between services |
|---|---|
| Function call | HTTP or messages, with [timeouts, retries](/en/backend/timeouts-retries-backoff/) and [idempotency](/en/backend/idempotency/) |
| One [transaction](/en/databases/transactions-and-isolation/) | [Sagas](/en/system-design/sagas/), and data that is not in step for a while |
| `JOIN` | Several calls, or copies of the data |
| Compiler finds a wrong call | Contract tests, versions of every API |
| One log, one debugger | [Distributed traces](/en/backend/observability/) |
| One release | 30 pipelines, 30 dashboards, 30 times security updates |
| Start with one command | A test environment that is never quite right |

You pay these costs from the first day, even if nobody uses the system yet.

There is also simple arithmetic. If a request needs six services one after another, and each is available 99.9 % of the time, then together it is only about 99.4 %. That is four hours of failure per month instead of 43 minutes. (More: [Availability](/en/system-design/availability/).)

## What do you gain?

Honestly, there are only a few reasons, and they are good ones:

1. **Teams can release independently.** This is the main reason. If eight teams wait for each other in one release train, it costs more than the network does.
2. **Different load.** Converting videos needs 40 computers, and the user settings need one.
3. **Different risk.** If the export runs out of memory, the checkout should not go down with it. Card data should be in a small, strictly guarded part.
4. **Different technology.** The model for recommendations is in Python, and the rest in Java.

"The code is untidy", "microservices are modern" and "then we can scale" are not on the list. A monolith can be scaled too: you start ten of it.

> [!NOTE]
> Rule of thumb: services solve problems of **organisation** more than problems of technology. With one or two teams, you usually have only the costs.

## Build a modular monolith

A border that is only on a diagram does not hold for half a year. It needs three things.

### 1. A door

Each module has a public part, and everything else is private:

```text
src/
  orders/
    index.ts          <- the only file that others may use
    internal/…
  stock/
    index.ts
    internal/…
```

```ts title="src/stock/index.ts"
export { reserve, release } from './internal/reservations';
export type { Reservation } from './internal/types';
```

### 2. A guard

Without a check in the CI, somebody in a hurry takes the short way. In most languages, there is a tool for it (dependency-cruiser and ESLint for TypeScript, ArchUnit for Java, import-linter for Python):

```js title=".dependency-cruiser.cjs"
module.exports = {
  forbidden: [{
    name: 'only-through-the-door',
    severity: 'error',
    from: { path: '^src/([^/]+)/' },
    to:   { path: '^src/([^/]+)/internal/', pathNot: '^src/$1/' },
  }],
};
```

### 3. Its own data

This is the most important one, and it is forgotten most often. If the invoices read the table `orders.order` directly, the border is only decoration. Then nobody can change a column any more without asking everybody.

- Each module gets its own **schema** in the same database.
- Only through the door do others get at the data.
- No foreign keys across borders, only ids.

You can even enforce it: each module has its own database user, who can only see its own schema.

What you may still use is the great advantage of one program: **a transaction across two modules** where it is really necessary. Use it consciously and write it down, since it is exactly what would hurt if you split later.

## When does a module leave?

If the borders hold, taking one out is no drama any more. Look for these signs:

- This module needs releases **much more often** than the rest, or much more rarely, and waits for it.
- It needs clearly different computers, or its load disturbs the others.
- It has its **own team** that decides on its own.
- A failure in it regularly takes others with it.
- It has special rules (card data, health data).

And these signs mean "not yet":

- The door changes every week. Then the border is still in the wrong place.
- Every use of it needs an answer immediately, inside a transaction.
- Nobody would be responsible for it at night.

Then go step by step: first the door, then its own data, then the messages, then a service. How to do this without stopping: [Move Off a Legacy System](/en/system-design/replace-a-legacy-system/).

## The worst of both worlds

The **distributed monolith**: many services that nevertheless depend on each other as if they were one program. You recognise it by this:

- Services have to be released **together**, in a certain order.
- Several services use the **same tables**.
- A shared library with business rules is in all of them, and has to be updated everywhere at the same time.
- One request goes through eight services, one after another.
- Nobody can start one of them alone.

If you see three of these, do not cut further. **Join together** what always changes together. That is no defeat. Several well-known companies have moved parts back from many services into one, and written about it openly.

## A decision that can be defended

| Question | More like one program | More like services |
|---|---|---|
| How many teams work on it? | 1 to 3 | Many, independent |
| Do you know the borders well? | Not yet | They have been stable for a year |
| Can you run 20 services at night? | No | Platform, monitoring, on-call are there |
| Is there one part with quite different load? | No | Yes: then take out this **one** |
| Do users notice if data is 2 seconds old? | It would be bad | Mostly not important |

The most common good answer is in the middle: **one modular monolith, and next to it two or three services** that have a real reason. Begin like this. And write the reason down, in an [ADR](/en/system-design/architecture-decision-records/), so that in two years somebody knows whether it still applies.

## Common mistakes

- **Splitting to tidy up.** The mess then also has a network.
- **Cutting by technical layers** ("database service", "validation service"). Every change goes through all of them.
- **One service per table.**
- **Sharing a database** and speaking of independence.
- **Thirty services with six people.**
- **Building "for later scale"** without a number.

## Summary

- Good borders matter more than the question of one or many programs.
- Services bring independent releases and separate load. They cost network, consistency and operation.
- A modular monolith needs a door, an automatic guard and separate data.
- Take out modules one by one, when there is a reason that you can name.
- If services always change together, they belong together.

## Check yourself

> [!QUESTION] What is the best reason for a separate service?
>
> - [ ] The code of the monolith is untidy
> - [x] An independent team has to be able to release it on its own
> - [ ] The company wants to be modern
>
> Independent releases are what a separate program can really give you. Untidy code has to be tidied up, wherever it runs.

> [!QUESTION] Six services are called one after another, each available 99.9 % of the time. What about the whole?
>
> - [ ] 99.9 %, as each one
> - [ ] 99.99 %, because there are more of them
> - [x] About 99.4 %, because all of them have to work
>
> 0.999 to the power of 6 is about 0.994. Chains make a system less available, unless a part can be missing.

> [!QUESTION] In your modular monolith, the module "invoices" reads the tables of "orders" directly. Why is that a problem?
>
> - [x] The inner structure of orders can no longer be changed without breaking invoices
> - [ ] SQL is too slow for this
> - [ ] It is not a problem, since it is one program
>
> The data is part of the inside. Whoever reads it directly is bound to every column.

> [!QUESTION] Four of your services always have to be released together. What does this tell you?
>
> - [ ] You need better release software
> - [x] The border is in the wrong place. They probably belong together
> - [ ] You should divide them further
>
> What always changes together is one thing. Separating it only brings the disadvantages.

**Next:** where do the borders run? The answer lies in the language of the people who know the business: [Domain-Driven Design](/en/system-design/domain-driven-design/).

**Read more:** [Monolith First](https://martinfowler.com/bliki/MonolithFirst.html) by Martin Fowler, short and still worth reading.
