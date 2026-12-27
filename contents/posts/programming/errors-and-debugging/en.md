---
title: "Errors and Debugging: Find Out What Went Wrong"
description: "Read an error message without panic, follow a wrong value to the place where it began, pause a program with a debugger, and write errors that help."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [debugging, errors, javascript, beginners]
draft: true
---

Your program worked a minute ago. Now the screen is full of red text, or worse, there is no error and the answer is simply wrong. Many beginners start changing lines and hope that one of them helps.

There is a calmer way. **Debugging** means finding the cause of a [bug](/glossary/#bug) step by step, and it is a skill that you can learn like any other. In this post you read an error message, hunt down a wrong result, and pause a program to look inside it.

You need [Node.js](/en/programming/modules-and-npm/) to run the examples. Save each one in a file and start it with `node`.

## Three kinds of trouble

| Kind | What you see | Example |
|---|---|---|
| **Syntax error** | The program does not start | A missing `)` |
| **Runtime error** | The program starts, then stops with a message | Using a list that does not exist |
| **Logic error** | No message, but a wrong result | Adding where you should multiply |

The first two are the friendly ones, because the computer tells you where to look. The third is silent.

## Read the error message

This program should add up a shopping cart:

```js title="cart.js"
function lineTotal(item) {
  return item.price * item.quantity
}

function cartTotal(cart) {
  let total = 0
  for (const item of cart.items) {
    total += lineTotal(item)
  }
  return total
}

const cart = { itmes: [{ price: 5, quantity: 2 }] }
console.log(cartTotal(cart))
```

It stops:

```text
$ node cart.js

cart.js:7
  for (const item of cart.items) {
                          ^

TypeError: cart.items is not iterable
    at cartTotal (cart.js:7:27)
    at Object.<anonymous> (cart.js:14:13)
```

(Shortened: Node.js prints the full path of the file, and more lines that belong to Node.js itself.)

It looks like noise, but every part has a job:

- **`TypeError`** is the kind of error: a value is not of the type that the code needs.
- **`cart.items is not iterable`** is the message. "Iterable" means that you can go through it with `for … of`, like a list.
- **`cart.js:7:27`** is the place: file, line 7, character 27.
- The lines that start with `at` are the **stack trace**: which function called which. The newest is on top. `cartTotal` failed in line 7, and it was called from line 14.

Read the message first, then find the first line of the stack trace that names **your own** file.

Now ask: why is `cart.items` not a list? Line 7 is fine. The mistake is in line 13, where somebody typed `itmes`. So `cart.items` is `undefined`, which means "there is nothing here".

> [!IMPORTANT]
> The error shows where the program **noticed** the problem. The cause is often earlier.

These three names cover most of what you meet at the start:

| Name | What it usually means |
|---|---|
| `SyntaxError` | The code is not valid. Look for a missing bracket, quote or comma, also in the line before. |
| `ReferenceError` | You used a name that does not exist here. Check the spelling, and where the variable was made. |
| `TypeError` | The name exists, but the value is not what you think. Often it is `undefined`. |

## When there is no error

Here is a silent one:

```js title="total.js"
function cartTotal(items) {
  let total = 0
  for (const item of items) {
    total += item.price * item.quantity
  }
  return total
}

const items = [
  { name: 'Pen', price: 2, quantity: 3 },
  { name: 'Book', price: 12, qty: 1 },
]
console.log(cartTotal(items))
```

```text
$ node total.js
NaN
```

`NaN` means "not a number". We expected 18. Do not guess. Look at the values while the program runs, with one extra line at the start of the loop:

```js title="total.js (add this inside the loop)"
console.log({ item, total })
```

```text
{ item: { name: 'Pen', price: 2, quantity: 3 }, total: 0 }
{ item: { name: 'Book', price: 12, qty: 1 }, total: 6 }
NaN
```

The braces in `console.log({ item, total })` print the names together with the values, so you know which is which.

After the pen, the total is 6, which is right. So the trouble comes with the book, and now it is easy to see: it has `qty`, not `quantity`. `item.quantity` is `undefined`, and `12 * undefined` is `NaN`.

## A method that works every time

The same steps help with a bug in ten lines and in ten thousand:

```mermaid title="Repeat until the cause is clear"
flowchart TD
  A[Make the bug happen again] --> B[Say what you expected and what you got]
  B --> C[Guess one possible cause]
  C --> D[Check the guess by looking at values]
  D -->|Wrong guess| C
  D -->|Right guess| E[Repair the cause]
  E --> F[Run it again, and add a test]
```

1. **Make it happen again.** If you cannot repeat a bug, you cannot know that you repaired it. Write down the exact input.
2. **Say what you expected and what you got.** "It does not work" is not enough. "I expected 18 and got `NaN`" is.
3. **Make it smaller.** Remove everything that is not needed for the bug. With one item in the cart, there is less to look at.
4. **Cut the search in half.** Check a value in the middle of the program. If it is right there, the bug comes later. If it is wrong, the bug comes earlier. Repeat.
5. **Change one thing at a time.** If you change three things and the bug is gone, you do not know why.
6. **Repair the cause, not the sign.** Turning `NaN` into 0 at the end would hide the problem and charge nothing for the book.

If it worked yesterday, [Git](/en/cloud-devops/git-and-github/) can help: `git diff` shows what you changed since the last commit.

## Pause the program with a debugger

`console.log` shows what you asked for. A **debugger** stops the program in the middle and lets you look at everything.

In Visual Studio Code:

1. Open `total.js` and click to the left of the line number of `total += …`. A red dot appears. This is a **breakpoint**: the program will pause there.
2. Press `F5`, and choose Node.js if you are asked.
3. The program stops **before** it runs that line. The left side shows all variables and their values.
4. Press `F10` to run one line and stop again. Watch `total` change.
5. Press `F5` to go on to the next breakpoint, or to the end.

For code in a web page, the browser has the same tool. [Browser DevTools](/en/frontend/browser-devtools/) shows how to use it.

Which should you use? `console.log` is quick when you know which value you want to see. The debugger is better when you do not know yet, or when many values change.

## Write errors that help

You can also make errors yourself. The cart should not accept an item without a quantity, so let it say so:

```js title="total.js"
function cartTotal(items) {
  let total = 0
  for (const item of items) {
    if (!Number.isFinite(item.price) || !Number.isFinite(item.quantity)) {
      throw new TypeError(`"${item.name}" needs a price and a quantity`)
    }
    total += item.price * item.quantity
  }
  return total
}
```

`throw` stops the function and reports an error. `Number.isFinite` is true only for a normal number, so it catches `undefined` and `NaN`. With the book from before, you now get:

```text
TypeError: "Book" needs a price and a quantity
```

A silent bug has become a loud one, with the name of the item that caused it. A good message says what is wrong and which value it was about.

## Catch an error when you can do something about it

Some errors are normal. A user can give you a broken file, or the network can be down. `try` runs code that may fail, and `catch` runs if it does:

```js title="settings.js"
function readSettings(text) {
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error('The settings are not valid JSON', { cause: error })
  }
}

console.log(readSettings('{"theme":"dark"}'))

try {
  readSettings('{theme: dark}')
} catch (error) {
  console.log(error.message)
  console.log('Cause:', error.cause.message)
}
```

```text
{ theme: 'dark' }
The settings are not valid JSON
Cause: Expected property name or '}' in JSON at position 1 (line 1 column 2)
```

`JSON.parse` turns text into an object. When it fails, we throw a clearer error and keep the first one as its `cause`, so no information is lost.

Catch an error only if you can do something useful: try again, use another value, or tell the user. Otherwise let it go on. This is the version to avoid:

```js
try {
  saveOrder(order)
} catch (error) {
  // nothing here
}
```

The order is not saved, and nobody will ever know.

## When you are stuck

- **Explain the code out loud**, line by line, to a person or to an object on your desk. You often hear the mistake yourself.
- **Search for the message**, without your own file names and values.
- **Take a break.** Tired eyes read what should be there, not what is there.
- **Ask well.** Give the smallest code that shows the bug, what you expected, what you got, and the full error message as text.
- **An AI assistant** can explain a message and suggest causes. Treat each suggestion as a guess, and check it as in the method above. Do not paste passwords, keys or customers' data.

## Common mistakes

- **Not reading the message.** It often names the exact line.
- **Reading only the last line of the output.** In Node.js, the useful part is at the top of the error.
- **Changing code before you know the cause.** You can add a second bug while the first is still there.
- **Hiding errors** with an empty `catch`.
- **Leaving `console.log` lines behind.** Remove them when you are done.

## Summary

- An error message has a kind, a text, a place and a stack trace. Read them in that order.
- The place where a program fails is often not the place of the mistake.
- For a wrong result without an error, look at the values and cut the search in half.
- A debugger pauses the program and shows every variable.
- Throw clear errors early, and catch them only where you can do something useful.

## Check yourself

> [!QUESTION] An error says `TypeError: user.tags is not iterable` in line 40. What should you check first?
>
> - [ ] Whether line 40 has a missing bracket
> - [x] What value `user.tags` has, and where it came from
> - [ ] Whether Node.js is installed correctly
>
> The code in line 40 is valid, or the program would not have started. The value is not a list, and the reason is often in an earlier line.

> [!QUESTION] A long calculation gives a wrong result and no error. What is a good next step?
>
> - [x] Print a value from the middle and see if it is still right
> - [ ] Rewrite the whole calculation in a new way
> - [ ] Change several lines at once and run it again
>
> The value in the middle tells you which half contains the bug. A few such checks lead you to the exact line, even in a long program.

> [!QUESTION] Your page shows `NaN` as a price. Which repair is the best?
>
> - [ ] Show 0 whenever the result is `NaN`
> - [ ] Put the calculation in a `try` with an empty `catch`
> - [x] Find the value that is not a number, and refuse it with a clear error
>
> Showing 0 hides the problem, and the customer pays the wrong price. `NaN` also does not throw an error, so `catch` would never run.

> [!QUESTION] When does it make sense to catch an error?
>
> - [ ] Always, so that the program never stops
> - [x] When you can try again, use another value or tell the user
> - [ ] Never, because errors should always stop the program
>
> An error that is caught and ignored becomes a silent bug. If this part of the code cannot help, let the error reach a part that can.

**Next:** when you have repaired a bug, make sure that it stays away: [Testing Your Code](/en/programming/testing-your-code/).

**Read more:** [debugging in Node.js](https://nodejs.org/en/learn/getting-started/debugging), [debugging in Visual Studio Code](https://code.visualstudio.com/docs/debugtest/debugging), and the [list of JavaScript errors](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors) on MDN with an explanation of each.
