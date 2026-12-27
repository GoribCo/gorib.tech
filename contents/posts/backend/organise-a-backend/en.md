---
title: "Organise a Backend: Layers, Modules and Dependencies"
description: "One file with 900 lines, and every change breaks something. Separate HTTP, rules and database, and test the important part in milliseconds."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [backend, architecture, nodejs, testing]
draft: true
---

Your first API had one file. It was clear. Now there are 900 lines: SQL in the middle of a route, a rule about cancelling in three places, and nobody dares to change anything.

The question is not "How many folders do I need?". It is: **if I change one thing, how much else do I have to touch?** This post shows a simple order that keeps this small.

You need [an API with a database](/en/backend/connect-api-to-postgresql/) and [tests](/en/programming/testing-your-code/).

## Three jobs in one function

```js
app.post('/orders/:id/cancel', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id])
  if (rows[0]?.user_id !== req.userId) return res.status(404).json({ title: 'Not found' })
  if (rows[0].status === 'sent') return res.status(409).json({ title: 'Too late' })
  await pool.query('UPDATE orders SET status = $2 WHERE id = $1', [rows[0].id, 'cancelled'])
  await mail.send(req.userId, 'Your order was cancelled')
  res.json({ status: 'cancelled' })
})
```

It works. But it does three jobs at once: it speaks **HTTP**, it knows the **rule** ("sent orders cannot be cancelled"), and it speaks **SQL**.

Now the support team wants to cancel orders too, from a script without HTTP. You copy the rule. A year later, it is changed in one of the two places.

## Three layers

```mermaid title="Who knows whom?"
flowchart TD
  H["HTTP<br/>routes.mjs"] --> R["Rules<br/>orders.mjs"]
  S["Script for<br/>the support team"] --> R
  D["Database<br/>store.mjs"] -.->|fits into| R
  M["Mail"] -.->|fits into| R
```

**The rules** in the middle know neither Express nor SQL:

```js title="orders.mjs"
// Business rules. No Express, no SQL.
export class NotPossible extends Error {}

export function makeOrders({ store, notify, now = () => new Date() }) {
  return {
    async cancel(orderId, userId) {
      const order = await store.find(orderId)
      if (order?.userId !== userId) return undefined
      if (order.status === 'sent') throw new NotPossible('The parcel is already on its way')
      const cancelled = { ...order, status: 'cancelled', cancelledAt: now() }
      await store.save(cancelled)
      await notify(userId, `Order ${orderId} was cancelled`)
      return cancelled
    },
  }
}
```

**HTTP** translates between the network and the rules:

```js title="routes.mjs"
// HTTP. Knows nothing about SQL.
import express from 'express'
import { NotPossible } from './orders.mjs'

export function orderRoutes(orders) {
  const routes = express.Router()
  routes.post('/orders/:id/cancel', async (req, res) => {
    try {
      const order = await orders.cancel(Number(req.params.id), req.userId)
      if (!order) return res.status(404).json({ title: 'Not found' })
      res.json({ id: order.id, status: order.status })
    } catch (error) {
      if (!(error instanceof NotPossible)) throw error
      res.status(409).json({ title: error.message })
    }
  })
  return routes
}
```

**The database** only finds and saves:

```js title="store.mjs"
// SQL. Knows nothing about HTTP.
export const orderStore = pool => ({
  async find(id) {
    const { rows } = await pool.query(
      'SELECT id, user_id AS "userId", status FROM orders WHERE id = $1', [id])
    return rows[0]
  },
  async save(order) {
    await pool.query('UPDATE orders SET status = $2, cancelled_at = $3 WHERE id = $1',
      [order.id, order.status, order.cancelledAt])
  },
})
```

And in one place, everything is put together:

```js title="main.mjs"
const orders = makeOrders({ store: orderStore(pool), notify: sendMail })
app.use(orderRoutes(orders))
```

## The direction matters

Look at the arrows. `orders.mjs` does **not** import the database. It says: "I need something with `find` and `save`", and gets it from outside. This is called **dependency injection**, a large word for a function argument.

The rule behind it: **the important does not depend on the exchangeable.** You will change the framework, the mail provider or the form of a table sooner than the question of when an order can be cancelled.

This idea has many names: ports and adapters, [hexagonal architecture](https://alistair.cockburn.us/hexagonal-architecture/), clean architecture. They differ in details, and agree in this one direction.

## What do you gain?

**Fast tests.** The rules need no server and no database:

```js title="orders.test.mjs"
import test from 'node:test'
import assert from 'node:assert/strict'
import { makeOrders, NotPossible } from './orders.mjs'

function setup(order) {
  const saved = [], messages = []
  const orders = makeOrders({
    store: { find: async () => order, save: async o => saved.push(o) },
    notify: async (user, text) => messages.push(text),
    now: () => new Date('2027-01-02'),
  })
  return { orders, saved, messages }
}

test('an open order can be cancelled', async () => {
  const { orders, saved, messages } = setup({ id: 7, userId: 'amina', status: 'open' })
  await orders.cancel(7, 'amina')
  assert.equal(saved[0].status, 'cancelled')
  assert.deepEqual(messages, ['Order 7 was cancelled'])
})

test('a sent order stays as it is', async () => {
  const { orders, saved } = setup({ id: 7, userId: 'amina', status: 'sent' })
  await assert.rejects(orders.cancel(7, 'amina'), NotPossible)
  assert.equal(saved.length, 0)
})

test('nobody can cancel the order of somebody else', async () => {
  const { orders, saved } = setup({ id: 7, userId: 'tom', status: 'open' })
  assert.equal(await orders.cancel(7, 'amina'), undefined)
  assert.equal(saved.length, 0)
})
```

```text
✔ an open order can be cancelled
✔ a sent order stays as it is
✔ nobody can cancel the order of somebody else
```

Even the time is passed in (`now`). So a test about "after 30 days" does not have to wait for 30 days.

You still need a few tests with a real database. In them, you check whether the SQL is right, and not every rule again.

**A second entrance.** A script, a [background job](/en/backend/background-jobs-and-queues/) or a GraphQL interface can all use the same rules.

**A place to look.** "Why can this order not be cancelled?" is answered by one file with 20 lines.

## Folders: by subject, and not by kind

Many projects look like this:

```text
controllers/   orders.js  users.js  invoices.js
services/      orders.js  users.js  invoices.js
repositories/  orders.js  users.js  invoices.js
```

A change to orders touches three folders. Better is a folder for each **subject**:

```text
orders/     index.mjs  orders.mjs  routes.mjs  store.mjs  orders.test.mjs
invoices/   index.mjs  …
users/      index.mjs  …
main.mjs
```

What changes together lies together. This is called a **module**. `index.mjs` is its front door: others may only import from there.

> [!IMPORTANT]
> A module reads only its **own** tables. If invoices need something about an order, they ask the orders module. Otherwise you cannot change a column any more without searching the whole project.

An app that is built like this and runs as **one** program is called a **modular monolith**. For most teams, it is the best form: clear borders, but no network between the parts. If one part really has to become a service of its own later, the border is already there.

## Watch out for circles

Orders import invoices, and invoices import orders. Now you cannot understand or test either of them alone. There are three ways out:

1. The function belongs into the other module.
2. Both need something third. Give that a module of its own.
3. One announces "order cancelled", and the other one listens. The [outbox](/en/backend/outbox-pattern/) shows how that works safely.

Tools such as `dependency-cruiser` or rules in ESLint can check the borders with each change. A border that nobody checks disappears within months.

## How much of it do you need?

| Project | Order |
|---|---|
| A small tool, 200 lines | One file. Really |
| Mostly reading and saving, hardly any rules | Routes and SQL, and no layer in between |
| Real rules, several people | Three layers, modules by subject |

A layer that only passes everything on is dead weight. If `orders.get(id)` only calls `store.get(id)`, the route may use the store directly. Add the middle when there is a rule for it.

And do not write interfaces "in case we change the database". You will probably not do that. The reason for the separation is that you can **test and understand** the rules.

## How do you get there from 900 lines?

Not in a large rewrite. Take the route that you have to change anyway:

1. Write a test over HTTP that shows how it behaves today.
2. Pull the SQL out into functions.
3. Pull the rule out.
4. Go on with your real task.

After three months, the files that change often are in order. The others can stay as they are. [Refactoring](/en/programming/refactoring/) has more about it.

## Common mistakes

- **`req` and `res` in the rules.** Then they cannot be used without HTTP.
- **A folder `utils`** in which everything lands.
- **Ten layers for three routes.**
- **Another module's tables** in your own SQL.
- **Rules in the database access:** `findCancellableOrders` hides a decision in a `WHERE`.

## Summary

- Separate HTTP, rules and database. The rules know neither of the other two.
- What they need is given to them from outside.
- Sort folders by subject, with one front door for each.
- Each module uses only its own tables.
- Take as little order as necessary, and build it where you are working anyway.

## Check yourself

> [!QUESTION] The rules import `express`. What is the problem?
>
> - [ ] The program becomes slower
> - [x] They can no longer be used or tested without HTTP
> - [ ] Express does not allow it
>
> A script or a background job would have to invent a request. The translation from and to HTTP belongs in the route.

> [!QUESTION] The invoices module needs the total of an order. What does it do?
>
> - [ ] It reads it from the orders table itself
> - [ ] It gets a copy of the orders code
> - [x] It asks the orders module through its front door
>
> So the orders module can change its tables without breaking anybody. With direct access, a renamed column would hit both.

> [!QUESTION] Why does `makeOrders` get the function `now` from outside?
>
> - [x] So that tests can choose the time
> - [ ] Because `Date` is slow
> - [ ] Because servers have different clocks
>
> With a fixed time, the test gives the same result every day. The same applies to everything that comes from outside, such as chance or the network.

> [!QUESTION] A small tool has 150 lines and one user. How do you organise it?
>
> - [ ] With three layers, as it might grow
> - [x] In one file, until it hurts
> - [ ] As several services
>
> Order has a price too: more files and more jumping back and forth. It is worth it when there are real rules and more people.

**Next:** the rules now have a place. How do you write them so that something invalid cannot even come into being? [Domain Modelling](/en/backend/domain-modelling/).

**Read more:** the original text on [hexagonal architecture](https://alistair.cockburn.us/hexagonal-architecture/).
