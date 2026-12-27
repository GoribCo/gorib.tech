---
title: "Searching and Sorting"
description: "Find one number among a million in 20 steps, sort by hand to understand how it works, and avoid the surprise that 10 comes before 9."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [algorithms, sorting, search, beginners]
draft: true
---

You look for a word in a printed dictionary. You do not begin on page 1. You open it in the middle, see that your word comes later, and forget the whole first half. After a few such jumps, you are there.

This works only because the dictionary is **sorted**. Searching and sorting belong together, and almost every program does both. In this post you see how they work, and what you should use in practice, because you will rarely write them yourself.

You need [Big O](/en/programming/big-o/) to compare them.

## Search one by one

The simplest way: look at each item until you have found it.

```js title="search.js"
function linearSearch(list, wanted) {
  let steps = 0
  for (let i = 0; i < list.length; i += 1) {
    steps += 1
    if (list[i] === wanted) return { index: i, steps }
  }
  return { index: -1, steps }
}
```

This is called **linear search**. It works with every list, in any order. In the worst case, it looks at everything: O(n). The `-1` for "not found" is an old habit that `indexOf` in JavaScript has too. (We count the steps only to learn something.)

## Search like in a dictionary

If the list is sorted, we can do it better:

```js title="search.js (add this)"
function binarySearch(list, wanted) {
  let steps = 0
  let low = 0
  let high = list.length - 1

  while (low <= high) {
    steps += 1
    const middle = Math.floor((low + high) / 2)
    if (list[middle] === wanted) return { index: middle, steps }
    if (list[middle] < wanted) low = middle + 1
    else high = middle - 1
  }
  return { index: -1, steps }
}
```

`low` and `high` are the borders of the area in which the item can still be. Each step looks at the middle and throws away the half that cannot be right:

```mermaid title="Looking for 23: half falls away each time"
flowchart TD
  A["2 5 8 12 16 23 38<br/>middle is 12, too small"] --> B["16 23 38<br/>middle is 23"]
  B --> C["Found in 2 steps"]
```

Now with a million sorted numbers:

```js title="search.js (add this)"
const numbers = Array.from({ length: 1_000_000 }, (_, i) => i * 2)

console.log(linearSearch(numbers, 1_500_000))
console.log(binarySearch(numbers, 1_500_000))
console.log(binarySearch(numbers, 7))
```

```text
{ index: 750000, steps: 750001 }
{ index: 750000, steps: 19 }
{ index: -1, steps: 20 }
```

750,001 steps against 19. And after only 20 steps, we **know** that 7 is not there. This is O(log n). With two million numbers, it would be just one step more.

> [!WARNING]
> Binary search in a list that is **not** sorted gives no error. It simply does not find things that are there. That is a nasty bug.

## Sort by hand

How do you sort playing cards in your hand? You take one after the other, and push each into the right place among those that are already sorted. This is **insertion sort**:

```js title="insertion.js"
function insertionSort(list) {
  const sorted = [...list]

  for (let i = 1; i < sorted.length; i += 1) {
    const card = sorted[i]
    let place = i
    while (place > 0 && sorted[place - 1] > card) {
      sorted[place] = sorted[place - 1]
      place -= 1
    }
    sorted[place] = card
    console.log(sorted.join(' '))
  }

  return sorted
}

insertionSort([7, 3, 9, 1])
```

After each card, the program prints the list:

```text
3 7 9 1
3 7 9 1
1 3 7 9
```

The 3 moves before the 7. The 9 is already right. The 1 has to go past all the others.

In the worst case, each card passes all the ones before it. That is a loop inside a loop, so O(n²). For a few items it is excellent, and for an almost sorted list too. For a million it is not.

Better methods first cut the list into halves, sort these, and then put them together. That gives O(n log n): for a million items, about 20 million steps instead of up to 500 billion. You do not have to write this yourself.

## In practice: use what is there

Every language has a good sorting function. In JavaScript, there are `sort`, which changes the list, and `toSorted`, which makes a new one. But there is a famous surprise:

```js
console.log([10, 9, 1].toSorted())
console.log([10, 9, 1].toSorted((a, b) => a - b))
```

```text
[ 1, 10, 9 ]
[ 1, 9, 10 ]
```

Without help, JavaScript turns everything into **text** and compares sign by sign. "10" comes before "9" because "1" comes before "9". So for numbers, always give it a function that compares two items:

| The function returns | Meaning |
|---|---|
| A negative number | `a` comes first |
| A positive number | `b` comes first |
| 0 | They are equal |

`a - b` does exactly this for numbers. `b - a` sorts from large to small.

For text, use `localeCompare`, which also knows [accents and other alphabets](/en/programming/text-and-unicode/). And you can sort by two things, here by city and then by name:

```js title="sort.js"
const people = [
  { name: 'Tom', city: 'Lima' },
  { name: 'Amina', city: 'Dhaka' },
  { name: 'Lucia', city: 'Lima' },
]
const sorted = people.toSorted((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name))
console.log(sorted.map(person => `${person.city} ${person.name}`))
```

```text
[ 'Dhaka Amina', 'Lima Lucia', 'Lima Tom' ]
```

If the cities are equal, the first comparison gives 0. JavaScript treats 0 like "no", so `||` goes on to the second comparison.

Items that are equal keep their old order. This is called a **stable** sort, and JavaScript guarantees it.

## Which search should you use?

| Situation | Take |
|---|---|
| A small list, or you search only once | `find` or `includes` |
| You search often for an exact value, such as an id | A `Map` or `Set`. It needs only one step |
| The data are sorted, and you want "the first one after 14:00" | Binary search |
| The data are in a database | An [index](/en/databases/database-indexing/) |

Should you sort first in order to search faster? For **one** search, no: sorting costs more than looking through everything once. For thousands of searches, yes, or use a `Map`.

## Why learn it, if it is already there?

Not because you will write a sorting function at work. You learn three ideas that you meet again and again:

- **Order is worth something.** Who sorts once can find quickly many times.
- **Halving is powerful.** You can also find a bug by halving: does the problem come from the first or the second half of the program?
- **Know what your tools do.** Then `[1, 10, 9]` does not cost you an evening.

## Common mistakes

- **Sorting numbers without a comparison.**
- **`sort` changes the original.** If another part of the program relies on the old order, take `toSorted`.
- **Returning `true` or `false` in the comparison.** `(a, b) => a > b` does not work reliably. It needs a number.
- **Binary search in an unsorted list.**
- **Sorting everything to find the largest item.** One loop is enough: remember the best so far.

## Summary

- Linear search looks at everything and works always.
- Binary search needs a sorted list and halves it with each step.
- Insertion sort is easy to understand, but too slow for large lists. The built-in functions are fast.
- Give `sort` a comparison: `a - b` for numbers, `localeCompare` for text.
- For many searches for exact values, use a `Map` or `Set`.

## Check yourself

> [!QUESTION] What does `[5, 40, 100].toSorted()` give?
>
> - [ ] `[5, 40, 100]`
> - [ ] An error, because the comparison is missing
> - [x] `[100, 40, 5]`
>
> The numbers are compared as text: "1" comes before "4", and "4" before "5". With `(a, b) => a - b`, you get the order that you want.

> [!QUESTION] A sorted list has 1,000 items. About how many steps does binary search need at most?
>
> - [x] 10
> - [ ] 500
> - [ ] 1,000
>
> 1,000, 500, 250 and so on: after about ten halvings, only one item is left. For 1,000,000 items, it is about 20.

> [!QUESTION] You need the highest price from an unsorted list, once. What is the best way?
>
> - [ ] Sort the list and take the last item
> - [x] Go through it once and remember the highest so far
> - [ ] Use binary search
>
> One loop is O(n), and sorting is O(n log n). Binary search would even be wrong, because the list is not sorted.

> [!QUESTION] You look for customers by their id, thousands of times. What do you use?
>
> - [ ] `find` on the list
> - [ ] A sorted list and `find`
> - [x] A `Map` from the id to the customer
>
> The map is built once, and then each search takes one step. `find` goes through the list from the beginning, sorted or not.

**Next:** sorting by halves uses a function that calls itself. How can that work? [Recursion](/en/programming/recursion/).

**Read more:** MDN on [`sort`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort). On [VisuAlgo](https://visualgo.net/en), you can watch many sorting methods at work.
