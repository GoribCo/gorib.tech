---
title: "Login, Sessions and Tokens"
description: "HTTP forgets who you are after every request. Build a login that remembers with a safe cookie and a session in the database, and learn when a token such as a JWT fits better."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [security, authentication, sessions, backend]
draft: true
---

Amina signs in to your app. Her password is right. A second later she opens her notes, and the server has no idea who she is. Each [HTTP](/glossary/#http) request stands alone, and the login was a different request.

She cannot send her password with every click. So the server gives her something else to show: a ticket, like the one from a cloakroom. In this post you build such a ticket, and you see why it needs some care. Whoever has the ticket gets the coat.

You need [How to Store Passwords Safely](/en/security/storing-passwords/), because we use its code, and [Connect an API to PostgreSQL](/en/backend/connect-api-to-postgresql/).

Two words that are easily mixed up: **authentication** finds out **who you are**. **Authorization** decides **what you may do**. This post is about the first.

## The idea of a session

```mermaid title="Signing in, and staying signed in"
sequenceDiagram
  participant B as Browser
  participant S as Server
  participant D as Database
  B->>S: POST /login with email and password
  S->>D: Save a new session for Amina
  S-->>B: Cookie with a long random value
  B->>S: GET /me with the cookie
  S->>D: Whose session is this?
  D-->>S: Amina
  S-->>B: Hello Amina
```

The **session** is a row in your database: this ticket belongs to Amina, and it is valid until 9 January. The **session token** is the ticket, a long random value. The browser keeps it in a **cookie**, a small value that it sends back to your server with each request, without any code from you.

## Store sessions

```sql title="schema.sql"
CREATE TABLE users (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id    integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
```

```js title="sessions.mjs"
import { createHash, randomBytes } from 'node:crypto'
import { pool } from './db.mjs'

const DAYS = 14
export const MAX_AGE = DAYS * 24 * 60 * 60 * 1000 // in milliseconds

const hash = token => createHash('sha256').update(token).digest('hex')

export async function startSession(userId) {
  const token = randomBytes(32).toString('base64url') // cannot be guessed
  await pool.query(
    'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
    [hash(token), userId, new Date(Date.now() + MAX_AGE)],
  )
  return token
}

export async function findSessionUser(token) {
  if (typeof token !== 'string') return null
  const { rows } = await pool.query(
    `SELECT users.id, users.email
     FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = $1 AND sessions.expires_at > now()`,
    [hash(token)],
  )
  return rows[0] ?? null
}

export async function endSession(token) {
  if (typeof token !== 'string') return
  await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hash(token)])
}
```

- **`randomBytes(32)`** makes a value that nobody can guess. A number that counts up, or the user's id, would be a disaster: you change 7 to 8 and are somebody else.
- **The database stores only a hash** of the token. If somebody gets a copy of the database, they cannot use what they find. A fast hash is fine here, unlike for passwords, because a random value of this length cannot be found by trying.
- **`expires_at`** ends the session after 14 days, even if the browser ignores its own limit.

## The login

Copy `passwords.mjs` and `login.mjs` from the [post about passwords](/en/security/storing-passwords/) and `db.mjs` from the one about [PostgreSQL](/en/backend/connect-api-to-postgresql/) into the folder. Then install the packages with `npm install express zod pg cookie-parser`.

```js title="server.mjs"
import cookieParser from 'cookie-parser'
import express from 'express'
import { z } from 'zod'
import { pool } from './db.mjs'
import { login } from './login.mjs'
import { MAX_AGE, endSession, findSessionUser, startSession } from './sessions.mjs'

const COOKIE = '__Host-session'
const cookieOptions = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' }
const Credentials = z.strictObject({ email: z.email(), password: z.string().min(1).max(200) })

async function findUser(email) {
  const { rows } = await pool.query(
    'SELECT id, email, password_hash AS "passwordHash" FROM users WHERE email = $1',
    [email.toLowerCase()],
  )
  return rows[0]
}

async function requireUser(req, res, next) {
  req.user = await findSessionUser(req.cookies[COOKIE])
  if (!req.user) return res.status(401).json({ title: 'Please sign in', status: 401 })
  next()
}

const app = express()
app.use(express.json({ limit: '10kb' }))
app.use(cookieParser())

app.post('/login', async (req, res) => {
  const input = Credentials.safeParse(req.body)
  const user = input.success && (await login(input.data.email, input.data.password, findUser))
  if (!user) return res.status(401).json({ title: 'Wrong email or password', status: 401 })

  const token = await startSession(user.id)
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: MAX_AGE })
  res.json({ email: user.email })
})

app.get('/me', requireUser, (req, res) => {
  res.json(req.user)
})

app.post('/logout', async (req, res) => {
  await endSession(req.cookies[COOKIE])
  res.clearCookie(COOKIE, cookieOptions)
  res.status(204).end()
})

app.listen(process.env.PORT ?? 4000, () => console.log('Ready'))
```

`requireUser` is a **middleware**: a function that runs before the route. It finds the user or stops the request with `401`. Put it into every route that needs a signed-in person.

To try it, you need a user:

```js title="add-user.mjs"
import { pool } from './db.mjs'
import { hashPassword } from './passwords.mjs'

const [email, password] = process.argv.slice(2)
await pool.query('INSERT INTO users (email, password_hash) VALUES ($1, $2)', [email.toLowerCase(), await hashPassword(password)])
await pool.end()
```

```bash
node add-user.mjs amina@example.com mango-river-42
```

(In a real app, people sign up themselves. A password in a command stays in the history of your terminal, so use only a test password here.)

curl can keep cookies in a file: `-c` saves them, and `-b` sends them.

```text
$ curl -i -c jar -H 'Content-Type: application/json' -d '{"email":"amina@example.com","password":"mango-river-42"}' http://localhost:4000/login
HTTP/1.1 200 OK
Set-Cookie: __Host-session=xbR0v7Hi0WAIZmBSQsbQPfVd5MJiYLSZEzX6HQzx4NA; Max-Age=1209600; Path=/; Expires=Sat, 09 Jan 2027 22:26:43 GMT; HttpOnly; Secure; SameSite=Lax
Content-Type: application/json; charset=utf-8

{"email":"amina@example.com"}

$ curl -b jar http://localhost:4000/me
{"id":1,"email":"amina@example.com"}

$ curl http://localhost:4000/me
{"title":"Please sign in","status":401}
```

(Some headers are left out.)

## What makes the cookie safe

Each word in the `Set-Cookie` line closes one door:

| Setting | What it does |
|---|---|
| `HttpOnly` | JavaScript in the page cannot read the cookie. If an attacker gets a script into your page, it cannot steal the ticket |
| `Secure` | The browser sends it only over HTTPS. Most browsers make an exception for `localhost` |
| `SameSite=Lax` | When another website sends a `POST` to yours, the browser leaves the cookie out |
| `Path=/` | The cookie is valid for the whole site |
| `Max-Age` | The browser deletes it after this time, in seconds |
| `__Host-` in the name | The browser accepts the cookie only if it is `Secure`, has `Path=/` and belongs to exactly this host. A subdomain cannot set it |

`SameSite` protects against an attack called **CSRF** (cross-site request forgery): another website makes your browser send a request, and your cookie would go with it. `Lax` stops this for `POST`, but not for `GET` when somebody clicks a link. That is one more reason why a `GET` must [never change anything](/en/backend/http-for-backend-developers/).

> [!NOTE]
> Safari does not accept `Secure` cookies from `http://localhost`. If the login seems to do nothing there, use another browser during development.

## Signing out

Deleting the cookie in the browser is not enough. Somebody may have a copy. So the server deletes the session, and the ticket is worthless everywhere:

```text
$ curl -b jar -X POST http://localhost:4000/logout

$ curl -b jar http://localhost:4000/me
{"title":"Please sign in","status":401}
```

curl still sends the old cookie here, and the server refuses it.

With sessions in a table, other useful things become easy. "Sign out on all devices" deletes all rows of a user. Do the same when somebody changes their password.

## Tokens: when the ticket contains the answer

There is another way, which you will meet often. A **JWT** (JSON Web Token) does not point to a row in a database. It **contains** the information, and a signature that proves who wrote it:

```js title="jwt.mjs"
import { SignJWT, jwtVerify } from 'jose'

const key = new TextEncoder().encode('only-for-this-example-use-32-random-bytes')

const token = await new SignJWT({ role: 'member' })
  .setProtectedHeader({ alg: 'HS256' })
  .setSubject('1')
  .setExpirationTime('10m')
  .sign(key)

// Anybody can read the middle part, without the key
console.log(JSON.parse(Buffer.from(token.split('.')[1], 'base64url')))

// Only with the key can you check that nobody changed it
const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] })
console.log('valid for user', payload.sub)
```

```text
{ role: 'member', sub: '1', exp: 1798324605 }
valid for user 1
```

A JWT is **signed, not encrypted**. Everybody who has it can read it, so do not put secrets into it. If somebody changes it, the signature no longer fits, and `jwtVerify` throws an error.

The server can check it without asking a database. That is its strength, and also its weakness: you cannot easily take it back. A JWT that is valid for ten minutes stays valid for ten minutes, even if you have just blocked the user.

| | Session in a database | JWT |
|---|---|---|
| Who can check it | Only who can ask the database | Everybody who has the key |
| Ending it at once | Easy, delete the row | Difficult |
| Cost per request | One quick query | A short calculation |
| Fits best | A website or app with its own server | Many services that must trust one login, usually with a short lifetime |

For your own web app, start with sessions. They are simple, and you stay in control.

If you do use a token in a browser, do not keep it in `localStorage`, because any script in the page can read it. An `HttpOnly` cookie is the better place.

## Should you build this yourself?

You should understand it, and for learning you should build it once. For a real product, look at the login that your framework offers, or at a service that does it for you. They also handle what is missing here: resetting a password, confirming an email address, a second factor, and **passkeys**, which let people sign in with their device instead of a password.

Whatever you use, [limit the number of attempts](/en/backend/rate-limiting/) at `/login`.

## Common mistakes

- **Tokens that can be guessed**, such as numbers, dates or the user's id.
- **Checking the login only in the interface.** Hiding a button does not protect the address behind it.
- **Forgetting the second question.** `requireUser` says who it is. Whether note 7 belongs to this person is a separate check: `WHERE id = $1 AND user_id = $2`.
- **Sessions that never end.**
- **Tokens in the address or in log files.**
- **Different messages** for a wrong email and a wrong password. They tell a stranger who has an account.

## Summary

- HTTP does not remember, so the client shows a ticket with each request.
- A session token is long and random, and the server stores only its hash.
- `HttpOnly`, `Secure` and `SameSite` protect the cookie.
- Signing out must delete the session on the server.
- A JWT can be checked without a database, but is hard to take back.

## Check yourself

> [!QUESTION] Why does the database store only a hash of the session token?
>
> - [ ] Because the token is too long for a column
> - [x] So that a stolen copy of the database cannot be used to sign in
> - [ ] So that the user can read their token later
>
> The server hashes the token from the cookie and compares the result. Somebody who has only the hash cannot calculate the token from it.

> [!QUESTION] What does `HttpOnly` do?
>
> - [ ] It sends the cookie only over unencrypted HTTP
> - [ ] It deletes the cookie when the page is closed
> - [x] It hides the cookie from JavaScript in the page
>
> The browser still sends the cookie to the server, but scripts cannot read it. For sending only over HTTPS there is `Secure`.

> [!QUESTION] A user signs out, but your server only deletes the cookie. What is the problem?
>
> - [x] A copy of the token still works
> - [ ] The user cannot sign in again
> - [ ] The browser will refuse new cookies
>
> The session in the database is still valid. Whoever has a copy of the token can go on using it. Delete the row too.

> [!QUESTION] Which statement about a JWT is true?
>
> - [ ] Its content is secret, because it is encrypted
> - [x] Everybody can read it, but a change is noticed
> - [ ] It becomes invalid as soon as the user is blocked
>
> The signature protects against changes, not against reading. A JWT stays valid until it expires, unless you build an extra check.

**Next:** the login asks the database for a user with a value that a stranger typed. See what can go wrong there: [SQL Injection and How to Stop It](/en/security/sql-injection/).

**Read more:** the OWASP cheat sheets on [authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) and [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), and MDN on the [`Set-Cookie` header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie).
