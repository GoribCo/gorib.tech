---
title: "Build Tools: What Vite Does with Your Code"
description: "Why do modern projects need a build step? See what Vite does while you develop and when you build, how 26 MB of a package become 2 kB, and where settings and secrets belong."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [vite, build-tools, javascript, beginners]
draft: true
---

Your first page was three files that you could open with a double-click. A modern project has hundreds of files, a folder with many megabytes of packages, and a command that you must run before you see anything. Why?

Because you and the browser want different things. **You** want many small files, TypeScript, JSX and packages from npm. The **browser** wants few, small files in languages that it knows. A **build tool** stands between you and translates. The one that many new projects use today is [Vite](https://vite.dev/) (French for "quick", said like "veet").

You should know [Modules and npm](/en/programming/modules-and-npm/).

## Start a project

```bash
npm create vite@latest days-until -- --template vanilla
cd days-until
npm install
npm run dev
```

`vanilla` means plain JavaScript. There are templates for TypeScript, React, Vue, Svelte and others. This post was tested with Vite 8.4.

Three things are in the folder that you did not have before:

| Folder or file | What it is for |
|---|---|
| `index.html` | The start of your app, right at the top of the project |
| `src/` | Your code and the pictures that the code uses |
| `public/` | Files that are copied as they are, such as `favicon.svg` |

Settings can go into a file called `vite.config.js`. Small projects often need none.

Let us build a tiny page that counts the days until the new year. First run `npm install date-fns`. Then put a picture of your choice into `src` as `tea.png`, and change these files:

```html title="index.html"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Days until</title>
</head>
<body>
  <h1>New Year</h1>
  <img id="photo" alt="A cup of tea beside a clock" width="200" height="125">
  <p id="days"></p>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
```

```js title="src/main.js"
import { differenceInDays } from 'date-fns'
import './style.css'
import tea from './tea.png'

const days = differenceInDays(new Date('2027-01-01'), new Date('2026-12-18'))

document.querySelector('#photo').src = tea
document.querySelector('#days').textContent = `${days} days until the new year`
```

Look at the three imports. A browser understands **none** of them: a package by its name, a CSS file and a picture. Vite makes all three work. `tea` becomes the address of the picture.

## While you work: npm run dev

`npm run dev` starts a small server on your computer. When the browser asks for a file, Vite translates it and sends it. Nothing else is prepared, so it starts quickly even in a large project.

When you save a file, Vite tells the browser which part has changed, and only that part is replaced. With React, even what you have typed into a form usually stays. This is called **hot module replacement**, or HMR.

This server is made for you alone. It is not for your visitors.

## For your visitors: npm run build

```text
$ npm run build

vite v8.4.4 building client environment for production...
✓ 310 modules transformed.
dist/index.html                 0.46 kB │ gzip: 0.31 kB
dist/assets/tea-DMhEUFqb.png    5.67 kB
dist/assets/index-DASpf1Q2.css  0.03 kB │ gzip: 0.05 kB
dist/assets/index-DWGREr50.js   1.90 kB │ gzip: 0.92 kB
✓ built in 216ms
```

Everything that a visitor needs is now in the folder `dist`. Four things have happened:

1. **Bundling.** Many files became a few, so the browser needs fewer requests. Vite looked at 310 modules and made one JavaScript file.
2. **Leaving out what you do not use.** On disk, `date-fns` takes 26 MB here. We use one function of it, and the finished file has 1.9 kB. This is called **tree shaking**: shake the tree, and the dead leaves fall off.
3. **Minifying.** Spaces, comments and long names are removed. The code does the same and is hard to read.
4. **Names with a fingerprint.** `index-DWGREr50.js` contains a short code made from the content. If the content changes, the name changes. So browsers can keep the file for a long time and still never show an old version.

Look at the result before you publish it:

```bash
npm run preview
```

Do this each time. Some mistakes appear only in the built version. And do not open `dist/index.html` with a double-click: it needs a server, as all modules do.

`dist` is made new with each build, so it does not belong in Git. Vite has put it into `.gitignore` for you.

## Settings that differ: env files

Sometimes a value is different on your computer and online, such as the address of an API. Put it into a file called `.env`:

```text title=".env"
VITE_API_URL=https://api.example.com
DATABASE_PASSWORD=secret
```

```js
const url = import.meta.env.VITE_API_URL
```

Only names that start with `VITE_` reach your code. The other one stays outside, and that is on purpose.

> [!WARNING]
> Everything with `VITE_` is written **into the finished file**. We looked: the value stands there as plain text, for everybody to read. Never put a password or a secret key there. A secret that the browser knows is not a secret.

## When your app is not at the top of the address

By default, the built page looks for its files at the top of the website: `/assets/…`. On GitHub Pages, your project is usually one level lower, at `https://your-name.github.io/days-until/`. Then you get a white page and 404 errors in the Network panel.

Tell Vite where the app will live:

```js title="vite.config.js"
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/days-until/',
})
```

## Do you need a build tool?

Not always. For a page with a little JavaScript and no packages, three files are still perfectly right, and they will work in ten years without any update. Use a build tool when you want npm packages, TypeScript, a framework, or many modules.

## Common mistakes

- **Publishing the project folder instead of `dist`.** The browser then gets code that it cannot read. Publish what the build made.
- **Testing only with `npm run dev`.** Run `npm run build` and `npm run preview` before you publish.
- **Vite does not check types.** It removes TypeScript's types and goes on. Let `tsc` run too. The React template does this in `npm run build`.
- **Writing paths to pictures as text.** `img.src = './src/tea.png'` works while you develop and fails after the build. Import the picture, or put it into `public`.
- **Changing files in `dist`.** The next build throws your changes away.

## Summary

- A build tool translates the code that you like to write into the files that browsers like to get.
- `npm run dev` is for you: quick start and instant changes.
- `npm run build` is for your visitors: bundled, shaken and minified, in `dist`.
- `npm run preview` shows the finished version. Look at it before you publish.
- Values that start with `VITE_` are public.

## Check yourself

> [!QUESTION] Your app works with `npm run dev`. What should you do before you publish it?
>
> - [x] Build it and look at it with `npm run preview`
> - [ ] Copy the `src` folder to the server
> - [ ] Run `npm run dev` on the server
>
> The built version is different from the one you see while you develop. Wrong paths, for example, often show up only there.

> [!QUESTION] You put `VITE_PAYMENT_SECRET` into `.env`. What is the problem?
>
> - [ ] Vite cannot read names with two underscores
> - [x] The value ends up in the finished file, and everybody can read it
> - [ ] None, because `.env` is not in Git
>
> Everything that starts with `VITE_` is built into the code for the browser. Secrets belong on a server.

> [!QUESTION] You use one function from a large package. What does tree shaking do?
>
> - [ ] It deletes the package from `node_modules`
> - [ ] It loads the package only when somebody clicks
> - [x] It leaves the parts that you do not use out of the finished file
>
> The package on your disk stays as it is. Only the code that your app really reaches goes into the build.

> [!QUESTION] Why do the built files have names such as `index-DWGREr50.js`?
>
> - [ ] To hide the code from others
> - [x] So that browsers load the file again when its content has changed
> - [ ] Because normal names are not allowed
>
> The code in the name is made from the content. The same content keeps its name and can stay in the cache. New content gets a new name.

**Next:** you have all the tools now. Time to build something of your own that you can show: [Build a Portfolio Project](/en/career/build-a-portfolio-project/).

**Read more:** Vite's guides on [why it exists](https://vite.dev/guide/why), [building](https://vite.dev/guide/build) and [env files](https://vite.dev/guide/env-and-mode).
