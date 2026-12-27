---
title: "Privacy Laws Around the World: What Engineers Need to Know"
description: "Europe, India, Brazil, California, China, Bangladesh: every country has its own law, and yet eight abilities in your software cover most of them. Which these are, where the countries really differ, and what to ask the lawyer."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, privacy, law, compliance]
draft: true
---

Your app runs in twelve countries. Somebody writes: "We are GDPR-compliant, so everything is fine." Another says: "We need our own version for every country." Both cost you money, one now and the other later.

The number of countries with a data protection law is counted differently, but it is well over 140. Nobody builds 140 versions. The good news: most of these laws ask for **the same abilities**, since many were written with the European one as a model. Build these abilities once, and let the differences be settings.

> [!IMPORTANT]
> This text explains technology, and is not legal advice. As of December 2026. Laws change, and which ones apply to you is decided by somebody who knows the law. Your task is to be able to ask the right questions, and to have a system that can fulfil the answers.

## Does it apply to us at all?

Usually, what counts is not where your company sits, but **whose** data you process. If you offer something to people in the EU, the GDPR applies, even if you sit in Dhaka. India, Brazil and many others handle it in a similar way.

So the first question is: from which countries do our users come? The answer is a list, and it belongs in the documentation.

## Eight abilities

```mermaid title="Build once, set per country"
flowchart TB
  A["1 Know what we have"] --> B["2 Give a reason for each use"]
  B --> C["3 Obtain and withdraw consent"]
  C --> D["4 Give access and export"]
  D --> E["5 Correct"]
  E --> F["6 Delete, also after a deadline"]
  F --> G["7 Know where it lies<br/>and who receives it"]
  G --> H["8 Notice and report a leak"]
```

**1. Know what you have.** A list: which data, about whom, where, what for, how long? Without this one, you can do none of the other seven. In the EU, it is mandatory in many cases. ([Privacy by Design](/en/security/privacy-by-design/) has the table.)

**2. Give a reason for each use.** Data that was collected for delivery may not simply be used for advertising. In technical terms: the purpose is stored **with** the data, and a job for advertising does not get the others.

**3. Consent that can be withdrawn.** Not a tick in a column, but an entry: who, when, to which text (version!), for what. Withdrawing must be as easy as agreeing, and it must reach **all** systems, the newsletter provider included.

**4. Give access.** One click, or a process, that finds everything about a person and outputs it readably. For this, you need common ids. ([Master Data](/en/data-engineering/master-data/))

**5. Correct**, everywhere, not only in the profile.

**6. Delete**, on request and by itself after the deadline. With exceptions: invoices have to be kept for years in many countries. So "delete" means: separate what must stay, lock it, and delete the rest.

**7. Know where it lies and who receives it.** Which country, which service providers? Every tool into which you put data counts, including the one for error messages and the AI provider.

**8. Notice and report a leak.** The deadlines are short, sometimes 72 hours from when you became aware of it. Whoever only then looks for the list of affected people will not make it.

## Where the countries differ

A selection, strongly shortened. **Check it before you rely on it:**

| | Specialities that affect the software |
|---|---|
| **EU (GDPR)** | Six possible legal reasons, consent is only one of them. Answer to requests within one month. Report leaks to the authority within 72 hours. Cookies have rules of their own |
| **United Kingdom** | Very similar to the EU, with changes of its own since 2025 |
| **California and other US states** | No law for the whole country. About 20 states have a general one in force. The idea is often the opposite: allowed until somebody **objects**. "Do not sell or share", and a signal from the browser (*Global Privacy Control*) must be respected in several states. 45 days for requests |
| **Brazil (LGPD)** | Close to the EU, with its own authority. Report serious incidents within three working days |
| **India (DPDP Act)** | Mostly based on consent. Everybody under **18** is a child and needs parental consent that can be checked. Information in many Indian languages. Introduced in stages: rules since November 2025, registration of consent managers since November 2026, the main duties from **May 2027** |
| **China (PIPL)** | No "legitimate interest" as a reason. Separate consent for sensitive data and for passing it on. Strict rules for transferring abroad. Under 14 counts as sensitive |
| **Bangladesh** | A law of its own since April 2026 (Personal Data Protection Act). Some parts, among them the penalties, only begin later. There are rules about keeping certain data in the country |

Three differences have the most effect on the architecture:

### Yes or no as a starting point

In the EU or India, advertising is **off** until somebody agrees. In many US states, it is **on** until somebody objects. The simplest solution for many products: off everywhere until somebody agrees. It costs a little in advertising and saves a lot in special cases.

### Children

The limit is 13, 14, 16 or 18, depending on the country and purpose. So do not write `age < 16` in the code. Put it in a table per country. And think hard about whether you need the date of birth. Often it is enough to know "old enough: yes".

### Where may the data lie?

Some countries demand that certain data stays in the country, or that a copy lies there. Others permit transfers under conditions. This is the only difference that can become **really** expensive afterwards. If you expect it, give every customer a home region from the beginning. ([Multi-Region](/en/system-design/multi-region/))

## As a setting, not as an `if`

```ts title="privacy-rules.ts"
type Rules = {
  adsDefault: 'off' | 'on-until-objection';
  childUntil: number;
  answerWithinDays: number;
  reportWithinHours: number | null;   // null: no fixed number, ask legal
  homeRegion: 'eu' | 'in' | 'us' | 'any';
};

// Values are examples. Legal decides, with the date of the last check.
export const rules: Record<string, Rules> = {
  DE: { adsDefault: 'off', childUntil: 16, answerWithinDays: 30, reportWithinHours: 72, homeRegion: 'eu' },
  IN: { adsDefault: 'off', childUntil: 18, answerWithinDays: 30, reportWithinHours: 72, homeRegion: 'any' },
};

export const strictest: Rules =
  { adsDefault: 'off', childUntil: 18, answerWithinDays: 15, reportWithinHours: 24, homeRegion: 'eu' };

export const rulesFor = (country: string) => rules[country] ?? strictest;
```

Two things matter here. An **unknown** country gets the strictest rules, not the loosest. And the values belong to legal, with a date, while the code only reads them.

Before you keep many countries apart, calculate: is it simpler to take the strictest value for everybody? For deadlines and default settings, almost always. For storage locations, rarely.

## Special data

Almost everywhere, there are kinds of data that are particularly protected: health, religion, political opinion, sexuality, biometric data, often also precise location and financial data. For these:

- Best not to collect at all.
- If necessary: separate storage, a key of its own, few people, a log.
- And watch out for what can be **concluded**. Whoever orders a certain medicine reveals an illness. The list of orders is then health data, even if no column is called that.

## AI and automatic decisions

If a machine decides about people (credit, job, insurance), many laws grant additional rights: an explanation, an objection, a person who checks it. For this, you need to be able to say later: which data, which version of the model, which result?

And if you train with personal data: how do you delete somebody from a model? In practice, hardly. So take the personal part out **beforehand**. The laws on AI itself are a topic of their own, with their own dates.

## Working with lawyers

The conversation often fails because one side asks "Is this allowed?" and the other says "It depends." Better:

- Bring a **drawing**: which data flows from where to where, who receives it, how long does it stay?
- Offer **options**: "A: store the address for a year. B: only until delivery, then only the postcode. What does it change?"
- Ask for the **reason**, not only for the rule. Then you can suggest something that you both had not thought of.
- Have the answer in **writing**, with a date, next to the [decision](/en/system-design/architecture-decision-records/).

Take them along **before** you build. Afterwards, every answer is expensive.

## How to begin

1. Which countries, which data? Two lists.
2. Delete what nobody needs. This is always allowed, and helps in every country.
3. Carry out one request for access and one for deletion **by hand**. Where was it difficult? Build that first.
4. A plan for a leak, with names and phone numbers, and a test run.
5. Look at it again every half-year. Somebody is responsible for noticing changes.

## Common mistakes

- **"We have a cookie banner"** as the whole answer.
- **Believing that the law of your own country counts, only.**
- **Asking for consent for everything.** If something is necessary for the contract, it needs no consent, and one that cannot be refused is not a real one.
- **Rules for countries spread out in the code.**
- **Copying a privacy policy** that does not match what the software does.
- **Forgetting service providers**, above all those for logs and AI.

## Summary

- What usually counts is where the people are, not where your company is.
- Eight abilities cover most of the laws: know, give reasons, consent, access, correct, delete, location, report.
- The great differences: yes or no as a starting point, the age of children, and where data may lie.
- Rules are settings with a date, and an unknown country gets the strictest ones.
- Go to the lawyers early, with a drawing and options.

## Check yourself

> [!QUESTION] Your company sits in Dhaka and sells to customers in France. Does the GDPR apply?
>
> - [ ] No, only the law of Bangladesh
> - [x] Very probably yes, for the data of these customers
> - [ ] Only if you have an office there
>
> The GDPR follows the people to whom you offer something. The law of your own country may apply in addition.

> [!QUESTION] Somebody comes from a country for which no rules are entered. What should the software do?
>
> - [x] Use the strictest rules
> - [ ] Use no rules
> - [ ] Those of the USA
>
> The mistake is then on the safe side. Too much protection can be loosened at any time, and the other way round, it is too late.

> [!QUESTION] What should you plan early, as changing it later is very expensive?
>
> - [ ] The text of the privacy policy
> - [ ] The colour of the consent dialog
> - [x] In which region the data of a customer lies
>
> Moving data between countries affects the database, backups, search, logs and service providers. Texts are changed in an hour.

> [!QUESTION] A customer wants to be deleted, but you have to keep their invoices for years. What do you do?
>
> - [ ] Delete nothing
> - [x] Delete everything else, and keep the invoices locked away until the deadline
> - [ ] Delete the invoices too
>
> The duty to keep applies only to what the law names. It is no permission to keep the profile, the clicks and the search history as well.

**Next:** machine learning also needs data, and has a trap of its own with time. [Feature Stores and Training Data](/en/data-engineering/feature-stores/).

**Read more:** the [tracker of US state laws](https://iapp.org/resources/article/us-state-privacy-legislation-tracker/) by the IAPP and [gdpr.eu](https://gdpr.eu/), which explains the GDPR in simple language.
