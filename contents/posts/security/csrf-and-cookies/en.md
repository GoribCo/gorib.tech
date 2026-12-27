---
title: "Cross-Site Request Forgery (CSRF) and Cookies"
description: "How a foreign page can press buttons in your app with your user's session, what SameSite cookies already prevent, and a short check that closes the rest."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [security, csrf, cookies, nodejs]
draft: true
---

Amina is signed in to your app. In another tab, she opens a page with funny cat pictures. A second later, the email address of her account in your app has changed. She clicked on nothing.

The cat page cannot read her session. It did not have to. It only made her browser **send** something, and the browser politely added her cookie. This is **cross-site request forgery**, or CSRF.

You need [Login, Sessions and Tokens](/en/security/login-sessions-tokens/).

## How it works

A browser sends the cookies of a site with **each** request to that site. In the past, it did so no matter which page had caused the request.

On the cat page, there is this:

```html
<form action="https://shop.example/email" method="post">
  <input name="email" value="evil@example.com">
</form>
<script>document.forms[0].submit()</script>
```

```mermaid title="The foreign page never sees the cookie"
sequenceDiagram
  participant C as Cat page
  participant B as Amina's browser
  participant S as Your server
  B->>C: Open the page
  C->>B: A form that sends itself
  B->>S: POST /email, with Amina's cookie
  S->>S: The cookie is valid, so it is Amina
  S->>B: Changed
```

For your server, it looks completely normal: the right cookie, the right field. With the new email address, the attacker can now reset the password.

CSRF is possible only if three things come together:

1. The login is in something that the browser sends **by itself**, such as a cookie.
2. The request **changes** something.
3. The attacker can guess all the fields.

If your app instead sends a token in the header `Authorization`, set by your own JavaScript, a foreign page cannot do that. But then a token must be stored where scripts can read it, which is worse in the case of [XSS](/en/security/cross-site-scripting/). For most websites, a cookie is the better choice, with the protection that follows now.

## The first wall: SameSite

When you set a cookie, you can say when it may be sent:

```js
res.cookie('session', id, {
  httpOnly: true,   // scripts cannot read it
  secure: true,     // only over https
  sameSite: 'lax',  // see below
  path: '/',
})
```

| Value | A foreign page causes a request | Somebody clicks a link to you |
|---|---|---|
| `strict` | No cookie | **No** cookie: the person looks signed out |
| `lax` | No cookie with `POST` | Cookie is sent |
| `none` | Cookie is always sent | Cookie is sent |

`lax` is right for most. The form of the cat page then arrives **without** a cookie, and your server says `401`. Some browsers take `lax` by themselves if you say nothing, but not all do, so write it down.

Is the problem solved with that? Mostly. But three gaps remain:

- **`GET` that changes something.** With `lax`, the cookie is sent when a link is followed. If `/delete?id=7` deletes something, a link is enough. So: **`GET` must never change anything.** This is a rule of HTTP anyway.
- **Sibling addresses.** "Same site" means the same main domain. `blog.shop.example` and `shop.example` count as the same. If somebody takes over the blog, `SameSite` does not help.
- **`none`**, if your app must run inside other pages.

So there is a second wall.

## The second wall: where does this come from?

Modern browsers say themselves where a request was started, in the header `Sec-Fetch-Site`. A page cannot change it:

| Value | Meaning |
|---|---|
| `same-origin` | From your own page |
| `same-site` | From a sibling address |
| `cross-site` | From a foreign page |
| `none` | The person typed the address or used a bookmark |

This makes the check short:

```js title="protect.mjs"
export function protect(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()

  const site = req.get('Sec-Fetch-Site')
  if (site === 'same-origin' || site === 'none') return next()

  // Older browsers do not send the header above
  const origin = req.get('Origin')
  if (!site && origin && URL.parse(origin)?.host === req.get('Host')) return next()

  res.status(403).json({ title: 'This request came from another site' })
}
```

Put it in front of all routes that use the cookie. For the attack from above, it looks like this, first without and then with the protection:

```text
{"email":"evil@example.com"}
{"title":"This request came from another site"}
```

And from your own page, it still works. A request that has neither of the two headers is refused. That is on purpose: browsers send at least `Origin` with every form. Programs such as `curl` do not, but they should use an API key anyway and not a cookie.

(Behind a proxy, `Host` may be another name than the one the visitor sees. Then compare with a fixed list of your own addresses.)

## The classic: a secret in the form

For many years, the usual protection has been a **CSRF token**: a random value that the server puts into each form and connects with the session. The foreign page does not know it, so it cannot send it. Django, Rails, Laravel and others do it by themselves.

OWASP recommends in its [cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html): if your framework has a protection, use it. Tokens are the usual way, and if your software is only for modern browsers, you may rely on the `Sec-Fetch` headers with a fallback, as we did.

So first look at whether your framework already does it. If it does, **do not switch it off** because a form does not work. Look for the missing token.

## What does not help

- **HTTPS.** It protects the way, but the request really does come from Amina's browser.
- **`POST` instead of `GET`** alone. A form can send `POST`, as we have seen.
- **A long session id.** Nobody has to guess it.
- **CORS.** This decides whether a foreign page may **read** the answer. The form was sent long before. And a wrong setting makes it worse: `Access-Control-Allow-Origin` together with `Allow-Credentials` for every origin opens your API to all pages.

## Cookies in general

While you are at it, check your session cookie. The best name begins with `__Host-`:

```text
Set-Cookie: __Host-session=…; Path=/; Secure; HttpOnly; SameSite=Lax
```

With this beginning, the browser accepts it only if it is `Secure`, has `Path=/`, and is valid for exactly this address. So a sibling address cannot put a false one in its place.

| Setting | Protects against |
|---|---|
| `HttpOnly` | Scripts that want to read it |
| `Secure` | Being sent without encryption |
| `SameSite` | Requests from foreign pages |
| `__Host-` | Cookies placed by sibling addresses |

You can see all of this in the [DevTools](/en/frontend/browser-devtools/) under **Application → Cookies**.

## Test it

Write a small test that sends what a browser would send from a foreign page:

```bash
curl -i -X POST http://localhost:4000/email \
  -H 'Cookie: session=abc123' \
  -H 'Origin: https://evil.example' \
  -H 'Sec-Fetch-Site: cross-site' \
  -d 'email=evil@example.com'
```

You want to see `403`.

## Common mistakes

- **`GET` routes that change something**, such as `/logout` or `/delete`.
- **`SameSite=None`** because something did not work.
- **Relying only on `SameSite`.**
- **Forgetting routes for the mobile app** that also accept the cookie.
- **Asking for no confirmation** for the most important things. Changing the email should need the password or a passkey again.

## Summary

- CSRF makes the browser of your user send something that they do not want.
- It works because cookies are sent automatically.
- `SameSite=Lax` stops most of it.
- In addition, check where the request comes from, or use the token of your framework.
- `GET` never changes anything.

## Check yourself

> [!QUESTION] Does the attacker need to know the session cookie for CSRF?
>
> - [ ] Yes, they have to steal it first
> - [ ] Yes, but only the first half
> - [x] No, the victim's browser sends it by itself
>
> That is the trick. The attacker never sees the cookie, nor the answer. The action was carried out all the same.

> [!QUESTION] Your cookie has `SameSite=Lax`. Is `GET /delete?id=7` safe?
>
> - [x] No, when a link is followed, the cookie is sent
> - [ ] Yes, `Lax` blocks everything from foreign pages
> - [ ] Yes, because `GET` cannot send data
>
> `Lax` lets normal links through, otherwise everybody would be signed out after a click. So a `GET` may never change anything.

> [!QUESTION] A form in your framework gives the error "CSRF token missing". What is right?
>
> - [ ] Switch off the protection for this route
> - [x] Add the token to the form
> - [ ] Change the form to `GET`
>
> The protection has worked. Nearly every framework has a short way to put the token into the form.

> [!QUESTION] Why does HTTPS not protect against CSRF?
>
> - [ ] Because cookies are not encrypted
> - [ ] Because the foreign page has no certificate
> - [x] Because the request really comes from the user's browser
>
> Everything on the way is encrypted and unchanged. But the content was chosen by somebody else. HTTPS cannot notice that.

**Next:** in the next part, a stranger sends you not a text but a file: [File Uploads Without Surprises](/en/security/file-uploads/).

**Read more:** MDN about [CSRF](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF) and about [cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies).
