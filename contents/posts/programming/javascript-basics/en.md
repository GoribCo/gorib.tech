---
title: "JavaScript Basics: Your First Real Programs"
description: "Learn the part of JavaScript that you use every day: variables, text and numbers, decisions, functions, lists and objects, with a small program that adds up your expenses."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [javascript, programming, beginners]
draft: true
---

HTML says what is on a page, and CSS says how it looks. Neither can add two numbers, remember what a visitor typed, or decide what to show. For that you need a programming language, and the one that every browser understands is **JavaScript**.

In this post you write a small program that answers a real question: **where did my money go this month?** On the way you learn the parts of the language that you will use every day. You need no programming experience.

## Run your first line

Open any page in your browser, open the Console (right-click, **Inspect**, then **Console**), type this and press Enter:

```js
console.log('Hello!')
```

`console.log` prints something in the Console. You will use it all the time to see what your program is doing.

For more than a line or two, use a file. Make `index.html` and `script.js` in the same folder:

```html title="index.html"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>My expenses</title>
  <script src="script.js" defer></script>
</head>
<body>
  <h1>My expenses</h1>
</body>
</html>
```

Write the examples below into `script.js`, reload the page, and look at the Console. `defer` tells the browser to run the script after it has read the whole page.

In this post, the text after `//` shows what is printed. It is a **comment**: a note for people, which JavaScript ignores.

## Values have a type

A program works with **values**. These are the kinds you need first:

| Type | Examples | Use it for |
|---|---|---|
| String | `'rice'`, `"tea"` | Text, always in quotes |
| Number | `12`, `3.5` | Numbers, with a point and without quotes |
| Boolean | `true`, `false` | Yes or no |
| `undefined` | `undefined` | "No value has been given yet" |
| `null` | `null` | "Empty on purpose" |

The type decides what happens. With numbers, `+` adds. With text, it joins:

```js
console.log(5 + 1) // 6
console.log('5' + 1) // 51
console.log(Number('5') + 1) // 6
```

This matters because everything that people type into a page arrives as **text**, even if it looks like a number. `Number()` turns it into one.

## Give values a name

A **variable** is a name for a value:

```js
const currency = 'euros'
let total = 0

total = total + 12
total += 3
console.log(total) // 15
```

- `const` is for a name that always stays with the same value. Use it by default.
- `let` is for a name that gets a new value later, such as a running total.

The `=` sign does not mean "is equal to". It means "put the value on the right into the name on the left". `total += 3` is a short way to write `total = total + 3`.

If you try to change a `const`, you get an error: `Assignment to constant variable.` That is helpful. It stops you from changing something by accident. In older code you will also see `var`. It has surprising rules, so do not use it in new code.

To put values into a text, use **backticks** and `${ }`:

```js
console.log(`You spent ${total} ${currency}.`) // You spent 15 euros.
```

The backtick is its own key and not a normal quote. Where it is depends on your keyboard.

## Make decisions

`if` runs code only when something is true:

```js
const budget = 10

if (total > budget) {
  console.log('Over budget') // Over budget
} else {
  console.log('All good')
}
```

You can compare with `>`, `<`, `>=`, `<=`, `===` (the same) and `!==` (not the same). To combine questions, use `&&` (and), `||` (or) and `!` (not).

Always compare with **three** equal signs. With two, JavaScript first tries to make the types fit, and the results can surprise you:

```js
console.log(5 == '5') // true
console.log(5 === '5') // false
```

## Functions: name a piece of work

A **function** is a piece of code with a name. You write it once and use it as often as you like:

```js
function formatPrice(amount) {
  return `${amount.toFixed(2)} euros`
}

console.log(formatPrice(3.5)) // 3.50 euros
console.log(formatPrice(12)) // 12.00 euros
```

`amount` is a **parameter**: a name for what you hand in. `return` hands the result back. `toFixed(2)` is a tool that every number has. It makes a text with two digits after the point.

A function without `return` gives back `undefined`. If your result is `undefined`, a missing `return` is the first thing to look for.

There is also a short form, the **arrow function**. This one does the same:

```js
const formatShort = amount => `${amount.toFixed(2)} euros`
console.log(formatShort(3.5)) // 3.50 euros
```

When there is only one expression after the arrow, its result is returned without the word `return`. You will see this form a lot in the next section.

## Lists and objects

An **array** is a list of values:

```js
const drinks = ['tea', 'coffee', 'water']

console.log(drinks[0]) // tea
console.log(drinks.length) // 3

drinks.push('juice')
console.log(drinks.length) // 4
```

Counting starts at **zero**, so the first item is `drinks[0]`. `push` adds an item to the end.

An **object** keeps several values that belong together, each with a name:

```js
const lunch = { name: 'Lunch', category: 'food', amount: 8.5 }

console.log(lunch.name) // Lunch
console.log(lunch.price) // undefined
```

There is no `price` in this object, so you get `undefined`, and not an error. A typing mistake in a name can therefore stay hidden for a while.

Most data in real programs is a list of objects, and so are our expenses:

```js
const expenses = [
  { name: 'Rice', category: 'food', amount: 6 },
  { name: 'Bus ticket', category: 'transport', amount: 29 },
  { name: 'Lentils', category: 'food', amount: 4.5 },
  { name: 'Train', category: 'transport', amount: 18 },
  { name: 'Notebook', category: 'study', amount: 3 },
]
```

## Go through a list

`for...of` does something with every item:

```js
let sum = 0

for (const expense of expenses) {
  sum += expense.amount
}

console.log(sum) // 60.5
```

The code between the braces runs five times, and each time `expense` is the next object.

For two very common jobs, arrays have tools of their own. `filter` keeps some of the items, and `map` makes something new out of every item:

```js
const food = expenses.filter(expense => expense.category === 'food')
console.log(food.length) // 2

const names = food.map(expense => expense.name)
console.log(names.join(', ')) // Rice, Lentils
```

Both take a function and run it for every item. Both give you a **new** list, and the old one stays as it was.

## Put it together

Now the question from the beginning: where did the money go? We want a total for each category.

```js title="script.js"
function totalsByCategory(list) {
  const totals = {}

  for (const item of list) {
    const before = totals[item.category] ?? 0
    totals[item.category] = before + item.amount
  }

  return totals
}

const totals = totalsByCategory(expenses)

for (const [category, amount] of Object.entries(totals)) {
  console.log(`${category}: ${formatPrice(amount)}`)
}
```

```text
food: 10.50 euros
transport: 47.00 euros
study: 3.00 euros
```

Three things are new here:

- `totals[item.category]` uses a **variable** as the name. If the category is `'food'`, it means `totals.food`.
- `?? 0` means "if there is nothing yet, use 0". The first time we see a category, it has no total.
- `Object.entries` turns the object into a list of pairs, so that you can go through it.

Read the function slowly and say what happens for each of the five expenses. If you can do that, you understand most of this post.

**Now change it yourself:** add an expense. Then print only the categories above 10 euros. Then find the most expensive item, with a loop and an `if`.

## When it does not work

Errors are normal. Professional developers see them all day. Read the message in the Console, and look at the line it names:

| Message | Usual reason |
|---|---|
| `total is not defined` | A typing mistake in a name, or the variable was made inside other braces. |
| `Cannot read properties of undefined (reading 'name')` | The thing before `.name` does not exist. Print it with `console.log`. |
| `x is not a function` | You call something that is not a function. Check the spelling. |
| `Unexpected token` | A bracket, quote or comma is missing or too much, often on the line above. |

If there is no error but the result is wrong, print the values on the way: `console.log(item, before)`. You will usually see the step where reality and your idea part ways.

## Common mistakes

- **`=` instead of `===` in an `if`.** `if (total = 0)` does not compare. It sets `total` to 0.
- **Adding text to numbers.** `'5' + 1` is `'51'`. Turn what people type into numbers first.
- **Forgetting `return`.** Then the function works, but nobody gets the result.
- **Starting to count at 1.** The last item of a list is at `length - 1`, or simply `list.at(-1)`.
- **Trusting decimals completely.** `0.1 + 0.2` is `0.30000000000000004`. [Here is why](/en/programming/why-0-1-plus-0-2-is-not-0-3/). For real money, many programs count in whole cents.
- **Copying code without changing it.** You learn when you change something, guess what will happen, and look.

## Summary

- Values have types. Text in quotes and numbers behave differently with `+`.
- Use `const` by default, and `let` when the value changes.
- `if` decides, functions name a piece of work, and `return` hands back the result.
- Arrays are lists, objects are values with names, and most data is a list of objects.
- `for...of` goes through a list, `filter` picks items, and `map` makes new ones.

## Check yourself

> [!QUESTION] A visitor types `5` into a field, and your code does `value + 10`. What do you get?
>
> - [ ] `15`
> - [x] `'510'`
> - [ ] An error, because the types are different
>
> What people type arrives as text, and `+` with a text joins. `Number(value) + 10` gives 15.

> [!QUESTION] A function calculates the right sum, but `console.log(getSum())` prints `undefined`. What is missing?
>
> - [ ] `const` in front of the function
> - [ ] A parameter
> - [x] `return`
>
> Without `return`, the result stays inside the function, and the caller gets `undefined`.

> [!QUESTION] `const colours = ['red', 'green', 'blue']`. What is `colours[1]`?
>
> - [x] `'green'`
> - [ ] `'red'`
> - [ ] `undefined`
>
> Counting starts at 0: `colours[0]` is `'red'`, and `colours[1]` is `'green'`. You get `undefined` only for a place that does not exist, such as `colours[3]`.

> [!QUESTION] You want a new list with only the expenses above 10 euros. Which tool fits?
>
> - [ ] `map`
> - [x] `filter`
> - [ ] `push`
>
> `filter` keeps the items for which your function says `true`. `map` gives you a list of the same length with something new for each item, and `push` adds an item.

**Next:** so far, your results appear only in the Console. The next part puts them on the page and reacts to clicks: [The DOM and Events](/en/frontend/dom-and-events/).

**Read more:** MDN's [Dynamic scripting with JavaScript](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting) and its [JavaScript guide](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide), and the free book [The Modern JavaScript Tutorial](https://javascript.info/).
