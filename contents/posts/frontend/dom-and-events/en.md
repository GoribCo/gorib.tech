---
title: "The DOM and Events: Make Your Page React"
description: "Build a small expense list that adds, deletes and remembers entries. Learn to find elements, change them, listen for clicks and forms, and show what people type safely."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [javascript, dom, web, beginners]
draft: true
---

You can write JavaScript that calculates something. But your visitors do not open the Console. They click buttons, fill in fields, and expect the page to answer.

In this post you build a small app for that: a list of expenses. You type what you bought and how much it was, the entry appears, and the total changes. Entries can be deleted, and they are still there after a reload.

You should know variables, functions, arrays and objects. If not, start with [JavaScript Basics](/en/programming/javascript-basics/).

## What the DOM is

When the browser reads your HTML, it builds a model of the page in its memory: a tree of objects, one for each element. This is the **DOM** (Document Object Model).

```mermaid title="A small page as a tree"
flowchart TD
  A[document] --> B[body]
  B --> C[h1]
  B --> D[form]
  B --> E[ul]
  E --> F[li]
  E --> G[li]
```

JavaScript does not change your HTML file. It changes this tree, and the browser immediately shows the new state. That is why the Elements panel in DevTools can look different from the file you wrote.

## Find, change, listen

Nearly everything you do with a page is one of three things. Try them in the Console of any page.

**Find** an element with a CSS selector:

```js
const heading = document.querySelector('h1')
const links = document.querySelectorAll('a')
```

`querySelector` gives you the **first** match, or `null` if there is none. `querySelectorAll` gives you all of them as a list.

**Change** it:

```js
heading.textContent = 'Hello from JavaScript'
heading.classList.add('big')
```

`textContent` is the text inside. `classList` adds and removes classes, so the look stays in your CSS, where it belongs.

**Listen** for something that happens:

```js
heading.addEventListener('click', () => {
  console.log('Somebody clicked the heading')
})
```

An **event** is something that happens on the page: a click, a key, a form that is sent. `addEventListener` takes the name of the event and a function. The browser keeps the function and runs it **later**, each time the event happens.

## The page

Make a folder with three files. The HTML has a form, an empty list and a place for the total:

```html title="index.html"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My expenses</title>
  <link rel="stylesheet" href="style.css">
  <script src="script.js" defer></script>
</head>
<body>
  <h1>My expenses</h1>

  <form id="form">
    <label for="name">What did you buy?</label>
    <input id="name" name="name" required>

    <label for="amount">How much was it?</label>
    <input id="amount" name="amount" type="number" min="0.01" step="0.01" required>

    <button type="submit">Add</button>
  </form>

  <ul id="list"></ul>
  <p>Total: <strong id="total">0.00</strong> euros</p>
</body>
</html>
```

The list is empty on purpose: JavaScript will fill it. The `id` of each element is how the script finds it.

A few lines of CSS are enough:

```css title="style.css"
body {
  max-width: 30rem;
  margin: 0 auto;
  padding: 1.5rem;
  font-family: system-ui, sans-serif;
}

label {
  display: block;
  margin-top: 1rem;
}

input,
button {
  padding: 0.5rem;
  font: inherit;
}

form button {
  display: block;
  margin-top: 1rem;
}

li {
  margin: 0.5rem 0;
}
```

## One idea before the code

You could add a line to the list on every submit, and remove that line on every delete, and change the total each time in both places. It works at first. But with each new feature there are more places to keep in step, and soon the list says one thing and the total another.

There is a simpler way:

1. Keep the **data** in one place: an array of expenses.
2. Write **one** function that draws the page from the data.
3. When something happens, change the data and draw again.

```mermaid title="One direction, every time"
flowchart LR
  A[Something happens] --> B[Change the data]
  B --> C[Draw the page]
  C --> A
```

Remember this picture. Frameworks such as React are built on the same idea.

## The code

```js title="script.js"
const form = document.querySelector('#form')
const list = document.querySelector('#list')
const total = document.querySelector('#total')

let expenses = JSON.parse(localStorage.getItem('expenses')) ?? []

function render() {
  list.replaceChildren()

  for (const expense of expenses) {
    const item = document.createElement('li')
    item.textContent = `${expense.name}: ${expense.amount.toFixed(2)} euros `

    const remove = document.createElement('button')
    remove.type = 'button'
    remove.textContent = 'Delete'
    remove.setAttribute('aria-label', `Delete ${expense.name}`)
    remove.addEventListener('click', () => {
      expenses = expenses.filter(other => other !== expense)
      update()
    })

    item.append(remove)
    list.append(item)
  }

  let sum = 0
  for (const expense of expenses) sum += expense.amount
  total.textContent = sum.toFixed(2)
}

function update() {
  localStorage.setItem('expenses', JSON.stringify(expenses))
  render()
}

form.addEventListener('submit', event => {
  event.preventDefault()

  const data = new FormData(form)
  expenses.push({ name: data.get('name'), amount: Number(data.get('amount')) })

  form.reset()
  document.querySelector('#name').focus()
  update()
})

render()
```

Let us go through it from the bottom to the top, in the order in which things happen.

### When the form is sent

`event.preventDefault()` stops what the browser would normally do with a form: send it to a server and load a new page. We want to handle it ourselves.

We listen for `submit` on the **form**, and not for `click` on the button. So it also works when somebody presses Enter in a field, and the browser first checks `required` and `min` for us. If a field is empty, our function does not even run.

`FormData` reads the fields by their `name`. The values are always text, so `Number()` makes a number out of the amount. Then we empty the form and put the cursor back into the first field, ready for the next entry.

### Change the data, then draw

`update` does two things after every change: it saves the list and calls `render`.

`localStorage` is a small store in the browser that survives a reload. It can keep only text, so `JSON.stringify` turns the list into text, and `JSON.parse` turns it back. On the very first visit there is nothing in it, and `?? []` starts with an empty list.

> [!NOTE]
> `localStorage` stays in this browser on this device. It is fine for a small list. Do not put passwords in it, because every script on your page can read it.

### Draw the page

`render` empties the list and builds it again, one `<li>` for each expense. `document.createElement` makes a new element, and `append` puts it into the page. Until you append it, nobody can see it.

Each Delete button gets its own function, which remembers **its** expense. On a click, `filter` keeps all the others.

All these buttons say "Delete". Someone who sees the page knows from the place which one belongs to what. Somebody with a screen reader hears only "Delete, Delete, Delete". The `aria-label` gives each one a full name: "Delete Rice".

This is the result:

![The app on a phone: two fields, an Add button, a list with rice and tea, each with a Delete button, and a total of 9 euros](expenses.png)

## Never put what people type into innerHTML

In many examples you will see a shorter way to add to a page:

```js
list.innerHTML = `<li>${expense.name}</li>` // Do not do this
```

`innerHTML` reads the text **as HTML**. Now imagine that the name is not "Rice" but this:

```html
<img src="x" onerror="alert('Hello')">
```

The browser makes an image, cannot load it, and runs the code in `onerror`. If the text came from another person, that person just ran their program on your visitor's page. This attack is called **cross-site scripting** (XSS).

With `textContent`, the same text is only text. It appears in the list with all its brackets, and nothing runs. So use `textContent` for everything that comes from people or from another server.

## Common mistakes

- **The script runs too early.** `querySelector` gives `null`, and you see `Cannot read properties of null`. Load the script with `defer`, so that the page is there first.
- **Calling the function instead of handing it over.** `addEventListener('click', save())` runs `save` at once. Write `save` without the brackets.
- **Forgetting `preventDefault` on a form.** The page reloads, and your entry flashes up and is gone.
- **Making a `<div>` clickable.** It cannot be reached with the keyboard. Use a `<button>`, which can do all of this already.
- **Reading a field too early.** `const name = input.value` at the top of the script reads the empty field once. Read it inside the event function.
- **Changing the page in many places.** Change the data, then draw.

## Make it your own

Try one of these. Each needs only what you know now:

1. Show a message such as "No expenses yet" when the list is empty.
2. Add a category with a `<select>`, and show it in each line.
3. Show the total in a different colour above a limit, with `classList.toggle('over', sum > 50)`.

## Summary

- The DOM is the browser's model of the page. Change it, and the page changes.
- `querySelector` finds, `textContent` and `classList` change, and `addEventListener` listens.
- Listen for `submit` on the form, and call `preventDefault()`.
- Keep the data in one place and draw the page from it.
- Text from people goes into `textContent`, never into `innerHTML`.

## Check yourself

> [!QUESTION] Why does the app listen for `submit` on the form, and not for `click` on the button?
>
> - [ ] Buttons cannot have events
> - [ ] `submit` is faster
> - [x] It also catches Enter, and runs only when the fields are valid
>
> A form can be sent in several ways, and `submit` covers them all. The browser also checks rules such as `required` before it sends the event.

> [!QUESTION] What is wrong with `button.addEventListener('click', save())`?
>
> - [x] `save` runs at once, and not on the click
> - [ ] The event must be called `onclick`
> - [ ] Nothing, it is the normal way
>
> The brackets call the function immediately, and its result is handed to the browser. Hand over the function itself: `save`.

> [!QUESTION] A user's name should appear on the page. What is the safe way?
>
> - [ ] `box.innerHTML = name`
> - [x] `box.textContent = name`
> - [ ] Both are safe if the name is short
>
> `innerHTML` would treat the name as HTML, and a name can contain code. `textContent` always shows it as plain text.

> [!QUESTION] You delete an entry, and it disappears from the page. After a reload it is back. What is the likely reason?
>
> - [ ] The browser needs a restart
> - [ ] `querySelector` found the wrong element
> - [x] The page was changed, but the saved data was not
>
> The page is drawn from the data after a reload. If only the DOM changed, the old list is still in `localStorage`. That is why every change goes through one function that saves and draws.

**Next:** your data comes from the person in front of the screen. Often it comes from a server: [Fetching Data](/en/frontend/fetching-data/).

**Read more:** MDN's [DOM scripting introduction](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/DOM_scripting) and [introduction to events](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Events), and OWASP on [cross-site scripting](https://community.owasp.org/attacks/xss/).
