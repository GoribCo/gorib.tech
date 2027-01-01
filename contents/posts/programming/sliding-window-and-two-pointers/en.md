---
title: "Sliding Window, Two Pointers and Prefix Sums"
description: "Four small ideas that turn a slow loop inside a loop into one quick pass, how to recognise which one fits, and when none of them does."
author: gorib-tech
date: 2027-01-01
level: intermediate
tags: [algorithms, arrays, interview, programming]
draft: true
---

A shop wants to know its best 30 days in a row. You have the sales of each day. The first idea is a loop inside a loop: take every start, and add up the 30 days after it. It is correct. But with ten years of data and a longer period, the program adds the same numbers again and again.

Many tasks with lists look like this, in interviews and at work. The cure is nearly always the same question: **what did I already know from the step before?**

You need [Arrays and Objects](/en/programming/arrays-and-objects/) and [Big O](/en/programming/big-o/).

## Sliding window: a fixed size

These are the sales of seven days. We look for the best three in a row:

```text
4  2  7  1  8  3  5
[------]              4 + 2 + 7 = 13
   [------]           13 - 4 + 1 = 10
      [------]        10 - 2 + 8 = 16
```

When the window moves by one day, two of the three numbers stay. So do not add up everything again. One day comes in, and one goes out:

```js title="window.mjs"
// The largest sum of `size` days in a row
export function bestDays(sales, size) {
  if (sales.length < size) return null
  let sum = 0
  for (let i = 0; i < size; i++) sum += sales[i]
  let best = sum
  for (let end = size; end < sales.length; end++) {
    sum += sales[end] - sales[end - size]   // one day comes in, one goes out
    best = Math.max(best, sum)
  }
  return best
}
```

```js
bestDays([4, 2, 7, 1, 8, 3, 5], 3)   // 16
```

The simple way costs O(n × size). This one costs O(n), however long the period is.

## Sliding window: a size that changes

Now another question: what is the **shortest** run of days in which the shop sold at least 15? The size is no longer given. So the window gets two ends that move separately:

- The **end** goes forward and takes in a new day.
- As soon as the condition is met, the **start** follows, as far as it can.

```js title="window.mjs (continued)"
// The fewest days in a row that reach `goal`. Only for numbers that are not negative
export function fewestDays(sales, goal) {
  let start = 0, sum = 0, best = Infinity
  for (let end = 0; end < sales.length; end++) {
    sum += sales[end]
    while (sum >= goal) {
      best = Math.min(best, end - start + 1)
      sum -= sales[start]
      start += 1
    }
  }
  return best === Infinity ? null : best
}
```

```js
fewestDays([4, 2, 7, 1, 8, 3, 5], 15)   // 3
```

There is a loop inside a loop here, and it is still O(n). Look at what `start` does: it only ever goes forward. Over the whole run, it takes at most n steps, and so does `end`. That makes 2n steps together, not n².

> [!WARNING]
> This works only if a larger window can never have a smaller sum. With negative numbers, such as refunds, that is no longer true, and the function gives wrong answers without any error. Then take [prefix sums](#prefix-sums-many-questions-about-the-same-list).

The same shape solves "the longest piece of text without a repeated letter". There, the condition is not a sum but "is this letter already in the window?". You find it worked out in [The Coding Interview](/en/career/coding-interview/).

## Two pointers: from both ends

You have a voucher for 17, and want to spend it exactly, on two things. The prices are **sorted**:

```js title="pairs.mjs"
// Two prices that add up to `total`. The list must be sorted
export function pairWithSum(prices, total) {
  let left = 0, right = prices.length - 1
  while (left < right) {
    const sum = prices[left] + prices[right]
    if (sum === total) return [prices[left], prices[right]]
    if (sum < total) left += 1    // too little: the smaller one must grow
    else right -= 1               // too much: the larger one must shrink
  }
  return null
}
```

```js
pairWithSum([3, 5, 8, 12, 20], 17)   // [5, 12]
```

Why may we throw a price away without trying it with all others? Take 3 + 20 = 23, which is too much. The 20 is now with the **smallest** partner that it can have. If even that is too much, 20 fits with nobody, so it can go. Each step removes one price for good. That is O(n).

If the list is not sorted, sorting costs O(n log n). A [Map or Set](/en/programming/hash-tables/) finds a pair in O(n) without sorting, but needs more memory. Both are good answers. Say which one you chose, and why.

## Fast and slow: a circle in a chain

In a **linked list**, each element only knows the next one. Does the chain end somewhere, or does it run in a circle?

Send off two runners. One takes one step at a time, the other two. If there is an end, the fast one reaches it. If there is a circle, the fast one laps the slow one, and they meet:

```js title="pairs.mjs (continued)"
// Does a chain of { next } objects run in a circle?
export function hasCircle(first) {
  let slow = first, fast = first
  while (fast?.next) {
    slow = slow.next
    fast = fast.next.next
    if (slow === fast) return true
  }
  return false
}
```

They cannot miss each other: inside the circle, the distance shrinks by exactly one with each step. A `Set` of visited elements would also work, and is easier to read. The two runners need no extra memory, and that is the whole advantage.

## Prefix sums: many questions about the same list

A report asks again and again: how much from day 2 to 4? From 0 to 5? Adding up each time is slow if there are thousands of questions. So prepare one list, in which each place holds the **sum of everything before it**:

```js title="prefix.mjs"
export function prefixSums(numbers) {
  const sums = [0]
  for (const n of numbers) sums.push(sums.at(-1) + n)
  return sums
}
export const sumBetween = (sums, from, to) => sums[to + 1] - sums[from]
```

```js
const sums = prefixSums([4, 2, 7, 1, 8, 3, 5])
// [0, 4, 6, 13, 14, 22, 25, 30]
sumBetween(sums, 2, 4)   // 22 - 6 = 16
```

Everything up to day 4, minus everything before day 2. Each question is now one subtraction. The `0` at the beginning is important: without it, you need a special case for day 0.

Together with a map, this also answers the question at which the window failed: how many pieces in a row add up to exactly `goal`, even with negative numbers?

```js title="prefix.mjs (continued)"
// How many pieces in a row add up to exactly `goal`? Negative numbers are allowed
export function countPieces(numbers, goal) {
  const seen = new Map([[0, 1]])
  let sum = 0, count = 0
  for (const n of numbers) {
    sum += n
    count += seen.get(sum - goal) ?? 0
    seen.set(sum, (seen.get(sum) ?? 0) + 1)
  }
  return count
}
```

```js
countPieces([3, -1, 2, 4, -4], 4)   // 3
```

If the sum is 8 now, and it was 4 at some earlier place, then the piece in between adds up to 4. So at each place, we only ask the map how often we have seen `sum - goal`.

All functions in this post were compared with the simple loop inside a loop on 3,000 random lists, with no differences. Do the same when you practise. It finds the mistakes at the edges better than any staring.

## Which one fits?

| The task says … | Try | Needs |
|---|---|---|
| "k in a row" | Window of fixed size | |
| "Longest" or "shortest piece in a row" | Window that changes | A condition that only moves in one direction |
| "Pair", "three that add up to" | Two pointers | A sorted list |
| "Circle", "the middle of a chain" | Fast and slow | |
| "Sum from … to …", asked often | Prefix sums | A list that does not change |
| "Pieces with exactly this sum" | Prefix sums and a map | |

The word **"in a row"** (or "continuous", "subarray", "substring") is the strongest sign. If the chosen elements may lie anywhere in the list, none of the windows fits. Then think of sorting, [backtracking](/en/programming/backtracking/) or [dynamic programming](/en/programming/dynamic-programming/).

And at work? If the list has 50 entries, write the simple loop. The next person will thank you. In a database, you do not do it by hand at all: a [window function](/en/databases/window-functions/) calculates running sums and moving averages.

## Common mistakes

- **A changing window with negative numbers.** It gives a wrong result without an error.
- **Two pointers in an unsorted list.**
- **One too many or too few.** From `start` to `end`, it is `end - start + 1` elements.
- **`if` instead of `while`** when the start follows. Often it has to move by several steps.
- **Forgetting the empty list**, or one that is shorter than the window.

## Summary

- Do not calculate again what you know from the step before.
- A window slides over pieces in a row. Two ends that only go forward cost O(n).
- Two pointers need a sorted list, and each step excludes one element.
- Fast and slow runners find a circle without extra memory.
- Prefix sums make each "from … to …" a subtraction, and work with negative numbers.

## Check yourself

> [!QUESTION] In `fewestDays`, there is a `while` inside a `for`. Why is it still O(n)?
>
> - [ ] Because the list is short
> - [x] Because `start` only goes forward, so it takes at most n steps in total
> - [ ] Because `while` is faster than `for`
>
> Do not count loops, count steps. Both ends walk through the list once, so there are at most 2n steps.

> [!QUESTION] You look for the shortest piece with a sum of at least 100. The list also holds refunds, as negative numbers. What now?
>
> - [ ] The changing window works as always
> - [ ] Sort the list first
> - [x] The window no longer works, and you need another way, such as prefix sums
>
> With negative numbers, a longer window can have a smaller sum. Then "make it smaller as soon as it is enough" misses solutions. Sorting would destroy "in a row".

> [!QUESTION] In a sorted list, the two pointers show a sum that is too large. What do you do?
>
> - [x] Move the right pointer to the left
> - [ ] Move the left pointer to the right
> - [ ] Move both
>
> Only a smaller number on the right makes the sum smaller. The left one would only make it larger. If you move both, you may jump over the solution.

> [!QUESTION] When are prefix sums worth it?
>
> - [ ] When you need one sum, once
> - [ ] When the numbers change all the time
> - [x] When many questions come about the same list
>
> Preparing costs one pass. It pays off with the second or third question. If a number in the list changes, all sums after it have to be calculated again.

**Next:** "the three largest" and "overlapping times": [Heaps, Top K and Intervals](/en/programming/heaps-and-intervals/).

**Read more:** [VisuAlgo](https://visualgo.net/en/list) shows linked lists step by step as moving pictures.
