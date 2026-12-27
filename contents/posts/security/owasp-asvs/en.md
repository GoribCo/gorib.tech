---
title: "OWASP ASVS: Turn Security into Requirements"
description: "'The app must be secure' cannot be built and cannot be tested. A free list of 345 checkable sentences can. How to pick the ones that matter and put them into tickets and tests."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, owasp, requirements, testing]
draft: true
---

In the contract, it says: "The application must be secure." The customer means something by it, the developers something else, and the tester a third thing. At the end, there is a quarrel, because nobody can say whether the sentence has been fulfilled.

Compare it with this one: "Verify that user set passwords are at least 8 characters in length although a minimum of 15 characters is strongly recommended." You can build that, test it, and answer yes or no.

The **ASVS** (*Application Security Verification Standard*) by OWASP consists of 345 such sentences. It is free, and the current version, 5.0, is from 2025.

You need the [OWASP Top 10](/en/security/owasp-top-10/) for the overview.

## Top 10 or ASVS?

| | OWASP Top 10 | ASVS |
|---|---|---|
| What is it? | The most frequent **dangers** | A list of **requirements** |
| For | Awareness, getting started | Building, checking, contracts |
| "Do we fulfil it?" | Cannot really be answered | Yes or no, for each sentence |

"We are OWASP Top 10 compliant" is a sentence for advertising. "We fulfil ASVS 5.0 Level 1, with three exceptions that are listed here" can be checked.

## Three levels

| Level | Requirements | For whom? |
|---|---|---|
| **1** | 70 | Every app. The first line of defence |
| **2** | 70 + 183 | Apps with personal data, money, or a business behind them. The goal for most |
| **3** | All 345 | Banks, health, infrastructure, where an attack does great damage |

Begin with level 1. 70 sentences are manageable: a team can go through them in two mornings.

## 17 chapters

Encoding and sanitization, validation and business logic, web frontend, API, files, authentication, sessions, authorization, tokens, OAuth, cryptography, communication, configuration, data protection, secure coding, logging, WebRTC.

Not all of them concern you. If you have no WebRTC and no file upload, those chapters fall away: write down "does not apply", with a reason. **Leaving something out is allowed. Leaving it out silently is not.**

## What does a requirement look like?

```text
V8.2.2 (Level 1)
Verify that the application ensures that data-specific access is restricted to
consumers with explicit permissions to specific data items to mitigate insecure
direct object reference (IDOR) and broken object level authorization (BOLA).
```

In simple words: nobody may open the order of somebody else by changing the number. You know this from [Broken Access Control](/en/security/broken-access-control/).

The number is important. In reports and tickets, write it with the version: `v5.0.0-8.2.2`. Between versions 4 and 5, nearly all the numbers changed, and without the version, nobody knows what is meant.

Some of the sentences may surprise you, because they contradict old habits:

- V6.2.10: a password stays valid until it has been stolen or the user changes it. **No** forced change every 90 days.
- V6.2.12: new passwords are compared with lists of stolen ones.

## From the sentence to the test

The list is only worth something when it reaches the everyday work. Three ways, and you need all of them:

```mermaid title="A requirement ends up in three places"
flowchart LR
  A["ASVS 8.2.2"] --> B["In the ticket:<br/>acceptance criterion"]
  A --> C["As an automatic test"]
  A --> D["As a common building block,<br/>that does it right by itself"]
```

**As a criterion in the ticket:**

> "Show an order" is finished when …
> - the order is displayed
> - another user gets 404 for it (`v5.0.0-8.2.2`)

**As a test:**

```js
test('nobody sees the order of somebody else [v5.0.0-8.2.2]', async () => {
  const order = await createOrder({ owner: 'amina' })
  const res = await as('rafi').get(`/orders/${order.id}`)
  assert.equal(res.status, 404)
})
```

With the number in the name, the test list is at the same time the proof.

**As a building block:** if every team has to remember to set cookies correctly, somebody will forget it. If there is one common `createSession()` that does it right, then the requirement is fulfilled 20 times, and checked once. This is by far the best way, and it saves work instead of making it.

## How to begin

1. **Fix the scope.** One app, level 1.
2. **Go through it together:** for each requirement, *yes*, *no*, *do not know*, or *does not apply*. With *yes*, write where one can see it. A "yes, I think so" is a *do not know*.
3. **Sort the *no* ones** by risk, and not by number. [Threat modelling](/en/security/threat-modelling/) helps.
4. **Make tickets**, with an owner. The three worst ones first.
5. **Everything new** gets the matching requirements into the ticket from the start.
6. **Look again in half a year.**

A simple table in the repository is enough:

```text title="security/asvs.csv"
id,answer,evidence,note
v5.0.0-6.2.1,yes,tests/password.test.js,
v5.0.0-8.2.2,no,,ticket 902: export and search do not check the owner
v5.0.0-17.1.1,n/a,,no WebRTC
```

ASVS can be downloaded as CSV and JSON, so you do not have to type anything.

## What is it good for otherwise?

- **In contracts:** "The app fulfils ASVS 5.0 Level 2." This is clear for both sides.
- **For a penetration test:** the testers know what they are to check, and you get results that you can compare.
- **For learning:** each chapter shows you what you have never thought about.
- **For AI assistants:** give the assistant the few requirements that fit the function, instead of "write secure code". And then check the result all the same.

For apps on telephones, there is a sister, the MASVS. And for **how** something is tested, the [Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/).

## What it does not do

It does not know your business. "A voucher can be used only once" is in no standard. And a list that has been ticked off does not make an app secure: a "yes" says that there is a protection, and not that it works everywhere. So it does not replace a [test](/en/security/web-app-testing-method/) or thinking.

## Common mistakes

- **Wanting level 3 because it sounds best.** Then nothing gets finished.
- **Ticking off in order to be finished.** Without evidence, a *yes* is worth nothing.
- **An Excel file that somebody fills in once a year.**
- **Quoting numbers without the version.**
- **Handing over 345 sentences to a team** without help. Pick, explain, build common blocks.

## Summary

- ASVS turns "secure" into sentences that can be answered with yes or no.
- Level 1 has 70 requirements and suits every app. Level 2 is the goal for most.
- What does not apply is left out, with a reason.
- Put them into tickets, tests, and best of all into common building blocks.
- It is a basis, and no substitute for thinking about your own business.

## Check yourself

> [!QUESTION] A customer demands: "OWASP Top 10 compliant." What do you suggest?
>
> - [ ] Agree, that is a well-known standard
> - [ ] Refuse, security cannot be described
> - [x] ASVS with a level and a version, because that can be checked
>
> The Top 10 are a list of dangers. Requirements to which one can answer yes or no are in the ASVS.

> [!QUESTION] Your app has no file upload. What do you do with this chapter?
>
> - [x] Note "does not apply", with the reason
> - [ ] Delete it from the table
> - [ ] Answer everything with "yes"
>
> If an upload is added one day, somebody sees at once that this chapter is now due.

> [!QUESTION] Which way fulfils a requirement most reliably in 20 services?
>
> - [ ] A mail to all of the teams
> - [x] A common building block that does it right by itself
> - [ ] A check once a year
>
> Whoever uses the block does not have to remember anything. It is tested and improved in one place.

> [!QUESTION] The answer to a requirement is: "Yes, I think we do that." How do you enter it?
>
> - [ ] As yes
> - [ ] As does not apply
> - [x] As "do not know", until there is evidence
>
> A test, a place in the code, or a setting is evidence. Many holes are found exactly where everybody "thought so".

**Next:** the requirements for logins and rights in detail. You know [OAuth](/en/security/oauth-and-openid-connect/) and [Authorization Models](/en/security/authorization-models/) from this roadmap, and then comes [API Security](/en/security/owasp-api-top-10/).

**Read more:** the [ASVS](https://owasp.org/www-project-application-security-verification-standard/) itself, also as CSV.
