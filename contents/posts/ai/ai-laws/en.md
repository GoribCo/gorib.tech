---
title: "AI Laws Around the World: What Engineers Need to Know"
description: "Whoever offers a chatbot in the EU has had to say since August 2026 that it is one. What applies where, which dates have been moved, and the eight things that you need in almost every country."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, law, compliance, eu-ai-act]
draft: true
---

Your app summarises job applications. It is used in Berlin, Seoul, Denver and Dhaka. "Is that allowed?" The honest answer: yes, but in one of these places it will fall into the strictest class, in another you must have a representative, in the third a new law is starting in a few days, and in the fourth, the privacy law applies.

You do not have to become a lawyer for this. But you design the system, and some duties can only be fulfilled if they were built in from the start: logs, labels, a way for a person to decide otherwise.

> [!IMPORTANT]
> As of 27 December 2026. It is an overview for engineers and not legal advice. This area changes monthly, and dates have been moved several times. Check the current state before you decide.

## Three kinds of rules

1. **AI laws** in the narrow sense: EU, South Korea, Vietnam, some US states.
2. **Rules on individual topics:** labelling of generated content, deepfakes, bots.
3. **Everything that already applied:** privacy, discrimination, consumer protection, copyright, liability. **These affect you most often**, everywhere, also where there is "no AI law".

## The EU: by risk

The *AI Act* applies to whoever offers or uses an AI system in the EU, no matter where they are based. It sorts by what an application does, and not by the technology:

```mermaid title="The same model can be in any of these levels"
flowchart TB
  A["<b>Forbidden</b><br/>e.g. social scoring, emotion recognition<br/>at work"] 
  B["<b>High risk</b><br/>e.g. selecting applicants, credit,<br/>education, critical infrastructure"]
  C["<b>Transparency</b><br/>chatbots, generated media"]
  D["<b>Everything else</b><br/>no special duties"]
  A --- B --- C --- D
```

In addition, there are rules of their own for the providers of **general models** (documentation, copyright, and for the largest ones safety tests).

### The dates after the change of 2026

In July 2026, a change came into force (the *Digital Omnibus*, Regulation (EU) 2026/1744) that moved a lot:

| Since / from | What applies |
|---|---|
| 2 February 2025 | Forbidden practices |
| 2 August 2025 | Duties for providers of general models. Since 2 August 2026, the EU can also enforce them |
| **2 August 2026** | Say that it is an AI (chatbots). Label deepfakes and certain texts |
| 2 December 2026 | Machine-readable marking of generated content also for systems that were already on the market before August 2026 |
| **2 December 2027** | High-risk systems, such as for applications and credit |
| 2 August 2028 | High risk as a part of products, such as machines |

The change also added a ban on applications that create intimate images of people without their consent, or depictions of child abuse.

So if you have a chatbot in the EU: **the duty applies already**. A sentence at the beginning, "You are talking to an AI assistant", is the core of it.

### Provider or user?

Whoever develops a system and offers it under their name is a **provider**, with most of the duties. Whoever uses it in their work is a **deployer**, with fewer: use it as intended, a person supervises, keep the logs, inform those affected. Careful: whoever puts their name on a foreign high-risk system, or changes its purpose, becomes the provider.

## High risk: what does one have to build?

If your application falls under this (such as the one that sorts applicants), then from December 2027, you need, in the language of engineers:

| The law says | You build |
|---|---|
| Risk management | A living [register](/en/ai/ai-risk-management/), with tests |
| Data governance | Origin of data, known gaps, checked for groups |
| Technical documentation | Architecture, versions, evaluation results |
| Record-keeping | Logs that show what the system did when, with what version |
| Transparency for users | Instructions: what is it good for, what not, how accurate? |
| Human oversight | A person sees the reason, can decide otherwise, can stop it |
| Accuracy, robustness, security | Limits, [red teaming](/en/ai/red-team-an-ai-system/), monitoring |

Read it again: it is a description of good work. Most of it was the subject of this series. What is missing is the proof that you did it.

And "2027 is far away" is wrong. Logs, documentation of the data and human oversight cannot be added to a finished system in a month.

## The rest of the world

| Where | State at the end of 2026 |
|---|---|
| **South Korea** | *AI Basic Act*, since 22 January 2026. Label generated content, special duties for "high-impact" systems, large foreign providers need a representative. At least one year without fines |
| **Japan** | A law for promoting AI, fully in force since September 2025. No penalties of its own. Guidelines, and existing laws |
| **China** | Labelling of generated content, visible and in the file, since September 2025. In addition, older rules for algorithms and generative services, some with registration |
| **Vietnam** | An AI law with three risk levels since 1 March 2026. Transitional periods for existing systems until March or September 2027 |
| **India** | No AI law. But rules since February 2026 on labelling synthetic media on platforms, and the privacy law |
| **Brazil** | A bill by risk levels. The Senate has agreed, and the vote in the Chamber was postponed to February 2027 |
| **Bangladesh** | A new law on personal data since 2026. It applies to AI too if personal data are processed |
| **USA** | No general federal law. See below |

### USA: the states

- **California:** since January 2026, a law on transparency for developers of the largest models (SB 53), among others.
- **Colorado:** the much-discussed AI law was replaced in May 2026 by a narrower version. It concerns automated decisions in important areas and applies from **1 January 2027**.
- **Other states** have rules on individual topics: applications, bots, deepfakes, health.
- The **federal government** is trying to limit such state laws, by decree and in court. How it ends is open. Until then, the state laws apply.

In addition, existing laws against discrimination apply everywhere. "The algorithm decided" protects nobody.

## Eight things that you need almost everywhere

If you do not want to follow each country, build these eight. They cover the common core:

1. **Say that it is an AI.** At the beginning of a conversation, clearly. Also if somebody asks.
2. **Label generated content**: visible, and in the file. For images and sound, there is the open standard *C2PA*. It can be removed, but it is the usual way.
3. **A person can decide otherwise** in everything important. And those affected know how to reach them.
4. **Reasons** for important decisions, in simple language.
5. **Logs**: what, when, which version, which input. With a deletion period.
6. **Measured per group**, not only on average.
7. **Personal data:** a legal basis, as little as possible, contract with the model provider. ([Privacy Laws](/en/security/privacy-laws/))
8. **One page per system**: purpose, limits, owner. ([AI Risk Management](/en/ai/ai-risk-management/))

And one line that stays outside: things that you **do not** build, for example evaluating feelings of employees or secretly influencing people. Decide this once, together, in peace.

## Copyright, in brief

Two different questions:

- **What goes in?** Whether training with protected works is allowed is regulated differently in each country, and in many places is before the courts. If you train or fine-tune yourself: with material that you have the right to.
- **What comes out?** In many countries, a purely generated work without human creation does not enjoy copyright protection. If it is important that something belongs to you (logo, book), clarify it. And a generated text can come too close to an existing one.

Read in the contract with the provider who has rights to the output, and whether you will be protected if somebody sues.

## How to keep up without reading laws

- **A calendar** with five dates for your product. Not a folder with 200 pages.
- **One person** who looks once a quarter: what is new for our countries?
- **A list of countries and applications.** A new country or a new purpose triggers a check, and not every new prompt.
- **Good questions for the lawyer:** not "Is AI allowed?", but: "The system sorts applications by 5 criteria, a person decides, in Germany and South Korea. In which class are we, and what is missing from our page?" That halves the bill.

## Common mistakes

- **"We only use an API, so it affects the provider."** Your application counts.
- **"We are not in the EU."** Your users are.
- **Reading old articles.** Many still name August 2026 as the date for high risk.
- **Waiting until 2027**, and then retrofitting logs.
- **Hiding the bot**, because it sounds more human.
- **Forgetting the old laws**: privacy, discrimination, liability.

## Summary

- What counts is what the application does and where it is used, not which model is in it.
- EU: bans and transparency already apply. High risk follows on 2 December 2027, and in products in August 2028.
- South Korea, Vietnam, China, Japan and US states have their own rules, many of them about labelling.
- Privacy, discrimination and liability apply everywhere, even without an AI law.
- Eight building blocks cover the common core. Build them in from the beginning.

## Check yourself

> [!QUESTION] You offer a chatbot in the EU, based on the API of an American provider. Does the transparency duty apply?
>
> - [ ] No, only for the provider of the model
> - [x] Yes, people have to learn that they are talking to an AI, since 2 August 2026
> - [ ] Only from December 2027
>
> Your chatbot is an AI system that is offered in the EU. The later date applies to high-risk systems and not to this duty.

> [!QUESTION] The same language model writes chat titles, and sorts applicants. How does the EU law see this?
>
> - [ ] Both are equal, it is the same model
> - [ ] Both are high risk
> - [x] The first has hardly any duties, and the second is high risk
>
> It is sorted by purpose. That is why the question "Is our model compliant?" is incomplete.

> [!QUESTION] Your country has no AI law. What does that mean?
>
> - [x] Privacy, discrimination and consumer protection apply nevertheless
> - [ ] Everything is allowed
> - [ ] You may only use models from abroad
>
> If an algorithm discriminates against people or passes on their data, existing laws apply. They do not ask by what technology it happened.

> [!QUESTION] Which of the duties is hardest to add afterwards?
>
> - [ ] The sentence "You are talking to an AI"
> - [x] Logs and evidence about the origin of data from the time before
> - [ ] A contact address
>
> What was not recorded cannot be recovered. So this is decided in the first design, and not shortly before the deadline.

**Next:** laws and frameworks demand that you test your system for weaknesses. How do you do it? [Red Teaming an AI System](/en/ai/red-team-an-ai-system/).

**Read more:** the European Commission's [overview of the AI Act](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai), and the [AI Act Explorer](https://artificialintelligenceact.eu/) for looking things up. For other countries: always the page of the authority there.
