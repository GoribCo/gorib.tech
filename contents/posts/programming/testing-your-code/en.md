---
title: "Testing Your Code: Change It Without Fear"
description: "Write your first automated tests with the runner built into Node.js. Split a restaurant bill, let a test find a lost cent, and learn what is worth testing."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [testing, javascript, programming, beginners]
draft: true
---

You change one line, reload the page, click around a little, and it works. A week later, somebody tells you that another part has been broken since that day. You never clicked there.

You test your code already, by hand. But nobody clicks through everything after each change. An **automated test** is a small program that does it for you: it runs your code, compares the result with what you expect, and tells you when they differ. A hundred such checks take a second or two.

In this post you write tests for a function that splits a restaurant bill. It sounds trivial. A test will show that it is not.

## Set up

You need Node.js, as in [Modules and npm](/en/programming/modules-and-npm/). It has a test runner built in, so there is nothing to install:

```bash
mkdir split-bill
cd split-bill
npm init -y
npm pkg set type=module
npm pkg set scripts.test="node --test"
```

## The first test

Thirty euros, three friends. We want a list with what each one pays:

```js title="split.js"
export function splitBill(total, people) {
  return total / people
}
```

```js title="split.test.js"
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitBill } from './split.js'

test('splits a bill evenly', () => {
  assert.deepEqual(splitBill(30, 3), [10, 10, 10])
})
```

`test` takes a name and a function. `assert.deepEqual` compares two values, also the contents of lists and objects. If they are different, the test fails. Node.js finds the file by itself, because its name ends in `.test.js`.

```text
$ npm test

✖ splits a bill evenly (0.958792ms)
ℹ tests 1
ℹ pass 0
ℹ fail 1

  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected

  + 10
  - [
  -   10,
  -   10,
  -   10
  - ]
```

(Shortened.) It fails, and it says why: the line with `+` is what our function really gave, the number 10. The lines with `-` are what we expected, a list. We forgot the list.

It is good to see a test fail once. A test that has never failed may be testing nothing.

## A test finds a lost cent

Here is a better version. It rounds to two digits and makes a list:

```js title="split.js"
export function splitBill(total, people) {
  const share = Math.round((total / people) * 100) / 100
  return Array(people).fill(share)
}
```

The test passes. Are we done? Think of a less friendly number: 10 euros for three people. Each pays 3.33, which makes 9.99. A cent is missing, and the restaurant wants it. So somebody has to pay 3.34. We write down what we **want**, as a second test:

```js title="split.test.js (add this)"
test('gives the leftover cent to somebody', () => {
  assert.deepEqual(splitBill(10, 3), [3.34, 3.33, 3.33])
})
```

```text
✔ splits a bill evenly (0.63225ms)
✖ gives the leftover cent to somebody (0.55825ms)

  + actual - expected

    [
  -   3.34,
      3.33,
      3.33,
  +   3.33
    ]
```

Now repair the function. The trick is to count in whole cents, hand out equal shares, and give the cents that are left to the first people:

```js title="split.js"
export function splitBill(total, people) {
  if (!Number.isInteger(people) || people < 1) {
    throw new RangeError('people must be a whole number of at least 1')
  }

  const cents = Math.round(total * 100)
  const share = Math.floor(cents / people)
  const leftover = cents % people

  return Array.from({ length: people }, (_, i) => (share + (i < leftover ? 1 : 0)) / 100)
}
```

`%` is the rest of a division: 1000 cents for 3 people leaves 1. `Array.from` makes a list with one entry per person, and `i` is the position of the entry, starting at 0.

Both tests pass. And look at what the first one does now: it makes sure that the simple case **still** works after we rewrote everything. That is the real value of tests. They let you change code without fear.

## Test the edges

Bugs like to live at the edges: nothing, one, very many, or something that makes no sense. Two more tests:

```js title="split.test.js (add this)"
test('loses no money', () => {
  const shares = splitBill(100, 7)
  const cents = shares.reduce((sum, share) => sum + Math.round(share * 100), 0)
  assert.equal(cents, 10000)
})

test('refuses zero people', () => {
  assert.throws(() => splitBill(10, 0), RangeError)
})
```

The first does not check each share. It checks a **rule** that must always be true: together, the shares make the whole bill. (`reduce` goes through a list and collects one result, here a sum.) The second checks that a senseless question gives a clear error. In JavaScript, `10 / 0` is not an error but `Infinity`, and that would appear in your page somewhere.

```text
✔ splits a bill evenly (0.635125ms)
✔ gives the leftover cent to somebody (0.072541ms)
✔ loses no money (0.079417ms)
✔ refuses zero people (0.182083ms)
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

While you work, `node --test --watch` runs the tests again each time you save.

## Three sizes of tests

| Kind | What it checks | Speed | Example |
|---|---|---|---|
| **Unit test** | One function by itself | Very fast | `splitBill(10, 3)` |
| **Integration test** | Several parts together | Fast | The form, the calculation and the list on the page |
| **End-to-end test** | The whole app in a real browser | Slow | Open the page, type 10 and 3, click, read the result |

Have many of the small ones, because they are quick and say exactly what is broken. Have a few large ones for the paths that must never fail, such as signing in or paying.

In projects you will often meet these tools: [Vitest](https://vitest.dev/) for unit tests in projects built with Vite, [Testing Library](https://testing-library.com/) for parts of a page, and [Playwright](https://playwright.dev/) for tests in a real browser. `test`, a name, and a comparison look nearly the same in all of them.

## What is worth testing?

You do not have to test everything. Begin here:

1. **Code with decisions and calculations.** Prices, dates, permissions.
2. **Every bug that you repair.** First write a test that shows the bug, then repair it. It cannot come back unnoticed.
3. **What would hurt most** if it broke.

You can leave out code that only passes something on, and code that belongs to others. You do not need to test that `Math.round` rounds.

Code is easier to test when the calculation is separate from the page. `splitBill` knows nothing about buttons and fields, so a test can call it directly. If something is hard to test, that is often a sign that one function does too many things.

## Common mistakes

- **Testing how, not what.** A test that checks the inner steps breaks with every change, even a good one. Test what goes in and what comes out.
- **Writing the expected value with the same code.** `assert.equal(f(2), f(2))` is always true. Work out the expected value yourself.
- **Tests that need each other.** Each must work alone and in any order.
- **Ignoring a red test.** When people get used to one failing test, they no longer see the next one. Repair it, or delete it.
- **Believing that green means "no bugs".** Tests check only the cases that somebody thought of.

## Summary

- An automated test runs your code and compares the result with what you expect.
- Node.js can do it without any package: `node --test`.
- See a test fail once, so that you know that it checks something.
- Test normal cases, edges, and rules that must always be true.
- Tests let you change old code and know at once whether it still works.

## Check yourself

> [!QUESTION] A customer reports a bug in a calculation. What is a good first step?
>
> - [ ] Change the code until the customer is happy
> - [x] Write a test that fails because of the bug
> - [ ] Delete the old tests, because they did not find it
>
> The test proves that you understood the bug. When it passes, the bug is gone, and the test makes sure that it does not return.

> [!QUESTION] Which case is most likely to find a bug in `splitBill`?
>
> - [x] 10 euros for 3 people
> - [ ] 30 euros for 3 people
> - [ ] 40 euros for 4 people
>
> The last two divide evenly, so many wrong versions pass them. 10 divided by 3 leaves a rest, and the question of what happens with it.

> [!QUESTION] All your tests are green. What does that tell you?
>
> - [ ] The program has no bugs
> - [ ] You do not need to open the page any more
> - [x] The cases that you tested work as expected
>
> Tests can only check what somebody thought of. They are a strong safety net, and not a proof.

> [!QUESTION] Why have many unit tests and only a few end-to-end tests?
>
> - [ ] End-to-end tests are not allowed in small projects
> - [x] Unit tests are quick and show exactly what is broken
> - [ ] Unit tests check the page as a visitor sees it
>
> An end-to-end test checks the most, but it is slow, and when it fails, the reason can be anywhere. A few of them for the important paths are enough.

**Next:** tests find mistakes when the code runs. Another tool finds many of them while you type: [TypeScript Basics](/en/programming/typescript-basics/).

**Read more:** the Node.js documentation of the [test runner](https://nodejs.org/api/test.html) and of [assert](https://nodejs.org/api/assert.html), and the [guiding principles](https://testing-library.com/docs/guiding-principles/) of Testing Library.
