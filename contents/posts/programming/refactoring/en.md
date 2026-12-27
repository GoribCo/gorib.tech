---
title: "Refactoring: Improve Old Code Safely"
description: "Change the structure and not the behaviour. Pin down what the code does today, go in small steps, and let 100,000 random cases find the difference that you overlooked."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [refactoring, testing, clean-code, javascript]
draft: true
---

You open a file, and find this:

```js title="price.mjs"
export function price(o) {
  let t = 0
  for (const i of o.items) {
    if (i.type === 'book') { t += i.p * i.n } else { if (i.n >= 10) { t += i.p * i.n * 0.9 } else { t += i.p * i.n } }
  }
  if (o.c === 'member') t = t - t * 0.05
  if (t < 50) t += 4
  return Math.round(t * 100) / 100
}
```

It works. For years. Now you are to add a second discount, and you do not dare.

**Refactoring** means: improving the structure of code **without changing what it does**. Not rewriting, not repairing, not adding. This post shows how to do it so that nobody notices anything. That is the goal.

You need [tests](/en/programming/testing-your-code/) and [Clean Code](/en/programming/clean-code/).

## Why at all?

Not because the code is ugly. Ugly code that nobody has to touch may stay ugly. There is one good reason: **you want to change something, and the structure is in the way.**

An old saying describes the order: first make the change easy, and then make the easy change. These are two steps, and best of all two commits.

## Step 1: Pin down the present

Before you move anything, you need to know what the code does **today**. Not what it should do. For this, you write **characterisation tests**: you call it, look at the result, and write exactly that into the test.

```js title="price.test.mjs"
import test from 'node:test'
import assert from 'node:assert/strict'
import { price } from './price.mjs'

const cases = [
  [{ items: [] }, 4],
  [{ items: [{ type: 'book', p: 12, n: 1 }] }, 16],
  [{ items: [{ type: 'pen', p: 12, n: 10 }] }, 108],
  [{ c: 'member', items: [{ type: 'book', p: 50, n: 1 }] }, 51.5],
]
for (const [order, expected] of cases) {
  test(JSON.stringify(order), () => assert.equal(price(order), expected))
}
```

The first is funny: an empty order costs 4 euros. The last one is unpleasant: a member pays 51.50 instead of 50, because their discount brings them below the limit for free delivery. Are these bugs? Perhaps. But **do not repair them now**. Write them down, and ask later. If you change structure and behaviour at the same time, nobody can say afterwards which of the two caused a problem.

## Step 2: Small steps

After each step, run the tests, and commit. If something turns red, you go back one step and lose two minutes.

The most important moves:

| Move | What for |
|---|---|
| **Rename** | `t` → `total`. The cheapest improvement of all |
| **Extract a function** | Give a piece of code a name |
| **Extract a constant** | `50` → `FREE_FROM` |
| **Return early** | Less nesting |
| **Bring duplicates together** | Two branches do the same thing |
| **Inline** | Remove a function that only disturbs |

Your editor can do many of them by itself, without mistakes. In VS Code, `F2` renames in the whole project. There is a [whole catalogue](https://refactoring.com/catalog/) of such moves.

For our example, the first result was:

```js
const reduced = customer === 'member' ? goods * 0.95 : goods
```

instead of `t = t - t * 0.05`. Mathematically, that is the same. All four tests are green.

## Step 3: Old against new

Four tests are few. As long as the old function still exists, there is something much stronger: **let both compete**, with random input.

```js title="compare.mjs"
import { price as before } from './price.mjs'
import { price as after } from './price2.mjs'

const pick = list => list[Math.floor(Math.random() * list.length)]
let different = 0
for (let i = 0; i < 100_000; i++) {
  const order = {
    c: pick(['member', 'guest', undefined]),
    items: Array.from({ length: pick([0, 1, 2, 5]) }, () =>
      ({ type: pick(['book', 'pen']), p: pick([0.5, 1.99, 12, 50]), n: pick([1, 9, 10, 11]) })),
  }
  if (before(order) !== after(order) && different++ < 3) console.log(JSON.stringify(order), before(order), after(order))
}
console.log('different:', different)
```

```text
{"c":"member","items":[{"type":"book","p":12,"n":11},{"type":"pen","p":0.5,"n":10}]} 129.68 129.67
…
different: 1393
```

1,393 of 100,000 orders have a **different price**, by one cent. `t - t * 0.05` and `t * 0.95` are not the same for a computer, because it [calculates with rounding](/en/programming/why-0-1-plus-0-2-is-not-0-3/). No careful look would have found that, and four tests did not either.

So back to the exact calculation of the old one:

```js title="price2.mjs"
const SHIPPING = 4
const FREE_FROM = 50

const lineTotal = ({ type, p: price, n: count }) => {
  const discount = type !== 'book' && count >= 10 ? 0.1 : 0
  return price * count * (1 - discount)
}

export function price({ items, c: customer }) {
  const goods = items.reduce((sum, item) => sum + lineTotal(item), 0)
  const reduced = customer === 'member' ? goods - goods * 0.05 : goods
  const shipping = reduced < FREE_FROM ? SHIPPING : 0
  return Math.round((reduced + shipping) * 100) / 100
}
```

```text
different: 0
```

Now it is a refactoring. Before, it was a silent change of prices. (That money should better be calculated in whole cents is true. But that is a **change**, with its own commit and a question to accounting.)

And the second discount? It now has an obvious place: `lineTotal`.

## If there are no tests and it cannot be tested

Old code often mixes everything: database, time, network. Then it goes like this:

1. Test **from the outside**, for example over HTTP with a real test database. This is slow, but it does not need any change to the code.
2. Look for a **seam**: a place where you can put something else in. Often it is enough to pass the time or the connection in as an argument.
3. Pull out the pure part, such as the calculation, and test it closely.

## Large changes in operation

Sometimes it is not a function, but a whole module. Do not work on a branch of your own for three months. It will never fit again. There is a method with which the app keeps running all the time:

```mermaid title="Branch by abstraction"
flowchart LR
  A["1. Put a function<br/>in front of the old"] --> B["2. Build the new<br/>behind it"]
  B --> C["3. Both calculate,<br/>the old one counts,<br/>differences go to the log"]
  C --> D["4. The new one<br/>counts, for a few,<br/>then for all"]
  D --> E["5. Delete<br/>the old"]
```

The third step is the same comparison as above, only with real requests. Do this only with functions that **read** or calculate. If both send an email, the customer gets two.

And do not forget the last step. A half-finished conversion is worse than none, because everybody now has to know both ways. The method is called [branch by abstraction](https://martinfowler.com/bliki/BranchByAbstraction.html).

## What about writing it all new?

It is tempting. But the old code contains hundreds of small decisions that nobody wrote down. The strange `if` in line 340 is there because a customer in 2021 had a problem. When you write it new, you will meet all of these problems again. Meanwhile, the old one also has to be maintained.

A new beginning can be right if the technology is no longer supported or the task has become a different one. Even then: piece by piece.

## How do you explain it to your boss?

Do not ask for "two weeks for refactoring". Say: "The second discount takes four days. One of them is for making the place ready, so that it does not break and the third discount only takes one day." Refactoring is part of the work, like cleaning up while cooking.

Leave alone what works and never changes. `git log` shows which files change often. Improving pays off there.

## Common mistakes

- **Structure and behaviour in one commit.** Nobody can check that.
- **Beginning without tests.**
- **Repairing bugs in passing.**
- **A step that takes three days.** If you cannot save it in the evening, it was too large.
- **Refactoring everything because one rule says so.** A pattern is not a goal.

## Summary

- Refactoring changes the structure and not the behaviour.
- First pin down what the code does today, including the strange things.
- Small steps: change, test, commit.
- Let the old and the new version compete with random input.
- Do it where you have to change something anyway.

## Check yourself

> [!QUESTION] While refactoring, you find a real bug. What do you do?
>
> - [ ] Repair it at once, you are there anyway
> - [ ] Ignore it for ever
> - [x] Write it down, and repair it in a commit of its own
>
> So everybody can see later which commit changed the behaviour. And perhaps somebody relies on it, so ask first.

> [!QUESTION] What does a characterisation test check?
>
> - [x] What the code does today
> - [ ] What the code should do
> - [ ] How fast the code is
>
> It is a photo of the present. If something changes during the work, it turns red, even if the old behaviour was strange.

> [!QUESTION] The four tests were green, but 1,393 prices were different. What do you learn from this?
>
> - [ ] Tests are useless
> - [x] A comparison of old and new with many inputs finds things nobody thought of
> - [ ] One should never change calculations
>
> The tests contained only cases that somebody had thought of. As long as the old version exists, it can judge any input you like.

> [!QUESTION] Which code should you improve first?
>
> - [ ] The ugliest one
> - [ ] The oldest one
> - [x] The one you have to change often
>
> There, better structure saves time with each change. Ugly code that never changes costs nobody anything.

**Next:** other programs use your code through an API. Describe it so that machines understand it too: [OpenAPI](/en/backend/openapi/).

**Read more:** the [catalogue of refactorings](https://refactoring.com/catalog/), from the [book](https://martinfowler.com/books/refactoring.html) by Martin Fowler.
