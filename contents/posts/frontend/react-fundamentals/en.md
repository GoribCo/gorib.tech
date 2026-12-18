---
title: "React Fundamentals: Build a Page from Components"
description: "Build the expense list again, this time with React. Learn components, JSX, props, state, events and lists, and why many teams prefer this way of working."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [react, javascript, typescript, beginners]
draft: true
---

In [The DOM and Events](/en/frontend/dom-and-events/) you built an expense list by hand. After every change, you emptied the list, made new elements and put them into the page. For one list that is fine. With twenty parts that depend on each other, you spend your day telling the browser **how** to change the page.

**React** turns this around. You describe **what** the page should look like for your data, and React works out which parts to change. Many companies use it, so it is worth learning. And the ideas here, components and state, are the same in Vue, Svelte and others.

You should know [JavaScript](/en/programming/javascript-basics/), the DOM, and a little [TypeScript](/en/programming/typescript-basics/).

## Start a project

React needs a tool that turns your files into something the browser understands. We use **Vite**:

```bash
npm create vite@latest expenses-react -- --template react-ts
cd expenses-react
npm install
npm run dev
```

If Vite asks questions, the suggested answers are fine. Open the address that it shows, usually `http://localhost:5173`. When you save a file, the page changes at once. This post was tested with React 19.3 and Vite 8.4.

Vite has made an example page. Delete the content of `src/App.tsx`, and replace the content of `src/index.css` with the styles from the DOM post or your own. The [Vite part](/en/frontend/build-tools-vite/) of this roadmap explains what the tool does.

## Components: functions that describe a part of the page

A **component** is a function that returns what should be on the page:

```tsx title="src/App.tsx"
export default function App() {
  return (
    <main>
      <h1>My expenses</h1>
      <p>No expenses yet.</p>
    </main>
  )
}
```

This mixture of HTML and JavaScript is called **JSX**. (The file ends in `.tsx`: TypeScript with JSX.) It looks like HTML, with a few differences:

- Inside braces `{ }` you can write JavaScript: `{expense.name}`.
- `class` is written `className`, and `for` is written `htmlFor`, because the short words already mean something in JavaScript.
- Every element must be closed: `<input />`.
- A component returns **one** element with everything in it. If you do not want an extra box, use `<>` and `</>`.

The names of components start with a capital letter. That is how React tells `<ExpenseItem>` from a normal `<li>`.

## Props: hand something in

One line of the list becomes its own component:

```tsx title="src/ExpenseItem.tsx"
export type Expense = {
  id: string
  name: string
  amount: number
}

type Props = {
  expense: Expense
  onDelete: () => void
}

export function ExpenseItem({ expense, onDelete }: Props) {
  return (
    <li>
      {expense.name}: {expense.amount.toFixed(2)} euros{' '}
      <button type="button" onClick={onDelete} aria-label={`Delete ${expense.name}`}>
        Delete
      </button>
    </li>
  )
}
```

**Props** are the parameters of a component. Here it gets an expense to show, and a function to call when somebody clicks Delete. The type `Props` says what must be handed in, so a forgotten prop is an error in your editor.

Notice what the component does **not** do: it does not delete anything. It does not even know that there is a list. It reports the click, and whoever uses it decides. That makes it easy to understand and to use elsewhere.

A component must not change its props. Data flows down, from the parent to the child, and events are reported up.

(`{' '}` is a space. JSX removes line breaks, so without it the button would stick to the text.)

## State: what the component remembers

A normal variable is forgotten when the function has finished, and changing it does not change the page. For things that can change, there is **state**:

```tsx
const [name, setName] = useState('')
```

`useState` gives you the current value and a function to change it. When you call `setName('Rice')`, React runs the component again with the new value and brings the page up to date. You never touch the DOM yourself.

Functions that start with `use` are called **hooks**. Call them at the top of a component, and never inside an `if` or a loop, because React recognises them by their order.

## Everything together

```tsx title="src/App.tsx"
import { useState } from 'react'
import { ExpenseItem, type Expense } from './ExpenseItem'

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0)

  function addExpense() {
    const expense = { id: crypto.randomUUID(), name, amount: Number(amount) }
    setExpenses([...expenses, expense])
    setName('')
    setAmount('')
  }

  return (
    <main>
      <h1>My expenses</h1>

      <form
        onSubmit={event => {
          event.preventDefault()
          addExpense()
        }}
      >
        <label htmlFor="name">What did you buy?</label>
        <input id="name" value={name} onChange={event => setName(event.target.value)} required />

        <label htmlFor="amount">How much was it?</label>
        <input
          id="amount"
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={event => setAmount(event.target.value)}
          required
        />

        <button type="submit">Add</button>
      </form>

      {expenses.length === 0 ? (
        <p>No expenses yet.</p>
      ) : (
        <ul>
          {expenses.map(expense => (
            <ExpenseItem
              key={expense.id}
              expense={expense}
              onDelete={() => setExpenses(expenses.filter(other => other.id !== expense.id))}
            />
          ))}
        </ul>
      )}

      <p>
        Total: <strong>{total.toFixed(2)}</strong> euros
      </p>
    </main>
  )
}
```

![The finished app: two fields, an Add button, a list with rice and tea, each with a Delete button, and the total](expenses.png)

Four places are worth a closer look.

### The fields show the state

`value={name}` writes the state into the field, and `onChange` writes what you type into the state. So the state always knows what is in the field, and to empty the field, you only set the state to `''`.

The amount stays a text while you type, and becomes a number only when the expense is added.

### Make a new list, do not change the old one

```tsx
setExpenses([...expenses, expense]) // right
expenses.push(expense) // wrong: the page does not change
```

`[...expenses, expense]` is a new list with everything from the old one, plus one. React compares the old value with the new one. If it is the same list, nothing seems to have happened, and the page stays as it is. The same is true for objects: `{ ...expense, amount: 7 }`.

### Lists need keys

`map` makes one `<ExpenseItem>` from each expense. The `key` tells React which line belongs to which expense, so that it can keep them apart when one is added or removed.

Use something that belongs to the data and never changes, such as an `id`. The position in the list is a bad key if items can be deleted or moved: the second item becomes the first, and React mixes up what belongs to them, for example what somebody has typed into a field.

### What can be calculated is not state

The total is no state. It is worked out from the list each time:

```tsx
const total = expenses.reduce((sum, expense) => sum + expense.amount, 0)
```

If it were a second state, you would have to update both at every change, and one day you would forget. Keep as little state as possible, and calculate the rest.

## What React does behind the scenes

```mermaid title="From a click to a new page"
flowchart LR
  A[Click] --> B[Set the state]
  B --> C[React runs the component again]
  C --> D[It compares the new description with the old one]
  D --> E[It changes only what is different]
```

It is the same circle as in the DOM post: something happens, the data changes, the page is drawn. The difference is that you no longer write the drawing yourself. And your input fields keep the cursor, because React leaves alone what has not changed.

React also protects you from one danger. Text in braces is always shown as text. If somebody types `<b>x</b>` as a name, it appears with its brackets and does nothing.

## Common mistakes

- **Changing state directly.** `expenses.push(…)` or `expense.amount = 7` does not update the page. Make a new list or object.
- **Calling the function at once.** `onClick={remove()}` runs while the page is drawn. Write `onClick={remove}` or `onClick={() => remove(id)}`.
- **Expecting the new value immediately.** After `setName('Rice')`, `name` still has the old value until the component runs again.
- **Hiding 0 by accident.** `{count && <p>…</p>}` shows a `0` on the page when `count` is 0. Write `{count > 0 && …}`.
- **One giant component.** If you must scroll to understand it, move a part out.

## Do you always need React?

No. A page with text and pictures, such as your profile page, is quicker and simpler with HTML and CSS. In our test, the finished app needed about 69 kB of compressed JavaScript, and most of that is React itself. It is worth it when a page has much to react to: many inputs, lists that change, parts that depend on each other.

## Summary

- A component is a function that returns a part of the page.
- Props come from outside and are not changed. State is what a component remembers.
- When you set state, React runs the component again and updates the page.
- Make new lists and objects instead of changing the old ones, and give lists a stable `key`.
- Calculate what you can, and keep the state small.

## Check yourself

> [!QUESTION] You call `expenses.push(newExpense)`, and nothing changes on the page. Why?
>
> - [ ] `push` does not work in TypeScript
> - [x] It is still the same list, and React was not told about a change
> - [ ] The component needs a `key`
>
> React updates when you call the set function with a new value. `setExpenses([...expenses, newExpense])` does both.

> [!QUESTION] Where should the total of a list be?
>
> - [x] Calculated from the list when the component runs
> - [ ] In its own state, updated after every change
> - [ ] In a global variable
>
> It follows from the list, so it can never be wrong if you calculate it. A second state can get out of step with the first.

> [!QUESTION] What is a good `key` for an expense?
>
> - [ ] Its position in the list
> - [ ] `Math.random()`
> - [x] An `id` that was made together with the expense
>
> A key must be unique and stay the same. Positions shift when something is deleted, and a random number is new each time, so React would rebuild every line.

> [!QUESTION] A child component wants to delete an item from a list that belongs to its parent. How?
>
> - [ ] It changes the list in its props
> - [x] It calls a function that the parent handed in
> - [ ] It searches for the element with `querySelector`
>
> Data goes down and events go up. The parent owns the list, so the parent changes it.

**Next:** your components can remember things. The next part is about sharing state between components and loading data from a server: [State and Data in React](/en/frontend/react-state-and-data/).

**Read more:** the official documentation is very good. Start with the [quick start](https://react.dev/learn) and [thinking in React](https://react.dev/learn/thinking-in-react).
