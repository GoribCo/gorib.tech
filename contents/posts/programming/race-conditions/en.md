---
title: "Race Conditions and How to Avoid Them"
description: "Two withdrawals, both allowed, and the money is there only once. Why this happens even with a single thread, why tests rarely find it, and five ways out."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [concurrency, async, threads, reliability]
draft: true
---

An account with 100. Two withdrawals of 80, at the same time:

```js title="account.mjs"
let balance = 100

async function withdraw(amount) {
  const before = balance           // 1. look
  await askTheBank()               // 2. meanwhile, others get a turn
  if (before < amount) return false
  balance = before - amount        // 3. write
  return true
}

await Promise.all([withdraw(80), withdraw(80)])   // [ true, true ]
console.log(balance)                               // 20
```

Both were allowed. 160 were paid out from an account with 100, and the balance says 20. No error, no warning.

This is a **race condition**: the result depends on who is faster. Such bugs are feared, because they come **sometimes**. On your computer never, in operation on Friday evening.

You need [Async Programming and the Event Loop](/en/programming/async-and-event-loop/).

## The pattern: look, then act

Nearly all of them have the same form:

```mermaid title="Between looking and acting, the world changes"
sequenceDiagram
  participant A as First
  participant K as Balance
  participant B as Second
  A->>K: How much? 100
  B->>K: How much? 100
  A->>K: Write 20
  B->>K: Write 20
```

1. Look at a state.
2. Decide something.
3. Act.

If somebody else can act between 1 and 3, your decision is based on something that is no longer true. Once you know this pattern, you see it everywhere:

- "Is the name still free?" → create the account
- "Does the file exist?" → write it
- "Is it in the cache?" → [calculate and save](/en/system-design/cache-problems/)
- "Has the email been sent?" → send it

## "But JavaScript has only one thread!"

Right, and that is why **between two `await`s**, nothing can happen. This is safe:

```js
if (balance >= amount) balance -= amount      // no await in between
```

But every `await` is an open door. So when reading code, look for: a value read **before** an `await` and used **after** it.

### In the browser too

You type "co" and then "coffee". The answer for "co" takes longer and arrives **last**. The page shows the results for "co", although "coffee" is in the field. In a test with 50 and 10 ms, exactly this happened. The remedy: cancel the old request with an `AbortController`, or throw away an answer that no longer fits the input.

## With real threads, it gets worse

With several threads, not even one line is safe. `counter++` consists of three steps: read, add, write. Four threads that each count to one million in the same memory:

```js title="counter.mjs"
import { Worker, isMainThread, workerData } from 'node:worker_threads'

if (isMainThread) {
  for (const safe of [false, true]) {
    const memory = new SharedArrayBuffer(4)
    await Promise.all(Array.from({ length: 4 }, () => new Promise(done =>
      new Worker(new URL(import.meta.url), { workerData: { memory, safe } }).on('exit', done))))
    console.log(safe ? 'Atomics.add:' : 'counter++:  ', new Int32Array(memory)[0])
  }
} else {
  const counter = new Int32Array(workerData.memory)
  for (let i = 0; i < 1_000_000; i++) {
    if (workerData.safe) Atomics.add(counter, 0, 1)
    else counter[0]++
  }
}
```

```text
counter++:   1200075
Atomics.add: 4000000
```

Of four million, 2.8 million were lost. And at the second attempt, it was a different number. `Atomics.add` does the three steps as **one** that cannot be divided. This is called **atomic**.

In Java, C#, Go, Rust or C++, that is everyday life. Python was long protected in part by a global lock, but since version 3.14, there is an [official build without it](https://docs.python.org/3/howto/free-threading-python.html), and hidden mistakes come to light.

## Five ways out

In this order:

### 1. Share nothing

What only one can change cannot get into a race. Every worker calculates its **own** part, and at the end, somebody puts it together. Or data are never changed, but [made anew](/en/programming/functional-programming/).

### 2. Do it in one step

Let the place where the data are do the looking and acting together:

```sql
UPDATE account SET balance = balance - 80
WHERE id = 1 AND balance >= 80;            -- 1 row: worked, 0 rows: not enough
```

```js
await writeFile('lock.txt', id, { flag: 'wx' })   // creates it only if it does not exist
```

If several copies of your program are running, this is nearly always the right way, because a lock in memory does not help across computers. More in [Transactions and Isolation](/en/databases/transactions-and-isolation/).

### 3. Let the second one fail

Allow it, but notice it: `UNIQUE` on the user name, or a version number. "Somebody has changed this in the meantime. Please look again."

### 4. One after the other: a queue or a lock

A small lock for one program:

```js title="lock.mjs"
export function createLock() {
  let last = Promise.resolve()
  return work => {
    const result = last.then(work)
    last = result.catch(() => {})
    return result
  }
}

const lock = createLock()
await Promise.all([lock(() => withdraw(80)), lock(() => withdraw(80))])
// [ true, false ], balance 20
```

Each waits for the one before. Now the second withdrawal is refused. Hold a lock **briefly**, and only around what belongs together. For several tabs in the browser, there are [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API).

### 5. Make doubles harmless

If something can happen twice, make sure that the second time does no harm: [idempotency](/en/backend/idempotency/).

## New problems from locks

- **Deadlock:** A holds lock 1 and waits for 2. B holds 2 and waits for 1. Both wait for ever. The remedy: always take locks in the **same order**. See [Locks and Deadlocks](/en/databases/locks-and-deadlocks/).
- **Forgotten:** an error comes, and the lock is never released. So always with `finally`, or as above with a function that does it for you.
- **Slow:** if everybody waits for one lock, you have paid for 8 cores and are using one.

## How do you find one?

A normal test runs a thousand times without an error. So help luck along:

- **Slow it down on purpose.** Put a pause between looking and acting. If the test then fails, the gap is real.
- **Many at the same time.** Start 50 with `Promise.all`, and check at the end what must **always** be true: "The balance is never below 0", "There is exactly one order".
- **Tools.** Go has `go test -race`, and for C++ and Rust there is ThreadSanitizer. They notice access at the same time, even if nothing went wrong.

And look at bug reports in this light: "Happens now and then", "only with a double click", "we cannot reproduce it" are typical signs. Whoever then writes "could not reproduce, closed" has usually closed a race.

> [!WARNING]
> A pause is not a repair. If `setTimeout(…, 100)` makes a bug disappear, it is only rarer now. On a slow day, it comes back.

## Common mistakes

- **Reading, `await`, writing** with the old value.
- **A lock in memory, although the program runs three times.**
- **Protecting only the writing**, and not the reading before it.
- **`if (!exists) create()`** instead of creating and handling the error.
- **Relying on an order** that nobody has promised.

## Summary

- A race arises when something changes between looking and acting.
- In JavaScript, the danger is at each `await`. With threads, everywhere.
- Best: share nothing, or do it in one step where the data are.
- Otherwise, notice the collision, put it into a row, or make doubles harmless.
- Test with pauses on purpose and with many at the same time.

## Check yourself

> [!QUESTION] In which of these can a race arise in JavaScript, with a single process?
>
> - [ ] `if (seats > 0) seats--`
> - [x] `const s = seats; await save(); seats = s - 1`
> - [ ] `seats = seats - 1`
>
> During the `await`, others get a turn and can change `seats`. The other two run through without an interruption.

> [!QUESTION] Two people register the same user name at the same time. What is the most reliable?
>
> - [ ] Ask beforehand whether it is free
> - [ ] Wait for 100 ms beforehand
> - [x] A `UNIQUE` rule in the database, and handle the error
>
> Only the database sees both. It lets one through, and the second gets a clear answer.

> [!QUESTION] Your app runs on three servers. A lock is held in a variable. What does it protect?
>
> - [x] Only against simultaneous access within the same server
> - [ ] All three
> - [ ] Nothing at all
>
> Each server has a memory of its own. For all three, you need a common place, such as the database.

> [!QUESTION] A bug disappears when you insert `await sleep(50)`. What does this tell you?
>
> - [ ] The bug is fixed
> - [x] It is probably a race, and only its probability has changed
> - [ ] The computer was too fast
>
> The time influences the result, and that is the definition of a race. Look for the "look, then act", and close the gap.

**Next:** right first, and then fast: [Profiling: Measure Before You Optimise](/en/programming/profiling/).

**Read more:** the same accidents in a database, with experiments: [Transactions and Isolation Levels](/en/databases/transactions-and-isolation/).
