---
title: "Cross-Site Scripting (XSS) and How to Stop It"
description: "A comment that runs as a program in the browsers of your visitors: see it on your own computer, understand why it happens, and close it for good."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [security, xss, javascript, frontend]
draft: true
---

Your shop has comments. Somebody writes one, and since then, a strange window opens for every visitor. The comment was not a text. It was a program, and your page has given it to everybody.

This is **cross-site scripting**, or XSS. A foreign script runs in **your** page, with all the rights of the person who is just looking at it. In this post you build the mistake on your own computer, and then remove it.

You need [The DOM and Events](/en/frontend/dom-and-events/) and a little [Express](/en/backend/first-nodejs-server/).

> [!WARNING]
> Try this only on your own computer. On foreign pages, it is [forbidden](/en/security/security-practice-and-the-law/), even as a joke.

## The mistake

```js title="server.mjs"
import express from 'express'

const app = express()
app.use(express.urlencoded())
const comments = ['Nice shop!']

app.get('/', (req, res) => {
  res.send(`<!doctype html><h1>Comments</h1>
<ul>${comments.map(text => `<li>${text}</li>`).join('')}</ul>
<form method="post"><input name="text"><button>Send</button></form>`)
})

app.post('/', (req, res) => {
  comments.push(req.body.text)
  res.redirect('/')
})

app.listen(4000, '127.0.0.1')
```

Now write this as a comment:

```html
<img src=x onerror="alert(1)">
```

The server sends to every visitor:

```html
<ul><li>Nice shop!</li><li><img src=x onerror="alert(1)"></li></ul>
```

The browser cannot know that this came from a stranger. It sees a picture, cannot load it, and runs what is in `onerror`.

`alert(1)` is only the harmless proof. Instead, the script could do everything that the visitor can: read the page, send orders in their name, show a false login form. If an administrator opens the page, it is the rights of the administrator.

## Why does it happen?

It is the same mistake as in [SQL injection](/en/security/sql-injection/): **data and code are mixed in one text.** The computer that reads it cannot separate them any more.

```mermaid title="From a comment to a program"
flowchart LR
  A["Attacker writes<br/>a comment"] --> B[("Your database")]
  B --> C["Your page<br/>puts it into HTML"]
  C --> D["Visitor's browser<br/>runs it"]
```

There are three ways for it to get in:

| Kind | Where the text comes from |
|---|---|
| **Stored** | From your database: a comment, a user name |
| **Reflected** | From the address: "No results for …" |
| **DOM** | JavaScript in the browser puts it into the page itself |

## The repair: write it as text

Signs that have a meaning in HTML are replaced by a way of writing that is only **shown**:

```js
const escape = text => text.replace(/[&<>"']/g, sign => `&#${sign.charCodeAt(0)};`)
```

```html
<li>&#60;img src=x onerror=&#34;alert(1)&#34;&#62;</li>
```

The visitor now sees the text exactly as it was typed. Nothing runs. This is called **escaping**.

But do not write this yourself for each place. You **would** forget one. Use a tool that does it by itself: React, Vue, Svelte, and nearly all template languages escape everything, unless you ask for the opposite.

In the browser, with your own JavaScript:

```js
element.textContent = comment  // good: always text
element.innerHTML = comment    // dangerous: becomes HTML
```

## Where it still breaks

Even with React and others, there are places to look at:

**1. The emergency exits.** Their names are ugly on purpose: `dangerouslySetInnerHTML` in React, `v-html` in Vue, `{@html}` in Svelte. Search your project for them. Is each one really necessary?

**2. Links.** An address can be a program too:

```html
<a href="javascript:alert(1)">My page</a>
```

If people can enter addresses, check the beginning:

```js
const url = URL.parse(input)
if (!['http:', 'https:'].includes(url?.protocol)) throw new Error('Please enter a web address')
```

**3. Data in a `<script>`.** `<script>const user = ${JSON.stringify(user)}</script>` looks safe, but a name containing `</script>` ends the block early. Send data in another way, for example with `fetch`, or replace every `<` by `\u003c`.

**4. Attributes without quotes.** `<div class=${x}>` can be broken with a space. Always write quotes.

The rule behind it: it depends on the **place**. What is safe between two tags is not necessarily safe in an address or in a script.

## When people may really write HTML

An editor with bold letters and links produces HTML, and you want to show it as such. Then you need a **sanitizer**, which keeps only what is allowed:

```js title="sanitize.mjs"
import DOMPurify from 'dompurify'

DOMPurify.sanitize('<b>Good</b> <img src=x onerror="alert(1)">')
// <b>Good</b> <img src="x">

DOMPurify.sanitize('<a href="javascript:alert(1)">click</a>')
// <a>click</a>
```

(In the browser, this works directly. On the server, [DOMPurify](https://github.com/cure53/DOMPurify) also needs `jsdom`.) Browsers are also getting such a tool of their own, the [Sanitizer API](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Sanitizer_API). Look at how many browsers already have it before you rely on it.

Do not build this with search and replace. "Remove `<script>`" does not help against our picture from above, and there are hundreds of such tricks. Or avoid the question, and let people write Markdown, with a library that does not allow HTML.

## The second wall

If there is still a hole somewhere, the damage can be limited:

- **[Content Security Policy](/en/security/security-headers-and-csp/)**: the server tells the browser which scripts may run. The one from a comment is not among them.
- **`HttpOnly` cookies**: scripts cannot read the session. Then it cannot be stolen, although the script can still act as long as the page is open.
- **A second question** before important things, such as the password.

This does not replace the repair. It is the net below it.

## Find it in your own app

1. Write `<b>test</b>` into **every** field, also the name, the address, and the search. Is anything shown in bold? Then there is a hole.
2. Do not forget the places that only **others** see: the administration, emails, exports.
3. Search the code for `innerHTML`, `dangerouslySetInnerHTML`, `insertAdjacentHTML`, `document.write`.

## Common mistakes

- **Cleaning when saving, and not when showing.** You do not know yet where the text will be shown. Save it as it is, and escape when it is put out.
- **Forbidding certain words.** There is always another way of writing.
- **Trusting data because they come from your own database.** Somebody wrote them in there.
- **Switching off the protection of the framework**, because `&amp;` appeared somewhere. Usually it was escaped twice.
- **Thinking that a login page needs no protection.** That is where it hurts most.

## Summary

- XSS means: foreign data become a program in your page.
- Put text out as text. Modern frameworks do it by themselves.
- Look at the exits: `innerHTML`, links, data in scripts.
- If HTML is allowed, use a sanitizer.
- A Content Security Policy is the second wall, and not the first.

## Check yourself

> [!QUESTION] Which line is safe if `name` comes from a user?
>
> - [ ] `box.innerHTML = name`
> - [x] `box.textContent = name`
> - [ ] `box.innerHTML = '<b>' + name + '</b>'`
>
> `textContent` always makes text of it. With `innerHTML`, the browser reads it as HTML, and a name can contain a program.

> [!QUESTION] You remove every `<script>` from comments. Is that enough?
>
> - [x] No, a script can also run in `onerror` or in a link
> - [ ] Yes, without this tag no script can run
> - [ ] Yes, if you also remove `<SCRIPT>`
>
> There are many ways to run something. Lists of forbidden things are never complete. Escape everything, or use a sanitizer with a list of what is allowed.

> [!QUESTION] Why is a comment with a script more dangerous when an administrator reads it?
>
> - [ ] Because administrators use older browsers
> - [ ] Because the script then runs on the server
> - [x] Because the script can do everything that this person can do
>
> It runs in the browser of the reader, with their session. With administrator rights, it could create new accounts, for example.

> [!QUESTION] You use React. Do you have to think about XSS at all?
>
> - [ ] No, React makes it impossible
> - [x] Yes, for example with `dangerouslySetInnerHTML` and with links from users
> - [ ] Only if you use an old version
>
> React escapes normal text by itself. But the emergency exit is still there, and you should check addresses that people enter.

**Next:** the next attack needs no script in your page at all: [CSRF and Cookies](/en/security/csrf-and-cookies/).

**Read more:** OWASP's [cheat sheet on XSS](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html), and MDN about the [attack](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS).
