---
title: "Write a Security Report That Gets Fixed"
description: "You found it, reported it, and half a year later it is still open. A finding has to convince three readers. A template, a before and after, and what happens after sending."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, reporting, writing, teamwork]
draft: true
---

A tester works for two weeks. The result: a PDF of 84 pages. On page 3, a coloured pie chart. On page 41, the hole through which every customer can read the invoices of all the others. Half a year later, the next tester finds the same hole.

Nobody was lazy. The management did not understand page 41. The developer never got to see the PDF. And who should do it by when was written nowhere.

A finding that is not repaired was worth nothing. So writing is not the annoying part after the work. It **is** the work.

## Three readers

| Who | Wants to know | Has time for |
|---|---|---|
| Management | How bad is it? What does it cost us? What do you need from me? | One page |
| Head of the team | What first? How much work? | The list |
| Developer | How do I reproduce it? Where is it? How do I repair it? | One finding |

A good report serves all three, **separately**. Nobody has to search in the text of another.

## A finding, before and after

**Before:**

> **IDOR vulnerability (HIGH)**
> The application is vulnerable to Insecure Direct Object References. An attacker could potentially gain unauthorised access to sensitive information. It is recommended to implement proper access control according to best practices.

It is all correct, and nobody can do anything with it. Where? How? What data? What exactly should I do?

**After:**

> **1. Every customer can read the invoices of all other customers**
>
> **Severity:** high (CVSS 4.0: 7.1). **Found:** 1 March 2027, test environment, version 41
>
> **What can happen.** Whoever has a normal account can change the number in the address and see any invoice: name, address, purchases, the last four digits of the account. The numbers are consecutive. With a simple script, all of about 40,000 invoices could be fetched. There is no limit.
>
> **How to reproduce it**
> 1. Log in as `rafi@test.example`.
> 2. Open `GET /api/invoices/1041`. This is an invoice of `amina@test.example`.
> 3. Expected: 404. What happens: 200, with the complete invoice (attachment 1).
>
> **Cause.** `src/invoices.js:18` loads the invoice only by its number. The owner is not checked.
>
> **Suggestion.** Take the user into the query: `where: { id, userId: req.user.id }`. In addition, a test with two users. `src/export.js:40` has the same problem.
>
> **How one can see that it is repaired.** Step 2 gives 404. As Amina, the invoice is still visible.

This is longer, and yet it is read more quickly. The developer can begin at once.

### The parts, and why

- **The title is a sentence** that says what somebody can do. It will be the title of the ticket, and appear in the overview. "IDOR" only tells something to those who already know it.
- **What can happen**, in the language of the business, and **no more than you have proved**. "Could potentially" says nothing. If you only suspect something, write: "Not tested: whether it can also be changed."
- **Steps** that somebody who has never seen the app can follow. Try them yourself, in a fresh browser.
- **Cause and place**, if you have the code. Otherwise your guess, called a guess.
- **A suggestion** that fits their technology. One sentence of code is better than a link to a standard.
- **How to check it.** This saves the question "Is it closed now?"

## The first page

For the management, without technical words:

> We tested the customer portal from 1 to 12 March 2027.
>
> **The most important thing:** customers can currently read the invoices of other customers. This should be repaired within days. The work is small (about a day).
>
> There are two more serious findings, and nine smaller ones. The login and the payment are well built, and there we found nothing.
>
> **We need from you:** a person who is responsible for repairing it, and a decision on whether the customers have to be informed (finding 1, please clarify with the data protection officer).
>
> Not tested: the app for telephones, and refunds (no test card).

What is in it: the result, the urgency, the effort, something **good**, what they have to do, and the limits. No pie chart.

The praise is not politeness. It tells the team what to keep, and shows that you looked fairly.

```mermaid title="From the finding to the repair"
flowchart LR
  A["Serious?<br/>Call at once"] --> B["Report:<br/>1 page + findings"] --> C["Conversation:<br/>go through it together"] --> D["Tickets with<br/>person and date"] --> E["Test again"] --> F["Closed"]
```

## Proof, with care

- **As little as possible.** One foreign record, best one of your own second account. Black out real names in pictures.
- **Requests as text**, and not as a screenshot. So they can be copied.
- **No working tokens or passwords** in the report.
- The report itself is a map for attackers. So send it encrypted or through a protected place, and not as an email to a list of 20 people.

## After sending

This is where most of it is decided.

1. **Do not wait with the serious ones.** Call on the day you find it.
2. **Go through it together**, for an hour, with the people who will repair it. Show the worst one live. Two minutes of seeing it convince more than ten pages.
3. **One ticket per finding**, in **their** system, with a person and a date. A PDF is not a list of tasks.
4. **Offer help**, also with the repair: "I'll gladly look at your change."
5. **Test again**, and note the result. Repairs are often incomplete: the invoice is closed, the export is not.
6. If it stays open: ask after the deadline, first the team, then above. In a friendly way, and with the [agreed deadlines](/en/security/rate-a-vulnerability/).

## If they object

| They say | You could answer |
|---|---|
| "Nobody would do that." | "It took me four minutes, with a browser. May I show you?" |
| "This is only internal." | "Then let us talk about who is internal: 300 employees, and everybody whose laptop is stolen." |
| "That's intended." | "Then I have misunderstood something. Who may see invoices?" (Sometimes they are right.) |
| "That is only medium." | Discuss the effect, and not the number |
| "We have no time." | "What is the smallest step that closes the worst part this week?" |

Do not be hurt, and do not triumph. You will need these people again. If you were wrong, say so at once, and correct the report.

## Several findings, one cause

If you have found the same mistake in eleven places, then it is **one** finding with a list of eleven places, and with a suggestion for the cause: "Nobody gets to the table directly any more, but only through `invoicesOf(user)`." Eleven separate ones are repaired individually, and the twelfth stays open.

## Common mistakes

- **Copying the text of a scanner.**
- **Exaggerating.** Whoever makes everything critical is no longer believed at the real one.
- **"Best practices"** as a recommendation.
- **Naming the person who wrote the code.** It says nothing about the cause and creates enemies.
- **Keeping quiet about what was not tested.**

## Summary

- A report has three readers. Give each their own part.
- The title says what somebody can do. After that come effect, steps, cause, suggestion, check.
- State only what you have proved, and mark guesses.
- Call at once for serious ones, and turn findings into tickets with a person and a date.
- It is finished when it has been tested again.

## Check yourself

> [!QUESTION] Which title is the best?
>
> - [ ] "IDOR in /api/invoices (HIGH)"
> - [x] "Every customer can read the invoices of all other customers"
> - [ ] "Insufficient access control"
>
> Everybody understands it, including the people who decide about time and money. The technical word can be in the text.

> [!QUESTION] You are sure that one can read foreign invoices. You believe that one could change them, too, but have not tried. What do you write?
>
> - [ ] "One can read and change invoices."
> - [ ] Only the reading, and nothing about the guess
> - [x] "One can read them. Whether one can also change them was not tested."
>
> Then everybody knows what is certain and what is open. One claim that turns out wrong costs you the trust in all the others.

> [!QUESTION] The PDF has been sent. What is the most important next step?
>
> - [x] A ticket for each finding, with a person and a date, in the system of the team
> - [ ] Send the PDF once more
> - [ ] Begin the next test
>
> Work happens where the team plans its work. What is only in a PDF does not exist for it.

> [!QUESTION] You find the same mistake in eleven places. How do you report it?
>
> - [ ] As eleven findings, so that it looks like more
> - [x] As one finding with all the places, and a suggestion for the common cause
> - [ ] Only the worst place
>
> The team should repair the cause, so that no twelfth place appears. The number of findings is not a success.

**Next:** and if the hole is in software that does not belong to you? [Coordinated Disclosure and Bug Bounties](/en/security/coordinated-disclosure/).

**Read more:** in [Write a Technical Design Document](/en/career/technical-design-document/), you find more on writing for several readers.
