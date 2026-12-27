---
title: "Security Laws for Software Products"
description: "Until now, insecure software was the customer's bad luck. That is changing: updates, a list of ingredients and reports within 24 hours are becoming a duty. What applies when, and what your team can do for it today."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, law, compliance, software]
draft: true
---

A company in Dhaka makes an app that controls air conditioners. It is sold in Germany too. In November, somebody finds a hole that is already being exploited. Under the new European rules, there are **24 hours** for the first report. The team asks: "Report? To whom? We only make the app."

For decades, whoever sold software was hardly liable for holes in it. In every licence, it said: "without any warranty". This is ending, first in the EU, and others are following. For engineers, it does not mean learning to be a lawyer. It means that a few good habits become a **duty**.

> [!IMPORTANT]
> This is an overview for engineers and not legal advice. As of December 2026. Dates have been moved several times. Whether something applies to you should be checked by somebody who knows about it.

## The European Cyber Resilience Act (CRA)

The most important one for product makers. It applies to *products with digital elements* that are offered in the EU: devices **and** software, whether the maker sits in Berlin or Dhaka.

```mermaid title="Two dates"
flowchart LR
  A["Dec. 2024<br/>In force"] --> B["<b>11 Sept. 2026</b><br/>Duty to report<br/>applies"] --> C["<b>11 Dec. 2027</b><br/>All duties apply<br/>CE mark also for<br/>software security"]
```

**Already applies:** whoever learns that a hole in their product is being **actively exploited**, or that there was a serious security incident, reports it through a common platform run by the European agency ENISA:

| When | What |
|---|---|
| Within **24 hours** | Early warning |
| Within **72 hours** | Full notification |
| At the latest 14 days after a solution is available (hole), or one month after the notification (incident) | Final report |

**From December 2027**, in simple words:

- Delivered without known exploitable holes, with **secure default settings**
- Security updates for the expected life of the product, usually at least **five years**, free of charge
- A **list of the components** (SBOM), at least of the direct ones
- A way of reporting holes, and a process behind it
- An assessment of the risks and technical documents
- For some important products, a check by an outside body

**What is not covered?** Pure websites and pure cloud services usually fall under other rules. But if the service belongs to a product (the server of the air-conditioner app), it is covered. Some areas such as cars and medical devices have their own laws. And **open source** that somebody develops without a commercial purpose is excluded. For foundations and similar bodies that support it, there are lighter rules.

If you **use** open source in your product, you are responsible for it. If you find a hole in it, you should report it there.

## More from Europe

- **NIS2:** not about products, but about **organisations** in important industries: energy, health, transport, digital infrastructure, cloud providers, many IT service providers and others, usually from medium size on. They need risk management, reports of serious incidents (first warning in 24 hours) and must look at their **suppliers**. So even if you are too small, your customer will pass on the questions to you. The management is personally responsible. Each country has its own law for this, and not all were ready on time.
- **DORA:** the same for banks, insurers and their IT providers, stricter.
- **The new product liability:** since 9 December 2026, software counts as a product. If a mistake causes damage to a person, the maker may be liable, also for a **missing security update**. The countries must put it into their own laws, and many were late with this.
- **AI Act:** rules of its own for AI. See [AI Laws](/en/ai/ai-laws/).

## Elsewhere

| Where | What |
|---|---|
| **USA** | No general law for products. But a lot by detours: whoever sells to authorities may have to explain that they develop [according to the SSDF](/en/security/secure-development-lifecycle/). For critical infrastructure, a reporting duty (CIRCIA) is being prepared, whose final rules had not been published in November 2026. Listed companies must report serious incidents quickly. In addition, there are laws in the states |
| **United Kingdom** | Rules for connected consumer devices since 2024: no standard passwords, an address for reports, information on how long there will be updates |
| **India** | Incidents of certain kinds must be reported to CERT-In within **6 hours** |
| **Many others** | Privacy laws with security duties, and special rules for banks and telecommunications |

For your country: look for the national *CERT* or the cyber security agency. There you will find both the duties and help.

## What do they have in common?

If you compare the lists, almost always the same seven things come out. Whoever has these can fulfil most of it with little additional work:

| Ability | Question to your team |
|---|---|
| 1. **Safe as delivered** | Is there a standard password? Is something open that does not have to be? |
| 2. **Know what is inside** | Can you say in an hour whether version 3.2 contains `liblog 1.4`? |
| 3. **An address for reports** | Does somebody answer within three days? ([Coordinated Disclosure](/en/security/coordinated-disclosure/)) |
| 4. **Be able to update** | Does every device in the field get an update, also in five years? Signed? |
| 5. **Say how long** | Is it written on the product until when there will be updates? |
| 6. **Report quickly** | Who does it at 22:00 on a Saturday? |
| 7. **Be able to show it** | Risk assessment, tests and decisions, with a date |

Number 4 is the most expensive if one has not thought of it. A device without a safe way of updating is a problem on the day of its sale. And number 5 is a decision of the business: five years of updates have to be in the price.

## 24 hours, practically

The deadline begins when you **become aware** of it. That is not much. So prepare:

- A role: who decides that it is "actively exploited"?
- An account on the reporting platform, **set up beforehand**, for two people
- A template with gaps: product, versions, what is known, what are customers to do?
- A list: which versions are used in which countries?
- A test run, once a year, by the clock. ([Prepare for a Serious Incident](/en/security/prepare-for-a-serious-incident/))

The first report may be short. It is a warning, not a confession and not an analysis.

## A plan until the end of 2027

1. **Now:** Does it apply to us? Which products, which countries, who are we (maker, importer, dealer)? Together with a lawyer.
2. **Now:** Reporting process ready and practised. This duty has already begun.
3. **Until mid-2027:** SBOM automatically with each version. Address for reports. Safe defaults checked.
4. **Until mid-2027:** How do updates get to every customer? Close gaps.
5. **Until autumn 2027:** Risk assessment and documents for each product. Short, true, in the repository.
6. **Decide:** how long do we support what? What do we take off the market?

The last question is healthy. Many companies have eight products, three of which nobody wants to look after any more.

## For customers of software

You buy instead of building? Then these laws give you good questions: How long are there updates? Is there an SBOM? How do you report holes? What happens if you stop? Put them into every purchase. The answers now separate the serious ones from the others. ([Secure Supply Chain](/en/security/software-supply-chain/))

## Common mistakes

- **"We are not in the EU, so it does not affect us."** What counts is where you sell.
- **Waiting until December 2027.** Reporting has applied since September 2026.
- **An SBOM that nobody can search.**
- **Promising "lifetime updates"**, without calculating.
- **Forgetting old versions** that are still at customers.
- **Letting only lawyers do it.** Half of it is technology.

## Summary

- Security is becoming a duty of the maker, first in the EU, and also for makers from outside.
- CRA: reports of exploited holes since September 2026, everything else from December 2027.
- NIS2 affects organisations, and through them their suppliers. Software now falls under product liability.
- Seven abilities cover most of it, from safe defaults to evidence.
- Prepare the 24-hour report, and decide how long you support your products.

## Check yourself

> [!QUESTION] A company outside the EU sells an app with a device to customers in Italy. Does the CRA apply?
>
> - [ ] No, only the law at the company's place
> - [x] Yes, what counts is that the product is offered in the EU
> - [ ] Only with more than 250 employees
>
> The same idea as with privacy: the market decides, and not the address. There are some easier rules for small companies, but no general exception.

> [!QUESTION] On a Saturday, you learn that a hole in your product is being exploited. Until when must the early warning be sent under the CRA?
>
> - [x] Within 24 hours
> - [ ] By Monday noon
> - [ ] Within 30 days
>
> The clock does not know weekends. That is why there has to be somebody who can do it, with an account that is set up already.

> [!QUESTION] What helps you most to answer whether your products contain a certain library?
>
> - [ ] Asking all the developers
> - [ ] Searching the wiki
> - [x] An SBOM for each version, automatically created and searchable
>
> The list comes from the build and is therefore right, also for the version from two years ago. Memory is not.

> [!QUESTION] Which of these is most expensive if you only think of it afterwards?
>
> - [ ] The email address for reports
> - [x] A safe way to update devices that have already been delivered
> - [ ] The date in the documents
>
> A device that cannot be updated stays vulnerable, or must be replaced. This belongs in the first design.

**Next:** you know the risks and the duties. Now somebody has to provide money and time. [Explain Security Risk to Leaders](/en/security/explain-risk-to-leaders/).

**Read more:** the European Commission on the [Cyber Resilience Act](https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act), and CISA's initiative [Secure by Design](https://www.cisa.gov/securebydesign).
