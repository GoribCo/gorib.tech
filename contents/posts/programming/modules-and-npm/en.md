---
title: "Modules and npm: Split Your Code and Use What Others Wrote"
description: "Split one long script into modules with import and export, run JavaScript with Node.js, install your first package with npm, and understand package.json and node_modules."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [javascript, npm, nodejs, tools, beginners]
draft: true
---

Your `script.js` has grown to 400 lines. You search for one function, you are afraid to rename a variable, and for the next project you copy half of the file. At the same time, you spend an evening on a problem that thousands of people have solved before.

**Modules** help with the first problem: they split code into files with clear borders. **npm** helps with the second: it installs code that other people share. Together they are the base of every modern JavaScript project.

You need the command line for this part. If it is new to you, read [The Command Line for Beginners](/en/operating-systems/command-line-basics/) first.

## JavaScript without a browser

So far, the browser ran your JavaScript. **Node.js** is a program that runs it on your computer, without a page. Developer tools are built with it, and npm comes with it.

Install the **LTS** version from [nodejs.org](https://nodejs.org/en/download). LTS means "long-term support": it gets repairs for a long time. Then open a **new** terminal and check:

```text
$ node --version
v24.12.0
$ npm --version
11.9.0
```

Your numbers may be higher.

## Start a project

```bash
mkdir expenses
cd expenses
npm init -y
npm pkg set type=module
npm pkg set scripts.start="node main.js"
```

`npm init -y` writes a file called `package.json`, which describes your project. The next two lines change it. The first is important: it tells Node.js that your files use `import` and `export`. New projects from npm are set to an older system, and then your first `import` fails with `Cannot use import statement outside a module`.

## Split the code into modules

A **module** is a file that decides what others may use. Make the first one:

```js title="prices.js"
export const currency = 'euros'

export function formatPrice(amount) {
  return `${amount.toFixed(2)} ${currency}`
}
```

`export` opens a door: other files can use these two things. Everything without `export` stays private, so you can change it later without fear.

```js title="expenses.js"
export const expenses = [
  { name: 'Rice', amount: 6, date: '2026-12-01' },
  { name: 'Bus ticket', amount: 29, date: '2026-12-04' },
]
```

And a file that puts them together:

```js title="main.js"
import { expenses } from './expenses.js'
import { formatPrice } from './prices.js'

for (const { name, amount } of expenses) {
  console.log(`${name}: ${formatPrice(amount)}`)
}
```

Run it:

```text
$ npm start

> expenses@1.0.0 start
> node main.js

Rice: 6.00 euros
Bus ticket: 29.00 euros
```

Two details matter:

- `./` means "in this folder". Without it, JavaScript looks for an installed package.
- Write the ending `.js` too. Node.js and browsers need it.

You will also see `export default`. A file can have one of these, and the importing file chooses the name: `import formatPrice from './prices.js'`, without braces. With named exports, as we use here, a typing mistake gives a clear error, and your editor can find every use.

## Modules in the browser

Browsers understand modules too, with `type="module"`:

```html
<script type="module" src="page.js"></script>
```

Such a script waits for the page by itself, so it needs no `defer`. But a double-click on the HTML file no longer works. The Console shows a CORS error, because browsers do not load modules directly from your disk. You need a small web server on your own computer:

```bash
npx serve
```

`npx` runs a program from npm without adding it to your project. It asks before it downloads one. Open the address that it shows, and stop the server with `Ctrl + C`.

## Use a package

How many days ago was each expense? You could work it out yourself, with months of different lengths and leap years. Or you install a **package**, a piece of shared code. `date-fns` is a well-known one for dates:

```text
$ npm install date-fns

added 1 package, and audited 2 packages in 759ms
```

```js title="main.js"
import { differenceInDays } from 'date-fns'
import { expenses } from './expenses.js'
import { formatPrice } from './prices.js'

const today = new Date('2026-12-18')

for (const { name, amount, date } of expenses) {
  const days = differenceInDays(today, new Date(date))
  console.log(`${name}: ${formatPrice(amount)}, ${days} days ago`)
}
```

```text
Rice: 6.00 euros, 17 days ago
Bus ticket: 29.00 euros, 14 days ago
```

(The date is fixed here so that you get the same result. With `new Date()` you get today.)

There is no `./` before `date-fns`, so Node.js looks for it among the installed packages. A browser cannot do that by itself: the same import in a page gives `Failed to resolve module specifier`. This is one reason for build tools such as Vite, which come later in the roadmap.

## What npm put into your folder

| What | What it is | In Git? |
|---|---|---|
| `package.json` | Your project: its name, its scripts, and the packages that it needs | Yes |
| `package-lock.json` | The exact version of every package, also of those that your packages need | Yes |
| `node_modules` | The downloaded code itself. It can be huge. | **No** |

Write `node_modules/` into your `.gitignore`. Anyone who gets your project runs `npm install`, and npm downloads everything again from the first two files. If `node_modules` ever behaves strangely, you can delete the folder and do the same.

In `package.json` you now find:

```json
"dependencies": {
  "date-fns": "^4.4.0"
}
```

A version has three numbers: **major.minor.patch**. Package authors promise to raise the first one when something changes that can break your code. The second is for new features, and the third for repairs. The `^` allows newer versions as long as the first number stays the same. It is a promise by people, so it is sometimes broken. That is why the lock file keeps the exact versions.

Packages that you need only while you develop, such as testing tools, are installed with `npm install --save-dev` and listed under `devDependencies`.

## Scripts: short names for commands

The `scripts` in `package.json` give names to commands. `npm start` runs the one called `start`. For all others, you write `npm run` and the name, for example `npm run build`.

When you open a project that you do not know, look at its scripts first. They tell you how to start, test and build it.

## Do you need this package?

A package is code from strangers that runs on your computer, and maybe on those of your visitors. Most are fine, and some have been used for attacks. Before you install one:

1. **Can JavaScript do it already?** To format money or dates for a language, for example, there is `Intl`, with nothing to install.
2. **Is it alive?** Look at its page on [npmjs.com](https://www.npmjs.com/): when was the last version, how many people use it, is there documentation?
3. **Is the name exactly right?** Attackers publish packages with names that are one letter off. Copy the name from the official documentation.
4. **Is it worth it?** Ten lines of your own are sometimes better than a package that you must keep up to date.

`npm audit` lists known security problems in your packages. Read the report before you act: not every problem concerns the way you use the package.

## Common mistakes

| What you see | Why | What to do |
|---|---|---|
| `Cannot use import statement outside a module` | Node.js expects the older system. | `npm pkg set type=module` |
| `Cannot find module '…/prices'` | The ending is missing. | Write `./prices.js` |
| `Cannot find package 'date-fns'` | It is not installed here. | `npm install`, in the right folder |
| `does not provide an export named …` | A typing mistake, or `export` is missing. | Compare the names in both files |

And three more without an error message:

- **Committing `node_modules`.** Add it to `.gitignore` before the first commit.
- **Deleting the lock file to repair something.** You then get new versions of everything at once, and maybe new problems.
- **Using `sudo npm install`.** It gives code from strangers full rights on your computer.

## Summary

- A module shares things with `export`, and another file takes them with `import`.
- Node.js runs JavaScript outside the browser, and npm installs packages.
- `package.json` says what you need, the lock file says exactly which versions, and `node_modules` stays out of Git.
- Scripts in `package.json` are short names for commands.
- Every package is a decision. Check it before you install it.

## Check yourself

> [!QUESTION] You download a project from GitHub and get `Cannot find package`. There is no `node_modules` folder. What do you do?
>
> - [x] Run `npm install` in the project folder
> - [ ] Ask the author to upload `node_modules`
> - [ ] Install each package with `sudo`
>
> `node_modules` is left out on purpose. `npm install` reads `package.json` and the lock file and downloads everything.

> [!QUESTION] What is the difference between `import … from './dates.js'` and `import … from 'dates'`?
>
> - [ ] None, the ending is optional
> - [ ] The second is for the browser
> - [x] The first is your own file, and the second an installed package
>
> `./` points to a place relative to this file. A name without it is looked up among the installed packages.

> [!QUESTION] `package.json` says `"^4.4.0"`. Which version can npm **not** choose by itself?
>
> - [ ] 4.4.1
> - [x] 5.0.0
> - [ ] 4.9.0
>
> `^` keeps the first number. A new first number announces changes that can break your code, so you decide yourself when to make that step.

> [!QUESTION] Which files belong in Git?
>
> - [x] `package.json` and `package-lock.json`
> - [ ] `package.json` and `node_modules`
> - [ ] Only `package.json`
>
> With both files, everybody gets exactly the same versions. `node_modules` is large and can be downloaded again at any time.

**Next:** you can now build things with JavaScript. The next stage of the [roadmap](/series/junior-frontend-developer/) is about quality, and it starts with pages that everybody can use: [Accessibility Basics](/en/frontend/accessibility-basics/).

**Read more:** MDN's [guide to modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules), and npm's documentation of [package.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) and [versions](https://docs.npmjs.com/about-semantic-versioning/).
