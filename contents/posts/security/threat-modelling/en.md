---
title: "Threat Modelling: Find Security Problems in a Design"
description: "The cheapest security hole is the one that never gets built. Four questions, one drawing and an hour with the team, worked through on a real function."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, threat-modelling, design, teamwork]
draft: true
---

A new function is planned: customers can share an invoice by link. It is built in two weeks, tested, praised. A month later, somebody notices that the links are numbered: `/invoice/1041`, `/invoice/1042`. Anybody can read all the invoices.

There was no bug in the code. It did exactly what was planned. The mistake was in the **plan**, and there it would have taken one sentence to repair it. **Threat modelling** is the conversation in which this sentence is said.

You need [Think Like an Attacker](/en/security/think-like-an-attacker/), and it helps to know the [OWASP Top 10](/en/security/owasp-top-10/).

## Four questions

The method has many names and many forms. At the core, it is always these four:

1. **What are we building?**
2. **What can go wrong?**
3. **What are we going to do about it?**
4. **Did we do a good job?**

For one function, this takes about an hour, with two to five people: somebody who builds it, somebody who knows the business, and, if possible, somebody with experience in security. No special tool, a whiteboard is enough.

When? **Before** the code, when something new handles data, money or rights, when a new way in from outside is created, or when a foreign service is connected. Not for every button.

## 1. What are we building? The drawing

Draw how the **data** flow, and not the classes. Then draw lines where the trust changes:

```mermaid title="Sharing an invoice: every line across a border is a question"
flowchart LR
  subgraph out["Internet: we trust nobody"]
    C["Customer"]
    R["Anybody<br/>with the link"]
  end
  subgraph in["Our system"]
    A["Shop API"]
    D["Database"]
    P["PDF service"]
  end
  subgraph ext["Foreign service"]
    M["Email sender"]
  end
  C -- "1: share this" --> A
  R -- "2: open link" --> A
  A -- "3" --> D
  A -- "4: HTML" --> P
  A -- "5: address, link" --> M
```

These lines are called **trust boundaries**. Attacks nearly always happen where an arrow crosses one, because there, something arrives that somebody else determines.

And ask: what is **valuable** here? Name, address, purchases, bank details on the invoice.

## 2. What can go wrong? STRIDE

If you only ask "what could happen?", there is silence. The word STRIDE gives you six questions. Go with them along every arrow:

| | Threat | Question for our link |
|---|---|---|
| **S** | Spoofing (false identity) | Can somebody share in another's name? |
| **T** | Tampering (changing) | Can somebody change the invoice number in the request? |
| **R** | Repudiation (denying) | Can we see later who shared what? |
| **I** | Information disclosure | Can links be guessed? Are they in the log, in Google? |
| **D** | Denial of service | What if somebody requests 10,000 PDFs? |
| **E** | Elevation of privilege | Can one get more with the link than this one invoice? |

For our function, the hour brings about this list:

1. The number in the link can be guessed. **I**
2. Somebody shares an invoice that is not theirs (`invoiceId` in the request). **T, I**
3. The link is valid for ever, also after a quarrel. **I**
4. The link ends up in a search engine or in the browser history of a shared computer. **I**
5. A company name such as `<img src=…>` gets into the HTML for the PDF, and the PDF service fetches something [from the inner network](/en/security/ssrf/). **I, E**
6. Creating PDFs in a loop takes the server down. **D**
7. Nobody can say who opened the link. **R**

Number 5 is typical: nobody would have thought of it alone. It came up because somebody asked at arrow 4: "What is in there, and who determines it?"

Rules for this phase: collect first, judge later. No "nobody would do that". And also ask about the **friendly** misuse: what would a jealous ex-partner do, or a curious employee?

## 3. What are we going to do about it?

You cannot do everything. So estimate roughly: how likely is it, and how bad? Three levels are enough.

For each threat, there are four answers:

| Answer | Example |
|---|---|
| **Avoid** | Do not show bank details on the shared invoice at all |
| **Reduce** | Random link with 128 bits, valid for 14 days, can be revoked |
| **Pass on** | Payment is done by a provider who is responsible for it |
| **Accept** | "Whoever has the link can pass it on. That is the purpose" |

"Avoid" is the strongest, and is thought of the least. "Accept" is allowed, if the **right** person decides it, and it is written down.

Our decisions:

```text title="threats/share-invoice.md"
1  random token, 128 bits, only its hash is stored        → ticket 812
2  check the owner when sharing, test with two users      → ticket 812
3  expires after 14 days, button "revoke"                 → ticket 813
4  noindex, Referrer-Policy: no-referrer, not in the log  → ticket 812
5  escape the text, PDF service without network access    → ticket 814
6  at most 10 PDFs per minute and customer, keep them     → ticket 815
7  record openings (time, no IP)                          → accepted: later
Assumption: the email sender does not read the contents.
```

This is half a page. It lies in the repository beside the code, and grows with it. The **tickets** are the actual result. A threat model without tickets was only a nice conversation.

Also write down the **assumptions**. If one of them becomes wrong one day (a new email provider), somebody knows that they have to think again.

## 4. Did we do a good job?

- Is there a **test** for each decision? "User B gets 404 for the invoice of A."
- Does what was built still correspond to the drawing?
- After an incident or a penetration test: was that in our list? If not, which question was missing?

## If you only have ten minutes

For a small change, three questions in the pull request are enough:

1. What new input comes from outside, and who checks it?
2. Who must **not** be allowed to do this, and where is that checked?
3. What happens if somebody does it 10,000 times?

This finds a surprising amount.

## Common traps

**Too large.** "We'll model the whole system" ends after three hours, tired and without a result. One function at a time.

**Only technology.** Many of the worst cases use the function exactly as intended: vouchers combined, one person with 50 trial accounts. This is called misuse of the business logic, and no scanner finds it.

**Only once.** The system changes. Look at the drawing again when something new crosses a border.

**An expert does it alone.** Then the expert learns something. The aim is that the team asks these questions by itself next time.

**Too many exotic ones.** Before you discuss secret services, make sure that number 1 and 2 are done.

## Common mistakes

- **Beginning after the code**, when nobody wants to change anything any more.
- **A drawing with every class.** Data and borders are enough.
- **Making a list without decisions.**
- **Accepting risks silently.**

## Summary

- Many holes arise in the plan. There, they are the cheapest to close.
- Four questions: what are we building, what can go wrong, what do we do, was it good?
- Draw data flows and trust boundaries, and go along every arrow with STRIDE.
- Every threat gets an answer: avoid, reduce, pass on, accept.
- The results are tickets and tests, and a half page in the repository.

## Check yourself

> [!QUESTION] What is a trust boundary?
>
> - [ ] The firewall of the company
> - [x] A place where data come from somebody whom you trust less
> - [ ] The end of the contract with a provider
>
> There, one has to check. It can also lie within your own system, for example between a service for customers and one for employees.

> [!QUESTION] An invoice link contains a consecutive number. Which letter in STRIDE fits first?
>
> - [ ] D, denial of service
> - [ ] R, repudiation
> - [x] I, information disclosure
>
> Whoever counts up sees the invoices of others. A random, long token makes guessing hopeless.

> [!QUESTION] The team decides not to repair a small risk. What must happen?
>
> - [x] Somebody responsible decides it, and it is written down with the reason
> - [ ] Nothing, it is small
> - [ ] It is left out of the list so that nobody worries
>
> Accepting is a permitted answer. Silent, it becomes an unpleasant surprise for somebody else later.

> [!QUESTION] When is an hour of threat modelling worth the most?
>
> - [ ] After the release, with real users
> - [x] Before the first line of code, for a function with data or rights
> - [ ] Once a year for the whole company
>
> A changed sentence in the plan costs nothing. The same change after two weeks of building costs two weeks.

**Next:** where do the requirements come from, so that you do not begin from zero every time? [OWASP ASVS](/en/security/owasp-asvs/).

**Read more:** the [Threat Modeling Manifesto](https://www.threatmodelingmanifesto.org/), one page with the values behind it.
