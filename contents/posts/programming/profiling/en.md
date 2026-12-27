---
title: "Profiling: Measure Before You Optimise"
description: "Your feeling about what is slow is usually wrong. Let the program tell you, repair the largest part, measure again. From 1.3 seconds to 26 milliseconds in two changes."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [performance, profiling, nodejs, debugging]
draft: true
---

A report takes 1.3 seconds. "That is the loop," says one. "JavaScript is slow," says another. "We should rewrite it in Rust," says the third. All three are guessing.

People are surprisingly bad at guessing where a program spends its time. The good news: you do not have to. The program can tell you. The tool for this is called a **profiler**, and you already have one.

You need [Big O](/en/programming/big-o/) and [Hash Tables](/en/programming/hash-tables/).

## The patient

```js title="report.mjs"
const products = Array.from({ length: 20_000 }, (_, id) => ({ id, name: `Product ${id}`, price: id % 500 }))
const orders = Array.from({ length: 20_000 }, (_, i) => ({ productId: (i * 7919) % 20_000, date: '2027-03-01' }))

const formatDate = text => new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(text))
const findProduct = id => products.find(product => product.id === id)

function report() {
  return orders.map(order => {
    const product = findProduct(order.productId)
    return `${formatDate(order.date)}: ${product.name}, ${product.price}`
  })
}

console.time('report')
console.log(report().length)
console.timeEnd('report')
```

```text
20000
report: 1.318s
```

Look at it for a moment. What do you think is slow? Make a note of your guess.

## Step 1: measure, before you touch anything

You need a number **before**, otherwise you do not know whether something became better. `console.time` is enough. Three things to watch out for:

- **Real amounts.** With 10 orders, everything is fast.
- **Several runs.** The first is often slower.
- **A goal.** "Under 200 ms", so that you know when to stop.

## Step 2: let the program tell you

```bash
node --cpu-prof report.mjs
```

This writes a file `CPU.….cpuprofile`. The profiler has looked about every millisecond at which function was running just then. You open the file in the DevTools of Chrome (Performance → Load profile) or on [speedscope.app](https://www.speedscope.app/), which works entirely in your browser.

You see a **flame graph**: the width shows how much time was spent, and what lies on top of each other are functions that call each other. Look for the **widest** bars, and not the highest towers.

Without a picture, as a list:

```text
   806 ms  (no name) line 8
   283 ms  formatDate line 4
   162 ms  (no name) line 5
    24 ms  findProduct line 5
```

Line 8 is the function in `orders.map`. It calls `findProduct`, whose body (line 5) appears separately. V8, the engine, has built the small function **into** the larger one to save time ("inlining"), so its time is counted there. So do not take single lines too literally. Together, it is clear: about 990 ms for the **searching** and 283 ms for the **date**.

Was your guess the date? Many do not think of it.

## Step 3: repair the largest part

`products.find` goes through up to 20,000 products, for each of 20,000 orders. A [table](/en/programming/hash-tables/) helps:

```js
const byId = new Map(products.map(product => [product.id, product]))
const findProduct = id => byId.get(id)
```

```text
report: 586.645ms
```

Better, but not yet at the goal. (Note: this run also contains the warming up, so the numbers do not add up exactly.)

## Step 4: measure again

Now the date is the largest part. For each line, a new `Intl.DateTimeFormat` is created, and creating one is expensive. Once is enough:

```js
const english = new Intl.DateTimeFormat('en', { dateStyle: 'long' })
const formatDate = text => english.format(new Date(text))
```

```text
report: 26.464ms
```

From 1,318 to 26 ms, **fifty times** as fast, with four changed lines. And without Rust. Now **stop**. The goal has been reached.

```mermaid title="The circle"
flowchart LR
  A["Measure"] --> B["Find the<br/>largest part"]
  B --> C["Change<br/>ONE thing"]
  C --> D{"Goal<br/>reached?"}
  D -->|No| A
  D -->|Yes| E["Stop"]
```

## Why the largest part?

If a part makes up 5 % of the time and you make it infinitely fast, the whole becomes 5 % faster. If another makes up 75 %, and you halve it, you gain 37 %. This is called **Amdahl's law**, and it saves you weeks of work in the wrong place.

## Calculating or waiting?

The CPU profile shows only what **calculates**. If your request takes 800 ms and the profile is almost empty, the program is **waiting**: for the database, the network, a lock. Then other tools help:

| Slow because of | Look with |
|---|---|
| Calculating | CPU profile |
| Database | [Query plan](/en/databases/read-a-query-plan/) |
| Several services | [Trace](/en/backend/observability/) |
| Memory, many pauses | [Heap snapshot](/en/programming/memory-stack-heap-gc/) |
| The page in the browser | [DevTools, Performance](/en/frontend/web-performance-basics/) |

In web applications, waiting is the more frequent case by far. So ask this question first.

## Small benchmarks lie

"`for` is faster than `forEach`!" You find such comparisons everywhere. Be careful:

- The engine notices that you do not use the result, and **leaves the work out**.
- The first runs are slow, and then the code is translated into machine code while it is running.
- Another program is running at the same time, the laptop is saving power.
- The difference is 20 nanoseconds. Your database query takes 5 **million**.

If you really need one, use a tool such as `mitata` or `tinybench`, and compare with real data. And usually, choose what is easier to read.

## What usually helps

From the most to the least effective:

1. **Do not do it at all**, or later, or only when somebody looks.
2. **Do it once** instead of a thousand times: before the loop, or [remembered](/en/programming/dynamic-programming/).
3. **A better data structure or algorithm.** From "each with each" to "look up".
4. **Fetch together** instead of one by one: one query instead of 100.
5. **[At the same time](/en/programming/async-and-event-loop/)** instead of one after the other.
6. **Only then** the small things: other loops, less copying, another language.

Most people begin with 6.

## In operation

On your laptop, you have other data and other visitors. Therefore there are profilers that run along all the time in operation, with a load of a few percent (search for "continuous profiling"). For the beginning, a [measurement](/en/backend/observability/) of the slowest routes is enough.

And write down why you have made something complicated for the sake of speed. Otherwise somebody will "tidy it up".

## Common mistakes

- **Optimising by feeling.**
- **Several changes at once.** Then you do not know what helped.
- **Making something faster that is not slow.** 2 ms instead of 4 ms, once a day.
- **Making code unreadable** for an improvement that nobody notices.
- **Forgetting the tests.** Fast and wrong is worse than slow. First [pin down the behaviour](/en/programming/refactoring/).

## Summary

- Measure first, with real amounts and a goal.
- A profiler shows where the time goes. Look for the widest bar.
- Change one thing at the largest place, and measure again.
- Distinguish calculating from waiting. They need different tools.
- Not doing it or doing it once brings more than small tricks.

## Check yourself

> [!QUESTION] A function makes up 4 % of the time. You make it ten times as fast. How much faster is the whole?
>
> - [ ] Ten times
> - [ ] 40 %
> - [x] Barely 4 %
>
> 4 % become 0.4 %, and the other 96 % stay the same. Therefore begin with the largest part.

> [!QUESTION] A request takes 900 ms, but the CPU profile shows only 15 ms of work. What is going on?
>
> - [x] The program is waiting, probably for the database or another service
> - [ ] The profiler is broken
> - [ ] The processor is too slow
>
> A CPU profile only sees calculating. For waiting, look at traces and query plans.

> [!QUESTION] Your goal is 200 ms, and after two changes you are at 90 ms. What now?
>
> - [ ] Go on until 10 ms
> - [x] Stop, and check that the tests are still green
> - [ ] Translate it into a faster language
>
> The goal has been reached. Each further change costs time and usually makes the code harder to read, and nobody notices the gain.

> [!QUESTION] Inside a loop with 20,000 rounds, the same settings object is created every time. What is the first idea?
>
> - [ ] Another kind of loop
> - [ ] Divide the loop among several threads
> - [x] Create it once before the loop
>
> Doing once what is the same each time is simple, safe and often very effective. In our example, it was the second large step.

**Next:** the other resource, which runs out more quietly: [Memory: Stack, Heap and Garbage Collection](/en/programming/memory-stack-heap-gc/).

**Read more:** Node.js on [profiling](https://nodejs.org/en/learn/getting-started/profiling).
