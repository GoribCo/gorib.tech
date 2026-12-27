---
title: "Objects, Composition and Inheritance"
description: "Objects protect their own rules. When a class helps, why deep family trees of classes break, and how to put behaviour together from small parts instead."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [programming, objects, design, javascript]
draft: true
---

You have a class `Report`. Then `PdfReport` comes. Then `EmailedPdfReport`. Then somebody wants a CSV report by email, and a PDF that is only saved. Now there are seven classes, all of them contain a little of the others, and nobody dares to change `Report`.

Object-oriented programming has a bad reputation in some places, and a holy one in others. Both have the same cause: **inheritance** is often explained as its heart. It is not. The heart is something simpler and more useful: an object looks after its own rules.

You need [Functions](/en/programming/functions/) and [Arrays and Objects](/en/programming/arrays-and-objects/). The examples are in JavaScript, but the ideas apply everywhere.

## The actual idea: protect the rules

A shopping basket as simple data:

```js
const basket = { items: [], total: 0 }
basket.items.push({ id: 'tea', price: 450, count: 2 })
// total is still 0. Somebody has to think of it.
```

Two things that must fit together (`items` and `total`), and every place in the program can break them. An object can prevent this:

```js title="basket.mjs"
export class Basket {
  #items = new Map()

  add(id, price, count = 1) {
    if (!Number.isInteger(count) || count < 1) throw new RangeError('count must be 1 or more')
    const old = this.#items.get(id)
    this.#items.set(id, { price, count: (old?.count ?? 0) + count })
  }

  get total() {
    let sum = 0
    for (const { price, count } of this.#items.values()) sum += price * count
    return sum
  }
}
```

- `#items` is **private**. From outside, nobody can reach it.
- There is only **one** way to add something, and it checks.
- `total` is calculated, so it can never be wrong. Setting it is refused: `Cannot set property total of #<Basket> which has only a getter`.

This is called **encapsulation**. The gain: if a total is wrong, you have to look in **one** file, and not in the whole program.

So the question for a class is: **which rule does it protect?** If you have no answer, you probably do not need one.

## When a class, and when not?

| Situation | Take |
|---|---|
| Data with rules that must always hold | A class |
| Something with a state over time (connection, basket, game) | A class |
| Data that only travel (an answer from an API) | A simple object |
| A calculation: something in, something out | A function |

`class PriceCalculator { calculate(price) { … } }` without any state of its own is a function in a costume. Write the function.

## Inheritance: "is a"

With `extends`, a class takes over everything from another:

```js
class NotFound extends Error { name = 'NotFound' }
```

This is a good example: a `NotFound` **is** an error, in every respect. Everything that works with errors works with it too.

But look at this:

```js
class History extends Array {
  addPage(page) { this.push(page) }
}
const history = new History()
history.addPage('/start')
history.length = 0          // oops, everything gone
```

We wanted a list to which one may only add. But we have inherited **everything** that an array can do, about 40 methods, including those that break our rule. A history is not an array. It **has** one.

### The test

May the child class be used **everywhere** where the parent class is expected, without surprises? The well-known counter-example: a square "is a" rectangle. But if a program sets the width of a rectangle and expects that the height stays the same, it gets a surprise with a square. So in this program, it is not one. This rule is called the **Liskov substitution principle**.

### Why deep trees break

- Whoever changes the parent changes all the children, including those that they do not know.
- To understand a class, you have to read five files.
- You can only divide in **one** direction. By format (PDF, CSV) or by way (email, file)? With inheritance, you must decide, and get `EmailedPdfReport`, `SavedPdfReport`, `EmailedCsvReport`, …

## Composition: "has a"

Instead of a family tree: small parts that are put together.

```mermaid title="Left: every combination a class. Right: parts to combine"
flowchart LR
  subgraph tree["Inheritance"]
    R["Report"] --> P["PdfReport"]
    R --> C["CsvReport"]
    P --> EP["EmailedPdfReport"]
    P --> SP["SavedPdfReport"]
    C --> EC["EmailedCsvReport"]
  end
  subgraph parts["Composition"]
    S["send(report)"] --> F["format:<br/>PDF, CSV, JSON"]
    S --> D["deliver:<br/>email, file, screen"]
  end
```

```js title="report.mjs"
const asCsv = report => report.rows.map(row => row.join(',')).join('\n')
const asJson = report => JSON.stringify(Object.fromEntries(report.rows))

const toScreen = text => console.log(text)
const toFile = path => text => writeFile(path, text)

const send = (report, { format, deliver }) => deliver(format(report))

send(report, { format: asCsv, deliver: toScreen })
send(report, { format: asJson, deliver: toFile('report.json') })
```

3 formats and 3 ways make 9 combinations, with 6 small functions. A fourth way is **one** more function, and no existing one is touched.

The history can be built in the same way:

```js
class History {
  #pages = []
  add(page) { this.#pages.push(page) }
  get last() { return this.#pages.at(-1) }
}
```

It **has** an array and shows only what is allowed.

> [!IMPORTANT]
> The rule of thumb is: **prefer composition to inheritance.** Inherit when a framework or the language asks for it (`Error`, a custom element), or if it is really an "is a" with one level.

## The same outside, different inside

Something remains that is really practical: several objects with the **same methods**. The rest of the program does not have to know which one it has:

```ts title="storage.ts"
interface Storage {
  save(name: string, data: Uint8Array): Promise<void>
  load(name: string): Promise<Uint8Array>
}
```

One implementation writes to the disk, one to an [object storage](/en/system-design/object-storage/), and one keeps everything in memory for the tests. This is called **polymorphism**, and it does not need a common parent class. In JavaScript, it is enough that the methods exist. In [TypeScript](/en/programming/typescript-basics/), an `interface` checks it. Go and Rust do not have class inheritance at all, and still have this.

It often saves a chain of `if (type === 'pdf') … else if (type === 'csv') …`, which has to be extended in every place.

## How large should an object be?

- It can be described in one sentence **without "and"**.
- Its methods use most of its private fields. If half of the methods use one half and the rest the other, there are two objects in it.
- Avoid `Manager`, `Helper` and `Utils`. Such names say that nobody knew what belongs in there.

And do not reach **through** objects: `order.customer.address.country.taxRate`. If the address changes its form, this breaks. Better: `order.taxRate()`.

## Common mistakes

- **Inheriting in order to save lines.** That is what functions are for.
- **A getter and a setter for every field.** Then nothing is protected any more, only longer.
- **More than two levels** of your own classes.
- **`instanceof` everywhere.** Often a missing method.
- **Classes for everything**, because it was like that in the textbook.

## Summary

- An object protects a rule: its data can be changed only in ways that are allowed.
- Without a state or a rule, a function is enough.
- Inheritance takes over everything, including what does not fit, and binds tightly.
- Put behaviour together from small parts.
- The same methods with different insides save long chains of `if`.

## Check yourself

> [!QUESTION] What is the most important advantage of a private field like `#items`?
>
> - [ ] It needs less memory
> - [x] Only the class itself can change it, so its rules always hold
> - [ ] It is encrypted
>
> If something is wrong with it, the mistake must be in this class. It is not a protection against attackers, but against accidents.

> [!QUESTION] `class Playlist extends Array`. What is the problem?
>
> - [ ] Arrays cannot be extended
> - [ ] It is too slow
> - [x] A playlist takes over all the methods of an array, including those that break its rules
>
> A playlist has a list of songs. With a private field and a few methods of its own, it shows only what makes sense.

> [!QUESTION] There are 4 formats and 5 ways of delivery. How many parts do you need with composition?
>
> - [x] 9
> - [ ] 20
> - [ ] 1
>
> 4 + 5 small functions, which can be combined freely. With inheritance, each of the 20 combinations would need a class.

> [!QUESTION] `class TaxCalculator` has one method and no fields. What would be simpler?
>
> - [ ] Two classes
> - [x] A function
> - [ ] A parent class `Calculator`
>
> Without a state and without a rule to be protected, the class brings only an additional `new`.

**Next:** the other great school of thought, and what you can take from it today: [Functional Programming Ideas](/en/programming/functional-programming/).

**Read more:** a list of [design patterns](https://refactoring.guru/design-patterns), many of which are composition with a name.
