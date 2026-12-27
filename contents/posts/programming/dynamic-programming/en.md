---
title: "Dynamic Programming in Plain Words"
description: "A frightening name for a simple thought: do not calculate the same thing twice. From two and a half million calls to thirty, step by step."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [algorithms, dynamic-programming, recursion, interview]
draft: true
---

A machine gives change with coins of 1, 3 and 4. You are owed 6. How does it manage with as few coins as possible?

"Always the largest that fits!" So 4, then 1, then 1: three coins. But 3 + 3 would be only two. The obvious way is wrong.

So you have to try out all possibilities. And that takes for ever, unless you notice that you are answering the same question again and again. That is all that **dynamic programming** is. The name, by the way, was chosen in the 1950s because it sounded impressive. It says nothing about the method.

You need [Recursion](/en/programming/recursion/).

## Step 1: say it with itself

How do I get the fewest coins for 6? I take **one** coin, and then the rest must be solved with as few as possible:

- Take a 1: then 1 + (fewest for 5)
- Take a 3: then 1 + (fewest for 3)
- Take a 4: then 1 + (fewest for 2)

The smallest of the three is the answer. In code, that is almost word for word:

```js title="slow.mjs"
function fewest(coins, amount) {
  if (amount === 0) return 0
  let best = Infinity
  for (const coin of coins) {
    if (coin <= amount) best = Math.min(best, 1 + fewest(coins, amount - coin))
  }
  return best
}
```

It is right. For 6, it says 2. But for the amount 30, it calls itself **2,550,408 times**. For 60, you could go on holiday.

## Step 2: look at what is repeated

```mermaid title="The same question appears again and again"
flowchart TD
  A["6"] --> B["5"]
  A --> C["3"]
  A --> D["2"]
  B --> E["4"]
  B --> F["2"]
  B --> G["1"]
  C --> H["2"]
  C --> I["0"]
  D --> J["1"]
```

"Fewest for 2" appears three times here already. For an amount of 30, there are only **30 different** questions, from 1 to 30. All the rest is repetition.

## Step 3: remember the answer

```js title="remember.mjs"
function fewest(coins, amount, known = new Map()) {
  if (amount === 0) return 0
  if (known.has(amount)) return known.get(amount)

  let best = Infinity
  for (const coin of coins) {
    if (coin <= amount) best = Math.min(best, 1 + fewest(coins, amount - coin, known))
  }
  known.set(amount, best)
  return best
}
```

Three lines more. Now, for 30, it calculates only **30** times instead of 2.5 million. This is called **memoisation**, and usually it is enough.

## Step 4: from the bottom up

Instead of asking from the top, you can also fill a table from the bottom. First for 1, then 2, then 3:

```js title="table.mjs"
function fewest(coins, amount) {
  const table = [0]
  for (let a = 1; a <= amount; a++) {
    table[a] = Math.min(...coins.map(coin => (coin <= a ? table[a - coin] + 1 : Infinity)))
  }
  return table[amount]
}
```

For coins 1, 3, 4:

| Amount | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| Fewest | 0 | 1 | 2 | 1 | 1 | 2 | 2 |

Each field needs only fields further to the left, which are already finished. Look at the 6: one less than 6 gives 5 (2 coins), three less gives 3 (**1** coin), and four less gives 2 (2 coins). The best is 1 + 1 = 2.

If an amount is not possible (3 with only fives), it stays `Infinity`.

| | Remember (from above) | Table (from below) |
|---|---|---|
| Thinking | Nearer to the question | You must know the order |
| Calculates | Only what is needed | Everything up to the goal |
| Very deep | [Stack can overflow](/en/programming/memory-stack-heap-gc/) | No problem |

Begin with remembering. Change to the table if it gets too deep or if memory is scarce.

## The recipe

1. **What is the question**, with as few numbers as possible? "Fewest coins for the amount `a`."
2. **What is the last decision?** Which coin do I take last?
3. **How does the answer follow** from smaller questions?
4. **What is the smallest case?** Amount 0: 0 coins.
5. Write it recursively, and test it with small examples.
6. Remember the answers.

Step 1 is the hardest. If you do not get on, a number is often missing in the question. With a rucksack, for example, it is not only "how much weight is left?", but also "which things may I still look at?".

## One that you use every day

You type "cofee", and the search asks: "Did you mean *coffee*?" It counts how many letters have to be changed. Two texts, so a table with **two** dimensions:

```js title="distance.mjs"
function distance(a, b) {
  let above = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        above[j] + 1,                                  // delete a letter
        row[j - 1] + 1,                                // add a letter
        above[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1) // keep or replace
      )
    }
    above = row
  }
  return above[b.length]
}
```

```text
cofee   → coffee    1
kitten  → sitting   3
```

The question is: "How many changes from the first `i` letters to the first `j`?" The last decision: delete, add, or keep/replace. We only need the row above, so we do not save the whole table.

The same table, with small changes, shows the **differences between two versions** of a file, as in `git diff`, and compares genes.

## Where does it come up in real life?

- Comparing texts and finding similar ones
- Dividing up a budget, loading a truck
- Finding the best line breaks in a text
- Route planning ([shortest ways](/en/programming/trees-and-graphs/) are related)
- Any function that is called again with the same values: a [cache](/en/system-design/caching/) is the same thought, only over time

Honestly: in most jobs, you will rarely write such a table yourself. But you will often see code that calculates the same thing a thousand times. And in [interviews](/en/career/coding-interview/), it is asked.

## When not?

- **If nothing is repeated.** Then you remember a lot and never need it.
- **If the greedy way is right.** For the usual coins of most countries (1, 2, 5, 10, …), "always the largest" is right, and much simpler. But you must have a reason to believe that, and our 1, 3, 4 show why.
- **If the function has effects** or depends on the time. You may only remember [pure](/en/programming/functional-programming/) functions.

## Common mistakes

- **Starting with the table** without being able to say the question in one sentence.
- **Forgetting something in the key.** If the answer depends on two values, both must be in it.
- **The wrong smallest case.** `fewest(0)` is 0, and not 1.
- **`Infinity` not dealt with** at the end. Say "not possible" to the user.
- **Learning solutions by heart** instead of the recipe.

## Summary

- Dynamic programming means: solve small questions, remember the answers, and build the large one from them.
- It helps if the same small questions come up again and again.
- First recursively, then remember, then perhaps a table.
- The most important thing is to say the question exactly.
- The greedy way is simpler, but not always right.

## Check yourself

> [!QUESTION] When does remembering bring **nothing**?
>
> - [ ] When the function is recursive
> - [x] When no smaller question comes up twice
> - [ ] When the numbers are large
>
> The gain comes from saving repetitions. Without any, only the effort of remembering is left.

> [!QUESTION] With coins of 1, 5 and 7, you should pay 10. What does the greedy way give, and what is best?
>
> - [ ] Both 2 coins
> - [ ] Greedy 2, best 4
> - [x] Greedy 4 (7 + 1 + 1 + 1), best 2 (5 + 5)
>
> After the 7, only ones fit. Whoever tries everything finds the two fives.

> [!QUESTION] What is the first step of the recipe?
>
> - [x] Say the question exactly, with as few numbers as possible
> - [ ] Create a two-dimensional table
> - [ ] Sort the input
>
> From the question follows how large the table is and what must be remembered. Without it, one only guesses.

> [!QUESTION] The version that remembers fails with an amount of 100,000: "Maximum call stack size exceeded". What helps?
>
> - [ ] A larger `Map`
> - [x] Fill the table from the bottom up
> - [ ] Fewer kinds of coins
>
> It calls itself up to 100,000 levels deep. The loop with the table needs no levels at all.

**Next:** a single program that waits for many things at once: [Async Programming and the Event Loop](/en/programming/async-and-event-loop/).

**Read more:** practise with the tasks under "1-D Dynamic Programming" on [NeetCode](https://neetcode.io/practice), free of charge. Begin with "Climbing Stairs".
