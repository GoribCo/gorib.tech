---
title: "OAuth 2.0 and OpenID Connect Explained"
description: "'Sign in with …' and 'This app wants to see your photos' are two different things. Follow the whole way step by step, and know what you must check."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, oauth, authentication, openid-connect]
draft: true
---

A website prints photos. Yours are with another service. How does the printer get them?

In the past, such sites asked: "Please enter your password for the photo service." With it, they could do **everything**: read your messages, delete your account, and for ever, until you changed the password.

**OAuth 2.0** solves this: the printer gets a **key of its own**, which can only read photos and which you can take back at any time. It never sees your password.

You need [Login, Sessions and Tokens](/en/security/login-sessions-tokens/) and [Hashing and Signing](/en/security/encryption-hashing-signing/).

## Two things that are often mixed up

| | OAuth 2.0 | OpenID Connect (OIDC) |
|---|---|---|
| Question | **May** this app do something for me? | **Who** is this person? |
| Result | An access token | Also an ID token |
| Example | "The printer may read your photos" | "Sign in with …" |

OAuth is like the key card of a hotel: it opens room 214, but your name is not on it. OpenID Connect is a layer on top that adds an identity card. Whoever uses only an access token for signing in is building a security hole.

## Who takes part?

- **You**, the owner of the photos.
- **The client**: the app that wants something, here the printer.
- **The authorization server**: where you sign in. It gives out tokens.
- **The resource server**: the API with the photos.

The last two often belong to the same company.

## The way, step by step

It is called the **authorization code flow with PKCE**:

```mermaid title="The code through the browser, the token on the direct way"
sequenceDiagram
  participant U as You in the browser
  participant C as Photo printer (server)
  participant A as Sign-in server
  participant R as Photos API
  U->>C: "Print my photos"
  C->>U: Go to the sign-in server
  U->>A: Sign in: "Yes, it may read photos"
  A->>U: Back to the printer, with a code
  U->>C: Code
  C->>A: Code + secret proof
  A->>C: Access token
  C->>R: Photos please, with the token
```

**Step 1.** The printer sends you to the sign-in server, with an address that contains everything:

```js title="start.mjs"
import { createHash, randomBytes } from 'node:crypto'

const verifier = randomBytes(32).toString('base64url')                       // stays with you
const challenge = createHash('sha256').update(verifier).digest('base64url')  // travels through the browser

const address = new URL('https://login.example/authorize')
address.search = new URLSearchParams({
  response_type: 'code',
  client_id: 'photo-print',
  redirect_uri: 'https://print.example/callback',
  scope: 'openid profile photos.read',
  state: randomBytes(16).toString('base64url'),
  code_challenge: challenge,
  code_challenge_method: 'S256',
})
console.log(address.href)
```

- **`scope`**: what is asked for. As little as possible.
- **`redirect_uri`**: where you come back to. It must be registered exactly.
- **`state`**: a random value that you save in the session.
- **`code_challenge`**: the PKCE part. We will come to it.

**Step 2.** You sign in **with the photo service**, on its own page. There it says: "Photo Print wants to: read your photos." You agree.

**Step 3.** You come back with a **code**: `https://print.example/callback?code=abc&state=…`. The printer checks whether `state` is the saved one. If not, somebody else began this process, and it stops.

**Step 4.** The server of the printer exchanges the code for a token, directly, without the browser.

**Step 5.** With the token in the header `Authorization: Bearer …`, it fetches the photos.

### Why this detour with the code?

Everything that goes through the browser can be seen: in the history, in logs, by extensions. So only a **code** goes through it, which is valid once and for a short time. The valuable token takes the direct way.

And if somebody does steal the code? That is what **PKCE** (spoken "pixie") is for. At the beginning, the printer makes up a secret (`verifier`) and sends only its hash. When exchanging, it has to show the secret itself. The thief has only the code, and gets nothing.

## The tokens

| Token | For whom | Lives |
|---|---|---|
| **Access token** | For the API | Short, minutes to an hour |
| **Refresh token** | Gets new access tokens | Long, can be withdrawn |
| **ID token** (only OIDC) | For **your app**: who signed in? | Only for signing in |

Do not look into an access token, even if it looks like a JWT. It is meant for the API, and its form can change.

The **ID token** is a signed JWT with contents such as:

```json
{
  "iss": "https://login.example",
  "sub": "248289761001",
  "aud": "photo-print",
  "exp": 1798765200,
  "nonce": "n-0S6_WzA2Mj",
  "email": "amina@example.com"
}
```

You must check it: the **signature** with the public key of the server, **`iss`** (from whom), **`aud`** (is it for **my** app?), **`exp`** (still valid?) and **`nonce`** (does it belong to this attempt?). A library does all of that.

> [!WARNING]
> Remember people by `iss` and `sub`, and not by the email address. Addresses change, are given to somebody else, or are not checked with some providers. Then a stranger could get into an existing account.

## What you should no longer use

Many guides on the internet are ten years old. The [current security rules](https://www.rfc-editor.org/rfc/rfc9700.html) (RFC 9700, 2025) say clearly:

- **No "implicit flow"**, in which the token comes directly through the address.
- **No "password grant"**, in which the app asks for the password itself.
- **PKCE for all**, also for apps with a server.
- **Compare `redirect_uri` exactly**, without wildcards.

**OAuth 2.1** puts all of this together in one document. At the end of 2026, it was still a draft, but you can already build according to it.

## Which way for which case?

| Case | Way |
|---|---|
| Website with a server | Code + PKCE, tokens stay on the server, the browser gets a session cookie |
| App on the phone | Code + PKCE, over the system browser |
| Only JavaScript in the browser | Better with a small server of your own in between |
| A television or a command line | Device code: "Enter this code on your phone" |
| A program without a person | Client credentials |

## Do it yourself?

**The client: with a library.** For Node.js, for example `openid-client`, and for most frameworks there is something finished. Do not write the checks yourself.

**The sign-in server: almost never yourself.** Take a service, or a finished open program such as Keycloak. There, hundreds of details are waiting that all concern security.

And if you only need a login for your own app, without foreign apps? Then you do **not** need OAuth. A session with a cookie, a [good password hash](/en/security/storing-passwords/) and [passkeys](/en/security/passkeys-and-mfa/) are simpler and at least as safe. "Sign in with …" is a convenience for your users, and not a duty.

## Checklist for "Sign in with …"

- [ ] Code flow with PKCE, and `state` and `nonce` are checked
- [ ] Only `openid`, `email` and `profile` as scope, no more
- [ ] The ID token is checked by a library
- [ ] People are saved by `iss` + `sub`
- [ ] The client secret is only on the server
- [ ] After signing in, there is a **new** session
- [ ] What happens if somebody clicks "No"?
- [ ] A second way in, if the provider fails

## Common mistakes

- **Using an access token as a proof of who somebody is.**
- **Tokens in `localStorage`.** With [XSS](/en/security/cross-site-scripting/), they are gone.
- **Asking for all scopes**, "we might need them". People then click "No".
- **Not checking `state`.**
- **Linking accounts by the same email address** without further proof.

## Summary

- OAuth gives an app limited access without a password. OpenID Connect says who somebody is.
- The code goes through the browser, and the token on the direct way.
- PKCE makes a stolen code worthless, and `state` protects against foreign processes.
- Check ID tokens with a library, and remember `iss` and `sub`.
- For your own login alone, you do not need any of it.

## Check yourself

> [!QUESTION] What does an access token say?
>
> - [ ] Who the person is
> - [x] What the app may do
> - [ ] What the password is
>
> For the identity, there is the ID token from OpenID Connect. Whoever uses the access token for it can be deceived with one from another app.

> [!QUESTION] Somebody steals the code from the address. Why is it of no use to them?
>
> - [ ] The code is encrypted
> - [ ] The code contains the name of the owner
> - [x] For the exchange, one needs the secret, of which only the hash was sent
>
> That is PKCE. The secret never left the printer. Besides, the code is valid only once and for a short time.

> [!QUESTION] By what do you recognise a person who comes back with "Sign in with …"?
>
> - [x] By `iss` and `sub`
> - [ ] By the email address
> - [ ] By the name
>
> `sub` is fixed with this provider and is never given to somebody else. Email addresses can change or belong to another person later.

> [!QUESTION] You are building an app with its own accounts and no foreign apps. Do you need OAuth?
>
> - [ ] Yes, without it a login is not safe
> - [x] No, a normal login with a session is enough
> - [ ] Yes, because of data protection
>
> OAuth is for giving access to others. Without this need, it only brings more parts that can be wrong.

**Next:** you know who somebody is. What may they do? [Authorization: Roles, Permissions and Ownership](/en/security/authorization-models/).

**Read more:** [how OpenID Connect works](https://openid.net/developers/how-connect-works/), and an overview of [OAuth 2.1](https://oauth.net/2.1/).
