---
title: "A Secure Development Lifecycle with NIST SSDF"
description: "Two days before the release, a penetration test finds 14 holes. The date stays, the holes too. How security gets into every step of building, with little effort in each, and what a US standard has to do with your pipeline."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, sdlc, process, standards]
draft: true
---

Two days before the release, the report of the security test arrives: 14 findings, three of them serious. One is in the design, and would take three weeks. The date has been announced. So it is released "with a known risk", and the repair goes on a list. You know the list.

Nobody wanted that. Security was simply at the **end**, and at the end there is never time. A *secure development lifecycle* spreads the same work over all the steps, in pieces so small that they do not hurt: ten minutes when planning, nothing extra when writing, two minutes in the pipeline.

## What is the SSDF?

The *Secure Software Development Framework* from NIST (document SP 800-218) collects what many good guidelines have in common. It is free, does not demand any particular method, and fits with agile work. The valid version is 1.1. A draft for 1.2 was put up for discussion at the end of 2025, and adds, among other things, reliable updates and continuous improvement.

It became well known because US authorities want to buy software from makers who work like this. By now, many private customers ask for it too, and it also helps with the European Cyber Resilience Act. ([Security Laws](/en/security/security-laws/)) If you do these things, you can answer most questionnaires.

It has four groups:

```mermaid title="Four groups, and the last one feeds the first"
flowchart LR
  PO["<b>Prepare</b><br/>people, rules,<br/>tools"] --> PS["<b>Protect</b><br/>code and<br/>releases"] --> PW["<b>Produce</b><br/>design, write,<br/>check"] --> RV["<b>Respond</b><br/>find holes,<br/>repair, learn"]
  RV --> PO
```

## In the everyday life of a team

Translated into what happens on a normal day:

### Planning: ten minutes

For each larger piece of work, four questions in the ticket:

- Does it touch login, rights, money or personal data?
- Does something new come in from outside?
- What would somebody do who wants to misuse it?
- What do we do about it?

If the first two are "no", you are finished. If "yes", half an hour of [threat modelling](/en/security/threat-modelling/) with a drawing. The serious finding from the beginning would have cost **an afternoon** here, and not three weeks.

### Writing: safe by default

The best protection is one that nobody has to think about:

- A framework that escapes output, and a database layer that has no text queries
- **One** function for permission checks, one for file uploads, one for outgoing requests
- Templates in which everything is already set. ([Golden Paths](/en/cloud-devops/golden-paths/))
- For AI assistants: the same rules in the repository, and the same checks. They write quickly, including quickly insecure code. ([Engineering Standards](/en/programming/engineering-standards-with-ai/))

If you find the same mistake for the third time, do not write a fourth review comment, but a function or a rule that makes it impossible.

### Pull request: machines first

| Check | Finds | Blocks? |
|---|---|---|
| Search for secrets | Passwords in the code | Yes, at once |
| Dependencies | Known holes | If serious and reachable |
| Static analysis | Typical mistakes | Few, precise rules |
| Infrastructure | Open storage | Yes |
| **Person** | Does the logic make sense? May this person do that? | With sensitive code: a second one |

The rule for each tool: **fewer than one in ten false alarms**, otherwise people learn to click it away. Begin with five rules that are right, and not with 500. ([Security Scanning](/en/security/security-scanning/))

### Building: nobody in between

What is delivered must have come from the checked code, and from nowhere else:

- Main branch protected, nobody pushes directly
- Built only in the pipeline, never on a laptop
- Result **signed**, with proof of where it comes from (SLSA)
- A list of the ingredients (SBOM) for every version
- The build machine is as well protected as production

Details in [Software Supply Chain](/en/security/software-supply-chain/).

### Before the release

- Tests for rights: can A see something of B?
- The settings are safe **as delivered**. No standard password, no open test interface.
- For large changes, a test by a person from outside. But now as a **check**, and not as the first time that somebody looks.

### Afterwards

- **One address** for reports: `security.txt`, and somebody who answers. ([Coordinated Disclosure](/en/security/coordinated-disclosure/))
- New holes in dependencies are noticed automatically, **also for old versions** that are still at customers.
- A fixed time for repairs, by danger.
- And the most important question for each hole: **why did we not find it earlier?** Is there a kind behind it? Search for all of its siblings.

## How quickly must it be repaired?

An agreement with which many live well:

| Situation | Time |
|---|---|
| Is already being exploited, reachable from outside | Today |
| Serious and reachable | 7 days |
| Medium, or only from inside | 30 days |
| The rest | 90 days, or a deliberate no |

It is not the number in the report that decides, but whether **you** are affected. ([Rate a Vulnerability](/en/security/rate-a-vulnerability/)) And write down exceptions, with a date.

## Begin small

A team without anything will not introduce all of this in a month. An order by benefit:

1. **Week 1:** Search for secrets. Main branch protected. An address for reports.
2. **Month 1:** Dependencies automatically updated. The four questions in the ticket.
3. **Months 2 and 3:** Static analysis with a few rules. Tests for rights.
4. **Half-year:** Signed releases, SBOM, first real threat modelling.
5. **Then:** Each quarter, the one kind of mistake that occurs most is made impossible.

If you want to know where you stand, there is OWASP **SAMM**: a free questionnaire with levels of maturity, for one afternoon. Do it once a year, with the same people, and compare.

## Show it

Customers and authorities will ask. As with the [other standards](/en/security/nist-csf-and-iso-27001/): if the pipeline does it, the evidence is there already. Write **one** page that says for each of the four groups what you do and where one can see it. Only what is true. In a declaration to a US authority, somebody signs for it.

## How do you know that it works?

Not by the number of findings. If you search more, you find more, and it looks worse. Better:

- How long from the discovery until it is repaired **at the customer**?
- How many are found **before** the release, and how many afterwards?
- Does the same kind come back?
- What share of teams use the safe templates?

## Common mistakes

- **Security as the last step.**
- **Ten tools in the first month**, with 4,000 findings.
- **Rules that slow everybody down**, without explaining why.
- **Only finding, never making impossible.**
- **Forgetting old versions** that customers are still running.
- **Signing a declaration** that nobody has checked.

## Summary

- Spread security over all steps, in small pieces. At the end, there is never time.
- The SSDF from NIST has four groups: prepare, protect, produce, respond.
- Four questions when planning, safe defaults when writing, machines in the pull request, people for the logic.
- What is delivered comes provably from the checked code.
- After each hole: why so late, and how do we make this kind impossible?

## Check yourself

> [!QUESTION] When is a mistake in the design cheapest to correct?
>
> - [x] When planning
> - [ ] During the penetration test before the release
> - [ ] After the first incident
>
> Then it is a different line in a drawing. Later, it is code, data and a date that has been promised.

> [!QUESTION] The same kind of hole has been found for the third time. What do you do?
>
> - [ ] Remind everybody by email
> - [x] Build a function or a rule with which it can no longer happen
> - [ ] Look more closely in the review
>
> Attention gets tired. Something that is safe by default does not.

> [!QUESTION] A new scanner reports 4,000 findings on the first day. What makes sense?
>
> - [ ] Block all the pull requests until everything is repaired
> - [ ] Switch it off again
> - [x] Begin with a few precise rules, and only extend them once those work
>
> If most of the messages are noise, people overlook the important one too. Trust in a tool grows slowly, and is quickly gone.

> [!QUESTION] What do you ask after every hole that was repaired?
>
> - [ ] Who wrote the line?
> - [x] Why did we not find it earlier, and are there more of the same kind?
> - [ ] Was the scanner expensive enough?
>
> This way, one finding improves the whole process. Looking for a guilty person only makes sure that the next one stays silent.

**Next:** you cannot sit in on everything. So you need allies in every team. [Security Champions](/en/security/security-champions/).

**Read more:** the [SSDF by NIST](https://csrc.nist.gov/pubs/sp/800/218/final), and the self-assessment [OWASP SAMM](https://owaspsamm.org/).
