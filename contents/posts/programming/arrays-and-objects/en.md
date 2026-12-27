---
title: "Arrays and Objects: Keep Data Together"
description: "Build a small library from lists and objects, find and sort what you need, and understand why changing a copy sometimes changes the original."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [arrays, objects, javascript, beginners]
draft: true
---

You want to store three books. With what you know, you could make `title1`, `year1`, `title2`, `year2` and so on. With three books it is ugly. With three hundred, it is impossible.

Data that belong together should be **together**. In JavaScript, two things do this: an **array** is a list in a certain order, and an **object** has values with names. You have seen both in [JavaScript Basics](/en/programming/javascript-basics/). Here you learn to combine them, to ask them questions, and to avoid the one trap that catches everybody.

## Which one?

Ask how you want to find something again:

| Question | Take |
|---|---|
| "The third one", "all of them", "in this order" | An array |
| "The title", "the price" | An object |
| "All books, and each one has a title and a year" | An array of objects |

The last form is the most common one by far. A page of search results, a chat, a cart: all are lists of objects.

## A small library

```js title="books.js"
const books = [
  { title: 'Night Trains', year: 2019, author: { name: 'Lucia' }, tags: ['travel'] },
  { title: 'Rice and Rain', year: 2023, author: { name: 'Amina' }, tags: ['food', 'travel'] },
  { title: 'Small Machines', year: 2021, tags: ['technology'] },
]
```

An object can contain other objects and arrays. To get something out, go step by step from the outside to the inside:

```js
console.log(books[1].author.name) // Amina
console.log(books[1].tags[0]) // food
```

Read it aloud: from the books, the one at place 1, its author, the author's name. Places are counted from 0, so `books[1]` is the second book.

The third book has no author. `books[2].author.name` would stop the program: `Cannot read properties of undefined (reading 'name')`. There is a careful way:

```js
console.log(books[2].author?.name ?? 'unknown') // unknown
```

`?.` means "go on only if there is something". `??` means "if there is nothing, take this". Use them where something may **really** be missing. If every book must have an author, an error is better than a hidden gap.

## Ask the list

You could answer each of these questions with a loop. But arrays have tools for it, and their names say what you want:

```js
books.find(book => book.year > 2020).title // Rice and Rain
books.some(book => book.tags.includes('food')) // true
books.every(book => book.year > 2020) // false
books.reduce((sum, book) => sum + book.tags.length, 0) // 4
```

| Tool | Gives you |
|---|---|
| `filter` | A new list with all the items that fit |
| `map` | A new list with something made out of each item |
| `find` | The **first** item that fits, or `undefined` |
| `some`, `every` | `true` or `false`: at least one, or all |
| `includes` | `true` if the value is in the list |
| `reduce` | One result from all items, here a sum |
| `toSorted` | A new list in another order |

Be careful with `find`: if nothing fits, you get `undefined`, and `.title` after it gives an error.

You can put several together. Read them from top to bottom like steps:

```js
const travelTitles = books
  .filter(book => book.tags.includes('travel'))
  .toSorted((a, b) => a.year - b.year)
  .map(book => book.title)

console.log(travelTitles) // [ 'Night Trains', 'Rice and Rain' ]
```

## Take apart and put together

Often you need only some of the values. **Destructuring** takes them out:

```js
const { title, year } = books[0]
console.log(title, year) // Night Trains 2019
```

And the three dots, called **spread**, put all the content of one thing into a new one:

```js
const newer = { ...books[0], year: 2026 }
const more = [...books, { title: 'Tea for Two', year: 2025, tags: [] }]

console.log(books[0].year, newer.year) // 2019 2026
console.log(books.length, more.length) // 3 4
```

The old book and the old list stay as they were. We made new ones with a small difference.

## The trap: a name is not a copy

Read this and guess what will be printed:

```js title="copy.js"
const original = { title: 'Rice and Rain', tags: ['food'] }

const same = original
same.title = 'Changed'
console.log(original.title)
```

```text
Changed
```

We changed `same`, and `original` changed too. The reason: a variable does not **contain** the object. It only points to it, like an address on a piece of paper. `const same = original` copies the address, not the house. Now two pieces of paper lead to the same house.

```mermaid title="Two names, one object"
flowchart LR
  A["original"] --> O["title: Changed<br/>tags: food"]
  B["same"] --> O
```

With numbers and texts, this does not happen. They are copied.

The same is true for functions. If you hand an object to a function and the function changes it, **your** object is changed.

### A copy, but only on the surface

The three dots make a real new object:

```js
const copy = { ...original }
copy.title = 'Only in the copy'
copy.tags.push('surprise')
console.log(original)
```

```text
{ title: 'Changed', tags: [ 'food', 'surprise' ] }
```

The title of the original stayed as it was. But the surprise is in its tags! The spread copied only the first level. In `tags` there was an address again, and both objects now point to the same list. This is called a **shallow copy**.

If you need a copy down to the bottom, use `structuredClone`:

```js
const deep = structuredClone(original)
deep.tags.push('only here')
console.log(original.tags) // [ 'food', 'surprise' ]
```

### What about `const`?

`const` protects the piece of paper, not the house. You cannot point the name to another object, but you can change what is inside the object.

### Comparing

Because of the addresses, this surprises many people too:

```js title="equal.js"
console.log('tea' === 'tea') // true
console.log(['tea'] === ['tea']) // false

const list = ['tea']
console.log(list === list) // true
```

For objects and arrays, `===` asks: is it **the same house**? Not: do both houses look alike?

## Which tools change the list?

| Changes the list | Makes a new one |
|---|---|
| `push`, `pop`, `shift`, `unshift` | `[...list, item]`, `slice` |
| `sort`, `reverse`, `splice` | `toSorted`, `toReversed`, `toSpliced` |

Changing is not forbidden. In a small loop that fills its own new list, `push` is perfectly fine. It becomes dangerous when **another** part of the program uses the same list and does not know about it.

A good rule: do not change what you were given. Make something new and return it.

## Common mistakes

- **Copying with `=`.** That gives you a second name, and not a copy.
- **`list.length` as the last place.** The last item is at `length - 1`, or simply `list.at(-1)`.
- **`sort` when you only want to look.** It also changes the original order. Use `toSorted`.
- **`map` without using the result.** If you only want to do something with each item, use `for...of`.
- **Two lists that must fit together**, one with titles and one with years. As soon as one is sorted, everything is wrong. Use one list of objects.

## Summary

- Arrays have an order, objects have names, and most data is a list of objects.
- `find`, `filter`, `map` and others say what you want, without a loop.
- A variable points to an object. `=` copies only the pointer.
- Spread copies one level, and `structuredClone` copies everything.
- Do not change what you were given.

## Check yourself

> [!QUESTION] `const b = a`, where `a` is an array. Then `b.push(5)`. What is in `a`?
>
> - [x] It has the 5 too
> - [ ] It is as before
> - [ ] There is an error because `b` is a `const`
>
> Both names point to the same list. `const` only prevents that `b` points to something else later.

> [!QUESTION] `const copy = { ...user }`, and then `copy.address.city = 'Lima'`. What happens to `user`?
>
> - [ ] Nothing, because `copy` is a new object
> - [x] Its city is now also Lima
> - [ ] It loses its address
>
> Spread copies only the first level. `address` is an object inside, and both share it. `structuredClone(user)` would separate them completely.

> [!QUESTION] You want to know whether at least one product is sold out. What fits best?
>
> - [ ] `map`
> - [ ] `every`
> - [x] `some`
>
> `some` gives `true` as soon as one item fits. `every` would ask whether all of them are sold out.

> [!QUESTION] You keep names in one array and phone numbers in another, at the same places. What is the danger?
>
> - [ ] Arrays can only contain one type of value
> - [x] If one list is sorted or loses an item, they no longer fit together
> - [ ] Two arrays need too much memory
>
> The connection exists only through the place, and nothing protects it. An object with name and number keeps together what belongs together.

**Next:** numbers have a trap of their own: [Why 0.1 + 0.2 Is Not 0.3](/en/programming/why-0-1-plus-0-2-is-not-0-3/). After that, look at [text](/en/programming/text-and-unicode/).

**Read more:** MDN's guides to [arrays](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Indexed_collections) and [objects](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Working_with_objects), and the [list of all array tools](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array).
