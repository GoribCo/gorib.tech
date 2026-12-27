---
title: "Passkeys and Multi-Factor Authentication"
description: "Why a good password is not enough, how the six digits in your app are made, and why passkeys cannot be stolen by a false page."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [authentication, passkeys, mfa, security]
draft: true
---

Your password has 20 characters and is stored nowhere else. Then you get an email from "your bank", click, and type it into a page that looks exactly right. Now somebody has it, and its length was of no use.

Passwords have a basic weakness: they are **secrets that you tell somebody**. This post shows two ways out: a second proof beside the password, and passkeys, which replace it completely.

You need [Storing Passwords](/en/security/storing-passwords/) and [Login, Sessions and Tokens](/en/security/login-sessions-tokens/).

## Three kinds of proof

| Factor | For example |
|---|---|
| Something you **know** | Password, PIN |
| Something you **have** | Phone, security key |
| Something you **are** | Fingerprint, face |

**Multi-factor authentication** (MFA, with two also 2FA) asks for two **different** kinds. A password and a second password are not two factors.

If somebody steals your password, they still need your phone. This stops most attacks, because most of them use lists with stolen passwords from other sites.

## Not every second factor is equally good

| Method | Stops stolen passwords | Stops false pages | Note |
|---|---|---|---|
| Code by SMS | Yes | No | Numbers can be taken over by deceiving the phone company |
| Code from an app (TOTP) | Yes | No | Works without a network |
| "Allow?" on the phone | Yes | Only partly | People press yes when they are asked often enough |
| **Passkey, security key** | Yes | **Yes** | The best |

SMS is still **much better than nothing**. But if you can choose, choose something from further down.

Why do codes not stop false pages? Because the page asks for the code too, and passes it on to the real one within seconds.

## How are the six digits made?

At the beginning, your app and the server agree on a secret, usually with a QR code. After that, both calculate, independently of each other: the secret plus the **time**, in steps of 30 seconds:

```js title="totp.mjs"
import { createHmac } from 'node:crypto'

function oneTimeCode(secret, time = Date.now()) {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(time / 1000 / 30)))

  const hash = createHmac('sha1', secret).update(counter).digest()
  const start = hash.at(-1) & 0x0f
  const number = hash.readUInt32BE(start) & 0x7fffffff
  return String(number % 1_000_000).padStart(6, '0')
}

const secret = '12345678901234567890'
console.log(oneTimeCode(secret, 59_000))
console.log(oneTimeCode(secret, 60_000))
console.log(oneTimeCode(secret, 89_000))
```

```text
287082
359152
359152
```

The time is given in milliseconds here. After 59 seconds, there is one code, from second 60 to second 89 the next one. No message is sent. That is why it also works in flight mode. The method is a standard, [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238.html), and the secret in the example comes from there.

(This is for understanding. In a real app, use a library. It also has to accept a code only **once**, allow a little difference between the clocks, and [limit the attempts](/en/backend/rate-limiting/). There are only a million possibilities.)

## Passkeys: no secret that you could give away

A **passkey** is a [pair of keys](/en/security/encryption-hashing-signing/) that your device makes for **one** site:

- The **private** key stays on your device, or in your password manager. You never see it.
- The **public** key gets stored by the site.

```mermaid title="Sign in with a passkey"
sequenceDiagram
  participant U as You and your device
  participant B as Browser
  participant S as Site
  S->>B: Sign this random number
  B->>B: Which site is this really?
  B->>U: Fingerprint, face or PIN, please
  U->>B: Signature, made for exactly this site
  B->>S: Signature
  S->>S: Check it with the public key
```

You unlock it with your fingerprint, face or PIN. This stays on the device. The site gets only the signature.

Why is that so good?

1. **False pages get nothing.** The browser connects each passkey with the name of the site. On `your-bank.example.evil.example`, it simply does not offer the passkey for the bank. You do not have to notice the difference. The browser does.
2. **Nothing worth stealing is on the server.** Public keys may be known to everybody.
3. **Nothing can be guessed or used twice.** Each site has its own.
4. **It is quicker.** One touch, and no code to copy.

It is even two factors in one: the device, which you have, and your finger or PIN.

## The questions that everybody asks

**What if I lose my phone?** Many passkeys are synchronised through your account with Apple, Google or Microsoft, or through a password manager. Then they are on your new device too. Still, set up a **second** one, for example on another device or a security key.

**Does the site get my fingerprint?** No. It only unlocks the key on your device.

**Can I sign in on another person's computer?** Yes. It shows a QR code, you scan it with your phone, and confirm it there.

**Can I still use a password?** At most sites, yes. As long as this is so, the password remains the weakest door. Make it long, and turn on a second factor for it.

## For your own app

The standard behind it is called [WebAuthn](https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API). In the browser, there are two calls: `navigator.credentials.create()` for signing up and `navigator.credentials.get()` for signing in. On the server, you have to check the answers carefully: the random number, the name of the site, the signature.

Do not write this check yourself. For Node.js, there is [SimpleWebAuthn](https://simplewebauthn.dev/docs/), and many finished login services can already do it. [passkeys.dev](https://passkeys.dev/) has instructions for the whole way.

What you should plan:

- **Offer passkeys, and do not force them.** Not everybody has a suitable device.
- **Allow several** for each account, with a name and a date, so that one can delete a lost one.
- **Test on real devices.** Passkeys work only over `https`, or on `localhost`.

## The back door: "I have lost my access"

An account is as safe as its weakest way in. If a friendly email is enough to reset everything, attackers will write a friendly email.

- **Recovery codes:** give out about ten at the beginning, each valid once. Store them only as a hash, like passwords.
- **Send a message for every change:** "A new passkey was added." To the old address too.
- **Ask again before important things:** changing the email, deleting the account, large payments.
- **Decide in advance** what the support may do, and what never.

## For yourself, today

1. **Your email first.** Whoever has it can reset all the others.
2. Then: password manager, GitHub, domain, hosting, bank.
3. Passkey if possible, otherwise an app with codes.
4. Print the recovery codes, or put them somewhere that does not depend on your phone.

NIST, the American authority for standards, also requires in its [current rules](https://pages.nist.gov/800-63-4/sp800-63b.html) that services at the middle security level offer a way of signing in that false pages cannot steal.

## Common mistakes

- **Only one passkey, and no way back.**
- **Codes without a limit for attempts.**
- **Asking for the second factor only at the login**, but not when the password is changed.
- **Security questions.** The name of your first pet is on social media.
- **Reading a code to somebody on the telephone.** No real support asks for it.

## Summary

- A second factor of another kind stops the attacks with stolen passwords.
- Codes can still be stolen by a false page. Passkeys cannot.
- With a passkey, the private key never leaves you, and the browser checks the site.
- For your own app, use a finished library.
- Plan for the lost device from the beginning.

## Check yourself

> [!QUESTION] Why does a passkey not work on a false bank page?
>
> - [ ] The page does not have a certificate
> - [ ] The bank has blocked the page
> - [x] The browser gives the passkey only to the site for which it was made
>
> The false page has another name, so the browser does not even offer it. You do not have to notice the deception yourself.

> [!QUESTION] Which combination is real two-factor authentication?
>
> - [x] A password and a code from your phone
> - [ ] A password and the name of your first school
> - [ ] Two different passwords
>
> Know and have are two different kinds. The other two are both only things that one knows, and can be stolen in the same way.

> [!QUESTION] Somebody steals the database of a site that uses only passkeys. What do they get for signing in?
>
> - [ ] The fingerprints of the users
> - [x] Only public keys, with which nobody can sign in
> - [ ] The private keys, but encrypted
>
> The private keys were never there, and the fingerprints were not either. This is a big difference from a database with passwords.

> [!QUESTION] Your app offers codes from an app. What must you still do?
>
> - [ ] Send the code by email too
> - [ ] Show the code again on the page
> - [x] Limit the number of attempts
>
> There are only a million codes. Without a limit, a program could try so many of them that it will be lucky at some point.

**Next:** whoever tries many times must be slowed down: [Rate Limiting](/en/backend/rate-limiting/).

**Read more:** OWASP's [cheat sheet on multi-factor authentication](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html).
