---
title: "Backtracking: Try, Undo, Try Again"
description: "How a program tries every possibility without getting lost, why giving up early saves millions of steps, and how to recognise such a task."
author: gorib-tech
date: 2027-01-01
level: intermediate
tags: [algorithms, recursion, interview, programming]
draft: true
---

You are in a labyrinth. At each fork, you take one way. If it ends at a wall, you go back to the last fork and take the next one. You do not start again at the entrance.

This is **backtracking**. Programs use it for timetables, Sudoku, routes and every question that begins with "find all ways to …". The idea is simple. Writing it without getting confused takes some practice, and there is a pattern for it.

You need [Recursion](/en/programming/recursion/).

## The pattern

A small restaurant has five dishes. A guest wants to spend exactly 6. Which choices are there?

```js
const dishes = [
  { name: 'rice', price: 3 },
  { name: 'dal', price: 2 },
  { name: 'fish', price: 5 },
  { name: 'salad', price: 1 },
  { name: 'tea', price: 1 },
]
```

```js title="backtrack.mjs"
// Every choice of dishes that costs exactly `budget`. Each dish at most once
export function menus(dishes, budget) {
  const found = [], chosen = []
  function choose(from, left) {
    if (left === 0) { found.push(chosen.map(dish => dish.name)); return }
    for (let i = from; i < dishes.length; i++) {
      if (dishes[i].price > left) continue      // cannot work: do not even try
      chosen.push(dishes[i])                    // try
      choose(i + 1, left - dishes[i].price)     // go on from here
      chosen.pop()                              // undo
    }
  }
  choose(0, budget)
  return found
}
```

```text
[
  [ 'rice', 'dal', 'salad' ],
  [ 'rice', 'dal', 'tea' ],
  [ 'fish', 'salad' ],
  [ 'fish', 'tea' ]
]
```

Three lines in the middle are the heart of it:

1. **Try:** make a choice.
2. **Go on:** solve the rest in the same way.
3. **Undo:** take the choice back, so that the next one starts clean.

```mermaid title="The beginning of the search: each arrow is a choice"
flowchart TD
  S["nothing, 6 left"] --> R["rice, 3 left"]
  S --> D["dal, 4 left"]
  S --> F["fish, 1 left"]
  R --> RD["rice + dal, 1 left"]
  R --> RS["rice + salad, 2 left"]
  RD --> OK1["+ salad: done"]
  RD --> OK2["+ tea: done"]
  RS --> X["+ tea: 1 left,<br/>nothing more: back"]
```

The program walks through a tree, [into the depth first](/en/programming/trees-and-graphs/). But this tree exists nowhere in memory. It comes into being while you walk.

### Three questions for each task

Before you write, answer these:

- **What is one choice?** Here: which dish comes next.
- **When am I finished?** Here: nothing is left of the money.
- **What can I rule out at once?** Here: a dish that is too expensive.

### Why `from`?

`choose(i + 1, …)` only looks at dishes **after** the last one. Without it, you would get rice + dal, and also dal + rice. For a menu, this is the same.

If the order does matter, for example for the route of a delivery, each step may take everything that is not used yet:

```js
function permutations(items) {
  const result = [], current = [], used = new Set()
  function go() {
    if (current.length === items.length) { result.push([...current]); return }
    for (const item of items) {
      if (used.has(item)) continue
      used.add(item); current.push(item)
      go()
      current.pop(); used.delete(item)
    }
  }
  go()
  return result
}
permutations(['a', 'b', 'c'])   // abc, acb, bac, bca, cab, cba
```

There are two things to remember here, so there are two to undo. And notice `[...current]`. Without the copy, all results would be the same array, and at the end it is empty.

## Give up early

The number of possibilities grows terribly fast. Ten stops on a route have 3,628,800 orders, and 15 have more than a trillion. What makes backtracking usable is **pruning**: cut off a branch as soon as you know that nothing can come of it.

How much does that bring? The classic example: place 8 queens on a chess board so that none attacks another. So no two may stand in the same row, column or diagonal.

```js title="queens.mjs"
// Place one queen in each row so that no two attack each other
export function queens(size, { checkEarly = true } = {}) {
  const columns = []                            // columns[row] = where its queen stands
  let solutions = 0, steps = 0
  const fits = (row, column) => columns.every((other, otherRow) =>
    otherRow >= row || (other !== column && Math.abs(other - column) !== row - otherRow))

  function place(row) {
    steps += 1
    if (row === size) {
      if (checkEarly || columns.every((column, r) => fits(r, column))) solutions += 1
      return
    }
    for (let column = 0; column < size; column++) {
      if (checkEarly && !fits(row, column)) continue
      columns.push(column)
      place(row + 1)
      columns.pop()
    }
  }
  place(0)
  return { solutions, steps }
}
```

The same function, once with the check at each step, and once only at the end:

| Board | Solutions | Steps, checked early | Steps, checked at the end |
|---|---|---|---|
| 4 × 4 | 2 | 17 | 341 |
| 6 × 6 | 4 | 153 | 55,987 |
| 8 × 8 | 92 | 2,057 | 19,173,961 |

Same result, and more than 9,000 times fewer steps on the normal board. If the first two queens attack each other, it does not matter where the other six stand.

Three ways to prune more:

- **Check as early as possible**, and not only when the solution is complete.
- **Sort first.** If the dishes are sorted by price, the first one that is too expensive ends the loop: `break` instead of `continue`.
- **Start where there is the least choice.** In a Sudoku, take the cell with the fewest possible numbers first.

## When not to use it

Even with good pruning, the effort usually grows **exponentially**. So ask first whether you really need all ways:

| The question | Better |
|---|---|
| "**Show** all ways" | Backtracking |
| "**How many** ways?", "the **best** sum" | Often [dynamic programming](/en/programming/dynamic-programming/), because it does not do the same part twice |
| "The **fewest steps**" | [Breadth first](/en/programming/trees-and-graphs/) |
| "A piece **in a row**" | [Sliding window](/en/programming/sliding-window-and-two-pointers/) |
| Real timetables, routes with many stops | A finished solver, such as [OR-Tools](https://developers.google.com/optimization) |

And if "good" is enough instead of "perfect", a simple rule of thumb is often the best solution. "Always go to the nearest customer next" is not optimal, but it is finished at once.

> [!CAUTION]
> Never let a stranger decide how large such a search may become. If a visitor of your website can send 40 dishes instead of 5, one request can keep your server busy for hours. Limit the size of the input, and the time.

## Common mistakes

- **Forgetting to undo.** The next attempt then starts with the leftovers of the last one. It is the most common mistake.
- **Saving the list instead of a copy.** In the end, all results are empty.
- **No end, or the wrong one.** Ask what happens when nothing is left to choose.
- **The same solution several times**, because `from` is missing.
- **Checking only at the end.**

## Summary

- Try, go on, undo. These three lines are always the same.
- Clarify first: what is a choice, when am I finished, what can I rule out?
- `from` prevents the same selection in another order.
- Checking early saves most of the work.
- If only the number or the best is asked for, dynamic programming is often faster.

## Check yourself

> [!QUESTION] The result is a list of ten empty arrays. What happened?
>
> - [ ] No solution was found
> - [x] The same array was saved ten times, and was empty again at the end
> - [ ] The recursion ended too early
>
> There are ten entries, so there were ten solutions. But all point to the one array from which everything is removed again. Save a copy: `[...current]`.

> [!QUESTION] What does "pruning" mean?
>
> - [ ] Deleting solutions that appear twice at the end
> - [ ] Making the recursion into a loop
> - [x] Not following a branch from which no solution can come
>
> With the eight queens, this reduced 19 million steps to about 2,000. The earlier you notice it, the larger the part that falls away.

> [!QUESTION] The task: "In how many ways can you pay 500 with these coins?" You do not need the ways themselves. What is usually better than backtracking?
>
> - [x] Dynamic programming
> - [ ] A heap
> - [ ] Two pointers
>
> Backtracking would visit each way one by one. Dynamic programming remembers how many ways there are for each smaller amount, and uses that again and again.

> [!QUESTION] `menus` finds "rice, dal", and also "dal, rice". What is missing?
>
> - [ ] A `pop()`
> - [x] The start position, so that only later dishes are looked at
> - [ ] A larger budget
>
> If each step may only choose dishes after the last one, each selection appears in exactly one order.

**Next:** if the same small question comes up again and again during the search, remember the answer: [Dynamic Programming](/en/programming/dynamic-programming/).

**Read more:** [VisuAlgo](https://visualgo.net/en/recursion) draws the tree of a recursion while it runs.
