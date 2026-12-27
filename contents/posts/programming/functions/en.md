---
title: "Functions: Name a Piece of Work and Use It Again"
description: "Learn what goes in and what comes out, why a variable inside a function is invisible outside, how to hand a function to another one, and when to split one in two."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [functions, javascript, programming, beginners]
draft: true
---

You calculate the delivery cost in the cart. You need it again on the payment page, so you copy the five lines. Then the price changes. You repair one place, forget the other, and customers see two different numbers.

A **function** gives a piece of work a name. You write it once and call it wherever you need it. You have met functions in [JavaScript Basics](/en/programming/javascript-basics/). In this post you learn to build good ones.

You can run the examples in the Console of your browser.

## What goes in, what comes out

```js
function area(width, height) {
  return width * height
}

console.log(area(4, 3)) // 12
```

- `width` and `height` are **parameters**: names for what will be handed in.
- `4` and `3` are **arguments**: the values in this one call.
- `return` ends the function and hands back the result.

Think of a machine with an opening on the left and one on the right. Whoever uses it does not have to know what happens inside. This is the greatest strength of functions: you can **forget** the details and think about bigger things.

Two details about `return`:

```js
function sign(number) {
  if (number > 0) return 'positive'
  if (number < 0) return 'negative'
  return 'zero'
}
```

It ends the function **at once**. So the second line runs only if the first one was not true. And a function without `return` gives back `undefined`.

Showing and returning are different things. `console.log` shows a value to **you**. `return` gives it to the **program**, which can go on with it. Beginners often print a result inside the function, and then wonder why they cannot calculate with it.

## A function with options

Now the delivery cost. A parcel costs 4 at home and 12 abroad. Above 5 kg, it costs 3 more. Express doubles the price.

```js title="delivery.js"
function deliveryCost(weight, { express = false, country = 'home' } = {}) {
  if (weight <= 0) {
    throw new RangeError('weight must be more than 0')
  }

  let cost = country === 'home' ? 4 : 12
  if (weight > 5) cost += 3
  if (express) cost *= 2
  return cost
}

console.log(deliveryCost(2))
console.log(deliveryCost(8))
console.log(deliveryCost(8, { express: true }))
console.log(deliveryCost(2, { country: 'abroad', express: true }))
```

```text
4
7
14
24
```

Three things are new:

- **Options with names.** `deliveryCost(8, true, false)` would work too, but who knows what `true` means here? With an object, the call explains itself: `{ express: true }`.
- **Default values.** `express = false` means: if nobody says anything, use `false`. The `= {}` at the end does the same for the whole object, so that `deliveryCost(2)` works.
- **Checking first.** A weight of 0 makes no sense, so the function says so clearly, instead of returning a strange price.

And notice what the function does **not** do. It does not read a field on the page, and it does not print anything. So you can use it in the cart, on the payment page and in a [test](/en/programming/testing-your-code/).

## What happens inside stays inside

```js title="scope.js"
let visits = 0

function countVisit() {
  const message = 'Welcome'
  visits += 1
  return `${message}, visitor ${visits}`
}

console.log(countVisit())
console.log(countVisit())
console.log(message)
```

```text
Welcome, visitor 1
Welcome, visitor 2
ReferenceError: message is not defined
```

(The error is shortened.) `message` was made inside the function, so it exists only there. This is called **scope**: the area in which a name is known. The same is true for every pair of braces `{ }`, for example those of an `if` or a loop.

It is a protection. Two functions can both have a variable called `total`, and they do not disturb each other.

In the other direction, it works: `countVisit` can see and change `visits`, which was made outside. But be careful with that.

## Pure functions are easier

Compare the two:

| `area(4, 3)` | `countVisit()` |
|---|---|
| Always gives 12 | Gives something else each time |
| Changes nothing outside | Changes `visits` |
| You can test it with one line | You need to know what happened before |

A function like `area` is called **pure**: the same input always gives the same output, and nothing else happens. A change outside, such as writing a file or changing a page, is called a **side effect**.

A program without side effects would be useless, because nobody would ever see a result. But it helps to **separate** the two: many pure functions that calculate, and a few at the edge that read and write.

```mermaid title="Calculate in the middle, act at the edge"
flowchart LR
  A["Read the form<br/>(side effect)"] --> B["Calculate the price<br/>(pure)"]
  B --> C["Show the result<br/>(side effect)"]
```

If the price is wrong, you now know where to look.

## Hand over a function

In JavaScript, a function is a value, like a number or a text. So you can give it to another function:

```js title="callback.js"
function repeat(times, action) {
  for (let i = 1; i <= times; i += 1) {
    action(i)
  }
}

repeat(3, number => console.log(`Round ${number}`))
```

```text
Round 1
Round 2
Round 3
```

`repeat` knows how to repeat. **What** should be repeated, you tell it with a function. A function that is handed over in this way is called a **callback**. You already used some: `filter` and `map` take a function and call it for every item.

Pay attention to the brackets:

- `repeat(3, sayHello)` hands over the function.
- `repeat(3, sayHello())` calls it **immediately**, and hands over its result, usually `undefined`. You then see the error `action is not a function`.

You will find this mistake again with buttons on a page.

## Two ways to write it

```js
function double(number) {
  return number * 2
}

const doubleShort = number => number * 2
```

Both do the same here. A common habit: the long form for functions with a name that you use in several places, the arrow for short ones that you hand over directly. There is one practical difference: you can call the long form in lines **above** it, but not the arrow, because a `const` does not exist before its line.

## When should it be a function?

- **You are about to copy something.** If the same rule stands in two places, one of them will be forgotten.
- **You want to write a comment** such as "calculate the discount". Let the name say it: `discountFor(customer)`.
- **A piece is hard to read** in the middle of other things.

And when not? If two pieces of code only **look** alike, but have different reasons, leave them apart. The price for shipping and the price for gift wrapping may both be 4 today. Tomorrow only one of them changes.

A good function does **one thing**. A test for that: describe it in one sentence. If you need the word "and", it is probably two functions.

Its name should be a verb, or say what comes back: `sendInvoice`, `totalWeight`, `isEmpty`. Names like `doStuff` or `handle` tell nothing.

## Common mistakes

- **Printing instead of returning.** The next part of the program then gets `undefined`.
- **Calling instead of handing over**, because of `()` too much.
- **Changing what was handed in.** If a function changes an object that it received, the caller sees the change too. The [next part](/en/programming/arrays-and-objects/) shows why.
- **Many parameters in a row.** With more than two or three, use an object with names.
- **One function for everything**, with 100 lines.

## Summary

- A function gives a piece of work a name, so that you write and repair it only once.
- Values go in as arguments, and one result comes back with `return`.
- Names made inside are invisible outside.
- Pure functions are easy to test. Keep reading and writing at the edge.
- You can hand a function to another function.

## Check yourself

> [!QUESTION] A function ends with `console.log(total)` and has no `return`. What is in `x` after `const x = getTotal()`?
>
> - [ ] The total
> - [ ] The text that was printed
> - [x] `undefined`
>
> The value was shown on the screen, but not handed back. With `return total`, the program could go on with it.

> [!QUESTION] Why is `deliveryCost(8, { express: true })` better than `deliveryCost(8, true)`?
>
> - [x] Whoever reads it knows what `true` means
> - [ ] It runs faster
> - [ ] JavaScript allows only one parameter
>
> Both can work. But code is read more often than it is written, and a name saves a look into the function.

> [!QUESTION] You make a variable with `const` inside a function, and use it after the function. What happens?
>
> - [ ] You get the value from the last call
> - [x] You get an error, because the name is not known there
> - [ ] You get `null`
>
> The name exists only inside the function. If you need the value outside, hand it back with `return`.

> [!QUESTION] Which of these functions is pure?
>
> - [ ] One that saves an order in a file
> - [ ] One that gives back the current time
> - [x] One that turns grams into kilograms
>
> 1000 grams are always 1 kilogram, and nothing else changes. The current time is different with each call, and saving is a side effect.

**Next:** functions need something to work on: [Arrays and Objects](/en/programming/arrays-and-objects/).

**Read more:** MDN's guide to [functions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions).
