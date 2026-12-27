---
title: "Async Programming and the Event Loop"
description: "One thread serves thousands of visitors, because it never waits. What await really does, why one slow loop stops everybody, and how to do ten things at once but not ten thousand."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [async, javascript, nodejs, concurrency]
draft: true
---

What does this print?

```js title="loop.mjs"
console.log('1 start')
setTimeout(() => console.log('5 timer'), 0)
Promise.resolve().then(() => console.log('4 promise'))
console.log('2 middle')
console.log('3 end')
```

The numbers give it away: `start, middle, end, promise, timer`. The timer has 0 milliseconds, and still comes last. If you can explain why, you have understood asynchronous programming. After this post, you can.

You need [JavaScript Basics](/en/programming/javascript-basics/) and it helps to know [Processes and Threads](/en/operating-systems/processes-and-threads/).

## A cook with many pots

A cook puts on the rice. Does he stand in front of it for 15 minutes? No, he cuts vegetables. When the clock rings, he goes back to the rice. **One** cook, five pots, and all of them get done.

A JavaScript program is this one cook. It has one thread, and waiting is done by others: the operating system, the network, the database. A query takes 20 ms, of which your program calculates perhaps 0.1 ms. In the remaining time, it can serve 199 others.

## The event loop

```mermaid title="Always the same circle"
flowchart TD
  A["Run the current piece<br/>of code TO THE END"] --> B["All waiting<br/>promises"]
  B --> C["In the browser:<br/>draw the page"]
  C --> D["Next task:<br/>timer, click, network"]
  D --> A
```

Three rules explain everything:

1. **What is running runs to the end.** Nobody interrupts it. (Until an `await`, that is.)
2. **Then come the promises**, all that are ready.
3. **Then the next task** from the queue: a timer that has run out, a click, an answer from the network.

In the example: first the three normal lines. Then the promise (rule 2). Then the timer (rule 3). `setTimeout(…, 0)` therefore means "as soon as you are finished with everything else", and not "now".

## What `await` does

```js
async function show(id) {
  console.log('asking')
  const user = await loadUser(id)     // the function pauses here
  console.log('got', user.name)
}
```

`await` stops **this function**, and not the program. The cook puts the pot down and does something else. When the answer is there, he goes on at this place.

So `await` is a place at which **others get a turn**. That is what makes it fast, and it is also the reason for [race conditions](/en/programming/race-conditions/).

## One after the other, or at the same time?

Five requests of 100 ms each:

```js
// 505 ms: each waits for the one before
for (const id of ids) results.push(await load(id))

// 102 ms: start all, then wait for all
const results = await Promise.all(ids.map(load))
```

The rule: do they **need** each other's results? If not, do them at the same time.

```js
const [user, orders] = await Promise.all([loadUser(id), loadOrders(id)])
```

Watch out with errors: `Promise.all` fails with the first one. If you want to use what has worked, take `Promise.allSettled`. For "whichever is faster", there is `Promise.race`.

### But not 10,000 at once

`Promise.all` with 10,000 requests really sends 10,000. The [connection pool](/en/databases/connection-pools/) is empty, the other service says `429`, your memory fills up. So with a limit:

```js title="limit.mjs"
async function eachLimited(items, limit, work) {
  const results = []
  const queue = items.entries()
  const worker = async () => {
    for (const [index, item] of queue) results[index] = await work(item)
  }
  await Promise.all(Array.from({ length: limit }, worker))
  return results
}

const pages = await eachLimited(urls, 10, download)
```

Ten workers share **one** queue. Whoever is finished takes the next. 100 jobs of 50 ms with a limit of 10 took 511 ms, and never were more than 10 running at once.

## The deadly sin: blocking

Rule 1 has a dark side. If your code calculates for 300 ms, **nothing** else happens in that time. No visitor gets an answer, no click works, no timer rings. In a test, a timer that should run every 10 ms rang **0 times** during a loop of 300 ms.

What blocks?

- Large loops, sorting a million entries, `JSON.parse` with 50 MB
- Everything with `Sync` in its name: `readFileSync`, `execSync`. At the start all right, in a server not
- Some regular expressions with unlucky input

What helps?

- **Less work.** Usually a better [algorithm](/en/programming/hash-tables/) or a database query is the right answer.
- **Divide it into pieces**, with a pause in between: `await new Promise(resolve => setTimeout(resolve))`. In newer browsers, there is `scheduler.yield()`.
- **A worker** in a thread of its own, or a [background job](/en/backend/background-jobs-and-queues/).

> [!IMPORTANT]
> `async` does not make code run in the background. An `async` function that calculates for 300 ms blocks for 300 ms. Only **waiting** is free.

## Traps

**`forEach` does not wait.**

```js
items.forEach(async item => { await save(item) })
console.log('done')       // comes BEFORE the items are saved
```

Take `for … of` with `await`, or `Promise.all(items.map(save))`.

**Forgotten `await`.** You get a promise instead of a value, and [errors disappear](/en/programming/error-handling/). `if (isAllowed(user))` is then always true, because a promise is something. That is even a security hole! A linter finds such places.

**Forgetting that time passes.** Before the `await`, the person was signed in. After it, perhaps no longer.

**Not cancelling.** The visitor has left long ago, and you are still calculating. An `AbortController` or `AbortSignal.timeout(1000)` ends a `fetch`.

## And in other languages?

| Language | Way |
|---|---|
| JavaScript | One thread with an event loop |
| Python | `asyncio`, very similar. If one normal, blocking function is in it, everything stands still |
| Go | Goroutines: you write as if you waited, and the language distributes it over the cores |
| Java | Virtual threads (since version 21): similar to Go |
| C#, Rust, Swift, Kotlin | `async`/`await` with several threads |

The idea is the same everywhere: waiting must not cost a whole worker. With several threads, there is a real "at the same time" in addition, with [problems of its own](/en/programming/race-conditions/).

For work that is mainly **waiting** (network, database), async is ideal. For work that is mainly **calculating** (pictures, encryption), you need more cores, and so threads or processes.

## Common mistakes

- **`await` in a loop**, although the steps are independent.
- **Everything at once**, without a limit.
- **Calculating in the event loop** what takes longer than a few milliseconds.
- **`new Promise` around something that is already a promise.**
- **Mixing `then` and `await`** until nobody understands the order.

## Summary

- One thread, which never waits, serves many. The event loop gives it the next task.
- Running code runs to the end. Then promises, then timers and events.
- `await` pauses a function and lets others have a turn.
- Independent things at the same time, but with a limit.
- Whoever calculates for a long time blocks everybody.

## Check yourself

> [!QUESTION] What appears first: `setTimeout(() => console.log('A'), 0)` or `console.log('B')` in the line after it?
>
> - [ ] A, because it waits 0 milliseconds
> - [x] B, because the running code is finished first
> - [ ] It is random
>
> The timer only puts its function into the queue. It gets its turn when the current code is through.

> [!QUESTION] An `async` function in your server sorts five million entries. What happens to the other visitors?
>
> - [x] They wait until it is finished
> - [ ] Nothing, `async` runs in the background
> - [ ] They get older data
>
> Sorting is calculating, and not waiting. It occupies the only thread. Such work belongs in a worker or another process.

> [!QUESTION] You load user, basket and recommendations, 200 ms each, independent of each other. How long does it take at best?
>
> - [ ] 600 ms
> - [ ] 0 ms
> - [x] About 200 ms, with `Promise.all`
>
> All three run at the same time, and you wait for the slowest. With three `await`s in a row, it would be 600 ms.

> [!QUESTION] Why is "done" printed too early with `items.forEach(async item => …)`?
>
> - [ ] `forEach` goes backwards
> - [x] `forEach` starts all of them and does not wait for the promises
> - [ ] `console.log` is faster
>
> `forEach` throws away what the function returns. With `for … of` and `await`, or with `Promise.all`, you really wait.

**Next:** what goes wrong when others get a turn in between: [Race Conditions](/en/programming/race-conditions/).

**Read more:** Node.js on [its event loop](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) in detail.
