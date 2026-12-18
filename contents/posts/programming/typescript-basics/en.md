---
title: "TypeScript Basics: Find Mistakes While You Type"
description: "Add types to a small JavaScript program and see what TypeScript catches: typing mistakes, missing values and text that should be a number. And learn what it cannot check."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [typescript, javascript, programming, beginners]
draft: true
---

Here is a function that adds up expenses, and a list where one amount came from a form:

```js
function total(expenses) {
  let sum = 0
  for (const expense of expenses) sum += expense.amount
  return sum
}

console.log(total([{ amount: '6' }, { amount: 29 }])) // 0629
```

The answer should be 35. It is `0629`, because the first amount is a text. There is no error and no warning. Maybe you notice it, or maybe your customer does.

**TypeScript** is JavaScript with one addition: you say what kind of values you expect. A program then checks the whole code **before it runs**, and shows such mistakes right in your editor. Most job descriptions for frontend developers ask for it today.

You should know the [basics of JavaScript](/en/programming/javascript-basics/). Everything that you learned there stays true.

## Try it

The quickest way is the [TypeScript Playground](https://www.typescriptlang.org/play/) in your browser. For your own project, with Node.js installed:

```bash
mkdir expenses-ts
cd expenses-ts
npm init -y
npm pkg set type=module
npm install --save-dev typescript
npx tsc --init
```

The last line makes `tsconfig.json`, the settings. Leave `strict` on: without it, TypeScript overlooks many of the mistakes that you want to find. This post was tested with TypeScript 7.1.

TypeScript files end in `.ts`. Editors such as Visual Studio Code understand them at once and underline mistakes in red.

## Say what you expect

```ts title="expenses.ts"
type Expense = {
  name: string
  amount: number
  category?: string
}

function total(expenses: Expense[]): number {
  let sum = 0
  for (const expense of expenses) sum += expense.amount
  return sum
}

const list: Expense[] = [
  { name: 'Rice', amount: 6 },
  { name: 'Bus ticket', amount: 29, category: 'transport' },
]

console.log(total(list))
```

The new parts come after a colon:

- `type Expense = { … }` describes the shape of an object and gives it a name.
- `category?` with a question mark means that it can be missing.
- `expenses: Expense[]` says that the function wants a **list** of expenses.
- `: number` after the brackets says what the function gives back.

Check the code, then run it:

```text
$ npx tsc --noEmit
$ node expenses.ts
35
```

`tsc` is the checker. No answer means no mistakes. Newer versions of Node.js can run a `.ts` file directly. They simply ignore the types and do **not** check them, so you need both commands.

## What it finds

Now make some mistakes on purpose. These are the real messages:

**A typing mistake in a name**

```ts
sum += expense.amuont
```

```text
Property 'amuont' does not exist on type 'Expense'. Did you mean 'amount'?
```

In JavaScript you would get `NaN` somewhere on the page, and search for a while.

**The wrong kind of value**

```ts
total([{ name: 'Rice', amount: '6' }])
```

```text
Type 'string' is not assignable to type 'number'.
```

That is the bug from the beginning. "Not assignable" means "does not fit there".

**Something is missing**

```ts
total([{ name: 'Rice' }])
```

```text
Property 'amount' is missing in type '{ name: string; }' but required in type 'Expense'.
```

**Something may be missing**

```ts
const first: Expense = { name: 'Rice', amount: 6 }
first.category.toUpperCase()
```

```text
'first.category' is possibly 'undefined'.
```

We said ourselves that `category` can be missing. So TypeScript asks: what then? You must decide:

```ts
if (first.category) {
  console.log(first.category.toUpperCase())
}
```

Inside the `if`, TypeScript knows that there is a text. It follows your conditions and understands them.

## You do not have to write it everywhere

TypeScript works out most types by itself:

```ts
let count = 5
count = 'many' // Type 'string' is not assignable to type 'number'.
```

You never said that `count` is a number. It saw the 5. So write types at the **borders**: for what goes into a function, and for the shape of your data. Let TypeScript work out the rest. Types on every variable only make the code longer.

## Only these values

A value is often one of a few possible ones. Write them with `|`, which means "or":

```ts
type Status = 'loading' | 'done' | 'error'

let status: Status = 'lodaing'
```

```text
Type '"lodaing"' is not assignable to type 'Status'. Did you mean '"loading"'?
```

This is called a **union**. Your editor also offers the three values while you type. The same works with types: `string | null` is "a text or nothing".

## TypeScript and the page

With the DOM, you will meet these two messages on your first day:

```ts
const input = document.querySelector('#amount')
console.log(input.value)
```

```text
'input' is possibly 'null'.
Property 'value' does not exist on type 'Element'.
```

Both are right. Nobody guarantees that the element exists, and not every element has a `value`. Say what you expect, and handle the case that it is not there:

```ts
const input = document.querySelector<HTMLInputElement>('#amount')
if (input) console.log(input.value)
```

## What TypeScript cannot do

This is the part that many people learn the hard way: **types exist only while you write**. Before your code runs, they are removed. The browser gets normal JavaScript.

So TypeScript cannot check what arrives later, from a server or a form:

```ts
const data = JSON.parse('{"name":"Rice","amount":"6"}') as Expense
console.log(data.amount + 1) // 61
```

`as Expense` means "trust me". TypeScript does, and it is wrong: the amount is a text. There is no message at all.

For data from outside, check it while the program runs:

```ts
function toExpense(data: any): Expense {
  const amount = Number(data?.amount)
  if (typeof data?.name !== 'string' || Number.isNaN(amount)) {
    throw new Error('This is not an expense')
  }
  return { name: data.name, amount }
}
```

After this one door, the rest of your code can rely on the type. For larger data, there are packages that do this work, such as [Zod](https://zod.dev/).

`any` means "do not check this". It is acceptable here, at the door, because the function checks everything itself. Everywhere else, it switches off exactly the help that you wanted.

## Common mistakes

- **`any` to make an error disappear.** The error was a question. Answer it.
- **`as` in the same situation.** It does not change the value. It only tells the checker to be quiet.
- **The `!` sign** in `input!.value` says "this is never null". If you are wrong, the page breaks as before.
- **Believing that types replace tests.** TypeScript knows that the result is a number. Only a [test](/en/programming/testing-your-code/) knows that it is the **right** number.
- **Starting with complicated types.** You will see impressive puzzles online. For daily work, the things on this page go a very long way.

## Moving a project to TypeScript

You do not have to do it in one day. Every JavaScript file can stay as it is. Rename one file to `.ts`, repair what the checker finds, and go on with the next. Begin with the files that everything else uses.

## Summary

- TypeScript is JavaScript with types, checked before the code runs.
- Describe the shape of your data with `type`, and write types for what goes into your functions.
- `?` marks what can be missing, and `|` lists what is possible.
- Types disappear before the code runs. Check data from outside yourself.
- `any` and `as` switch the help off. Use them rarely.

## Check yourself

> [!QUESTION] A server sends `{"amount": "6"}`, and your code says `as Expense`, where `amount` is a number. What happens?
>
> - [ ] TypeScript shows an error when the data arrives
> - [ ] The text is turned into a number
> - [x] Nothing. The amount stays a text, and the mistake appears later
>
> Types are gone when the program runs, and `as` changes no values. Check data from outside with real code.

> [!QUESTION] Where are types most useful?
>
> - [x] For the parameters of functions and the shape of your data
> - [ ] On every variable
> - [ ] Only in very large projects
>
> Inside a function, TypeScript works out most types itself. At the borders, it needs to know what you expect, and there it finds the most mistakes.

> [!QUESTION] TypeScript says that `user.email` is possibly `undefined`. What is the best answer?
>
> - [ ] Write `user.email!`
> - [x] Decide what should happen when there is no email
> - [ ] Change the type to `any`
>
> The message is a question about a case that can really happen. The other two only silence it, and the case is still there.

> [!QUESTION] You run `node expenses.ts`, and it works. Is the code free of type mistakes?
>
> - [ ] Yes, Node.js would have stopped
> - [x] Not necessarily, because Node.js only ignores the types
> - [ ] Yes, if the file ends in `.ts`
>
> Node.js removes the types without looking at them. Only `tsc` (or your editor) checks them.

**Next:** with HTML, CSS, JavaScript and types, you are ready for the tool that most frontend teams work with: [React Fundamentals](/en/frontend/react-fundamentals/).

**Read more:** the official [TypeScript in 5 minutes](https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html), the [everyday types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html) in the handbook, and Node.js on [running TypeScript](https://nodejs.org/api/typescript.html).
