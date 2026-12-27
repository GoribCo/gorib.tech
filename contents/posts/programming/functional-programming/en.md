---
title: "Functional Programming Ideas You Can Use Today"
description: "Functions without surprises, data that nobody changes behind your back, and small steps in a row. Three ideas that prevent whole kinds of bugs, without a new language."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [programming, functional, javascript, clean-code]
draft: true
---

You ask a function for the cheapest price. You get it. Later, all the prices on the page are in a different order. What happened?

```js
const cheapest = prices => prices.sort((a, b) => a - b)[0]

const prices = [30, 4, 100]
cheapest(prices)
console.log(prices)          // [ 4, 30, 100 ]
```

`sort` sorts the **original** array. The function has answered the question and secretly rearranged your furniture.

Functional programming takes such surprises seriously. You do not need Haskell for it, nor the word "monad". Three ideas are enough, and they work in almost every language.

## Idea 1: pure functions

A function is **pure** if

1. with the same input, it always gives the same result, and
2. it changes nothing outside of itself.

| Not pure | Why |
|---|---|
| `prices.sort()` | Changes the input |
| `isOpen()` with `new Date()` inside | A different result at a different time |
| `saveOrder(order)` | Writes to the database |
| `total += price` | Changes something outside |

Pure functions are a gift: you can test them with one line, call them twice without harm, remember their results and run them at the same time. And when reading, you only have to look at **one** place.

A program without any effect would be useless, though. Somebody has to write into the database. So the aim is not "everything pure", but **separate**:

```mermaid title="A calm core, and a thin shell"
flowchart LR
  A["Read:<br/>database, clock"] --> B["Decide:<br/>pure functions"]
  B --> C["Write:<br/>database, email"]
```

```js
// Not so good: calculating and doing in one
async function closeMonth(customerId) {
  const orders = await db.loadOrders(customerId)
  let total = 0
  for (const order of orders) if (order.paid) total += order.total
  if (total > 10_000) await mail.send(customerId, 'You get a voucher')
}

// Better: the decision is pure
const voucherDue = orders =>
  orders.filter(order => order.paid).reduce((sum, order) => sum + order.total, 0) > 10_000

async function closeMonth(customerId) {
  const orders = await db.loadOrders(customerId)
  if (voucherDue(orders)) await mail.send(customerId, 'You get a voucher')
}
```

For `voucherDue`, you can write ten tests in five minutes. No database, no email.

## Idea 2: do not change, make new

If nobody changes data, nobody can be surprised by a change. Instead of changing, you make a new version:

```js
const cheaper = { ...product, price: 900 }        // product stays the same
const longer = [...list, item]
const sorted = prices.toSorted((a, b) => a - b)   // instead of sort()
const replaced = list.with(2, 'new')              // instead of list[2] = 'new'
```

`toSorted`, `toReversed`, `toSpliced` and `with` are in all current browsers and in Node.js. Libraries such as [React](/en/frontend/react-state-and-data/) even expect this style, because they recognise by a **new** object that something has changed.

Two traps, both tried out:

**The copy is shallow.**

```js
const order = { id: 1, address: { city: 'Dhaka' } }
const copy = { ...order, id: 2 }
copy.address.city = 'Lima'
console.log(order.address.city)     // Lima!
```

Both share the inner object. Copy the inner one too (`address: { ...order.address, city: 'Lima' }`), or use `structuredClone(order)`. `Object.freeze` too protects only the uppermost level.

**Copying costs.** Building a list with 20,000 entries:

| Way | Time |
|---|---|
| `reduce((list, x) => [...list, x], [])` | 491 ms |
| A loop with `push` | 0.8 ms |

The first one copies the whole list in each step. So: **inside** a function, you may change your own new list with a clear conscience. Nobody outside can see it. What counts is that you leave **foreign** data alone.

## Idea 3: many small steps

Instead of a loop that does four things, a row of steps that each do one:

```js
const total = orders
  .filter(order => order.paid)
  .map(order => order.total)
  .reduce((sum, amount) => sum + amount, 0)

const byCountry = Object.groupBy(orders, order => order.country)
```

You read it like a sentence. `filter` says "choose", `map` says "turn into", and `reduce` says "put together". In a loop, you first have to find out which of them it is.

For large or endless rows, there are **iterators**, which fetch only as much as is needed:

```js
function* numbers() { for (let n = 1; ; n++) yield n }

numbers().filter(n => n % 7 === 0).map(n => n * n).take(3).toArray()
// [ 49, 196, 441 ]
```

The row is endless, and yet the program stops after 21 numbers. With an array, all of them would have to be calculated first.

Do not overdo it, however. If a `reduce` needs a comment, a loop is better.

## Functions that make functions

A function can be a value: you pass it on or return it. That sounds theoretical, and is very practical:

```js
const withRetry = (fn, times = 3) => async (...args) => {
  for (let attempt = 1; ; attempt++) {
    try { return await fn(...args) }
    catch (error) { if (attempt === times) throw error }
  }
}

const loadSafely = withRetry(loadProduct)
await loadSafely(7)
```

`withRetry` knows nothing about products. It works for every function. Many [patterns](/en/programming/design-patterns/) from thick books are, in such a language, simply a function.

## Impossible states

One more idea from this world, and perhaps the most valuable. Look at this:

```ts
type Request = { loading: boolean; data?: Product; error?: string }
```

What does `loading: true` together with `data` **and** `error` mean? Nobody knows, but the type allows it. Better, so that only what makes sense can be written down:

```ts
type Request =
  | { state: 'loading' }
  | { state: 'ready'; data: Product }
  | { state: 'failed'; message: string }
```

Now `data` exists only if the state is `ready`, and TypeScript checks that you have thought of all three. A whole kind of bug cannot be written any more.

## How much of it?

You do not have to join a party. Most good code today is a mixture: [objects](/en/programming/objects-composition-inheritance/) where a state has rules, and pure functions for calculating. If you take only one thing with you: **pull the decisions out of the code that reads and writes.** That makes the largest difference of all.

## Common mistakes

- **`sort`, `reverse` and `splice` on data that belong to somebody else.**
- **`map` without using the result.** For doing something, there is `for … of`.
- **Thinking `const` protects the contents.** It only prevents the name from getting another value.
- **Making a copy with `{ ...x }` and changing deep inside.**
- **Chains with eight steps** and names like `x`, `y`, `acc`. Give intermediate results a name.

## Summary

- Pure functions: the same result every time, and no effects. Easy to test and to understand.
- Separate deciding from reading and writing.
- Do not change foreign data, but make a new version. Inside a function, you may be practical.
- `filter`, `map` and `reduce` say what a loop only does.
- Design data so that nonsense cannot be written down.

## Check yourself

> [!QUESTION] Which of these functions is pure?
>
> - [ ] `() => Math.random()`
> - [ ] `list => list.reverse()`
> - [x] `(price, tax) => price + price * tax`
>
> It depends only on its inputs and changes nothing. The first gives something different each time, and the second changes the list that was passed.

> [!QUESTION] After `const copy = { ...user }`, you change `copy.settings.theme`. What happens to `user`?
>
> - [x] `user.settings.theme` changes too
> - [ ] Nothing, it is a copy
> - [ ] An error, because of `const`
>
> The spread copies only the uppermost level. Both point to the same `settings` object.

> [!QUESTION] What is the best way to test the rule "a voucher from 10,000 on"?
>
> - [ ] With a test database full of orders
> - [x] As a pure function that gets a list of orders
> - [ ] By hand at the end of the month
>
> The decision needs no database. If it stands on its own, you can test many cases, including the edges, in milliseconds.

> [!QUESTION] Inside a function, you build a new list with `push` and return it. Is this function still pure?
>
> - [ ] No, `push` changes something
> - [ ] Only with `const`
> - [x] Yes, nobody outside can notice the change
>
> The list was created in the function. Seen from outside, there is an input and a result, and nothing else has changed.

**Next:** what if something goes wrong? [Error Handling: Fail Clearly](/en/programming/error-handling/).

**Read more:** MDN about [iterators and their methods](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator).
