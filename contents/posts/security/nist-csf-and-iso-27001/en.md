---
title: "NIST CSF 2.0 and ISO/IEC 27001: What They Ask For"
description: "A customer asks for 'your ISO certificate'. What the two best-known frameworks demand, how they differ, and how to prepare for the audit without filling a folder that nobody ever reads."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, compliance, risk, standards]
draft: true
---

The largest customer you ever had is about to sign. Then an email comes: "Please send us your ISO 27001 certificate, or answer the attached 260 questions." You have neither. Sales asks whether this can be done by Friday.

It can't. But behind the two names is not dark magic. Both ask something quite reasonable: **do you know what you have to protect, do you do something about it, and do you notice when it does not work?** Whoever does this anyway only has to show it. Whoever only writes a folder has a certificate and the same holes as before.

## The two in short

| | NIST CSF 2.0 | ISO/IEC 27001 |
|---|---|---|
| What is it? | A framework: a list of results | A standard with requirements |
| From | US authority, since 2024 in version 2.0 | International, current version 2022 |
| Costs | Free | The text costs money, the audit much more |
| Certificate | No | **Yes**, by an accredited body |
| Good for | Sorting, seeing gaps, talking to management | Proving something to customers |

They fit together. Many use the CSF in order to think, and ISO in order to prove.

There are more: **SOC 2** is a report by an auditor, usual with customers in the USA. **PCI DSS** is compulsory if you touch card data. And in the EU, laws such as NIS2 ask for similar things from many companies ([Security Laws](/en/security/security-laws/)). About 70 to 80 % of the content is the same everywhere. So build **one** system, and map it to several lists.

## NIST CSF: six functions

```mermaid title="Govern stands above, the other five form a cycle"
flowchart TB
  G["<b>Govern</b><br/>Who decides? How much risk do we accept?"]
  G --> I["<b>Identify</b><br/>What do we have?"]
  I --> P["<b>Protect</b><br/>What prevents it?"]
  P --> D["<b>Detect</b><br/>How do we notice?"]
  D --> R["<b>Respond</b><br/>What do we do?"]
  R --> C["<b>Recover</b><br/>How do we get back?"]
  C --> I
```

*Govern* is new in version 2.0, and that is the most important change: security is a task of **leadership** and not only of technology.

Under each function, there are categories, and under those about a hundred results such as: "The confidentiality, integrity and availability of data at rest are protected." It does **not** say how. This is on purpose, since a bakery and a bank do it differently.

### Use it in one afternoon

Make a table with the 22 categories. For each, two marks from 0 to 4: **where are we, where do we want to be?** Honestly:

| Category | Today | Goal | Why this goal |
|---|---|---|---|
| Know what we have | 1 | 3 | Nobody knows all the servers |
| Access and login | 3 | 3 | Passkeys for everybody |
| Data protection | 2 | 3 | Backups not practised |
| Monitoring | 1 | 2 | Logs exist, nobody looks |
| Recovery | 0 | 3 | No plan |

Not everything needs a 4! The largest distances with the greatest [risk](/en/security/security-risk/) come first. Almost always, the picture shows the same thing: a lot in *Protect*, and hardly anything in *Detect* and *Recover*.

## ISO 27001: a system that improves itself

ISO does not certify "you are secure". It certifies that you have a **management system** (ISMS): a regular process in which you find risks, treat them, check them, and get better. The main part demands this. In simple words:

- **Scope:** what does it apply to? The whole company, or only the product?
- **Leadership** takes part, provides money and time, and sets the goal.
- **Assess risks**, with a fixed method, and decide what to do.
- **People** know what they have to do.
- **Measure**, check internally, and have management look at it.
- **Improve:** if something was wrong, why, and what do we change?

In the appendix, there is a list with 93 measures (*controls*) in four groups: organisation, people, physical, technology. You do not have to do all of them. But for **every** one you have to say whether it applies, and why, or why not. This is the *Statement of Applicability*, and the document that auditors look at first.

### How it works

1. Look where you stand (gap analysis).
2. Close the gaps, and let the system run for a few months. The auditor wants to see that it **lives**.
3. An **internal** audit, by somebody who does not check their own work.
4. **Stage 1:** the auditor reads the documents.
5. **Stage 2:** they come and check whether you do what you wrote. They talk to people and take samples.
6. The certificate is valid for three years, with a smaller check every year.

From the beginning to the certificate, small companies usually need between six and twelve months. By Friday, there is something else: an honest answer to the customer, with the plan and the date.

## The most important sentence

> **Write down what you do. Do what you wrote down. And be able to show it.**

Auditors rarely find missing technology. They find that the guideline says "Access is checked every quarter", and nobody did it in the last quarter. So: **write down less**. "Every half-year", and that really happens, is better than "every month" on paper.

### Evidence that comes into being by itself

The folder full of screenshots is the most hated part. If your work is in code and tickets, you already have almost everything:

| Requirement | Evidence that is there anyway |
|---|---|
| Changes are checked | Pull requests with approval |
| Only permitted settings | [Policy as Code](/en/cloud-devops/policy-as-code/), with the log |
| Access is removed when somebody leaves | Log of the company login |
| Weaknesses are repaired | Tickets with dates |
| Backups work | Nightly restore test |
| Incidents are followed up | Postmortems |
| Risks are assessed | The page with the risks, with its history in Git |

Set this up from the beginning, and the audit becomes a guided tour.

## Before you have a certificate

Most customers want **trust** and not a certificate. What helps by next week:

- **A page about security** on your website: what do you do, whom can one ask, how does one report a hole? Only things that are true.
- **Finished answers** to the 50 most frequent questions. The questionnaires are always similar. (The CSA has published a much-used one as the CAIQ.)
- **The certificates of your cloud provider.** They cover the data centre. But they say **nothing** about your app. Do not claim otherwise.
- A **penetration test** by somebody from outside, with a summary that you may show.
- An honest "Not yet, planned for the third quarter". Security people on the other side recognise beautiful answers immediately. ([Pass a Security Review](/en/career/pass-a-security-review/))

## Is it worth it?

A certificate costs a small company a five-figure amount, and above all the time of its people. It pays off if several customers ask for it, or if you want to sell to authorities, banks and large companies. If one asks, ask **them** first what would be enough.

And it has a good side effect if you take it seriously: for the first time, somebody has to write down which systems there are, and who is responsible. Many companies find things there that they had forgotten for years.

## What it does not do

There are certified companies that were hacked, every month. The certificate says that there is a process, for a certain scope. (Look at **what** is certified. Sometimes it is only the office of the head company.)

So do not use the list as a replacement for thinking. A list asks everybody the same. An attacker looks at **you**.

## Common mistakes

- **Buying the documents** and changing the company name in them.
- **Writing down more than you do.**
- **Everything in scope** in the first year.
- **One person does it alone**, and after they leave, it is dead.
- **Aiming at 4 in every category.**
- **Believing that the cloud provider's certificate covers your app.**

## Summary

- NIST CSF is a free map with six functions. It helps you to see gaps and to talk about them.
- ISO 27001 demands a system that finds risks, treats them and improves itself. It can be certified.
- Most lists ask for the same things. Build one system, and map it.
- Write down what you do, do what you wrote, and let the evidence come into being by itself.
- A certificate proves a process, and not that nothing can happen.

## Check yourself

> [!QUESTION] A customer asks for a certificate. Which of the two can you have certified?
>
> - [ ] NIST CSF 2.0
> - [x] ISO/IEC 27001
> - [ ] Both
>
> The CSF is a framework for orientation, without a certificate. For ISO 27001, accredited bodies check it.

> [!QUESTION] What do auditors find most often?
>
> - [ ] That a firewall is missing
> - [ ] That the documents are too short
> - [x] That something was written down and is not being done
>
> That is why few, realistic promises are better. Every sentence in the guideline is something you will be asked about.

> [!QUESTION] What is new in version 2.0 of the CSF?
>
> - [x] The function "Govern": leadership, responsibility and how much risk is acceptable
> - [ ] A certificate
> - [ ] A list of permitted products
>
> Security is thus described as a task of the management. Without decisions from above, the other five are left hanging.

> [!QUESTION] Your cloud provider has ISO 27001. What does this mean for your app?
>
> - [ ] It is certified too
> - [x] The data centre and the service are covered, but not what you build on them
> - [ ] You need no measures of your own
>
> The responsibility is shared. For access, configuration, code and data, you remain responsible yourself.

**Next:** in both lists, access is at the top. How do you build this for people, services and agents? [Identity Architecture](/en/security/identity-architecture/).

**Read more:** the [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework), with short guides for small companies too.
