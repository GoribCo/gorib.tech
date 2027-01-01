---
title: "Heaps, Top K and Intervals"
description: "Find the ten largest of millions without sorting them, always take the most urgent job first, merge overlapping times, and count how many rooms you need."
author: gorib-tech
date: 2027-01-01
level: intermediate
tags: [algorithms, data-structures, interview, programming]
draft: true
---

"Show the ten most expensive orders." You sort five million orders and take the first ten. It works. But you have put 4,999,990 orders into perfect order, and nobody asked for that.

Or jobs arrive all the time, and you always want the most urgent one next. Sort the list again after every new job?

Both need the same thing: not a sorted list, but quick access to **the smallest or the largest**. That is what a **heap** does.

You need [Trees and Graphs](/en/programming/trees-and-graphs/) and [Searching and Sorting](/en/programming/searching-and-sorting/).

## The idea

A heap is a tree with one single rule: **no parent is larger than its children.** So the smallest is always at the top. Between brothers and sisters, there is no order at all.

```mermaid title="Each parent is smaller than its children"
flowchart TD
  A["5"] --> B["12"]
  A --> C["7"]
  B --> D["45"]
  B --> E["23"]
  C --> F["61"]
```

(This is a **min-heap**. With the rule turned around, the largest is at the top: a **max-heap**.)

It is less than sorted, and therefore cheaper:

| | Sorted array | Heap |
|---|---|---|
| Look at the smallest | O(1) | O(1) |
| Take out the smallest | O(1), if it is at the end | O(log n) |
| Put something in | O(n), because others must move | O(log n) |
| Find any other value | O(log n) | O(n) |

The last line is the price. A heap does not know where the 23 is.

## Build one

The tree needs no objects that point to each other. It lies in a normal array, level by level: `[5, 12, 7, 45, 23, 61]`. The children of place `i` are at `2i + 1` and `2i + 2`.

- **Put in:** add it at the end, and let it climb as long as it is smaller than its parent.
- **Take out:** take the top, put the last one in its place, and let it sink.

```js title="heap.mjs"
export class Heap {
  #items = []
  #before
  constructor(before = (a, b) => a < b) { this.#before = before }   // smallest first
  get size() { return this.#items.length }
  peek() { return this.#items[0] }

  push(item) {
    const items = this.#items
    items.push(item)
    let i = items.length - 1
    while (i > 0) {                                  // climb while smaller than the parent
      const parent = (i - 1) >> 1
      if (!this.#before(items[i], items[parent])) break
      ;[items[i], items[parent]] = [items[parent], items[i]]
      i = parent
    }
  }

  pop() {
    const items = this.#items
    const first = items[0]
    const last = items.pop()
    if (items.length === 0) return first
    items[0] = last                                  // the last one sits on top, and sinks
    let i = 0
    while (true) {
      let smallest = i
      for (const child of [2 * i + 1, 2 * i + 2]) {
        if (child < items.length && this.#before(items[child], items[smallest])) smallest = child
      }
      if (smallest === i) return first
      ;[items[i], items[smallest]] = [items[smallest], items[i]]
      i = smallest
    }
  }
}
```

Each way goes only from the top to the bottom or back. With a million entries, that is about 20 steps.

You rarely write this yourself. Python has [`heapq`](https://docs.python.org/3/library/heapq.html), Java has [`PriorityQueue`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/PriorityQueue.html), Go has [`container/heap`](https://pkg.go.dev/container/heap). JavaScript has nothing built in. In an interview, you can usually say "I assume that there is a heap with `push` and `pop`". Ask.

## Top K: the ten largest

Now comes a small surprise. For the **largest**, you take a heap with the **smallest** at the top:

```js title="top.mjs"
import { Heap } from './heap.mjs'

export function largest(numbers, k) {
  const kept = new Heap()                  // the smallest of the kept ones is on top
  for (const n of numbers) {
    kept.push(n)
    if (kept.size > k) kept.pop()          // throw out the smallest
  }
  const result = []
  while (kept.size > 0) result.unshift(kept.pop())
  return result
}
```

```js
largest([12, 45, 7, 88, 23, 61, 5], 3)   // [88, 61, 45]
```

Think of a podium with three places. A new one comes, and you only ask: is it better than the **weakest** on the podium? So the weakest must be quick to find.

The cost is O(n log k) instead of O(n log n). More important is often the memory: you keep only `k` entries. So it works with a file that does not fit into memory, and with data that never ends.

And is it really faster? On one laptop with Node.js 24, and the ten largest of five million random numbers:

| Way | Time |
|---|---|
| `largest(numbers, 10)` | about 0.2 s |
| `Float64Array.from(numbers).sort()` | about 0.5 s |
| `numbers.toSorted((a, b) => b - a)` | about 2.7 s |

Your numbers will differ. With a few thousand entries, you notice nothing. Then `toSorted` and `slice` are the right choice, because everybody understands them.

If the data is in a database, do not fetch it at all. `ORDER BY price DESC LIMIT 10` does this for you. PostgreSQL even says so in the [query plan](/en/databases/read-a-query-plan/): `Sort Method: top-N heapsort`.

## Always the most urgent first

A queue in which the most important one goes first, and not the one that came first, is called a **priority queue**. A heap is the usual way to build it:

```js
const jobs = new Heap((a, b) => a.dueAt < b.dueAt)
jobs.push({ name: 'send invoice', dueAt: 900 })
jobs.push({ name: 'reset password', dueAt: 120 })
jobs.pop().name   // 'reset password'
```

This is how timers work ("which alarm is next?"), and how Dijkstra's algorithm finds the [shortest way](/en/programming/trees-and-graphs/).

> [!NOTE]
> With such a queue, unimportant jobs can wait for ever, if more important ones keep coming. This is called **starvation**. A common cure: the longer a job waits, the more important it becomes.

## Intervals: overlapping times

An **interval** has a start and an end: a meeting, a booking, a range of addresses. Nearly every task with them begins with the same step: **sort by the start.** After that, each one can only touch what came just before.

### Merge

When is the calendar busy?

```js title="times.mjs"
import { Heap } from './heap.mjs'

export function merge(times) {
  const result = []
  for (const [start, end] of times.toSorted((a, b) => a[0] - b[0])) {
    const last = result.at(-1)
    if (last && start <= last[1]) last[1] = Math.max(last[1], end)   // overlaps: make it longer
    else result.push([start, end])
  }
  return result
}
```

```js
merge([[13, 15], [9, 10], [14, 16], [9.5, 11]])   // [[9, 11], [13, 16]]
```

`Math.max` is easy to forget. A short meeting can lie completely inside a long one. Without `max`, it would cut the long one off.

### How many rooms?

Meetings overlap. How many rooms do we need at least? Here both ideas come together. Sort by the start, and keep the **ends** in a heap. The one at the top says which room becomes free first:

```js title="times.mjs (continued)"
export function roomsNeeded(meetings) {
  const ends = new Heap()                  // when does each room become free?
  let rooms = 0
  for (const [start, end] of meetings.toSorted((a, b) => a[0] - b[0])) {
    while (ends.size > 0 && ends.peek() <= start) ends.pop()
    ends.push(end)
    rooms = Math.max(rooms, ends.size)
  }
  return rooms
}
```

```js
roomsNeeded([[9, 11], [10, 12], [11, 13], [10, 10.5]])   // 3
```

The same question appears at work with other words. How many connections were open at the same time? How many delivery bikes do we need on Friday evening?

> [!IMPORTANT]
> **Ask about the edge.** One meeting ends at 11, and the next one starts at 11. Do they overlap? For rooms, normally not. In `merge`, we join them. There is no right answer in general, but there is one for your task. In an interview, this question alone makes a good impression.

Both functions and the heap were compared with a simple, slow version on 3,000 random inputs, with no differences.

## Common mistakes

- **The wrong heap for top K.** For the largest, the smallest has to be on top.
- **Searching in a heap.** It is made only for the top.
- **Thinking that the array inside is sorted.** `[5, 12, 7, …]` is a valid heap.
- **Changing an entry that is already inside.** The heap does not notice, and the order is broken. Take it out and put it in again.
- **Intervals without sorting first.**
- **Checking for free rooms and booking in two steps.** With two users at the same time, this is a [race condition](/en/programming/race-conditions/), and the database must prevent it.

## Summary

- A heap gives you the smallest (or largest) quickly, and nothing else.
- Putting in and taking out cost O(log n).
- Top K: keep a heap of size k, and throw out the weakest.
- With intervals, sort by the start first.
- For small lists, sort and take the first ones. It is easier to read.

## Check yourself

> [!QUESTION] You want the 100 **largest** of a billion values. What is at the top of your heap?
>
> - [ ] The largest of the kept values
> - [x] The smallest of the kept values
> - [ ] The value that came last
>
> Each new value only has to be compared with the weakest of the 100. If it is better, the weakest goes. So that one must be at the top.

> [!QUESTION] What can a heap **not** do quickly?
>
> - [ ] Show the smallest value
> - [ ] Take in a new value
> - [x] Find out whether the value 42 is inside
>
> Only the way from parent to child has an order. To find any value, you may have to look at all of them. For that, use a Set or a sorted list.

> [!QUESTION] You merge `[9, 17]` and `[10, 11]`. The result is `[9, 11]`. What is wrong?
>
> - [x] The new end was taken, instead of the later of the two
> - [ ] The list was not sorted
> - [ ] These two do not overlap
>
> The short meeting lies inside the long one. The end must be `Math.max(17, 11)`, which is 17.

> [!QUESTION] Your page shows the ten newest of 300 entries. Which way do you choose?
>
> - [ ] A heap, because O(n log k) is better
> - [x] Sort and take the first ten
> - [ ] A loop inside a loop
>
> With 300 entries, nobody can measure the difference. The simple code is one line, and everybody can read it. If the data comes from a database, let it sort and limit.

**Next:** when you have to try all possibilities: [Backtracking](/en/programming/backtracking/).

**Read more:** the documentation of Python's [`heapq`](https://docs.python.org/3/library/heapq.html) explains at the end, in a readable way, why heaps are useful.
