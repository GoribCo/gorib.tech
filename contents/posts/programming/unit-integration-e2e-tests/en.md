---
title: "Unit, Integration and End-to-End Tests: What to Test Where"
description: "Many quick tests for the rules, some for the connections, few for the whole. How to choose, how to avoid tests that annoy, and what to do with one that fails now and then."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [testing, quality, programming, ci]
draft: true
---

400 tests, all green. You release. Nobody can sign in any more, because the server and the page call a field by different names. Each half was tested. The connection was not.

In another project, they click through the whole app for everything, 40 minutes long. Every third run fails, "just like that". By now, everybody simply clicks on "Run again".

Both have tests. Both do not have what tests are for: **confidence**. The question is not "how many?", but "which kind where?".

You need [Testing Your Code](/en/programming/testing-your-code/).

## Three sizes

| | Unit | Integration | End-to-end (E2E) |
|---|---|---|---|
| Tests | One rule, one function | Several parts together, often with a real database | The whole app, like a person in a browser |
| Takes | Under a millisecond | 10 ms to seconds | Seconds to a minute |
| If it fails | You know the line | You know the area | Something is broken somewhere |
| Finds | Mistakes in thinking | Wrong connections, SQL, JSON | Whether one can really buy something |

An example, with a rule: shipping is free from 50.00.

```js title="shop.mjs"
import { createServer } from 'node:http'

export const shippingFor = total => (total >= 5000 ? 0 : 490)

export const createApp = orders => createServer(async (req, res) => {
  let body = ''
  for await (const part of req) body += part
  const { total } = JSON.parse(body)
  if (!Number.isInteger(total) || total < 0) return res.writeHead(422).end()
  const order = await orders.save({ total, shipping: shippingFor(total) })
  res.writeHead(201, { 'Content-Type': 'application/json' }).end(JSON.stringify(order))
})
```

```js title="shop.test.mjs"
import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp, shippingFor } from './shop.mjs'

// Unit: the rule and its edges
for (const [total, expected] of [[0, 490], [4999, 490], [5000, 0]]) {
  test(`shipping for ${total} is ${expected}`, () => assert.equal(shippingFor(total), expected))
}

// Integration: HTTP, JSON, rule and storage together
test('an order is saved with its shipping costs', async t => {
  const saved = []
  const server = createApp({ save: async order => { saved.push(order); return { id: 1, ...order } } })
  await new Promise(resolve => server.listen(0, resolve))
  t.after(() => server.close())

  const response = await fetch(`http://localhost:${server.address().port}`, {
    method: 'POST', body: JSON.stringify({ total: 4999 }),
  })
  assert.equal(response.status, 201)
  assert.deepEqual(await response.json(), { id: 1, total: 4999, shipping: 490 })
  assert.equal(saved.length, 1)
})
```

Look at how the work is divided. The **edges** of the rule (4999, 5000) are tested with the small test, because that costs nothing. The larger test does **not** repeat all the edges. It checks only **once** that the parts fit together: HTTP, JSON, rule, storage.

And above them, one test in the browser: put something into the basket, pay with a test card, see the thank-you page. For this, there are Playwright and Cypress.

## The pyramid

```mermaid title="Many below, few above"
flowchart TD
  E["Few E2E:<br/>the 5 to 10 most important ways"]
  I["Some integration:<br/>each connection once"]
  U["Many unit:<br/>each rule with its edges"]
  E --- I --- U
```

The [test pyramid](https://martinfowler.com/articles/practical-test-pyramid.html) is a rule of thumb and not a law. If your app has hardly any rules, but mainly brings data from A to B, then the **middle** is the most important. A calculator for taxes is nearly all unit tests.

So better than fixed percentages is this question: **what is the smallest test that would have found this bug?** Write that one.

## What do I test where?

| Question | Test |
|---|---|
| Is the discount right for 0, 1 and 1,000? | Unit |
| Is the SQL query right? | Integration with a **real** database |
| Does the API refuse somebody who is not signed in? | Integration |
| Does the page understand the answer of the server? | Integration or a contract (see below) |
| Can one order? | E2E |
| Does the button look right? | Component test or comparison of pictures |
| Is it usable with the keyboard? | E2E plus a [person](/en/frontend/accessibility-basics/) |

For the database, use the same one as in operation, and not another "because it is faster". Containers make that easy. See [Testing an API](/en/backend/testing-an-api/).

**Between two teams**, a contract helps: the [OpenAPI](/en/backend/openapi/) description says what the fields are called, and both sides test against it. This would have found the mistake from the beginning, without starting both.

## Good tests

**Test what somebody notices, and not how it is built.**

```js
// Not so good: breaks with every tidying up
assert.equal(cart._items.size, 2)
assert.ok(calculateTax.calledOnce)

// Good: this is what counts
assert.equal(cart.total, 1390)
```

If you [refactor](/en/programming/refactoring/) and the behaviour stays the same, the tests must stay green. Otherwise, they are not a safety net, but a weight.

**One reason for failing.** The name says what is broken: "shipping for 5000 is 0", and not "test 7".

**In three parts:** prepare, do, check. With an empty line in between.

**Independent.** Each makes its own data, and leaves nothing behind. The order must not matter.

**First red.** A test that has never failed proves nothing. Break the code briefly, and look at whether it notices.

## What to replace?

Everything in which you have no influence, and that is not the subject of the test: the clock, chance, other companies' services. The simplest is to [pass it in](/en/programming/dependency-injection/).

But not too much. If in a test everything is replaced except one line, you are testing your replacements. A rule: replace at the **border** of your system, and let the inside be real.

## Tests that fail now and then

A **flaky** test is worse than none, because it teaches everybody to ignore red. The usual causes:

| Cause | Remedy |
|---|---|
| `sleep(500)` and hoping | Wait for something **visible** ("until the button is there") |
| Data shared between tests | Each creates its own |
| Today's date, time zone | Pass in a fixed time |
| Order of a list without sorting | Sort, or compare without order |
| A real foreign service | Replace it |
| A real [race](/en/programming/race-conditions/) in your code | **That is a bug.** Find it! |

Deal with it at once: repair it the same day, or take it out and make a task of it. Never just "run again". And remember the last line: sometimes the test is right.

## How many are enough?

**Coverage** shows which lines ran in tests. 30 % is a warning sign. But 100 % does not mean "everything is right", since a line can run without anybody checking the result. Use it to find **gaps**, and not as a goal.

A sharper method is **mutation testing**: a tool changes your code (`>=` becomes `>`), and looks at whether a test notices. If not, one is missing. Try it on your most important file (for JavaScript: Stryker).

Think in risk: what would be really bad? Money, permissions, lost data. Test these very well. A button for the sort order may have less.

## When do they run?

- **While writing:** the unit tests for this file, at every save. Under a second.
- **Before the merge:** all unit and integration tests, [automatically](/en/cloud-devops/ci-basics/). At best under 10 minutes, otherwise nobody waits.
- **After the release to the test system:** the E2E tests.
- **In operation:** one of them, every few minutes, with a test account. That is then [monitoring](/en/cloud-devops/monitoring-basics/).

And with every bug: **first a test that shows it**, and then the repair. So it never comes back, and your collection grows exactly where it is needed.

## Common mistakes

- **Testing every edge case through the browser.**
- **A second database only for tests**, with different SQL.
- **Checking private details.**
- **Living with flaky tests.**
- **Tests written by an [assistant](/en/programming/ai-coding-agents/)** that only confirm what the code does, including its bugs.

## Summary

- Small tests for rules, middle ones for connections, a few large ones for the most important ways.
- Take the smallest test that would find the bug.
- Test behaviour, and not the structure.
- Repair flaky tests at once. Sometimes they show a real race.
- Every bug gets a test first.

## Check yourself

> [!QUESTION] Shipping is free from 50.00. Where do you test 49.99, 50.00 and 50.01?
>
> - [x] In unit tests
> - [ ] In the browser, with three orders
> - [ ] Not at all, one sees that in the code
>
> The rule is a small function, and three cases cost less than a millisecond. In the browser, it would be a minute, with the same result.

> [!QUESTION] A test fails in about one of ten runs. What do you do?
>
> - [ ] Run it again automatically up to three times
> - [ ] Delete it silently
> - [x] Find out why, because there may be a real mistake behind it
>
> Repeating hides the cause. Often it is a waiting time in the test, but sometimes a race that your customers will meet too.

> [!QUESTION] After tidying up without changing the behaviour, 30 tests are red. What does this say?
>
> - [ ] Tidying up was a mistake
> - [x] The tests check how it is built, and not what it does
> - [ ] There are too few tests
>
> Tests should make changes possible. If they depend on inner details, they prevent them.

> [!QUESTION] The coverage is 95 %. What do you know now?
>
> - [ ] 95 % of the code is right
> - [ ] Only 5 % bugs are left
> - [x] 95 % of the lines ran during the tests, but not whether the results were checked
>
> A test without a single check also raises the number. It shows gaps well, and quality badly.

**Next:** somebody reads your code before it is merged: [Code Review](/en/career/code-review/). And then: what if a machine wrote it? [Working with AI Coding Agents](/en/programming/ai-coding-agents/).

**Read more:** the detailed article on the [practical test pyramid](https://martinfowler.com/articles/practical-test-pyramid.html), and Playwright on [good browser tests](https://playwright.dev/docs/best-practices).
