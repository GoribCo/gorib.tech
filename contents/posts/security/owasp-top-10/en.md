---
title: "The OWASP Top 10 for Developers"
description: "The best-known list of security risks, translated into questions about your own code, with a link to where each one is solved."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [security, owasp, checklist, beginners]
draft: true
---

In nearly every job advert for developers, in every security course and in many contracts, you read "OWASP Top 10". Some people treat it like a law, others like a checklist that one ticks off. It is neither.

**OWASP** is a non-profit organisation whose volunteers write free material about secure software. Its best-known work is a list of the ten most important risks for web applications. The current one is from [2025](https://owasp.org/Top10/2025/). In this post, you go through all ten, with a question about your own code for each.

You need the earlier parts of [Web Security Basics](/series/web-security-basics/). This is a summary of them, with some new points.

## How to read the list

Each point is a **group** of mistakes, and not a single one. The order comes from data about many tested applications, and from a survey of people who work in the field. So it is a good answer to "Where should I look first?", but not a proof that everything else is unimportant.

## A01: Broken access control

**Users can see or do something that they should not.**

*Ask:* If I change the number in the address, do I see something of somebody else? Does the server check **every** request?

→ [Broken Access Control](/en/security/broken-access-control/)

This point also contains requests that your **server** makes for a stranger (**SSRF**). Example: people may enter an address, and your server fetches the picture from there. Somebody enters `http://localhost:5432` or an internal address of your cloud. If you need such a function, allow only certain addresses, and check also where the name really leads.

## A02: Security misconfiguration

**The software is fine, but it was set up badly.**

*Ask:* Does an error page show the names of files? Is the storage public? Does the password from the instructions still work? Which ports are open?

→ [Security Headers](/en/security/security-headers-and-csp/), [Ports and Firewalls](/en/networking/ip-addresses-ports-firewalls/), [Cloud Accounts](/en/cloud-devops/cloud-accounts/)

It was in fifth place before, and has moved up. More and more is decided by settings and not by code.

## A03: Software supply chain failures

**Something in what you did not write yourself is broken or bad:** packages, base images, tools, the pipeline.

*Ask:* Do I know what is in my app? When did I last update? Who can change my pipeline?

→ [Dependencies](/en/security/dependencies/)

## A04: Cryptographic failures

**Secret things can be read, because encryption is missing or wrong.**

*Ask:* Does everything run over HTTPS? How are the passwords stored? Where is the key?

→ [Encryption, Hashing and Signing](/en/security/encryption-hashing-signing/), [HTTPS and TLS](/en/networking/https-and-tls/), [Storing Passwords](/en/security/storing-passwords/)

## A05: Injection

**Foreign data are carried out as a command.**

*Ask:* Is there a place where I join texts to make SQL, HTML or a command?

→ [SQL Injection](/en/security/sql-injection/), [Cross-Site Scripting](/en/security/cross-site-scripting/)

A third form is commands for the operating system. Not this:

```js
exec(`convert ${filename} out.png`) // dangerous
```

but a call in which the arguments stay separate:

```js
execFile('convert', [filename, 'out.png'])
```

## A06: Insecure design

**The code does what was planned. The plan was bad.**

*Ask:* What happens if somebody does this a thousand times? Backwards? With minus one? Can somebody order a voucher and cancel it, and keep the voucher?

→ [Think Like an Attacker](/en/security/think-like-an-attacker/)

No tool finds this, because there is no mistake in the code. You have to think about it **before** you write it.

## A07: Authentication failures

**Somebody can pretend to be another person.**

*Ask:* May one try as many passwords as one likes? Does a session end? What does "forgotten password" do?

→ [Login, Sessions and Tokens](/en/security/login-sessions-tokens/), [Passkeys and MFA](/en/security/passkeys-and-mfa/), [Rate Limiting](/en/backend/rate-limiting/)

## A08: Software or data integrity failures

**You trust code or data without checking whether they are genuine.**

*Ask:* Do I check the signature of messages from the payment service? Do I load scripts from foreign addresses?

→ [Encryption, Hashing and Signing](/en/security/encryption-hashing-signing/)

If you include a script from a foreign address, you can fix its hash. If the file changes, the browser no longer runs it:

```html
<script src="https://cdn.example/lib.js"
  integrity="sha384-…" crossorigin="anonymous"></script>
```

## A09: Security logging and alerting failures

**Somebody attacks, and nobody notices.**

*Ask:* Would I notice if somebody tried a thousand passwords tonight? Who gets the message?

→ [Logging](/en/backend/logging/), [Monitoring Basics](/en/cloud-devops/monitoring-basics/)

Write down: failed sign-ins, refused access, changes of rights and passwords. **Do not** write down: passwords, tokens, complete card numbers.

## A10: Mishandling of exceptional conditions

**Something unexpected happens, and the app does the wrong thing.** This point is new in the list.

*Ask:* What does my code do if a check itself fails?

```js
async function mayOpen(user, room) {
  try {
    return await askServer(user, room)
  } catch {
    return true // dangerous: if the check fails, everybody may enter
  }
}
```

If the check does not work, the answer must be **no**. This is called **fail closed**. It also includes: a payment that stops in the middle and leaves half of it done. Use [transactions](/en/backend/connect-api-to-postgresql/), and do not hide errors.

→ [Errors and Debugging](/en/programming/errors-and-debugging/)

## All ten in one picture

```mermaid title="Where in your app?"
flowchart LR
  U["Browser"] -->|"A05, A07"| A["Your app<br/>A01, A06, A10"]
  A -->|"A05"| D[("Data<br/>A04")]
  P["Packages,<br/>pipeline"] -->|"A03, A08"| A
  S["Settings,<br/>cloud"] -->|"A02"| A
  A -->|"A09"| L["Logs and<br/>alarms"]
```

## How to use it

- **For learning:** one risk per week. Read, try it in [Juice Shop](https://owasp.org/www-project-juice-shop/), and look for it in your own app.
- **When reading code:** take the ten questions beside you.
- **When planning:** A01, A06 and A10 are decided before the first line is written.

What it is **not** made for: "We fulfil the Top 10, so we are secure." It is a list of the most frequent things, and it does not say exactly what must be fulfilled. For that, OWASP has the [ASVS](https://owasp.org/www-project-application-security-verification-standard/), a long list of requirements that can be checked, at three levels.

There are also lists for other things, for example for APIs, for mobile apps and for applications with language models.

## Common mistakes

- **Only running a tool.** It finds A03 well, a part of A02 and A05, and hardly anything of A01 and A06, although these hurt most.
- **Learning the numbers by heart.** They change with each edition. Learn the ideas.
- **Working with an old list.** Many texts still show the one from 2021.
- **Ticking it off once.** Your app changes, and so does the list.

## Summary

- The Top 10 show where web applications most often have serious problems.
- In first place are missing checks about who may do what.
- Settings and foreign packages have become more important.
- If a check fails, the answer is no.
- It is a beginning, and not a proof of security.

## Check yourself

> [!QUESTION] Which of the ten risks can a tool hardly find?
>
> - [ ] Old packages with known holes
> - [ ] Missing security headers
> - [x] That Amina can see Tom's invoice
>
> For the tool, both invoices are valid answers. It does not know whose they are. That needs a test with two users.

> [!QUESTION] Your check of rights asks another service, and this one does not answer. What should happen?
>
> - [x] Access is refused
> - [ ] Access is allowed, so that people can work
> - [ ] The last person who asked gets access
>
> If you do not know whether somebody may, the answer is no. Otherwise it would be enough to disturb the other service in order to get in.

> [!QUESTION] People may enter the address of a picture, and your server fetches it. Which danger is there?
>
> - [ ] The picture could be ugly
> - [x] Somebody enters an internal address that only your server can reach
> - [ ] The browser blocks the picture
>
> The server is inside your network and can get to places that are closed to the outside. This is called SSRF.

> [!QUESTION] A company advertises: "Our app fulfils the OWASP Top 10." What does this tell you?
>
> - [ ] The app has no security holes
> - [ ] OWASP has tested the app
> - [x] They know the most frequent risks, but nothing is proved
>
> OWASP does not test or certify any apps. The list describes risks, and is not a standard with which one can comply completely.

**Next:** go through your own app, point by point: [A Security Checklist](/en/security/security-checklist/).

**Read more:** the [OWASP Top 10:2025](https://owasp.org/Top10/2025/) in full, with examples and solutions for each point.
