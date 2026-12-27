---
title: "Stacks, Queues, Sets and Maps"
description: "Four simple ways to hold data, and what each is good at: undo a step, serve in order, remove doubles, and find something at once."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [data-structures, javascript, programming, beginners]
draft: true
---

You can put everything into an array, as you can put everything into one big box. It works, until you search for something. A cupboard with the right drawers makes life easier, and the code shorter.

How data is arranged is called a **data structure**. In this post you meet four that you will use all your life. For each one, there is a simple question that tells you when to take it.

You need [Arrays and Objects](/en/programming/arrays-and-objects/) and, for the reasons, [Big O](/en/programming/big-o/).

| Structure | Question | Example from life |
|---|---|---|
| **Stack** | Which one came **last**? | A pile of plates |
| **Queue** | Which one came **first**? | People waiting at a counter |
| **Set** | Is it **in there**? | A guest list |
| **Map** | What **belongs to** this? | A telephone book |

## Stack: the last one first

You put a plate on top, and you take one from the top. In JavaScript, an array can do it, with `push` and `pop`:

```js
const steps = []
steps.push('write title')
steps.push('add picture')
steps.push('delete paragraph')

console.log(steps.pop()) // delete paragraph
console.log(steps.pop()) // add picture
```

This is "Undo" in every text program. The last change is taken back first. The "Back" button of your browser works like that too, and so does the pile of [waiting functions](/en/programming/recursion/) in your program.

### A real use: are the brackets right?

Your editor shows at once when a bracket is missing. How does it know? Counting is not enough: `( [ ) ]` has the right number, but the wrong order. The rule is: a closing bracket must fit the **last** one that is still open. "Last" is the word for a stack:

```js title="brackets.js"
const pairs = new Map([
  [')', '('],
  [']', '['],
  ['}', '{'],
])

function isBalanced(text) {
  const open = []

  for (const sign of text) {
    if (['(', '[', '{'].includes(sign)) open.push(sign)
    if (pairs.has(sign) && open.pop() !== pairs.get(sign)) return false
  }

  return open.length === 0
}

console.log(isBalanced('sum(list[0], { a: 1 })'))
console.log(isBalanced('sum(list[0)]'))
console.log(isBalanced('sum(list'))
```

```text
true
false
false
```

Every opening bracket goes on the pile. For a closing one, we take the top one off and check whether it fits. The second text is wrong because `(` is still on the pile at the end. The third too, and there also nothing was closed.

## Queue: the first one first

A queue is fair. Who comes first is served first:

```js title="queue.js"
const waiting = []

waiting.push('Amina')
waiting.push('Rafael')
waiting.push('Lucia')

console.log(waiting.shift())
console.log(waiting.shift())
console.log(waiting)
```

```text
Amina
Rafael
[ 'Lucia' ]
```

`push` adds at the end, and `shift` takes from the front. Printers, messages and [background jobs](/en/backend/background-jobs-and-queues/) work in this way.

One thing to know: after a `shift`, all the others have to move up by one place, at least in principle. With some hundred items, that does not matter. If your queue has hundreds of thousands and is slow, do not remove anything, and only remember the place of the next one.

```mermaid title="Same data, other end"
flowchart LR
  subgraph S["Stack"]
    direction LR
    A1["1"] --- A2["2"] --- A3["3: out first"]
  end
  subgraph Q["Queue"]
    direction LR
    B1["1: out first"] --- B2["2"] --- B3["3"]
  end
```

## Set: each thing only once

A `Set` is a collection without doubles. And it can say very quickly whether something is in it:

```js title="sets.js"
const monday = new Set(['Amina', 'Tom', 'Amina', 'Lucia'])
const tuesday = new Set(['Tom', 'Rafael'])

console.log(monday.size)
console.log(monday.has('Tom'))
console.log(monday.intersection(tuesday))
console.log(monday.union(tuesday).size)
console.log(monday.difference(tuesday))
```

```text
3
true
Set(1) { 'Tom' }
4
Set(2) { 'Amina', 'Lucia' }
```

Amina was added twice, but counts once. The last three lines compare two sets: who was there on **both** days, how many came **at all**, and who was there **only** on Monday.

The most common use fits on one line. Remove doubles from a list:

```js
const unique = [...new Set(['tea', 'rice', 'tea'])]
console.log(unique) // [ 'tea', 'rice' ]
```

Why not simply use `includes` on an array? Because `includes` goes through the whole list. `has` goes directly to the right place. For ten items it is the same, for a hundred thousand it is not.

> [!NOTE]
> Two objects that look alike are **different** for a `Set`, because it compares objects as `===` does. `new Set([{ id: 1 }, { id: 1 }])` has two entries. Put the ids in it instead.

## Map: a value for each key

A `Map` connects a **key** with a **value**. The classic use is counting:

```js title="count.js"
function countWords(text) {
  const counts = new Map()
  for (const word of text.toLowerCase().split(' ')) {
    counts.set(word, (counts.get(word) ?? 0) + 1)
  }
  return counts
}

const counts = countWords('the tea and the rice and the rain')
console.log(counts)
console.log(counts.get('the'))
```

```text
Map(5) { 'the' => 3, 'tea' => 1, 'and' => 2, 'rice' => 1, 'rain' => 1 }
3
```

For each word: take the number so far, or 0 if there is none, add one, and write it back.

The other important use is to look something up by its id, as in [Big O](/en/programming/big-o/): `new Map(users.map(user => [user.id, user]))`.

### Map or object?

An object also has names and values. The difference:

| | Object | `Map` |
|---|---|---|
| The names | Known when you write the code: `title`, `price` | Come from the data: words, ids |
| Keys | Text (or symbols) | Anything, also numbers and objects |
| How many? | `Object.keys(o).length` | `map.size` |
| As JSON | Directly | Must be turned into something else first |

There is a real trap with objects. They have some names from the beginning, although you did not write them:

```js
const plain = {}
console.log(plain['constructor'] === undefined) // false
console.log(new Map().get('constructor') === undefined) // true
```

If you count words with an object and somebody writes the word "constructor", you get nonsense. A `Map` is really empty.

## How do they work so quickly?

`Set` and `Map` calculate from the key a place where it must be. This calculation is called a [hash](/glossary/#hash). Then they look only there. Imagine a cloakroom with numbers: nobody goes through all the coats. The person takes your number and goes to the right hook.

| Task | Array | `Set` or `Map` |
|---|---|---|
| Is it in there? | O(n) | O(1) on average |
| Add at the end | O(1) | O(1) on average |
| Give me number 5 | O(1) | Not made for that |

JavaScript also guarantees that you get the items of a `Set` or `Map` in the order in which you added them. In other languages, this is not always so.

## Common mistakes

- **`map['key'] = value`.** That looks right, but it does not put anything into the `Map`. Use `set` and `get`.
- **`length` instead of `size`** with a `Set` or `Map`. You get `undefined`.
- **Expecting that a `Set` recognises equal objects.**
- **`JSON.stringify(new Map(...))`.** You get `{}`, and your data is gone. Use `[...map]` or `Object.fromEntries(map)`.
- **Always an array, out of habit.** Ask the question from the table at the top.

## Summary

- Stack: the last one first. Good for undo and for things inside each other.
- Queue: the first one first. Good for work that waits.
- Set: each thing once, and a quick "is it in there?".
- Map: a value for each key, and quick to find.
- The right structure makes the code shorter **and** faster.

## Check yourself

> [!QUESTION] A drawing program needs an "Undo" button. Which structure fits?
>
> - [ ] A queue
> - [x] A stack
> - [ ] A set
>
> The last action must be taken back first. With a queue, "Undo" would remove your very first line.

> [!QUESTION] You want to know how many different visitors came today, from a list with many repeated ids. What is the simplest way?
>
> - [x] `new Set(ids).size`
> - [ ] `ids.length`
> - [ ] Sort the list and take the last id
>
> A set keeps every id only once. `length` counts the repeated ones too.

> [!QUESTION] Why is a `Map` better than an object for counting words that people type?
>
> - [ ] It sorts the words by itself
> - [ ] An object can hold only a few names
> - [x] An object already has some names, and one of them could be typed
>
> `constructor` is one of them. In a `Map`, there is only what you have put in. It does not sort: it keeps the order in which you added things.

> [!QUESTION] A restaurant shows orders to the kitchen. In which order should they be worked on, and with which structure?
>
> - [ ] The newest first, with a stack
> - [x] The oldest first, with a queue
> - [ ] In any order, with a set
>
> With a stack, the first guests could wait forever if new orders keep coming. A queue is fair.

**Next:** your programs work and are fast enough. Can somebody else read them? [Clean Code](/en/programming/clean-code/).

**Read more:** MDN's guide to [`Map` and `Set`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Keyed_collections).
