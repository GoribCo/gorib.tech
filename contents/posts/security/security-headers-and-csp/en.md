---
title: "Security Headers and Content Security Policy"
description: "A few lines in the answer of your server tell the browser what to refuse. Set them up with one package, and introduce a Content Security Policy without breaking your page."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [security, csp, http, nodejs]
draft: true
---

You have escaped all texts, checked all uploads, and still: somewhere there is one place that you have overlooked. A foreign script gets into your page. What now?

You can tell the browser **in advance** what is normal on your page. "Scripts come only from my own address." When something else appears, the browser refuses it. These rules are in the **headers** of the answer.

You need [HTTP](/en/backend/http-for-backend-developers/), and should know [XSS](/en/security/cross-site-scripting/).

## The quick beginning

For Express, the package [Helmet](https://helmetjs.github.io/) sets good values:

```js title="app.mjs"
import express from 'express'
import helmet from 'helmet'

const app = express()
app.use(helmet())
app.get('/', (req, res) => res.send('<h1>Hello</h1>'))
app.listen(4000)
```

```text
$ curl -I localhost:4000
Content-Security-Policy: default-src 'self';base-uri 'self';font-src 'self' https: data:;…
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
Referrer-Policy: no-referrer
…
```

(Shortened.) If you use something else, you can set the same headers in your web server or at your hosting service.

## What do they do?

| Header | Tells the browser |
|---|---|
| `Strict-Transport-Security` | Use only `https` for this address from now on |
| `X-Content-Type-Options: nosniff` | Believe my file type, and do not guess |
| `Content-Security-Policy` | Load and run only what is listed here |
| `X-Frame-Options`, or `frame-ancestors` in the policy | Nobody may put my page into theirs |
| `Referrer-Policy` | How much of my address may other sites learn |
| `Permissions-Policy` | This page needs no camera, no microphone, no location |

The fourth one is against **clickjacking**: a foreign page shows your page invisibly on top of its own. The visitor believes they are clicking "Win a prize", and in reality press "Delete account" in your app.

> [!WARNING]
> Be careful with `Strict-Transport-Security`. The browser remembers it for the time given, here a year. With `includeSubDomains`, it applies to **all** addresses below yours. If one of them has no HTTPS, nobody can reach it any more. Begin with `max-age=300`, and increase it when everything works.

## Content Security Policy

The **CSP** is the strongest of these headers, and the only one for which you have to think. It is a list: what may come from where?

```text
default-src 'self';
script-src 'self' 'nonce-4e5c7DLdglDLgALGFxiX5w==';
object-src 'none';
base-uri 'none';
form-action 'self';
frame-ancestors 'none'
```

- **`default-src 'self'`**: everything only from my own address, unless a line below says something else.
- **`script-src`**: the most important line. More about it in a moment.
- **`object-src 'none'`**: no old plugins.
- **`base-uri 'none'`**: nobody may change the starting point of all relative addresses.
- **`form-action 'self'`**: forms send only to me.
- **`frame-ancestors 'none'`**: nobody may put me into their page.

### Why scripts inside the page are the problem

An attacker with XSS usually puts a script directly into the page: `<img onerror="…">` or `<script>…</script>`. With `script-src 'self'`, the browser runs **none** of these. Only files from your address are allowed.

But then your own small scripts inside the page do not run either. There are two ways:

**1. Move them into files.** This is the cleanest way.

**2. Mark them with a nonce**, a random number that is new for each answer:

```js title="app.mjs"
import { randomBytes } from 'node:crypto'
import express from 'express'
import helmet from 'helmet'

const app = express()

app.use((req, res, next) => {
  res.locals.nonce = randomBytes(16).toString('base64')
  next()
})
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", (req, res) => `'nonce-${res.locals.nonce}'`],
      objectSrc: ["'none'"],
      baseUri: ["'none'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
}))

app.get('/', (req, res) => {
  res.send(`<h1>Shop</h1><script nonce="${res.locals.nonce}">console.log('ours')</script>`)
})
app.listen(4000)
```

```html
<h1>Shop</h1><script nonce="4e5c7DLdglDLgALGFxiX5w==">console.log('ours')</script>
```

With the next answer, it is another number. The browser runs only scripts that carry the right one. The attacker cannot know it, because it did not yet exist when they wrote their comment.

> [!IMPORTANT]
> `'unsafe-inline'` in `script-src` allows all scripts in the page, also those of the attacker. The policy is then almost worthless. The same is true for a fixed nonce.

## Introduce it without breaking anything

If you simply switch on a strict policy for an existing page, something will no longer work: the map, the fonts, the payment form. So do it in steps:

```mermaid title="First listen, then forbid"
flowchart LR
  A["Write a<br/>strict policy"] --> B["Report-Only:<br/>nothing is blocked"]
  B --> C["Read what<br/>would be blocked"]
  C -->|needed| D["Allow it, or<br/>change the page"]
  D --> B
  C -->|quiet for a while| E["Switch it on"]
```

1. Send it as **`Content-Security-Policy-Report-Only`**. The browser then only reports in the Console what it **would** block:

```text
Loading the script 'https://cdn.example/map.js' violates the following
Content Security Policy directive: "script-src 'self'". The policy is report-only …
```

(The words differ from browser to browser.)

2. Open all the important pages. For each message, ask: do we really need this? Often you find something that nobody has used for years.
3. Allow what is needed, as exactly as possible: `https://maps.example`, and not `https:`.
4. When it has been quiet for a while, remove `-Report-Only`.

Browsers can also send the reports to an address of yours. For a large page, that is useful, because you cannot open everything yourself.

## Static pages

If your page consists only of files, as with [GitHub Pages](/en/cloud-devops/publish-your-site-github-pages/), you may not be able to set headers. For a policy, there is a replacement in the HTML:

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; object-src 'none'">
```

It must stand at the very top in `<head>`. `frame-ancestors` and the reports do not work this way. A nonce makes no sense in a fixed file, but the **hash** of a script can be allowed instead.

## Check your page

- [HTTP Observatory](https://developer.mozilla.org/en-US/observatory) by MDN checks a public page and explains what is missing.
- In the [DevTools](/en/frontend/browser-devtools/), click on the first line under **Network** and look at the headers of the answer.

A good grade is nice, but it is not the goal. A page with grade A can still [show the invoices of others](/en/security/broken-access-control/). Headers are the net, and not the tightrope.

## Common mistakes

- **`'unsafe-inline'`**, because otherwise something does not work.
- **`script-src https:`** allows scripts from the whole internet.
- **Allowing a large public address for scripts.** Attackers can often find something useful there too.
- **Strict HTTPS for a year on the first day.**
- **`X-XSS-Protection: 1`.** This old header is outdated and could even do harm. Helmet sets it to `0`.
- **Thinking that headers replace the repair.**

## Summary

- Headers tell the browser what it should refuse.
- One package or a few lines in the web server set good values.
- A Content Security Policy stops foreign scripts, if it does without `'unsafe-inline'`.
- Begin with `Report-Only`, and switch it on later.
- It is a second wall, and not the first.

## Check yourself

> [!QUESTION] An attacker gets `<script>steal()</script>` into your page. The policy says `script-src 'self'`. What happens?
>
> - [ ] The script runs, because it is in your page
> - [x] The browser does not run it
> - [ ] The server removes it
>
> `'self'` allows only files from your address, and not scripts written into the page. But the hole itself is still there, so repair it.

> [!QUESTION] Why must the nonce be new for each answer?
>
> - [ ] So that the page loads faster
> - [ ] Because browsers accept each one only once a day
> - [x] Because otherwise the attacker could look it up and use it
>
> With a fixed value, everybody could read it in the source of your page. A random one does not exist yet when the attack is written.

> [!QUESTION] You want to introduce a policy on a large old page. How do you begin?
>
> - [x] With `Report-Only`, and read what would be blocked
> - [ ] Switch it on for everybody and wait for complaints
> - [ ] With `default-src *`, so that everything works
>
> So you learn what the page really needs, without anybody noticing. A policy that allows everything protects nobody.

> [!QUESTION] What does `frame-ancestors 'none'` protect against?
>
> - [ ] Against pictures from foreign addresses
> - [x] Against another page showing yours invisibly and collecting clicks
> - [ ] Against too many visitors
>
> This is called clickjacking. If nobody may put your page into theirs, the trick does not work.

**Next:** headers contain no secrets, but your settings do: [Settings and Secrets](/en/cloud-devops/settings-and-secrets/). After that, look at the code that you did not write yourself: [Dependencies](/en/security/dependencies/).

**Read more:** MDN's guide to the [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP), and OWASP's [list of headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html).
