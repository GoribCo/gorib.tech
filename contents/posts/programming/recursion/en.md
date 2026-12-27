---
title: "Recursion: Functions That Call Themselves"
description: "Folders contain folders, and comments have answers with answers. Learn to handle such data with a few lines, and how to avoid a function that never ends."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [recursion, algorithms, javascript, beginners]
draft: true
---

How much space does a folder need? You add up its files. But there is also a folder in it. So you add up the files in there. And in that one is another folder.

With a normal loop, you do not know how many loops you need inside each other. The answer sounds like a trick at first: **the size of a folder is the size of its files plus the size of its folders**. The word that we want to explain appears in the explanation. This is called **recursion**: a function that calls itself.

You need [Functions](/en/programming/functions/) and [Arrays and Objects](/en/programming/arrays-and-objects/).

## The smallest example

```js title="countdown.js"
function countdown(number) {
  if (number === 0) {
    console.log('Go!')
    return
  }
  console.log(number)
  countdown(number - 1)
}

countdown(3)
```

```text
3
2
1
Go!
```

`countdown(3)` prints 3 and asks `countdown(2)` to do the rest. This one prints 2 and asks `countdown(1)`. At 0, it is over.

Every recursion needs two things:

1. **An end:** a case that is so simple that the function can answer it without calling itself. Here: 0.
2. **A step towards the end:** each call gets a **smaller** problem. Here: one less.

For a countdown, a loop would be simpler. It is only here so that you can see the parts.

## Where it really helps: things inside things

Here is a folder with folders:

```js title="folder.js"
const folder = {
  name: 'photos',
  size: 0,
  children: [
    { name: 'cat.jpg', size: 3 },
    {
      name: 'holiday',
      size: 0,
      children: [
        { name: 'beach.jpg', size: 5 },
        { name: 'old', size: 0, children: [{ name: 'boat.jpg', size: 2 }] },
      ],
    },
  ],
}
```

```mermaid title="A tree: each part can have parts"
flowchart TD
  A["photos"] --> B["cat.jpg: 3"]
  A --> C["holiday"]
  C --> D["beach.jpg: 5"]
  C --> E["old"]
  E --> F["boat.jpg: 2"]
```

Such data is called a **tree**, although it usually grows downwards. How large is everything together?

```js title="folder.js (add this)"
function totalSize(item) {
  let total = item.size
  for (const child of item.children ?? []) {
    total += totalSize(child)
  }
  return total
}

console.log(totalSize(folder)) // 10
```

Read it as a sentence: "The total size of a thing is its own size plus the total size of each child."

Where is the end? A file has no children. Then `?? []` gives an empty list, the loop runs zero times, and the function returns its own size. So the end is there, although you see no `if`.

And the depth does not matter. Three levels or thirty, the function is the same.

### How to believe it

Many people try to follow every call in their head and get lost. There is a better way. When you write the line `totalSize(child)`, **assume that it works**, and ask only two questions:

- Is the simplest case right? A single file: yes.
- If the answers for the children are right, is mine right too? Own size plus theirs: yes.

If both are true, everything is right.

### Print the tree

Sometimes, a call has to know where it is. Then you hand something down, here the depth:

```js title="folder.js (add this)"
function print(item, depth = 0) {
  console.log(`${'  '.repeat(depth)}${item.name}`)
  for (const child of item.children ?? []) {
    print(child, depth + 1)
  }
}

print(folder)
```

```text
photos
  cat.jpg
  holiday
    beach.jpg
    old
      boat.jpg
```

You will meet trees often: comments with answers, menus with submenus, the elements of a web page, the parts of a company. JSON is one too.

## What happens inside

When a function calls another one, it has to wait. The computer remembers where it stopped and which values its variables have. These notes are put on a pile, the **call stack**. When a function is finished, its note is taken away, and the one below goes on.

With recursion, many notes of the **same** function lie on top of each other, each with its own `total`. That is why they do not disturb each other.

## When it never ends

Leave out the end:

```js title="endless.js"
function countdown(number) {
  countdown(number - 1)
}

try {
  countdown(3)
} catch (error) {
  console.log(error.name, error.message)
}
```

```text
RangeError Maximum call stack size exceeded
```

The pile became too high, and JavaScript stopped the program. This is called a **stack overflow**. When you see this message, look for one of these:

- The end is missing, or it can never be reached. `number === 0` does not help if you start with 2.5 or with -1.
- The problem does not get smaller.
- The data goes in a circle: a folder that contains itself through a link.
- The data is really that deep. Some ten thousand levels are possible at most, and it depends on the computer and the function.

## With or without?

Everything that you can do with recursion, you can also do with a loop. You then keep the list of open work yourself:

```js
function totalSize(start) {
  let total = 0
  const todo = [start]

  while (todo.length > 0) {
    const item = todo.pop()
    total += item.size
    todo.push(...(item.children ?? []))
  }
  return total
}
```

It gives 10 as well, and cannot overflow the call stack. Which one is better?

| Data | Take |
|---|---|
| A simple list, or counting | A loop |
| Things inside things, not extremely deep | Recursion, because it is easier to read |
| Very deep, or it comes from strangers | A loop with your own list, or a limit for the depth |

The last line is about safety. If somebody can send your server a JSON with 100,000 levels, a recursive function will fail.

## When the same work is done again and again

You climb a staircase, one or two steps at a time. In how many ways can you reach step 30? The last move came either from step 29 or from step 28. So the answer is the sum of these two:

```js title="stairs.js"
let calls = 0

function stairs(steps) {
  calls += 1
  if (steps <= 1) return 1
  return stairs(steps - 1) + stairs(steps - 2)
}

console.log(stairs(30), calls)
```

```text
1346269 2692537
```

The answer is right: 1,346,269 ways. But the function was called 2.7 million times! `stairs(29)` needs `stairs(28)`, and `stairs(30)` needs it too, and each time it is calculated from the beginning.

So write down what you already know:

```js title="stairs.js (add this)"
const known = new Map()
calls = 0

function stairsFast(steps) {
  calls += 1
  if (steps <= 1) return 1
  if (!known.has(steps)) {
    known.set(steps, stairsFast(steps - 1) + stairsFast(steps - 2))
  }
  return known.get(steps)
}

console.log(stairsFast(30), calls)
```

```text
1346269 59
```

59 calls instead of 2.7 million. This trick is called **memoization**. It is a [cache](/glossary/#cache) for the results of a function.

## Common mistakes

- **Forgetting the end**, or writing it after the call.
- **Forgetting `return`** in front of the inner call. The result gets lost on the way up.
- **Not making the problem smaller.**
- **Using recursion for a simple list.** A loop is clearer.
- **Following every call in your head.** Check the end and one step.

## Summary

- A recursive function calls itself with a smaller problem, until the problem is simple.
- It fits data in which things contain things of the same kind.
- Check two things: the simplest case, and one step.
- Without an end, the call stack overflows.
- If the same question comes again and again, remember the answers.

## Check yourself

> [!QUESTION] A recursive function gives "Maximum call stack size exceeded". What do you check first?
>
> - [x] Whether the end can be reached with this input
> - [ ] Whether the computer has enough storage
> - [ ] Whether the function has a name
>
> Usually the end is missing or is jumped over. More memory would only delay the error.

> [!QUESTION] Where is the end of the recursion in `totalSize`?
>
> - [ ] There is none, it works by luck
> - [x] An item without children: the loop does not run
> - [ ] The first folder
>
> The end does not have to be an `if`. If there is nothing more to go through, no further call is made.

> [!QUESTION] For which task does recursion fit best?
>
> - [ ] Add up the prices in a cart
> - [ ] Print the numbers from 1 to 100
> - [x] Show comments with answers that have answers themselves
>
> A comment can contain comments, as deep as you like. The other two are simple rows, and there a loop is clearer.

> [!QUESTION] Why does `stairs(30)` need millions of calls?
>
> - [ ] Because 30 is a large number
> - [x] Because the same smaller questions are answered again and again
> - [ ] Because the end is missing
>
> There are only 31 different questions, from 0 to 30. If you write down each answer, 59 calls are enough.

**Next:** the call stack is a pile. Such piles, and three other useful collections, are in [Stacks, Queues, Sets and Maps](/en/programming/stacks-queues-sets-maps/).

**Read more:** MDN on [recursion](https://developer.mozilla.org/en-US/docs/Glossary/Recursion).
