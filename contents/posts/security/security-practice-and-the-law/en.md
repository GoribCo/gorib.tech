---
title: "Security Practice and the Law: Test Only with Permission"
description: "Where you may practise attacks, why 'I only looked' does not protect you, and what to do when you find a hole by accident."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [security, ethics, career, beginners]
draft: true
---

You have learned that one should change the number in an address and see what happens. On the page of your doctor, there is `?patient=1041`. Only to see whether it is safe, you type 1042. And there is a stranger's file.

You wanted to help. In many countries, you may still have committed a crime just now. This post is about where the line is, how you can practise as much as you like, and what to do if you find something.

> [!IMPORTANT]
> This is not legal advice. The laws differ from country to country, and change. If it matters to you, ask somebody who knows the law where you live.

## The one rule

**Test only what belongs to you, or what you have permission for, in writing.**

Most countries have a law against accessing computers without permission. The details differ, but some things are similar in many places:

- **Good intentions** are often no excuse.
- **"It was not protected"** often does not help either. An open door is not an invitation.
- **You did not break anything?** Looking can already be enough.
- **Trying** can be enough, even without success.

That sounds hard. But think of a house: a stranger goes along the street and tries every door handle. "Only to warn you" would not calm you either.

## Where you may practise

There are many places that are made for it:

| Place | What it is |
|---|---|
| Your own app on your own computer | The best one, because you can also repair it |
| [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/) | A shop that is full of holes on purpose |
| [Web Security Academy](https://portswigger.net/web-security) by PortSwigger | Free lessons with exercises for each kind of attack |
| Capture the flag (CTF) | Competitions in which you look for a hidden text |

Juice Shop runs with one command:

```bash
docker run --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop
```

Note the `127.0.0.1`. The app is broken on purpose, so it must not be reachable from your network or the internet.

Take care with "my own app" if it runs somewhere else. The server belongs to the provider, and many have rules about what tests you may do. Look at them first. The same is true for your school and your employer: your account there is not permission to test.

## Programmes that invite you

Many companies say publicly: "Look for holes with us, and tell us." This is called **vulnerability disclosure**, and if there is a reward, **bug bounty**. You find them on platforms such as [HackerOne](https://www.hackerone.com/) and [Bugcrowd](https://www.bugcrowd.com/), or on the page of the company.

Read the rules **before** you begin:

- **Which addresses** belong to it (the "scope")? Everything else is forbidden.
- **Which methods** are allowed? Overloading a server and deceiving employees are nearly always forbidden.
- **What happens with data** that you see?
- Do they promise not to take legal action if you follow the rules ("safe harbor")?

Do not expect quick money. Many experienced people look there. As a place to learn after the exercises, it is good.

## You find something by accident

It happens: you use a page normally, and suddenly see somebody else's order.

```mermaid title="What to do when you find a hole"
flowchart TD
  A["You notice something"] --> B["Stop.<br/>Do not go deeper"]
  B --> C["Note what you did<br/>and when"]
  C --> D["Look for the<br/>right contact"]
  D --> E["Report it,<br/>calmly and clearly"]
  E --> F["Wait, ask again,<br/>and stay friendly"]
```

1. **Stop.** Do not try whether it works for others too. One example is enough.
2. **Save no data of others.** If you have some, say so in the report and delete it.
3. **Find the contact.** Many sites have a file at `/.well-known/security.txt`, which is [made for that](https://securitytxt.org/). Otherwise look for `security@…`, the legal notice, or the national computer emergency team (CERT).
4. **Write a report:**

```text
Subject: Security problem: orders of other customers are visible

Hello,

while using your shop on 12 December at about 15:00 (UTC),
I opened my order at https://shop.example/orders/7001. By a
typing mistake, I opened /orders/7002 and saw the order of
another customer, with name and address.

I stopped there, saved nothing and have told nobody.

I think the server does not check whether an order belongs to
the person who is signed in.

You can reach me at this address if you have questions.
```

5. **Give them time.** 90 days are common before somebody writes about it publicly. If nobody answers, ask again, or ask a CERT to help.

**Never** write "Pay me, or I will publish it". That is blackmail, even if your discovery is real.

## The other side: be easy to reach

You also run a page. Make it easy for honest people to help you. Put a text file at `/.well-known/security.txt`:

```text title="security.txt"
Contact: mailto:security@shop.example
Expires: 2027-12-31T23:00:00.000Z
Preferred-Languages: en, bn
```

`Contact` and `Expires` are required by the standard, [RFC 9116](https://www.rfc-editor.org/rfc/rfc9116.html). And if somebody writes: thank them, answer quickly, and do not threaten. Whoever is threatened tells it to others next time, and not to you.

## If you want to make it your profession

Testing with permission is a real job, called **penetration testing**. Such a test always begins with a contract: what is tested, when, how, and who can be called if something breaks.

But there are many other jobs in security, and more of them: finding attacks, repairing holes, advising developers, checking the cloud. Good developers who understand security are wanted everywhere.

What helps for all of them: do exercises, write about what you learned, and build something yourself. Whoever has built an app understands better where it breaks.

And remember that your good name is your capital. People will give you access to their systems. One "small test" without permission can end this before it begins.

## Common mistakes

- **"I will try it on a real page, only quickly."**
- **Running a scanning tool against foreign addresses.** To the other side, it looks like an attack.
- **Going on after finding something** in order to have better proof.
- **Trusting permission that was only spoken.** Have it in writing, with the addresses and the dates.
- **Publishing at once**, out of anger, because nobody answers.

## Summary

- Test only your own systems, or those for which you have written permission.
- There are free places for practising every kind of attack.
- Bug bounty programmes allow only what is in their rules.
- If you find something by accident: stop, note it, report it.
- Make it easy for others to report something to you.

## Check yourself

> [!QUESTION] You want to try an attack that you have just read about. Where?
>
> - [x] On Juice Shop on your own computer
> - [ ] On a small page that probably nobody watches
> - [ ] On the page of your school, because you have an account
>
> There, everything is allowed, and nobody is harmed. An account is permission to use a page, and not to attack it.

> [!QUESTION] By accident, you see the data of another customer. What do you do next?
>
> - [ ] Look at ten more to prove how serious it is
> - [ ] Tell it in a forum, so that others are warned
> - [x] Stop and report it to the company
>
> One example is enough for the report. Everything beyond it harms other people and you, and going public early helps attackers first.

> [!QUESTION] A company has a bug bounty programme for `shop.example`. May you test `intern.shop.example` too?
>
> - [ ] Yes, it belongs to the same company
> - [x] Only if the rules name it
> - [ ] Yes, if you find something important there
>
> The permission applies only to what is listed. If you are not sure, ask before you begin.

> [!QUESTION] Somebody writes to you that your page has a hole. How do you react?
>
> - [ ] Threaten with the police, because they tested it
> - [ ] Do not answer, so that nobody finds out
> - [x] Thank them, check it, and say when it will be repaired
>
> They have done you a service. If you are friendly, you will be told again next time, and before others know it.

**Next:** back to technology, with three words that are often mixed up: [Encryption, Hashing and Signing](/en/security/encryption-hashing-signing/).

**Read more:** [disclose.io](https://disclose.io/) collects rules and texts for fair reporting.
