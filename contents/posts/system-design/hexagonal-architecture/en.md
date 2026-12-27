---
title: "Hexagonal Architecture: Keep Business Rules Independent"
description: "The rule 'pay only once' should not know that PostgreSQL exists. How ports and adapters separate the core from the technology, with TypeScript that you can run and test in milliseconds, and when it is too much."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, clean-code, testing, typescript]
draft: true
---

You want to test one rule: an order may only be paid once. For the test, you need a running database, a test account with the payment provider, a message broker, and 40 seconds. So there is only one test, and nobody runs it.

The rule itself is three lines long. The rest is in the way, because the rule and the technology are in the same function: here a line of SQL, there a decision, then a call over HTTP, then another decision.

*Hexagonal architecture* (also called *ports and adapters*) separates the two. The idea is from Alistair Cockburn, and it is simpler than the name.

## The idea

In the middle is what your business is about: rules, decisions, terms. It knows **nothing** about databases, HTTP or JSON. Around it is the technology.

If the core needs something from outside, it describes it **in its own words**, as an interface. That is a **port**. Whatever fulfils it is an **adapter**.

```mermaid title="All arrows point inwards"
flowchart LR
  H["HTTP route<br/><i>adapter</i>"] --> C
  J["Scheduled job<br/><i>adapter</i>"] --> C
  subgraph C["Core: rules"]
    R["payOrder"]
    P1["port: Orders"]
    P2["port: Payments"]
    R --- P1
    R --- P2
  end
  D["PostgreSQL<br/><i>adapter</i>"] -- "fulfils" --> P1
  S["Payment provider<br/><i>adapter</i>"] -- "fulfils" --> P2
  M["List in memory<br/><i>for tests</i>"] -. "fulfils" .-> P1
```

The hexagon has no meaning, by the way. Cockburn needed a shape with enough sides for several connections.

There is **one** rule: the core does not import anything from the outside. The outside knows the core, and never the other way round.

## In code

```ts title="order.ts"
export type Order = { id: string; cents: number; paid: boolean };

// What the business rules need from outside, in their own words:
export interface Orders { get(id: string): Promise<Order | undefined>; save(order: Order): Promise<void> }
export interface Payments { charge(orderId: string, cents: number): Promise<'ok' | 'declined'> }
export interface Messages { send(event: { type: 'order.paid'; id: string }): Promise<void> }

export function payOrder(orders: Orders, payments: Payments, messages: Messages) {
  return async (id: string): Promise<'paid' | 'already paid' | 'declined' | 'unknown'> => {
    const order = await orders.get(id);
    if (!order) return 'unknown';
    if (order.paid) return 'already paid';
    if (await payments.charge(id, order.cents) === 'declined') return 'declined';
    await orders.save({ ...order, paid: true });
    await messages.send({ type: 'order.paid', id });
    return 'paid';
  };
}
```

Read the function in the middle aloud. "Get the order. If it is unknown, say so. If it has already been paid, say so. Charge it …" Somebody from accounting could follow this. There is no SQL, no `res.status`, and no name of a provider.

Notice the ports: `charge(orderId, cents)` returns `'ok'` or `'declined'`. That is the language of the **shop**. The payment provider speaks of "PaymentIntents" with eleven states. Translating this is the task of the adapter.

## Test it in milliseconds

```ts title="order.test.ts"
import test from 'node:test';
import assert from 'node:assert/strict';
import { payOrder, type Order } from './order.ts';

function world(orders: Order[], card: 'ok' | 'declined' = 'ok') {
  const table = new Map(orders.map((o) => [o.id, o]));
  const charged: number[] = [], sent: string[] = [];
  const pay = payOrder(
    { get: async (id) => table.get(id), save: async (o) => { table.set(o.id, o); } },
    { charge: async (_, cents) => { if (card === 'ok') charged.push(cents); return card; } },
    { send: async (e) => { sent.push(e.id); } },
  );
  return { pay, table, charged, sent };
}

test('pays once, even if called twice', async () => {
  const { pay, charged, sent } = world([{ id: '1', cents: 4900, paid: false }]);
  assert.equal(await pay('1'), 'paid');
  assert.equal(await pay('1'), 'already paid');
  assert.deepEqual(charged, [4900]);
  assert.deepEqual(sent, ['1']);
});

test('a declined card changes nothing', async () => {
  const { pay, table, sent } = world([{ id: '1', cents: 4900, paid: false }], 'declined');
  assert.equal(await pay('1'), 'declined');
  assert.equal(table.get('1')!.paid, false);
  assert.deepEqual(sent, []);
});
```

```text
$ node --test order.test.ts
✔ pays once, even if called twice (1.1ms)
✔ a declined card changes nothing (0.1ms)
```

No database, no network, no mocking library. The adapters for the test are ordinary little objects. And because it is so fast, you can afford a test for each strange case.

## An adapter

```ts title="adapters/postgres-orders.ts"
import type { Pool } from 'pg';
import type { Orders } from '../order.ts';

export function postgresOrders(db: Pool): Orders {
  return {
    async get(id) {
      const { rows } = await db.query('SELECT id, cents, paid_at FROM orders WHERE id = $1', [id]);
      return rows[0] && { id: rows[0].id, cents: Number(rows[0].cents), paid: rows[0].paid_at !== null };
    },
    async save(order) {
      await db.query('UPDATE orders SET paid_at = CASE WHEN $2 THEN coalesce(paid_at, now()) END WHERE id = $1',
        [order.id, order.paid]);
    },
  };
}
```

In the table, there is a point in time (`paid_at`). In the core, there is `paid: true`. The translation stays here. Test the adapter as well, but with a **real** database, and only for the question of whether it stores and reads correctly. The rules have already been tested.

Everything is put together at **one** place, at the start of the program:

```ts title="main.ts"
const pay = payOrder(postgresOrders(db), stripePayments(key), outboxMessages(db));
app.post('/orders/:id/pay', async (req, res) => {
  const result = await pay(req.params.id);
  res.status({ paid: 200, 'already paid': 200, declined: 402, unknown: 404 }[result]).json({ result });
});
```

More about putting things together from outside: [Dependency Injection](/en/programming/dependency-injection/).

## The uncomfortable part: transactions

Many explanations stop here. But look at our `payOrder` again. What if the program dies between `charge` and `save`? Or if two requests come at the same moment, and both see `paid: false`?

The core **looks** correct, and is not under parallel use. The technology that we have pushed outside has properties that the rules depend on. So this has to become visible at the port, in the language of the business:

- `charge` takes the order id as a [key](/en/backend/idempotency/), and promises that a second call with it does not charge again. This is written in the contract of the port, and the adapter has to fulfil it.
- For "save the order **and** the message, or neither", there is one port instead of two: `savePaid(order, event)`. The adapter does it in one transaction, with an [outbox](/en/backend/outbox-pattern/).

So a good port is not simply "a table with `get` and `save`". It describes what the rule **needs**: "store it, together with this event, if it is not paid yet".

> [!IMPORTANT]
> An architecture that hides the database must not hide its guarantees. Test the parallel case with the real adapter: 20 calls at the same time, and exactly one may charge.

## What does it bring?

- **Fast tests** for exactly the part in which the mistakes are expensive.
- **The rules can be found**, in one place, and be read.
- **Changing the technology** affects one adapter. Honestly: the database is changed rarely. The payment provider, the email service and the model for AI are changed quite often.
- **Several entrances:** the same rule from the website, from a job at night and from a message.
- **Starting without decisions.** You can build and test the rules before the provider has been chosen.

## What does it cost?

- More files, more jumping back and forth.
- Translation in both directions: row ↔ object ↔ JSON.
- For a new field, you change it in four places.

If your app takes a form and stores it in a table, the core is **empty**. Then you have three layers that pass on the same object to each other. Leave it out. An ordinary route with a query is better there.

It is worth it where there are **real rules**: prices, booking, rights, claims. Even within one system, do it for one module and not for the next.

## Beginning in an old project

You do not need to rebuild anything:

1. Take **one** function in which rules and technology are mixed, and which often makes trouble.
2. Pull the decisions out into a function that gets **finished values** and gives back a **result**. No calls inside. (*Functional core*.)
3. Outside, there remains: read, call the function, store.

Often this is enough, without a single interface. If the core has to fetch something in the middle, then introduce a port for it. And a rule in the CI makes sure that the core imports nothing from outside, as in the [modular monolith](/en/system-design/modular-monolith-or-microservices/).

You will also meet the names *onion architecture* and *clean architecture*. They draw more rings, but the core is the same: the dependencies point inwards.

## Common mistakes

- **An interface for everything**, also for what will never have a second version and does not disturb any test.
- **Ports that look like the database:** `findByStatusAndDateOrderByIdDesc`.
- **The core returns HTTP codes.**
- **Objects of the library for the database** wander through the core.
- **Only tests with replacements.** Then nobody notices that the SQL is wrong.
- **Forgetting about parallel requests.**

## Summary

- Rules in the middle, technology outside, and all dependencies point inwards.
- Ports are described in the language of the business, and adapters translate.
- The rules can be tested in milliseconds, and the adapters separately with real technology.
- Guarantees such as "together or not at all" belong visibly in the port.
- Only where there are real rules. For storing forms, it is too much.

## Check yourself

> [!QUESTION] What may the core of a hexagonal architecture import?
>
> - [ ] The library for the database, if it is a good one
> - [ ] The HTTP framework
> - [x] Only its own terms and ports
>
> The dependencies point inwards. As soon as the core knows a technology, it can no longer be tested or read without it.

> [!QUESTION] The payment provider has eleven states, and your shop only needs "ok" and "declined". Where is this translated?
>
> - [x] In the adapter for the provider
> - [ ] In the core
> - [ ] In the database
>
> The core speaks the language of the shop. If you change the provider, only the adapter changes.

> [!QUESTION] The tests of the core are green. Two payments at the same moment still charge twice. How can that be?
>
> - [ ] The test library has a mistake
> - [x] Guarantees for parallel requests are the job of the adapters, and were not required and tested
> - [ ] Hexagonal architecture does not allow parallel requests
>
> A list in memory behaves differently from a database under load. Write the guarantee into the port, and test it with the real adapter.

> [!QUESTION] Your app stores addresses from a form, without any further rules. Do you need ports and adapters?
>
> - [ ] Yes, always
> - [ ] Yes, at least three layers
> - [x] No, a simple route with a query is enough
>
> The effort protects rules. If there are none, only the detours remain.

**Next:** store events instead of states? [Event Sourcing and CQRS](/en/system-design/event-sourcing-and-cqrs/).

**Read more:** the [original article](https://alistair.cockburn.us/hexagonal-architecture) by Alistair Cockburn.
