---
title: "Publish Your Site for Free with GitHub Pages"
description: "Put your page online: a plain HTML site in a few clicks, and a Vite or React project that publishes itself after every push. With the reasons for the white page and the 404."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [github-pages, deployment, web, beginners]
draft: true
---

Your page works on your computer. Nobody else can see it. To change that, its files must lie on a computer that is always on and answers everybody who asks: a web server.

You do not need to rent one. **GitHub Pages** publishes the files of a GitHub repository as a website, without cost for public repositories. It can serve everything that runs in the browser: HTML, CSS, JavaScript and pictures. It cannot run a program on the server or keep a database. For your profile page and most portfolio projects, that is enough.

You need a project on GitHub. If it is only on your computer, [Git and GitHub](/en/cloud-devops/git-and-github/) shows how to get it there.

## Before you publish: what will be visible?

On a free account, the repository must be **public**. Everybody can then read your code **and its whole history**. And the website is public in every case, even when a paid account keeps the repository private.

So look for passwords, keys, private addresses and photos of people who have not agreed. Remember that deleting something in a new commit does not remove it from the history.

## Way 1: a plain HTML site

This is for projects without a build step, such as the profile page from this roadmap. The start page must be called `index.html` and lie at the top of the repository.

1. Open your repository on GitHub and choose **Settings**, then **Pages** in the menu on the left.
2. Under **Source**, select **Deploy from a branch**.
3. Choose the branch `main` and the folder `/ (root)`, and click **Save**.

Wait a little. The page then shows the address of your site:

```text
https://your-name.github.io/repository-name/
```

It can take up to ten minutes. From now on, every push to `main` updates the site.

**Do you want the short address** `https://your-name.github.io/`? Name the repository exactly `your-name.github.io`, with your user name in small letters. You can have one such site per account, and it is a good place for your profile page.

## Way 2: a project with Vite

A Vite project must be built first. If you publish it with way 1, you see a white page, because the browser gets your source code and cannot do anything with it. So GitHub should run the build and publish the folder `dist`.

### Tell Vite the address

Your site will be at `/repository-name/`, and not at the top. Vite needs to know this:

```js title="vite.config.js"
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/repository-name/',
})
```

In a React project the file is called `vite.config.ts` and already contains `plugins`. Add only the `base` line. For a repository called `your-name.github.io`, you do not need it.

### Let GitHub build it

**GitHub Actions** runs commands on GitHub's computers when something happens in your repository. What to do is written in a file, the **workflow**.

1. In **Settings**, **Pages**, select **GitHub Actions** as the source.
2. In your project, make the file `.github/workflows/deploy.yml`.
3. Copy the workflow for GitHub Pages from [Vite's documentation](https://vite.dev/guide/static-deploy#github-pages) into it.
4. Commit and push.

We link to it instead of printing it here, because it names exact versions of its building blocks, and those change. These are its main steps, and you know them all:

| Step | What it does |
|---|---|
| Checkout | Gets your code |
| `npm ci` | Installs exactly the packages from your lock file |
| `npm run build` | Makes the folder `dist` |
| Upload and deploy | Publishes `dist` |

```mermaid title="After every push"
flowchart LR
  A[git push] --> B[GitHub runs the build]
  B --> C{Did it work?}
  C -->|yes| D[The new version is online]
  C -->|no| E[The old version stays online]
```

Open the tab **Actions** in your repository to watch it. If a step fails, it has a red sign. Click it and read the last lines. It is the same message that you would see on your own computer. Try `npm ci` and `npm run build` there.

If you have tests, add a line with `npm test` before the build. Then a broken version never goes online.

## It is online, but it looks wrong

We published the same small Vite app twice into a subfolder, once without `base` and once with it. Without it, the page showed only the plain HTML, and the Network panel had a red 404 for the script and the styles. With it, everything worked. This is the most common problem, but not the only one:

| What you see | Likely reason |
|---|---|
| 404 for the whole site | No `index.html` at the top, the first publication is still running, or the address has a typing mistake |
| A white page, or no styles, with 404 in the Network panel | `base` is missing, or your links begin with `/`. Write `style.css` and not `/style.css`. |
| Pictures are missing, but only online | Big and small letters: `Photo.JPG` is not `photo.jpg` there |
| White page, and the Console speaks of a module or a MIME type | The source code was published instead of `dist` |
| The old version | Wait some minutes, then reload with the cache switched off in DevTools |
| A page of a React app gives 404 after a reload | There is no file at that address. Only your JavaScript knows it. |

The last one concerns apps with several addresses. The simplest way out on GitHub Pages is a router that keeps the address behind a `#`.

## Your own domain

You can use your own address, such as `your-name.com`. You rent the name from a domain company, usually for a yearly price, and connect it in the Pages settings. GitHub explains [each step](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site), and also how to verify the domain so that nobody else can take it over. Then remove `base` again, because your site is at the top now. And switch on **Enforce HTTPS**.

You do not need this to apply for a job. The free address is fine.

## What it is not for

GitHub Pages has [limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): a site can have up to 1 GB, and about 100 GB can be downloaded per month. It is also not meant for online shops or for sending passwords and credit card numbers.

Other services, such as Netlify, Cloudflare Pages or Vercel, offer something similar with their own free plans and rules. What you learned here, the build, the `dist` folder, the base address, is the same everywhere.

## Show it

- Open the site on your phone, and send it to a friend with another phone.
- Put the address into your repository: click the small wheel next to **About**, and tick the option to use your Pages address.
- Put it at the top of your README.

## Summary

- GitHub Pages publishes files from a repository. It is free for public ones.
- A plain site is published from a branch. A Vite project is built with GitHub Actions.
- At `/repository-name/`, Vite needs `base`, and your own links must not begin with `/`.
- The Network panel and the Actions tab tell you what went wrong.
- Everything that you publish is public, including the history.

## Check yourself

> [!QUESTION] Your Vite site is online, but the page is empty, and the Network panel shows 404 for `/assets/index-….js`. What is missing?
>
> - [ ] An own domain
> - [x] `base: '/repository-name/'` in the Vite settings
> - [ ] A paid account
>
> The page looks for its files at the top of `your-name.github.io`, but they are one level lower. `base` puts the right beginning before each address.

> [!QUESTION] Which project can GitHub Pages **not** run?
>
> - [ ] A React app that gets data from a public API
> - [ ] A page with a lot of CSS
> - [x] A Node.js server with a database
>
> GitHub Pages only hands out files. Everything that runs in the visitor's browser is fine. A program that must run on the server needs another service.

> [!QUESTION] A picture shows on your computer, but not online. What do you check first?
>
> - [x] Whether the name in the HTML and the file have the same big and small letters
> - [ ] Whether the picture is in colour
> - [ ] Whether the visitor has an account on GitHub
>
> Most Macs and Windows computers do not care about big and small letters in file names, and the web server does. The 404 in the Network panel shows the name that was asked for.

> [!QUESTION] You pushed a change with a mistake, and the build in GitHub Actions fails. What do visitors see?
>
> - [ ] An error page
> - [x] The last version that worked
> - [ ] The version with the mistake
>
> The new version is published only when all steps before it have worked. That is a good reason to run your tests there too.

**Next:** your work is online and has an address. Now help people to find it and to see what you can do: [Your CV and GitHub Profile](/en/career/cv-and-github-profile/).

**Read more:** GitHub's [quick start for Pages](https://docs.github.com/en/pages/quickstart), and Vite's guide to [publishing a site](https://vite.dev/guide/static-deploy).
