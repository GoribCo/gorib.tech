---
title: "Why Memory Order Matters: CPU Caches Explained"
description: "Two loops do the same work, but one takes several times longer. Learn what the CPU cache is, how cache lines work, and how to write code that uses them."
author: gorib-tech
date: 2026-12-18
level: intermediate
tags: [hardware, performance, memory, javascript]
draft: true
---

Here are two ways to add up all the numbers in a large grid. One goes row by row, the other column by column. They read the same numbers, do the same additions and get the same sum.

```js title="order.mjs"
const SIZE = 8192
const grid = new Int32Array(SIZE * SIZE).fill(1) // 256 MB, row after row in memory

function byRow() {
  let sum = 0
  for (let row = 0; row < SIZE; row++)
    for (let col = 0; col < SIZE; col++) sum += grid[row * SIZE + col]
  return sum
}

function byColumn() {
  let sum = 0
  for (let col = 0; col < SIZE; col++)
    for (let row = 0; row < SIZE; row++) sum += grid[row * SIZE + col]
  return sum
}

for (const read of [byRow, byColumn, byRow, byColumn]) {
  const start = performance.now()
  const sum = read()
  console.log(`${read.name.padEnd(8)} sum ${sum}, ${Math.round(performance.now() - start)} ms`)
}
```

On an Apple M1 laptop with Node.js 24:

```text
byRow    sum 67108864, 98 ms
byColumn sum 67108864, 565 ms
byRow    sum 67108864, 62 ms
byColumn sum 67108864, 484 ms
```

Going by column takes **six to eight times longer**. Count the steps in the code and you find no reason for it. The reason is in the hardware.

## The processor is fast, memory is far away

A modern processor can do several simple operations in a **nanosecond**, a billionth of a second. Getting a number from the main memory ([RAM](/glossary/#ram)) can take around a hundred nanoseconds. If the processor had to wait for that every time, it would spend most of its life waiting.

So there is a small, very fast memory inside the processor: the **cache**. It keeps copies of data that was used recently. There are usually several levels, each one larger and slower than the one before:

```mermaid title="From fast and small to slow and large"
flowchart TD
  A[Processor core] --> B[L1 cache<br/>smallest and fastest]
  B --> C[L2 cache<br/>larger, slower]
  C --> D[Often L3 or another shared cache<br/>larger and slower again]
  D --> E[Main memory, RAM<br/>very large, much slower]
```

When the data is in the cache, that is a **cache hit**. When it is not, it is a **cache miss**, and the processor has to wait for the next level.

This is the same idea as the [caches in web systems](/en/system-design/caching/). The difference is that the hardware does it for you. You never write "save this in L1".

## Measure it yourself

This program jumps around in lists of different sizes. The number of jumps is always the same. Only the size of the list changes:

```js title="sizes.mjs"
// Jump around in lists of different sizes. Every jump depends on the one before,
// so the CPU cannot guess where to go next. The number of jumps is always the same.
const JUMPS = 20_000_000

function shuffledRing(length) {
  const order = Uint32Array.from({ length }, (_, i) => i)
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const next = new Uint32Array(length)
  for (let i = 0; i < length; i++) next[order[i]] = order[(i + 1) % length]
  return next
}

function jump(next) {
  let at = 0
  for (let i = 0; i < JUMPS; i++) at = next[at]
  return at
}

jump(shuffledRing(1000)) // warm up, so that the code is compiled before we measure
for (const kb of [16, 64, 1024, 8 * 1024, 64 * 1024, 256 * 1024]) {
  const ring = shuffledRing((kb * 1024) / 4)
  const start = performance.now()
  jump(ring)
  const ns = ((performance.now() - start) * 1e6) / JUMPS
  console.log(`${String(kb).padStart(6)} KB: ${ns.toFixed(1)} ns per read`)
}
```

On the same laptop:

```text
    16 KB: 1.3 ns per read
    64 KB: 1.3 ns per read
  1024 KB: 5.3 ns per read
  8192 KB: 11.4 ns per read
 65536 KB: 92.5 ns per read
262144 KB: 109.0 ns per read
```

You can almost see the levels. The fast cores of this processor have an L1 cache of 128 KB for data, and share an L2 cache of 12 MB:

- **16 and 64 KB** fit into L1.
- **1 and 8 MB** fit into L2.
- **64 and 256 MB** fit into neither, so most jumps wait for something much slower.

The same line of code is about **80 times slower** when the data is far away. Your own numbers will be different, but you should see the same kind of steps.

## Cache lines: memory comes in blocks

Now back to the two loops. When the processor needs one number from memory, it does not fetch only that number. It fetches a whole block around it, a **cache line**. A line is 64 bytes on most PC processors and 128 bytes on this laptop.

Each number in our grid takes 4 bytes, so one line of 128 bytes holds **32 numbers that are next to each other in memory**.

The grid is stored row after row:

```text
memory:     [row 0: 0 1 2 3 … 8191][row 1: 0 1 2 3 … 8191][row 2: …
by row:      → → → →                                       the next number is right there
by column:   ↓                      ↓                      ↓ each number is 32 KB further
```

- **By row:** one wait brings 32 numbers, and the next 31 are already there. The processor also notices that you are going straight ahead and fetches the following lines before you ask. This is called **prefetching**.
- **By column:** each step jumps over a whole row, 8,192 numbers or 32 KB. Every number is in another line, so you fetch 128 bytes and use 4 of them. By the time the next column needs that line, it may already have been replaced. Such large steps also make it harder for the processor to find out where a piece of memory really is, which costs extra time.

There are names for the two habits that make a cache work:

- **Spatial locality:** you use data that is near the data you just used.
- **Temporal locality:** you use the same data again soon.

## What this means for your code

**Read data in the order it is stored.** For a grid, the inner loop should move through neighbours. Which direction that is depends on the language: C, C++ and NumPy normally store row by row, while Fortran, MATLAB and Julia store column by column.

**Prefer arrays to scattered objects for large amounts of data.** In an array of numbers, neighbours are together. In a **linked list**, where every item points to the next one, the items can be anywhere in memory, and every step can be a cache miss. This is why an array is often faster in practice, even where a linked list looks better on paper.

**Keep together what you use together.** Suppose you have a million products and only add up the prices. If every product is an object with a name, a description and a price, you drag all of it through the cache. A separate list with only prices is much smaller. Many analytical databases store data by column for this reason.

**Work in smaller pieces.** If you must go through a large set of data several times, do all the steps on one piece that fits into the cache, then take the next piece.

## When not to think about this

Most of the time! If your program waits for a database or a network, the cache is not your problem: one request over the internet takes as long as hundreds of thousands of trips to main memory.

Clear code comes first. Think about memory order when all of these are true:

1. You have **measured**, and this loop is where the time goes.
2. It works through a lot of data: at least several megabytes.
3. You already use a sensible [algorithm](/glossary/#algorithm). A better algorithm usually wins more than a better memory order.

## Common mistakes

- **Counting only the steps.** Two loops with the same number of steps can differ by a factor of eight, as you saw.
- **Measuring with tiny data.** If everything fits into the cache, both versions look equally fast. Test with data of a realistic size.
- **Measuring only once.** In the first example, the first `byRow` was slower than the second, partly because JavaScript first has to compile the code. Run it several times.
- **Optimising everything.** Code that was bent for speed is harder to read. Do it only in the few places that need it.

## Summary

- The processor is much faster than main memory, so it keeps recent data in small, fast caches.
- Data arrives in cache lines, blocks of 64 or 128 bytes. Neighbours come for free.
- Going through data in the order it is stored can be many times faster.
- Arrays and compact data use the cache well. Scattered objects do not.
- Measure first, and only then optimise.

## Check yourself

> [!QUESTION] Two loops add up the same grid, one by row and one by column. Why is one much slower?
>
> - [ ] It does more additions
> - [x] It jumps through memory, so it waits for a new cache line at nearly every step
> - [ ] JavaScript does not compile it
>
> Both do the same calculations. Only the order is different. Neighbours arrive together in one cache line, and the slow loop uses just one number of each.

> [!QUESTION] What does the processor fetch when your program needs one number of 4 bytes from main memory?
>
> - [ ] Exactly 4 bytes
> - [ ] The whole list
> - [x] A block of 64 or 128 bytes around it
>
> That block is a cache line. It is the reason why data next to it is nearly free afterwards.

> [!QUESTION] Your test shows no difference between a good and a bad memory order. What may be the reason?
>
> - [x] The test data is so small that it fits into the cache
> - [ ] The cache was switched off
> - [ ] The computer has too much memory
>
> If everything is in the cache, the order hardly matters. Test with as much data as the real program has.

> [!QUESTION] A web page is slow because it waits for five database queries. Should you change the memory order of your loops?
>
> - [ ] Yes, it always helps
> - [x] No, the time is lost somewhere else
> - [ ] Only on computers with a small cache
>
> One query takes as long as many thousands of trips to main memory. Measure first, and repair the part where the time goes.

**Next:** the same idea, keeping a copy close to where it is needed, also makes websites fast: [Caching](/en/system-design/caching/).

**Read more:** Ulrich Drepper's long and detailed paper [What Every Programmer Should Know About Memory](https://people.freebsd.org/~lstewart/articles/cpumemory.pdf) (2007; the numbers are old, the ideas are not), the chapter [Data Locality](https://gameprogrammingpatterns.com/data-locality.html) in Robert Nystrom's book, and MDN on [typed arrays](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Typed_arrays).
