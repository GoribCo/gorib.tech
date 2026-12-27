---
title: "Big O: How Work Grows with Data"
description: "Count steps instead of seconds, see why a program that is fast with 100 items can stand still with 100,000, and make it a thousand times faster with one change."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [algorithms, big-o, performance, beginners]
draft: true
---

You write a program that looks for double entries in a list of users. With your 100 test users, it is done at once. A year later there are 100,000 users, and the page hangs. You have not changed a line. What happened?

The program was slow from the beginning. You just could not see it with 100. **Big O** is a way to talk about this before it happens. It answers one question: **if the data becomes ten times as much, how much more work is it?**

You need [Arrays and Objects](/en/programming/arrays-and-objects/). No mathematics beyond multiplication.

## Count steps, not seconds

How many seconds a program needs depends on the computer, on what else is running, and on the temperature. So we count **steps** instead.

Here are two ways to find out whether a list contains something twice:

```js title="duplicates.js"
function hasDuplicateSlow(list) {
  let steps = 0
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      steps += 1
      if (list[i] === list[j]) return { found: true, steps }
    }
  }
  return { found: false, steps }
}

function hasDuplicateFast(list) {
  let steps = 0
  const seen = new Set()
  for (const item of list) {
    steps += 1
    if (seen.has(item)) return { found: true, steps }
    seen.add(item)
  }
  return { found: false, steps }
}

for (const size of [10, 100, 1000, 10000]) {
  const list = Array.from({ length: size }, (_, i) => `user${i}`)
  console.log(size, hasDuplicateSlow(list).steps, hasDuplicateFast(list).steps)
}
```

The first one compares every item with all the items after it. The second one goes through the list **once** and remembers what it has seen. A `Set` is a collection that can say very quickly whether something is in it.

There are no doubles in the test lists, so both have to look at everything. The number of steps:

```text
10 45 10
100 4950 100
1000 499500 1000
10000 49995000 10000
```

| Items | Compare all with all | Remember |
|---|---|---|
| 10 | 45 | 10 |
| 100 | 4,950 | 100 |
| 1,000 | 499,500 | 1,000 |
| 10,000 | 49,995,000 | 10,000 |

With 10 items, nobody would notice a difference. With 10,000, it is almost 50 million steps against 10,000.

Look at how the columns **grow**. On the right: ten times the data, ten times the work. On the left: ten times the data, **a hundred times** the work.

## The names

This growth has a short way of writing, with `n` for the number of items:

| Name | Say | 10 times the data means | Example |
|---|---|---|---|
| **O(1)** | constant | The same work | Take the first item, look into a `Set` or `Map` |
| **O(log n)** | logarithmic | A few steps more | Search in a sorted list |
| **O(n)** | linear | 10 times the work | Go through a list once |
| **O(n log n)** | | A bit more than 10 times | Sort a list well |
| **O(n²)** | quadratic | 100 times the work | Compare all with all |
| **O(2ⁿ)** | exponential | Impossible | Try all combinations |

`O(log n)` sounds difficult, but the idea is simple: with each step, half of the rest falls away. A million items need only about 20 steps. The [next part](/en/programming/searching-and-sorting/) shows it.

## Read it from the code

You rarely have to calculate. Look at the loops:

```js
// O(n): one loop
for (const user of users) check(user)

// O(n): two loops, one after the other
for (const user of users) check(user)
for (const user of users) print(user)

// O(n²): a loop inside a loop
for (const a of users) {
  for (const b of users) compare(a, b)
}
```

Two loops one after the other are twice the work, but ten times the data still means ten times the work. So it is still O(n). Big O leaves out such fixed factors. It also leaves out small parts: if something needs n² + n steps, the n² decides everything when n is large. That is why our 4,950 steps for 100 items are called O(n²), although it is "only" half of 10,000.

### Loops that you do not see

This is where most people fall into the trap:

```js
for (const order of orders) {
  const customer = customers.find(c => c.id === order.customerId)
  print(order, customer)
}
```

There is only one `for`, but `find` goes through the customers as well. It is a loop inside a loop. The same is true for `includes`, `indexOf`, `filter` and `map`. With 10,000 orders and 10,000 customers, it can become up to 100 million steps.

The cure is nearly always the same: prepare **once**, then look up quickly.

```js
const customerById = new Map(customers.map(c => [c.id, c]))

for (const order of orders) {
  print(order, customerById.get(order.customerId))
}
```

We go through the customers once and through the orders once. 20,000 steps instead of up to 100 million.

```mermaid title="Prepare once, then look up"
flowchart LR
  A["Customers"] -->|once| B["Map: id to customer"]
  C["Each order"] -->|one look| B
  B --> D["Customer found"]
```

## What does it cost?

The faster version needs something in return: **memory**. The `Set` or `Map` holds everything a second time. This is a trade that you meet everywhere in programming: more memory for less time. An [index](/en/databases/database-indexing/) in a database is the same idea.

Memory can also be described with Big O. The first version needs O(1) of additional memory, the second O(n).

## The worst, the best, the usual

If the first two items are already equal, both versions stop at once. When people say "this is O(n²)", they usually mean the **worst case**, because that is the one that hurts.

## When it does not matter

Big O tells you how something grows, and not how fast it is. With small lists, the simple way is often just as good:

- A menu with 12 entries will not get a million. Write whatever is easiest to read.
- Fixed factors do count in reality. One request over the network takes as long as a huge number of steps in memory. Ten requests in a loop are worse than any double loop over 100 items.

So:

1. First write it simply and correctly.
2. Ask how large the data can **really** become.
3. If it feels slow, **measure** where the time goes, and then improve that place.

But do not use this as an excuse for a loop inside a loop over data that grows. You can see that one in advance.

## Common mistakes

- **Testing only with ten items.** Try a list with 100,000 once. It is one line: `Array.from({ length: 100_000 }, (_, i) => i)`.
- **Overlooking hidden loops** such as `includes` inside a `for`.
- **Making everything complicated** for data that never grows.
- **Thinking that a faster computer solves it.** With O(n²), a computer that is twice as fast handles only about 1.4 times the data in the same time.
- **Confusing Big O with speed.** O(n) can be slower than O(n²) when n is small.

## Summary

- Big O says how the work grows when the data grows.
- Count steps: one loop is O(n), a loop inside a loop is O(n²).
- `find` and `includes` are loops too.
- A `Set` or `Map` often turns O(n²) into O(n), and costs memory.
- Think about growth early, but improve only what is really slow.

## Check yourself

> [!QUESTION] A program is O(n²) and needs 1 second for 1,000 items. About how long does it need for 10,000?
>
> - [ ] 10 seconds
> - [x] 100 seconds
> - [ ] 2 seconds
>
> Ten times the data is a hundred times the work. That is why such a program seems fine for a long time and then suddenly stands still.

> [!QUESTION] What is the Big O of a loop over n items that calls `list.includes(item)` on the same list each time?
>
> - [ ] O(1)
> - [ ] O(n)
> - [x] O(n²)
>
> `includes` goes through the list itself. So it is a loop inside a loop, although you see only one. With a `Set` and `has`, it would be O(n).

> [!QUESTION] You go through a list three times, one after the other. What is the Big O?
>
> - [x] O(n)
> - [ ] O(3n), which is worse than O(n)
> - [ ] O(n³)
>
> Three times the work is still work that grows in step with the data. Fixed factors are left out. O(n³) would be three loops inside each other.

> [!QUESTION] A list of the days of the week is searched with a simple loop. Should you use a `Map` instead?
>
> - [ ] Yes, O(1) is always better
> - [x] No, there are only seven, so take what is easiest to read
> - [ ] Yes, because loops are slow in JavaScript
>
> The list will never grow. Big O is about growing data, and here there is none.

**Next:** two tasks that every program has, and how they grow: [Searching and Sorting](/en/programming/searching-and-sorting/).

**Read more:** MDN on [`Set` and `Map`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Keyed_collections). Harvard's free [CS50x](https://cs50.harvard.edu/x/) has a whole week about algorithms.
