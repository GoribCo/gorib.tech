---
title: "Error Handling: Fail Clearly"
description: "Expected or a bug? Catch, pass on or stop? How to write errors that lead to the cause, and never again swallow one that you needed."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [programming, errors, reliability, javascript]
draft: true
---

```js
try {
  await saveOrder(order)
} catch (error) {
  console.log('Something went wrong')
}
showMessage('Thank you for your order!')
```

This code has cost companies a lot of money. The order was not saved. The customer sees a thank-you. In the log stands "Something went wrong", 4,000 times, without a hint of what.

Errors are not the problem. **Unclear** errors are. This post is about deciding, at each place, what to do with them.

You need [Errors and Debugging](/en/programming/errors-and-debugging/).

## Two very different kinds

| | Expected | Bug |
|---|---|---|
| Example | Card refused, file missing, network gone | `undefined.name`, wrong argument |
| Whose fault? | The world | Ours |
| Can the program go on? | Yes, there is a plan | We do not know what else is wrong |
| Reaction | Handle it | Stop this piece of work, report, repair |

The most frequent mistake is treating both the same. `catch` with "no connection, try again later" also catches your typing mistake, and then you search for the network problem for hours.

## Four possible reactions

Each time you write `catch`, you are choosing one of these:

1. **Solve it.** A default value, a second attempt, another way.
2. **Translate it.** Turn a technical error into one that the caller understands.
3. **Tell a person**, in their words.
4. **Do not catch it at all.** Let it go up to somebody who knows what to do.

Number 4 is the right one most often. If you cannot do anything about it at this place, do not write `catch`.

```mermaid title="Who catches?"
flowchart TD
  A["Error in the<br/>depth"] --> B{"Can I solve it<br/>here?"}
  B -->|Yes| C["Solve it,<br/>go on"]
  B -->|No| D{"Will the caller<br/>understand it?"}
  D -->|Yes| E["Do not catch"]
  D -->|No| F["Translate, with<br/>the cause"]
  E --> G["At the edge: write to the log once,<br/>clear answer to the person"]
  F --> G
```

## Translate, and keep the cause

```js title="shipping.mjs"
export class NotFound extends Error { name = 'NotFound' }
export class ServiceDown extends Error { name = 'ServiceDown' }

export async function shippingCost(country, ask) {
  let answer
  try {
    answer = await ask(country)
  } catch (error) {
    throw new ServiceDown(`No shipping cost for ${country}`, { cause: error })
  }
  if (!answer) throw new NotFound(`We do not ship to ${country}`)
  return answer.cost
}
```

`TypeError: fetch failed` says nothing to somebody who is working on the checkout. `ServiceDown: No shipping cost for BD` does. And with [`cause`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause), the original is still there:

```text
ServiceDown: No shipping cost for BD
  because: fetch failed
```

Without `cause`, the most valuable piece of information is lost at this line.

The caller can now distinguish:

```js
try {
  return await shippingCost(country, ask)
} catch (error) {
  if (error instanceof ServiceDown) return STANDARD_COST     // we have a plan
  throw error                                                // everything else: not mine
}
```

> [!IMPORTANT]
> The last line is the most important one. Catch **only** what you mean, and throw the rest again.

## A good error message

It answers three questions: **what** was tried, **with what**, and **why** did it not work?

| Not so good | Good |
|---|---|
| `Invalid input` | `count must be 1 or more, got -3` |
| `Error` | `Order 7 cannot be cancelled: it was sent on 2027-03-01` |
| `Config error` | `DATABASE_URL is missing. See .env.example` |

The last one even says what to do. Your colleague at 2 in the morning will be thankful. But no passwords, tokens or private data in it, because messages land in [logs](/en/backend/logging/).

## Fail early

An error is cheapest where it arises. A program that starts without `DATABASE_URL` and only notices it with the first customer fails too late.

- **At the start**: check all the settings, and stop if one is missing.
- **At the border**: [check inputs](/en/backend/validating-input/) as soon as they come in. After that, the inside can rely on them.
- **In the function**: say goodbye at the beginning if something cannot be right.

`null` travelling through ten functions until it bursts in the eleventh is the opposite of it.

## Errors as a normal result

Not every "no" is an exception. "Is this voucher valid?" may well be answered with no. Then return it:

```js
function checkVoucher(voucher, today) {
  if (!voucher) return { ok: false, reason: 'unknown' }
  if (voucher.until < today) return { ok: false, reason: 'expired' }
  return { ok: true, percent: voucher.percent }
}
```

The caller **sees** that there are two possibilities, and with TypeScript must deal with both. An exception, however, is not visible in the signature of a function.

Languages have decided differently. Go returns errors as a [second value](https://go.dev/blog/error-handling-and-go), Rust has `Result`, and Java, Python and JavaScript throw. A practical rule: **expected by the caller → return it. Unexpected → throw.** And within a project, do it the same way everywhere.

## Clean up, whatever happens

```js
const db = await pool.connect()
try {
  await work(db)
} finally {
  db.release()            // also after an error and after a return
}
```

`finally` always runs. Newer JavaScript has `using` for this, which closes by itself at the end of the block, if the object supports it:

```js
{
  using file = openFile('data.csv')
  // …
}                         // closed here, even after an error
```

In Python it is `with`, in Go `defer`. Look for the form of your language, and use it everywhere where something is opened.

## Special traps with async

**Forgotten `await`.** The `try` is long finished when the error comes:

```js
try {
  saveOrder(order)        // await is missing
} catch { /* never runs */ }
```

There is a rule for this in linters (`no-floating-promises` in typescript-eslint). Switch it on.

**Several at the same time.** `Promise.all` stops waiting with the first error. The others go on running, though. If you want all the results, also the failed ones, take `Promise.allSettled`.

**What nobody has caught.** Node.js ends the program with an unhandled rejection. That is right! A program in an unknown state should not go on taking orders. Write it into the log, and let the [container](/en/cloud-devops/docker-basics/) start anew.

## At the edge: one place for the rest

At the outermost place, a net is needed: in a web server the error handler, in a program for the command line around `main`. There, and **only there**, you write it into the log, with everything, and give the person a clear answer without internals:

```js
app.use((error, req, res, next) => {
  if (error instanceof NotFound) return res.status(404).json({ title: error.message })
  logger.error({ err: error, requestId: req.id })
  res.status(500).json({ title: 'Something went wrong', requestId: req.id })
})
```

If each level writes it into the log and throws it on, the same error stands there five times, and you think there were five.

## What does the person see?

- **What happened**, in their words. "Your card was refused."
- **What is with their data.** "Your order is saved."
- **What they can do.** "Try another card."

"Error 0x80004005" helps nobody. And never show success before you are sure.

## Common mistakes

- **An empty `catch`.** If you really want to ignore an error, write **why** as a comment.
- **Catching everything, everywhere.**
- **Throwing a new error without `cause`.**
- **Repeating what cannot get better.** A bug is still one at the third attempt.
- **Testing only the good case.** Write a test for each error that you promise.

## Summary

- Distinguish between expected and a bug.
- Solve, translate, tell, or let it pass. Mostly: let it pass.
- Good messages name what, with what and why. The cause is kept.
- Check early, clean up with `finally`, and write into the log only once, at the edge.
- Return expected results, and throw the unexpected.

## Check yourself

> [!QUESTION] In a function deep inside, the database is not reachable. You can do nothing about it there. What do you write?
>
> - [x] No `catch` at all, or one that translates it with `cause` and throws it on
> - [ ] `catch { return null }`
> - [ ] `catch (error) { console.log(error) }`, and go on
>
> With both of the others, the caller believes that everything is fine. `null` could then mean "no customer found", and the program makes a wrong decision.

> [!QUESTION] A customer enters an expired voucher. Which way suits?
>
> - [ ] End the program
> - [x] Return a result with the reason "expired"
> - [ ] An exception that is written into the log as an error
>
> This is an everyday case, and not a fault. The caller should see that there are two possibilities, and handle both.

> [!QUESTION] What is missing in `throw new Error('Could not load')` inside a `catch (error)`?
>
> - [ ] An exclamation mark
> - [ ] A number for the error
> - [x] The original error as `cause`, and what should have been loaded
>
> Without the cause, it is no longer possible to see whether the network, the permissions or a typing mistake was to blame.

> [!QUESTION] The same error stands in the log four times, each time with a different line. What is the likely reason?
>
> - [ ] It happened four times
> - [x] Each level writes it into the log and throws it on
> - [ ] The log is broken
>
> Write it down only at the outermost place. Then one error is one entry, and the numbers in your monitoring are right.

**Next:** how do you test code that sends emails and asks for the time? [Dependency Injection Without a Framework](/en/programming/dependency-injection/).

**Read more:** how [Go thinks about errors](https://go.dev/blog/error-handling-and-go), interesting even if you do not use Go.
