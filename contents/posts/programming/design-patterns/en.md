---
title: "Design Patterns Worth Knowing"
description: "Seven solutions that you meet in almost every codebase, in a few lines each, and the signs that you do not need one."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [programming, design-patterns, architecture, javascript]
draft: true
---

"We could put an adapter in front of it." Your colleague nods. In six words, you have agreed on a solution that would otherwise have taken ten minutes and a drawing.

That is what **design patterns** are good for: names for solutions that people have found again and again. The best-known book about them is from 1994 and has 23. You do not need all of them. Many exist because the languages of that time could not pass a function. Today, some are one line long.

Here are the seven that you will really meet. You need [Objects, Composition and Inheritance](/en/programming/objects-composition-inheritance/).

## 1. Strategy: exchange the way

**Problem:** the same task, several ways, and a chain of `if`s that grows.

```js title="shipping.mjs"
const shipping = {
  standard: order => order.weight * 100 + 300,
  express: order => order.weight * 200 + 900,
  pickup: () => 0,
}

const cost = shipping[order.shipping](order)
```

A new way is a new line, and no existing one is touched. In older books, you will find an interface and three classes for this. Here, it is an object with functions.

(If the name comes from outside, check it beforehand: `Object.hasOwn(shipping, name)`.)

## 2. Adapter: make it fit

**Problem:** a foreign library speaks differently from your program, and its names are spreading through your code.

```js title="payment-adapter.mjs"
export const createPayments = foreignClient => ({
  async charge({ amount, currency, orderId }) {
    const answer = await foreignClient.transactions.create({
      amt: amount, ccy: currency.toLowerCase(), ref: `order-${orderId}`,
    })
    return { id: answer.txn_id, paid: answer.state === 'OK' }
  },
})
```

The rest of the program knows only `charge` and `{ id, paid }`. If you change the provider, you change **one** file. This pattern is probably the most useful of all. Put one around everything that is foreign and important.

## 3. Facade: one simple door

**Problem:** for one thing, everybody has to do five steps in the right order.

```js
export async function publishPost(post) {
  const html = await render(post)
  await store.save(post.slug, html)
  await search.update(post)
  await cache.clear(post.slug)
}
```

Outside, there is only `publishPost`. Unlike the adapter, it does not translate anything, but **simplifies**.

## 4. Decorator: put something around it

**Problem:** repetition, measuring or caching should be added to many functions, without changing them.

```js title="around.mjs"
const withRetry = (fn, times = 3) => async (...args) => {
  for (let attempt = 1; ; attempt++) {
    try { return await fn(...args) }
    catch (error) { if (attempt === times) throw error }
  }
}
const withTime = (name, fn) => async (...args) => {
  const start = performance.now()
  try { return await fn(...args) }
  finally { console.log(name, Math.round(performance.now() - start), 'ms') }
}

const load = withTime('load', withRetry(loadProduct))
```

The result is again a function with the same parameters. So you can put them into each other like Russian dolls. You know it already: the middleware in Express is the same idea.

## 5. Observer: tell whoever is interested

**Problem:** when something happens, several should react, but the one who reports it should not know them.

```js
const events = new EventTarget()
events.addEventListener('paid', event => writeInvoice(event.detail))
events.addEventListener('paid', event => updateStatistics(event.detail))

events.dispatchEvent(new CustomEvent('paid', { detail: 7 }))
```

Every button in the browser works like this. Between services, it is called [event-driven architecture](/en/system-design/event-driven-architecture/). The price: from the code of the sender, you can no longer see what happens. And whoever forgets to unsubscribe creates a [memory leak](/en/programming/memory-stack-heap-gc/).

## 6. Factory: a place that creates

**Problem:** creating something needs decisions or many settings, and this is repeated.

```js
export function createStorage(settings) {
  if (settings.kind === 'memory') return memoryStorage()
  if (settings.kind === 'disk') return diskStorage(settings.path)
  throw new Error(`Unknown storage: ${settings.kind}`)
}
```

The caller gets something with `save` and `load`, and does not have to know what is inside. We used a factory in [Dependency Injection](/en/programming/dependency-injection/) too.

## 7. State machine: only allowed ways

**Problem:** an order has a status, and somewhere a cancelled one is being sent.

```js title="order-status.mjs"
const next = {
  open: ['paid', 'cancelled'],
  paid: ['sent', 'cancelled'],
  sent: ['delivered'],
  delivered: [],
  cancelled: [],
}

export function change(order, status) {
  if (!next[order.status].includes(status)) {
    throw new Error(`Order ${order.id} cannot go from ${order.status} to ${status}`)
  }
  return { ...order, status }
}
```

Five lines of table replace dozens of scattered checks. And you can draw it, and show it to people who do not program:

```mermaid title="The table as a picture"
stateDiagram-v2
  [*] --> open
  open --> paid
  open --> cancelled
  paid --> sent
  paid --> cancelled
  sent --> delivered
```

If you see several yes/no fields (`isPaid`, `isSent`, `isCancelled`), there is almost always a hidden state machine.

## How do you tell them apart?

Adapter, facade and decorator look similar: all of them put something in front. The **intention** differs:

| Pattern | Outside | Purpose |
|---|---|---|
| Adapter | Different from inside | Make it fit |
| Facade | Simpler than inside | Hide work |
| Decorator | The same as inside | Add something |

## One that you should avoid

The **singleton**: a class of which there may be only one, reachable from everywhere. It sounds practical, and is a global variable in good clothes. Everybody can use and change it, tests influence each other, and nobody sees who depends on it. Create **one** at the start of the program, and pass it in. It then exists only once, too.

## When do you need one?

Not at the beginning. A pattern is an answer. If there is no question, it is only more code.

- Write it **simply** first.
- If something hurts (the third `if`, the second provider, the same five lines again), ask: is there a name for this?
- Then [refactor](/en/programming/refactoring/) in that direction.

A sign of too much: you have to open seven files to understand what happens with one click. Or the names say only the pattern: `AbstractStrategyFactoryProvider`. Good names come from the subject: `shipping`, `payments`, `orderStatus`.

> [!NOTE]
> Patterns are not only in this book from 1994. [Outbox](/en/backend/outbox-pattern/), [circuit breaker](/en/system-design/circuit-breaker/) and cache-aside are patterns too, only on a larger scale.

## Common mistakes

- **Looking for a place for a pattern that you have just learned.**
- **Strategies with only one way.** Wait for the second.
- **An adapter that passes the foreign names through.** Then it protects nothing.
- **Seven decorators inside each other**, whose order nobody understands.
- **Discussing which pattern it "really" is.** What counts is whether the code becomes clearer.

## Summary

- Patterns are names for proven solutions. They make talking easier.
- Strategy exchanges ways, adapter makes foreign things fit, facade simplifies, decorator adds.
- Observer tells others, factory creates, and a state machine allows only valid steps.
- In languages with functions as values, many are very short.
- First the problem, and then the pattern.

## Check yourself

> [!QUESTION] The names of a foreign payment library are in 30 of your files. Which pattern would have helped?
>
> - [ ] Observer
> - [x] Adapter
> - [ ] Singleton
>
> One file translates between the library and your program. When changing the provider, only this one is affected.

> [!QUESTION] You want to add measuring of the time to ten functions without changing them. What suits?
>
> - [x] Decorator
> - [ ] Facade
> - [ ] Factory
>
> It puts something around a function, and the result can be used just like the original.

> [!QUESTION] An order has the fields `isPaid`, `isSent`, `isCancelled` and `isDelivered`. What is the problem?
>
> - [ ] Too few fields
> - [ ] The names are too short
> - [x] 16 combinations are possible, and most of them make no sense
>
> Cancelled and delivered at the same time? One field `status` with a table of allowed steps permits only what really exists.

> [!QUESTION] You have only one way of shipping. Do you build in the strategy pattern?
>
> - [ ] Yes, there may be more some day
> - [x] No, a simple function is enough, and changing it later is easy
> - [ ] Yes, because it is more professional
>
> Building for a guess costs today, and the guess is often wrong. With the second way, you will know what really differs.

**Next:** from structure in code to structure in data: [Trees and Graphs](/en/programming/trees-and-graphs/).

**Read more:** an illustrated [catalogue of patterns](https://refactoring.guru/design-patterns) with examples in many languages.
