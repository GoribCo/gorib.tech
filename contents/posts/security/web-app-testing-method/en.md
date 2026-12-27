---
title: "A Method for Testing a Web App"
description: "Clicking around finds the obvious. A method finds the rest: permission, map, table of roles, one kind of weakness after another, and notes that prove what you did."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, testing, pentest, owasp]
draft: true
---

You are to test an app for weaknesses. You type `'` into the search. Nothing. You type `<script>` into the name. Nothing. After an hour of trying at random, you say: "Looks good." And if somebody asks what you have **not** looked at, you have no answer.

A test is not a collection of tricks. It is a **method** that ensures that you see everything important, and that you can prove it afterwards. This post shows one in six steps. Depending on the size, it takes a day to two weeks.

> [!WARNING]
> Only test what you have **written** permission for: your own app, a practice app, or a programme that invites you. Without permission, it is a crime in nearly every country, even if you mean well. See [Security Practice and the Law](/en/security/security-practice-and-the-law/).

For practising, there are apps with mistakes built in, such as [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/), which you start on your computer:

```bash
docker run --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop
```

```mermaid title="The way"
flowchart LR
  A["1. Permission<br/>and rules"] --> B["2. Map"] --> C["3. Roles<br/>and rights"] --> D["4. Input"] --> E["5. Business"] --> F["6. Report"]
  E -.-> B
```

## 1. Permission and rules

Before the first request, this is in writing:

- **What** belongs to it (addresses, apps) and what does **not** (the payment provider belongs to somebody else).
- **When**, and from which address you come, so that nobody raises an alarm unnecessarily.
- **What is forbidden:** usually load tests, deception of employees, reading real customer data.
- **Whom do you call** if something breaks, or if you find something very serious? You report that **at once**, and not in the report in two weeks.
- **Accounts:** at least two normal ones and one for each role. Without two accounts, you cannot test the most important thing.

If possible, test in an environment that is like production, but with made-up data. And ask for the source code: with it, you find more in the same time.

## 2. The map

Before you attack anything, use the app like a customer. Everything, once: register, order, cancel, forget the password. Meanwhile, a [proxy](/en/security/use-a-proxy/) records what goes over the line.

At the end, you have a list:

```text
way in               method  login?   parameters        remarks
/login               POST    no       email, password   limit?
/orders/{id}         GET     yes      id                consecutive number!
/orders/{id}/export  GET     yes      id, format        creates a PDF
/admin/users         GET     admin    page, sort        in the JS, not in the menu
/api/v1/…            ?       ?        ?                 old version?
```

Also look where no button leads: in the JavaScript files of the page, in `robots.txt`, in the API description, in old versions. Interesting is everything that **takes something in, belongs to somebody, or does something**.

In this step, you also think about what would be the worst: what would an attacker want here? This gives you the order for the rest of the time. A [threat model](/en/security/threat-modelling/) already contains the answer.

## 3. Roles and rights

This is where most of the serious findings are, so it comes **before** the input. For each way in, and each role:

| | Nobody | Amina | Rafi | Admin |
|---|---|---|---|---|
| Order of Amina: see | 401 | 200 | **?** | 200 |
| Order of Amina: change | 401 | 200 | **?** | 200 |
| Order of Amina: export | 401 | 200 | **?** | 200 |
| List of users | 401 | **?** | **?** | 200 |

How: do it as Amina, take the request, put in Rafi's token, and send it again. A small [script](/en/security/owasp-api-top-10/) does this for the whole table.

Also the login itself:

- Does the session really end when logging out? Send an old request again.
- Is the token for a new password usable once, short-lived, and tied to the account?
- How many attempts does somebody have for a password or a six-digit code?
- Does "forgotten password" reveal whether an address is registered?

## 4. Input

Now for each parameter: **where does it end up?** From the place follows what you try:

| It ends up in … | Weakness | Harmless test |
|---|---|---|
| A database query | [SQL injection](/en/security/sql-injection/) | `'` and look at whether the answer changes |
| The page | [XSS](/en/security/cross-site-scripting/) | `<b>test</b>`: is it bold? |
| An address that the server fetches | [SSRF](/en/security/ssrf/) | An address of your own that records visits |
| A file name | Path traversal | `../` in a name |
| A file | [Upload](/en/security/file-uploads/) | A different type than allowed |
| A template | Template injection | `{{7*7}}`: does 49 appear? |
| An object | [Deserialization](/en/security/unsafe-deserialization/) | Recognise the format, look into the code |

Note the word "harmless". You want to **prove** that there is a hole, and not cause damage. One foreign record is enough as proof, better one of your second account. Nobody has to copy 10,000.

Also look at what is stored and appears **later** somewhere else: the name in an email, in the PDF, on the page for the support.

## 5. The business

No tool finds this, because technically everything is right:

- Use a voucher twice. And two requests at the **same moment** ([race condition](/en/programming/race-conditions/)).
- Quantity −1. Price in another currency. 0.001 pieces.
- Leave out step 3 of the order, and call step 4 directly.
- Order, get the points, and cancel. Are the points gone?
- What happens on the last day of a trial, or after a payment that failed?

Ask yourself at each step: **which assumption did the developer make here?** Then break exactly that one.

## 6. Write everything down, from the beginning

For each test, a line, also for the ones that found nothing:

```text
10:42  /orders/17 as rafi     200!  finding 1, request saved in 01.txt
10:55  /orders/17/export      200!  the same cause as finding 1
11:20  search: ' " ) --       no difference, SQL seems parameterised
11:35  not tested: refunds (no test card)
```

This helps in three ways: you do not forget anything, you can prove everything, and if the operator asks "Was that you, at 11:20?", you know it.

The last line is especially important. **What was not tested belongs in the report.** Otherwise everybody believes that it is safe.

How a finding is written so that somebody repairs it: [A Security Report That Gets Fixed](/en/security/security-report/).

At the end, clean up: delete test accounts and files, and hand over or destroy the data you saw, as agreed.

## Tools

Tools help with the **width**: a scanner (ZAP, Nuclei) quickly finds missing headers, known holes, and forgotten files. You supply the **depth**: rights, business, combinations. Let the scanner run at the beginning, look at its results critically, and spend your time on steps 3 and 5.

Take care with automatic scanners in production: they fill in forms, send emails, and create orders.

As a complete list for looking things up, the OWASP Web Security Testing Guide is good. As a learning place, the free Web Security Academy by PortSwigger, with exercises for each kind of weakness.

## Common mistakes

- **Beginning without written permission.**
- **Only one account.** Then the most important class of mistakes remains invisible.
- **Beginning with tricks** before the map is ready.
- **Handing over the report of a scanner** as a test.
- **Causing damage in order to prove something.**
- **Hiding what was not tested.**

## Summary

- First permission and rules, in writing.
- A map of all the ways in, then the table of roles and rights.
- For each input, ask where it ends up, and test that harmlessly.
- Think about the business: which assumption can be broken?
- Note everything, also what found nothing and what remains open.

## Check yourself

> [!QUESTION] Why do you need two normal user accounts?
>
> - [ ] In case one gets locked
> - [x] To test whether one can reach the data of the other
> - [ ] So that the test goes twice as fast
>
> Missing checks of the owner are the most frequent serious finding. With one account, you see only your own data.

> [!QUESTION] On the first day, you find a hole through which all the customer data can be read. What do you do?
>
> - [ ] Write it into the report, due in two weeks
> - [ ] Download all of it as proof
> - [x] Stop, secure the smallest proof, and call the agreed person at once
>
> Somebody else may already be using it. One record is enough as evidence, and more would be damage of its own.

> [!QUESTION] What does a scanner find worst?
>
> - [x] A voucher that can be redeemed twice
> - [ ] A missing security header
> - [ ] An out-of-date version of a library
>
> For the scanner, both answers look successful. Only somebody who knows the business sees that the second should have been refused.

> [!QUESTION] You did not have a test card, and could not check refunds. What do you do?
>
> - [ ] Leave it out, nobody will ask
> - [x] Write into the report that this part was not tested, and why
> - [ ] Assume that it is safe
>
> Whoever reads the report decides on the basis of it. A gap that is named can be closed, and a hidden one cannot.

**Next:** the most important tool for this: [Use a Proxy to See and Change Requests](/en/security/use-a-proxy/).

**Read more:** the [Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/) by OWASP.
