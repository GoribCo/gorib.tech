---
title: "Coordinated Disclosure and Bug Bounties"
description: "You find a hole in somebody else's software. Whom do you tell, how long do you wait, and what may you never do? And the other side: how a company makes it easy to be told."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, disclosure, bug-bounty, career]
draft: true
---

You are using a library, and notice something odd: with a certain input, it hands out data that it should not. You check it twice, on your own computer. It is real. The library is used by thousands of companies.

If you write about it on the internet now, attackers know it at the same moment as everybody else. If you say nothing, perhaps somebody else has known it for a long time already. Between the two is a path that has proved itself: **coordinated disclosure**. First the maker, with a fair period, and then everybody.

> [!WARNING]
> This is about holes in software that you run **yourself**, and about systems whose operators **explicitly allow** testing. Foreign systems without permission are off limits, even with good intentions. Read [Security Practice and the Law](/en/security/security-practice-and-the-law/) first. Laws differ from country to country, and this post is not legal advice.

## The way

```mermaid title="From finding to publishing"
flowchart LR
  A["Found, proved<br/>on your own system"] --> B["Report to<br/>the maker"] --> C["They confirm"] --> D["They repair,<br/>you test again"] --> E["Update and<br/>CVE appear"] --> F["You write<br/>about it"]
  B -. "no answer" .-> G["Ask again, then<br/>a CERT as a mediator"] -.-> E
```

### 1. Whom do you tell?

In this order:

1. `https://example.com/.well-known/security.txt`: a small standardised file with the contact
2. `SECURITY.md` in the repository, or "Report a vulnerability" under *Security* on GitHub
3. A page "Security" or "Responsible Disclosure"
4. `security@…`

**Never in a public issue**, not even as a question: "Is it intended that …?" That is already a publication.

If you find nobody: write to the general contact, without details: "I would like to report a security problem. To whom may I send it?" If this leads nowhere either, a **CERT** helps. Nearly every country has one, and they mediate.

### 2. What do you write?

Exactly what is in a [good report](/en/security/security-report/): which version, what can happen, the steps, a small proof, and a suggestion if you have one. In addition:

- That you have not told anybody else
- When you would like to publish, as a **suggestion**
- Whether and under what name you would like to be mentioned

What does **not** belong in it: a demand for money. "I have found something, and will tell you what for 500" is blackmail in many countries. You may ask whether there is a reward programme, **after** you have reported it.

### 3. How long do you wait?

90 days are usual. That is a custom, and not a law. It becomes shorter when the hole is already being attacked, and longer when the repair is difficult and the maker is visibly working on it. Agree on the date, and give notice before you publish.

The deadline is there to protect the **users**. Without one, some makers would never repair anything.

### 4. The CVE

So that everybody can talk about the same hole, it gets a number. Often, the maker requests it, and on GitHub, a maintainer can do it with one click. If there is nobody, you can request it yourself through a form at MITRE.

### 5. Publishing

After the update, write about it: what it was, how you found it, how the maker reacted. This is good for others, and one of the best things that you can show in an [application](/en/career/application-security-interview/). Give people a few days to install the update before you show a working attack. And be fair to the maker. They have repaired it.

## Bug bounties

Some companies **invite** people to search, and pay for findings. There are platforms for this (HackerOne, Bugcrowd, Intigriti, YesWeHack), and programmes of individual companies.

The rules of the programme are your permission, and **only** within them. Read them completely, each time:

- **Scope:** which addresses belong to it? `shop.example.com` yes, `blog.example.com` perhaps not.
- **What is forbidden:** load tests, tricking employees, automatic scanners, looking at real customer data.
- **What is not paid for:** often missing headers, and reports of scanners.
- **Safe harbour:** a promise that you will not be sued as long as you keep to it.

If you come across customer data by accident: stop at once, do not save anything, and report it.

### Can one live from it?

A few can. Most earn little, and irregularly. Many people search in the same programmes, and only the **first** one with a finding gets paid. As a way of learning, it is excellent, and as the only income, risky.

If you want to begin:

1. First practise with [apps made for it](/en/security/web-app-testing-method/), until you know the kinds of weakness.
2. Choose **one** programme, and stay with it for weeks. Whoever knows the app well finds what others overlook.
3. Look for missing rights and mistakes in the business logic. Scanners do not find them, so fewer people do.
4. Few, good reports. Ten bad ones ruin your reputation on the platform.

And a word about reports by AI: maintainers are drowning in long, plausible-sounding, wrong reports. Some projects have therefore closed their programmes or no longer pay. So: only report what you have **reproduced yourself**, step by step. An assistant may help with the wording, and not with the claim.

## The other side: be easy to reach

Do you run a website or a library? Then somebody will find something one day. Make it easy for them:

```text title="/.well-known/security.txt"
Contact: mailto:security@example.com
Expires: 2028-01-01T00:00:00Z
Preferred-Languages: en, bn
Policy: https://example.com/security
```

And on the page `/security`, four sentences: what may be tested, how we react, when you will get an answer, that we do not sue you as long as you keep to it.

Then keep to it:

| When | What |
|---|---|
| Within 2 days | "Thank you, we have received it, Mina is looking at it." |
| Within a week or so | Confirmed or not, with a reason |
| Regularly | How it is going, also if there is nothing new |
| At the end | Repaired, thanks by name, and agreed publication |

Most of the anger in this field comes from **silence**. Never threaten somebody who reports in good faith. This becomes public, and nobody will ever tell you anything again.

You do not need money for it. A sincere thank-you and a name on a page are worth a lot to many people. And do not start a paid programme before you have cleared away what your own [scanners](/en/security/security-scanning/) find.

For products with software that are sold in the EU, the Cyber Resilience Act now also demands a contact for reports, and since September 2026, that makers report holes that are being actively attacked to the authorities within a short time.

## Common mistakes

- **Testing first, and asking for permission afterwards.**
- **A public issue** with the details.
- **Demanding money.**
- **Collecting more data than necessary for the proof.**
- **As a company:** no contact, no answer, or a letter from the lawyer.

## Summary

- First the maker, in confidence, with a fair period, and then the public. 90 days are usual.
- Look for `security.txt` or `SECURITY.md`. If nobody answers, a CERT helps.
- With bug bounties, the rules of the programme are your permission, and nothing beyond them.
- Only report what you have reproduced yourself.
- As an operator: be reachable, answer, thank, repair.

## Check yourself

> [!QUESTION] You find a hole in an open library. Where do you report it?
>
> - [ ] As a public issue, so that it is repaired quickly
> - [ ] On social media, tagging the maintainers
> - [x] Confidentially, through "Report a vulnerability" or the address in `SECURITY.md`
>
> In public, attackers would read it before there is a repair. Projects have the confidential way for exactly this.

> [!QUESTION] A programme allows tests on `shop.example.com`. You see something odd on `intern.example.com`. What do you do?
>
> - [x] Do not test it, and at most tell them what you noticed
> - [ ] Test it, it is the same company
> - [ ] Test only a little
>
> The permission applies only to what is in the scope. Outside of it, you are without protection.

> [!QUESTION] The maker has not answered for three weeks. What is sensible?
>
> - [ ] Publish everything at once
> - [x] Ask again, try another way, and then bring in a CERT
> - [ ] Forget it
>
> The email may have got lost. A CERT has contacts, and experience with exactly these cases.

> [!QUESTION] An AI assistant claims that there is a hole in a project. What do you do before reporting it?
>
> - [ ] Send the text on, the maintainers will check it
> - [ ] Have a second assistant confirm it
> - [x] Reproduce it yourself, step by step, on your own system
>
> Such claims are often wrong and cost volunteers hours. If you cannot show it, there is nothing to report.

**Next:** the last station: [The Application Security Interview](/en/career/application-security-interview/).

**Read more:** the standard for [security.txt](https://www.rfc-editor.org/rfc/rfc9116).
