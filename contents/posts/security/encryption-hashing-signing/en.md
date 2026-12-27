---
title: "Encryption, Hashing and Signing: What Is the Difference?"
description: "Three tools with three different jobs. Learn which one you need for passwords, files, messages and downloads, with a few lines of Node.js for each."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [cryptography, security, nodejs, beginners]
draft: true
---

"The passwords are encrypted." "The file is hashed, so nobody can read it." "We use Base64 for security." You hear such sentences often, and each contains a mistake.

There are three tools, and each solves another problem. After this post, you will know which one you need, and will see at once when somebody mixes them up.

You need [JavaScript](/en/programming/javascript-basics/) and Node.js to run the examples.

## Overview

| Tool | Question | Can you go back? | Needs a key? |
|---|---|---|---|
| **Hashing** | Is it still the same? | No | No |
| **Encryption** | Can nobody else read it? | Yes, with the key | Yes |
| **Signing** | Who wrote it, and was it changed? | There is nothing to go back to | Yes |

## Hashing: a fingerprint

A **hash function** makes a short text of fixed length out of anything:

```js title="hash.mjs"
import { createHash } from 'node:crypto'

const sha = text => createHash('sha256').update(text).digest('hex')
console.log(sha('Pay 10 euros to Amina'))
console.log(sha('Pay 90 euros to Amina'))
```

```text
370ae1757984eec52fba18e656511381790fcf54720b4c30136a95b9043135c8
e238dc6d94c39b46701654ec9951704fe81517c3b93137fb1612c611f618178f
```

One sign is different, and the result is completely different. The same input always gives the same result, and from the result one cannot calculate the input.

**Good for:** Is the download complete? Has this file changed? Do I already have this picture?

**Not good for:** hiding something that can be guessed. A telephone number has only so many possibilities. A program tries all of them and compares the hashes. So a hashed telephone number is **not** anonymous.

For **passwords**, a normal hash is also wrong, because it is far too fast. You need one that is slow on purpose, such as Argon2id or scrypt. [Storing Passwords](/en/security/storing-passwords/) explains it.

## Encryption: a locked box

Encrypting makes something unreadable, and with the right key it can be read again:

```js title="encrypt.mjs"
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

const key = randomBytes(32)

function encrypt(text) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), data])
}

function decrypt(box) {
  const decipher = createDecipheriv('aes-256-gcm', key, box.subarray(0, 12))
  decipher.setAuthTag(box.subarray(12, 28))
  return Buffer.concat([decipher.update(box.subarray(28)), decipher.final()]).toString('utf8')
}

const box = encrypt('My address is Lake Road 5')
console.log(box.toString('base64'))
console.log(decrypt(box))
```

```text
Dt9UHDOPfeVntCCqToM/OI6MGzEPNQoByHFePTtBNHuBkiQ8lBAy9sBGQlG6tJ4XTLTKZxI=
My address is Lake Road 5
```

(The first line is different each time.)

- **AES-256-GCM** is the name of the method. It is a standard that is used everywhere.
- **`iv`** is a random start value. It must be new for **every** message, but it is not secret. Without it, the same text would always look the same.
- **`getAuthTag`** is a kind of seal. If somebody changes a single bit in the box, `decrypt` stops with an error (`unable to authenticate data`), and does not return nonsense.

The difficult part is not the method. It is the question **where the key is**. If it lies beside the encrypted data in the same database, a thief takes both. It belongs in a [store for secrets](/en/cloud-devops/settings-and-secrets/), or in a key service of your cloud.

### One key or two?

| | **Symmetric** | **Asymmetric** |
|---|---|---|
| Keys | One, the same for both | A pair: public and private |
| Speed | Very fast | Slow |
| Problem | How do both sides get the key? | |
| Example | AES | Key exchange in HTTPS |

[HTTPS](/en/networking/https-and-tls/) uses both: first the slow way to agree on a key, and then the fast one with this key.

## Signing: a seal with a name

You publish a program. How do people know that it comes from you, and that nobody has put a virus in it?

You have a **pair** of keys. With the private one, you sign. With the public one, **everybody** can check, but nobody can sign:

```js title="sign.mjs"
import { generateKeyPairSync, sign, verify } from 'node:crypto'

const { publicKey, privateKey } = generateKeyPairSync('ed25519')
const message = Buffer.from('Version 1.4 of the app')
const signature = sign(null, message, privateKey)

console.log(verify(null, message, publicKey, signature))
console.log(verify(null, Buffer.from('Version 1.4 of the virus'), publicKey, signature))
```

```text
true
false
```

The message itself is **not** secret. Everybody can read it. A signature only says who it is from and that it is unchanged.

You use it all the time without noticing: for updates of your phone, for certificates, for [SSH keys](/en/networking/ssh/) and for passkeys.

```mermaid title="Two pairs of keys, two directions"
flowchart TD
  subgraph S["Sign: I prove that it is from me"]
    direction LR
    A["Private key<br/>signs"] --> B["Public key<br/>checks"]
  end
  subgraph E["Encrypt: only you can read it"]
    direction LR
    C["Public key<br/>locks"] --> D["Private key<br/>opens"]
  end
```

### With a shared secret: HMAC

If only **two** sides are involved who already share a secret, there is a simpler way, **HMAC**: a hash into which the secret is mixed. Payment services often use it. They send you "order 7 has been paid", together with an HMAC. You calculate it yourself and compare:

```js title="webhook.mjs"
import { createHmac, timingSafeEqual } from 'node:crypto'

function isGenuine(body, received, secret) {
  const expected = createHmac('sha256', secret).update(body).digest()
  return received.length === expected.length && timingSafeEqual(received, expected)
}
```

`timingSafeEqual` always takes the same time. A normal `===` stops at the first difference, and from the time one could guess the right value piece by piece.

Without this check, anybody could tell your shop that an order has been paid.

## And Base64?

```js
Buffer.from('c2VjcmV0', 'base64').toString() // 'secret'
```

**Base64 is not protection.** It is only another way to write bytes, so that they can be sent as text. Everybody can turn it back, without a key. The same is true for the middle part of a [JWT](/en/security/login-sessions-tokens/): signed, but readable by everybody.

## Which one do I need?

| Task | Tool |
|---|---|
| Store passwords | A slow password hash (Argon2id, scrypt) |
| Check whether a download is complete | A hash |
| Check whether a download is really from this company | A signature |
| Store health data that you need to read again | Encryption |
| Notice whether a message from a partner is genuine | HMAC or a signature |
| Send something over the internet | HTTPS, do not build your own |

## Do not invent anything

The most important rule in this field: **use finished, well-known tools, and use them as their instructions say.** Methods that you invent yourself look safe because **you** cannot break them. That does not mean anything.

- Do not use old methods: MD5, SHA-1, DES, or AES in ECB mode.
- For random values, use `crypto.randomBytes` or `crypto.randomUUID`, and never `Math.random()`. That one can be predicted.
- If possible, take a library that offers only safe ways, such as [libsodium](https://doc.libsodium.org/).

## Common mistakes

- **"Encrypting" passwords.** If you can turn them back, a thief can do it too.
- **The key in the code, or beside the data.**
- **The same `iv` twice** with the same key. With GCM, that breaks the protection completely.
- **Taking Base64 for encryption.**
- **Taking a hash for proof of who sent something.** Everybody can calculate one. For that, a key is needed.

## Summary

- Hashing: a fingerprint, no way back, no key.
- Encryption: readable only with the key, and there is a way back.
- Signing: shows who it is from and that it was not changed. The content stays readable.
- Base64 is only a way of writing.
- Use known tools, and think most of all about where the key lies.

## Check yourself

> [!QUESTION] You need to store a customer's bank account number, and use it again next month. Which tool?
>
> - [ ] A hash
> - [x] Encryption
> - [ ] A signature
>
> You must be able to read the number again, so there has to be a way back. A hash would destroy it, and a signature would leave it readable.

> [!QUESTION] On a download page, there is a SHA-256 hash beside the file. Somebody has taken over the page. Does the hash protect you?
>
> - [x] No, they can exchange the file and the hash
> - [ ] Yes, a hash cannot be forged
> - [ ] Yes, but only if it is long enough
>
> Everybody can calculate a hash for any file. With a signature, the attacker would also need the private key, and that is not on the page.

> [!QUESTION] A colleague shows you `YW1pbmE6c2VjcmV0` and says it is encrypted. What do you think?
>
> - [ ] It must be a hash, because it is short
> - [ ] It is safe, because nobody can read it
> - [x] It looks like Base64, and everybody can turn it back
>
> No key is needed for that. Whoever sees it has the content, here a name and a password.

> [!QUESTION] Your server gets the message "order 7 has been paid". How do you know that it is from the payment service?
>
> - [ ] The message arrives over HTTPS
> - [x] You check its HMAC or signature
> - [ ] It contains the right order number
>
> HTTPS protects the way, but everybody can open an HTTPS connection to you. Only somebody with the secret can calculate the right value.

**Next:** see all three at work together: [HTTPS and TLS](/en/networking/https-and-tls/).

**Read more:** the [crypto module](https://nodejs.org/api/crypto.html) of Node.js.
