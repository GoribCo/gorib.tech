---
title: "Clean Code: Names, Small Functions and Comments"
description: "Take a function that works but nobody can read, and improve it in small steps without breaking it. With rules of thumb, and when to ignore them."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [clean-code, programming, refactoring, beginners]
draft: true
---

Here is a function that works. What does it do?

```js title="before.js"
function calc(d, t) {
  let r = 0
  for (let i = 0; i < d.length; i++) {
    if (d[i].s === 1) {
      if (d[i].p * d[i].q > 100) {
        r = r + d[i].p * d[i].q * 0.9
      } else {
        r = r + d[i].p * d[i].q
      }
    }
  }
  // add tax
  r = r + r * t
  return Math.round(r * 100) / 100
}
export { calc }
```

You can find out, but you have to work for it. What is `s`? Why 100? Why 0.9? In six months, you will ask the same questions, and **you** wrote it.

Code is written once and read many times: when you look for a bug, when you add something, when a colleague takes over. **Clean code** is code that the next person understands quickly. In this post, we repair this function step by step.

You need [Functions](/en/programming/functions/) and [Arrays and Objects](/en/programming/arrays-and-objects/).

## First, a safety net

Before you change code that works, make sure that you notice if it breaks. We write a [test](/en/programming/testing-your-code/) that describes what the function does **today**. Then we change the structure, but not the behaviour. This is called **refactoring**.

Work in small steps, and run the tests after each one. If something breaks, you know which step it was.

## Step 1: names that say it

The cheapest improvement, and the greatest. `d` is a list of order lines, `t` is a tax rate, and `r` is a sum:

| Before | After |
|---|---|
| `calc` | `orderTotal` |
| `d` | `lines` |
| `t` | `taxRate` |
| `p`, `q` | `price`, `quantity` |
| `s === 1` | `inStock` |

Some rules of thumb:

- **A value is a thing:** `customer`, `totalWeight`.
- **A function is an action or its result:** `sendInvoice`, `orderTotal`.
- **Yes or no is a question:** `isEmpty`, `hasAccount`, `inStock`.
- **A list is plural:** `lines`, and one of them is a `line`.
- **Say the unit** if it is not clear: `timeoutMs`, `weightKg`.

Short names are fine if they live only for one line, such as `a` and `b` in a comparison. The further away a name is used, the more it should say.

If you do not find a good name, that is a message. Perhaps the thing does too much.

## Step 2: numbers get a name

`100` and `0.9` are **magic numbers**: they work, but nobody knows why. As constants at the top, they explain themselves, and there is one place to change them:

```js
const BULK_LIMIT = 100
const BULK_DISCOUNT = 0.1
```

Now one can read the rule: a line with more than 100 gets a discount of 10 percent.

## Step 3: one function for one thing

The old function does four things: it leaves out what is not in stock, calculates each line, adds tax, and rounds. We give the parts their own names:

```js title="after.js"
const BULK_LIMIT = 100
const BULK_DISCOUNT = 0.1

function lineTotal({ price, quantity }) {
  const total = price * quantity
  return total > BULK_LIMIT ? total * (1 - BULK_DISCOUNT) : total
}

function roundToCents(amount) {
  return Math.round(amount * 100) / 100
}

export function orderTotal(lines, taxRate) {
  const net = lines
    .filter(line => line.inStock)
    .reduce((sum, line) => sum + lineTotal(line), 0)

  return roundToCents(net + net * taxRate)
}
```

Read `orderTotal` aloud: "Take the lines that are in stock, add up their totals, add the tax, and round to cents." It has become a sentence. If you want to know how the discount works, you look into `lineTotal`. If not, you do not have to.

And here is the test, which passes:

```js title="after.test.js"
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { orderTotal } from './after.js'

test('gives a discount on large lines and skips what is not in stock', () => {
  const lines = [
    { price: 60, quantity: 2, inStock: true },
    { price: 10, quantity: 1, inStock: true },
    { price: 99, quantity: 1, inStock: false },
  ]
  assert.equal(orderTotal(lines, 0.2), 141.6)
})
```

You can check it by hand: 120 minus 10 percent is 108, plus 10 is 118, and 20 percent more makes 141.60.

## Say goodbye early

Conditions inside conditions are hard to follow, because you have to keep them all in your head:

```js
function discountFor(customer) {
  if (customer) {
    if (customer.isActive) {
      if (customer.orders > 10) {
        return 0.1
      } else {
        return 0
      }
    } else {
      return 0
    }
  } else {
    return 0
  }
}
```

Deal with the special cases first, and leave:

```js
function discountFor(customer) {
  if (!customer?.isActive) return 0
  if (customer.orders <= 10) return 0
  return 0.1
}
```

The normal case stands at the end, and not in the middle of a staircase.

## Comments: why, not what

```js
// add 1 to count
count += 1
```

This comment says what everybody can see. It only costs time, and one day somebody changes the line and forgets the comment. Then it is a lie.

Good comments say what the code **cannot** say:

```js
// The bank rejects amounts with more than two decimals.
return roundToCents(amount)
```

```js
// Newest first: the app shows only the first three.
return messages.toSorted((a, b) => b.sentAt - a.sentAt)
```

| Write a comment for | Better without |
|---|---|
| The reason for a strange line | What a line does |
| A rule from outside: a law, another system | Old code that is "switched off". Git remembers it |
| A warning: "do not change the order" | A name that could be better |

Before you write a comment, try a better name. Often the comment is then no longer needed.

## Let tools do the boring part

How many spaces? Semicolons or not? It does not matter, as long as it is the same everywhere. Do not discuss it: a **formatter** such as [Prettier](https://prettier.io/) does it when you save. A **linter** such as [ESLint](https://eslint.org/) also finds likely mistakes, for example a variable that nobody uses.

## Not too much of it

Beginners often write too few functions. After reading about clean code, some write too many. Then you jump through ten functions with two lines each and lose the thread. Both make reading hard.

So these are not laws:

- **Repeating something twice is not a crime.** Take it out when you see that it is really the same rule. A wrong shared function is worse than two similar lines.
- **Do not prepare for what may come one day.** Options that nobody uses must be read by everybody.
- **Fit in.** If a project does something differently from you, follow the project.
- **Do not rewrite everything at once.** Leave each place a little better when you work there anyway.

The best test is another person. Show them the code and say nothing. Where they stop and ask, there is something to improve.

## Common mistakes

- **Changing structure and behaviour at the same time.** If the result is different, you do not know why.
- **Clever instead of clear.** One line that does five things saves no time for anybody.
- **Names that lie.** `getUser` should not delete anything.
- **Cleaning up without tests.**
- **Never finishing**, because it could be a bit nicer. It should be understandable, not perfect.

## Summary

- Code is read far more often than it is written.
- Good names are the cheapest and greatest improvement.
- Give numbers a name, and each function one task.
- Deal with special cases early.
- Comments say why. Tools take care of the form.
- Change in small steps, with tests.

## Check yourself

> [!QUESTION] Which comment is useful?
>
> - [ ] `// loop over users`
> - [ ] `// old version, maybe needed later`
> - [x] `// The supplier counts Sunday as day 0.`
>
> It explains something that cannot be seen in the code. The first repeats the code, and old versions are safe in Git.

> [!QUESTION] What does refactoring mean?
>
> - [x] Changing the structure of code without changing what it does
> - [ ] Adding new functions to a program
> - [ ] Making a program faster
>
> The behaviour stays the same, and so the old tests must still pass. That is also how you know that nothing broke.

> [!QUESTION] In a function you find `if (days > 14)`. What is the best improvement?
>
> - [ ] A comment: `// 14 days`
> - [x] A constant such as `RETURN_PERIOD_DAYS = 14`
> - [ ] Write `if (days > 7 * 2)`
>
> The name says what the number means, and there is one place to change it. The comment only repeats the number.

> [!QUESTION] Two places in your program have three similar lines. What do you do?
>
> - [ ] Always put them into one function at once
> - [ ] Always leave them as they are
> - [x] Ask whether they follow the same rule, and join them only then
>
> If both change for the same reason, one function protects you from forgetting one. If they are alike only by chance, a shared function will soon need special cases.

**Next:** when a file becomes long, split it: [Modules and npm](/en/programming/modules-and-npm/).

**Read more:** Google's guide on [reviewing code](https://google.github.io/eng-practices/), which shows what experienced developers look for.
