---
title: "How to Store Passwords Safely"
description: "Why a password must never be saved as it is, what hashing and salt do, why a fast hash is the wrong choice, and how to check a login with working Node.js code."
author: gorib-tech
date: 2026-12-18
level: intermediate
tags: [security, passwords, authentication, nodejs]
draft: true
---

You are building a login page. A person types a password, and tomorrow you must be able to tell whether they typed the same one again. The simple way is to save the password in the [database](/glossary/#database) and compare.

Then one day somebody copies your database. It may be a stolen backup, a [bug](/glossary/#bug) in your code or a former colleague. Now they have every password, and because many people use the same password on several sites, they can try them on email accounts and banks too.

The goal of this post: store something that lets **you** check a password, but that is of as little use as possible to a thief.

> [!TIP]
> The safest password is one you never handle. If you can, let a trusted login service, your framework's own login system or passkeys do this work. Read on to understand what they do, or when you must do it yourself.

## Step 1: hash, do not encrypt

A **hash function** turns any text into a value of a fixed length. The same text always gives the same value, and there is no way to calculate the text back from it. So you store the hash, and at login you hash what the person typed and compare the two.

**Encryption** is different: anyone with the key can turn it back into the original. If a thief can copy your database, they may well find the key too. You never need to read a password back, so do not make it possible.

## Step 2: add a salt

A hash alone is not enough. If two people both use `mango123`, they have the same hash, and the thief sees that at once. Worse, they can calculate the hashes of millions of common passwords **once** and look up everybody in that list.

A **salt** is a random value, new for every user, that you mix into the password before hashing. Now the same password gives a different result for each person, and no list made in advance works.

The salt is **not a secret**. You store it next to the hash, because you need it again at login. Its job is to force the thief to attack every user separately.

## Step 3: be slow on purpose

A thief with your hashes does not reverse them. They **guess**: take a common password, hash it with the salt, compare, take the next one. So the question is how many guesses they can make per second.

Functions such as SHA-256 are made to be fast, which is right for checking a downloaded file and wrong for passwords. Password functions such as **Argon2id**, **scrypt** and **bcrypt** are slow on purpose. Argon2id and scrypt also need a lot of memory, which makes it expensive to run thousands of guesses at once on special hardware.

This program counts how many guesses one processor core can check in a second:

```js title="speed.mjs"
import { createHash, randomBytes, scryptSync } from 'node:crypto'

// How many guesses can one CPU core check in a second?
function perSecond(guess) {
  const start = performance.now()
  let n = 0
  while (performance.now() - start < 2000) guess(String(n++))
  return Math.round(n / ((performance.now() - start) / 1000))
}

const salt = randomBytes(16)
const cost = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }
console.log('SHA-256:', perSecond(g => createHash('sha256').update(g).digest()).toLocaleString('en'), 'guesses per second')
console.log('scrypt: ', perSecond(g => scryptSync(g, salt, 32, cost)).toLocaleString('en'), 'guesses per second')
```

On an Apple M1 laptop:

```text
SHA-256: 1,254,184 guesses per second
scrypt:  3 guesses per second
```

That is about 400,000 times fewer. An attacker has much faster machines than this laptop, but the slow function holds them back in the same way. For a person logging in, a third of a second is hardly noticeable.

## The code

Node.js has scrypt built in, so this needs no packages:

```js title="passwords.mjs"
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt)
// Cost settings. Higher N = slower and more memory, for you and for an attacker.
const COST = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }

export async function hashPassword(password) {
  const salt = randomBytes(16) // new and random for every user
  const hash = await scryptAsync(password, salt, 32, COST)
  // Keep the settings and the salt next to the hash: all are needed to check a login
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64'), hash.toString('base64')].join('$')
}

export async function checkPassword(password, stored) {
  const [, N, r, p, salt, hash] = stored.split('$')
  const expected = Buffer.from(hash, 'base64')
  const options = { N: Number(N), r: Number(r), p: Number(p), maxmem: COST.maxmem }
  const actual = await scryptAsync(password, Buffer.from(salt, 'base64'), expected.length, options)
  return timingSafeEqual(actual, expected) // takes the same time wherever the first difference is
}
```

And a small test:

```js title="demo.mjs"
import { hashPassword, checkPassword } from './passwords.mjs'

const a = await hashPassword('mango-river-42')
const b = await hashPassword('mango-river-42')
console.log(a)
console.log(b)
console.log('right password:', await checkPassword('mango-river-42', a))
console.log('wrong password:', await checkPassword('mango-river-43', a))
```

```text
scrypt$131072$8$1$yw5ItqrE3I2bgJ0O0gezdA==$NRY2oeETHiy82U2O9Y6nD7lRC6FDG6hpC03V3Y63tZU=
scrypt$131072$8$1$CYYsY52IYuPIK3s5XjKRbg==$af7Xp20BwOqT2bf/sSELEGWWsbw/RP9Ubkm+u+3rUCE=
right password: true
wrong password: false
```

Both lines come from the same password, but they look completely different. That is the salt at work.

Look at one stored value:

| Part | Example | Why it is stored |
|---|---|---|
| Function | `scrypt` | So that you can change to another one later |
| Settings | `131072`, `8`, `1` | Needed to calculate the same hash again |
| Salt | `yw5ItqrE…` | Needed to calculate the same hash again |
| Hash | `NRY2oeET…` | The value to compare with |

Two details in the code are easy to miss:

- **`maxmem`:** these settings need about 128 MB of memory for each hash, which is more than Node.js allows by default. Plan for that on a small server: ten logins at the same moment need more than 1 GB.
- **`timingSafeEqual`:** a normal comparison stops at the first difference, so the time it takes can give away a little information. This function always takes the same time.

## When the account does not exist

There is one more small leak, and it is in the login itself. If nobody has registered with an email address, there is no hash to check, so the simple code answers at once. For an existing account, it takes a third of a second. A stranger with a stopwatch can find out who has an account, even if the message is always the same.

So do the same work in both cases, with a stored hash that belongs to nobody:

```js title="login.mjs"
import { randomBytes } from 'node:crypto'
import { checkPassword, hashPassword } from './passwords.mjs'

const nobody = await hashPassword(randomBytes(32).toString('hex'))

export async function login(email, password, findUser) {
  const user = await findUser(email)
  const ok = await checkPassword(password, user?.passwordHash ?? nobody)
  return user && ok ? user : null
}
```

## Which function and which settings?

The [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) is the usual reference. In December 2026 it recommends, in this order:

1. **Argon2id** with at least 19 MiB of memory, 2 iterations and 1 degree of parallelism.
2. **scrypt** with at least N = 2^17, r = 8, p = 1, if Argon2id is not available. These are the settings above.
3. **bcrypt** with a work factor of 10 or more, for older systems only. It has a limit of 72 bytes per password.
4. **PBKDF2** with HMAC-SHA-256 and 600,000 iterations or more, if you must follow the FIPS-140 standard.

Computers get faster, so check these numbers again when you build something new. When you raise your settings, you cannot recalculate the old hashes, because you do not have the passwords. Instead, wait for each person to log in. At that moment you have the password, so you can hash it again with the new settings and save the result.

## What happens at login

```mermaid title="Checking a login"
flowchart TD
  A[Email and password<br/>arrive over HTTPS] --> B[Refuse if there were<br/>too many attempts]
  B --> D[Find the stored<br/>salt and hash]
  D --> E[Hash the typed password<br/>with the same salt]
  E --> F{Same hash?}
  F -->|Yes| G[Start a session]
  F -->|No| H[Wrong email<br/>or password]
```

Slow hashing protects you when the database is stolen. It does not stop somebody from trying passwords on your login page, so you also need [rate limiting](/en/backend/rate-limiting/).

## Rules for the passwords themselves

Many sites still ask for a capital letter, a number and a symbol, and a new password every three months. The current [guidelines from NIST](https://pages.nist.gov/800-63-4/sp800-63b.html), the United States standards institute, say the opposite:

- **Ask for length:** at least 15 characters when the password is the only check, or at least 8 when there is a second factor. Allow long ones too, with at least 64 characters.
- **Do not demand** a mix of character types.
- **Do not force regular changes.** Ask for a new password only when there is a sign that the old one was stolen.
- **Refuse common and leaked passwords.** [Pwned Passwords](https://haveibeenpwned.com/Passwords) is a free list of passwords found in known leaks.

## Common mistakes

- **Using MD5, SHA-1 or SHA-256 alone.** They are far too fast, even with a salt.
- **One salt for everybody,** or the email address as the salt. Use `randomBytes` for every password.
- **Writing passwords into log files.** If you log whole requests, the password is in there. Remove it first.
- **Sending a forgotten password by email.** If a site can do that, it stored the password in a readable form. Send a link that works once and expires soon.
- **Saying which part was wrong.** "No account with this email" tells a stranger who has an account. "Wrong email or password" does not.
- **Inventing your own method.** Use a known function through a well-tested library.

## Summary

- Never store a password, not even encrypted. Store a salted hash.
- The salt is random, different for every user and not secret.
- Use a slow function made for passwords: Argon2id, or scrypt if you do not have it.
- Store the settings with the hash, so that you can raise them later.
- Limit login attempts, and prefer long passwords to complicated ones.

## Check yourself

> [!QUESTION] Why is SHA-256 the wrong choice for passwords, although it is a good hash function?
>
> - [ ] It can be calculated backwards
> - [x] It is so fast that a thief can try very many guesses
> - [ ] It gives the same result for all passwords
>
> Nobody has to reverse a hash to find a weak password. They guess and compare. A slow function makes every guess expensive.

> [!QUESTION] Where do you store the salt?
>
> - [x] Next to the hash, in the same record
> - [ ] Nowhere, it is calculated again at login
> - [ ] In a secret place, because it must not be known
>
> You need it at each login, and it is not a secret. Its job is to make every hash different, so that each user must be attacked separately.

> [!QUESTION] A site sends you your old password by email. What does that tell you?
>
> - [ ] Its support is especially good
> - [ ] It uses a modern hash function
> - [x] It stores passwords in a form that can be read
>
> From a hash, nobody can get the password back, the site included. Do not use that password anywhere else, and be careful with this site.

> [!QUESTION] You want to raise the cost settings. What happens to the users you already have?
>
> - [ ] Calculate all hashes again tonight
> - [x] Hash each password again when that person next logs in
> - [ ] Nothing can be done, so keep the old settings
>
> You do not have the passwords, so you cannot recalculate. At login you have one for a moment, and can store it with the new settings.

**Next:** stop people from guessing on your login page with [Rate Limiting](/en/backend/rate-limiting/).

**Read more:** the [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html) and the Node.js documentation on [`crypto`](https://nodejs.org/api/crypto.html), which has also had Argon2 since version 24.7.
