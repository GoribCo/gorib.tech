---
title: "AI Risk Management: NIST AI RMF and ISO/IEC 42001"
description: "'Do you have AI governance?' asks the large customer. What the two best-known frameworks really want, which half of it you already have, and a register that fits on one page and is actually used."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, risk, governance, compliance]
draft: true
---

The questionnaire of a large customer has 140 lines. Line 87: "Do you operate an AI management system according to ISO/IEC 42001 or an equivalent framework?" In the company, nobody has ever heard of it. Somebody suggests founding an "AI ethics committee". It meets twice.

Behind the big words is something you know: find out where it can go wrong, decide what you do about it, and check whether it works. If you already have evaluations, traces and a list of incidents, you have half of it. What is missing is an order, and names.

> [!NOTE]
> As of December 2026. This is about the ideas. Whoever wants a certificate needs the text of the standard and somebody who does this professionally.

## Two frameworks

| | **NIST AI RMF** | **ISO/IEC 42001** |
|---|---|---|
| What is it? | A guide, free of charge | A standard for a management system |
| Certificate? | No | Yes, by an outside body |
| Duty? | Voluntary | Voluntary, but demanded by some customers |
| Style | "Consider this" | "Show that you do this" |
| Good for | Thinking, structure, beginning | Proof to others |

They do not contradict each other. Usual is: think with NIST, and prove with ISO if somebody pays for it. And ISO 42001 is built like [ISO/IEC 27001](/en/security/nist-csf-and-iso-27001/): whoever has that can reuse a lot.

**On the state of NIST:** version 1.0 is from January 2023. On 9 December 2026, NIST published a **draft of version 2.0** and is collecting comments until 8 February 2027. In it, the term "artificial intelligence" has been replaced by "super intelligence" (*SI RMF*), following an instruction from the US government. According to NIST, the basic structure with four functions stays. Until the final version, 1.0 is what you can refer to. There is also a supplement for generative AI from 2024.

And neither of them is a law. What is a duty is in [AI Laws Around the World](/en/ai/ai-laws/).

## The four functions

```mermaid title="Govern is in the middle, the others go round"
flowchart TB
  G["<b>Govern</b><br/>Who decides, by which rules?"]
  G --- M["<b>Map</b><br/>What is it for,<br/>whom does it affect,<br/>what can go wrong?"]
  M --> S["<b>Measure</b><br/>How good, how safe,<br/>for whom not?"]
  S --> N["<b>Manage</b><br/>Decide, reduce,<br/>watch, react"]
  N --> M
  G --- N
```

Translated into what engineers do:

- **Map** = before building. A page per system: purpose, users, data, what if it is wrong? ([Should This Be AI?](/en/ai/should-this-be-ai/))
- **Measure** = [evaluations](/en/ai/evaluation-set/), per group too, [red teaming](/en/ai/red-team-an-ai-system/), costs.
- **Manage** = release limits, monitoring, off switch, incidents.
- **Govern** = who may release what, where is it written down, who checks?

The last one is what engineers usually lack. And without it, everybody does something, but nobody can say who decided that the bot may name medical doses.

## First: what do you have at all?

The question "Which AI systems do we use?" is answered wrongly in almost every company. The list has three parts, and the third is always longer than expected:

1. What **you build**.
2. What is included in **purchased software**. The accounting has had "smart suggestions" since the last update.
3. What **people use by themselves**. The free chatbot into which somebody copies customer data.

For the third: do not forbid, but ask, without punishment. "What do you use, and for what?" Then offer a good, permitted way. A ban without an alternative only makes it invisible.

## The register: one page per system

```markdown title="ai-register/reply-assistant.md"
# Reply assistant for support           Owner: Lena (head of support)
**Purpose:** suggests answers. A person sends them.
**Not for:** health, contracts, cancelling accounts
**Affected:** 30 employees, about 4,000 customers a month
**Model, data:** provider X, version …, help articles, last 5 messages
**Level:** medium (a person checks, mistakes can be corrected)

| What can go wrong | How we notice | What we do about it | Remains |
|---|---|---|---|
| Invents a refund rule | Weekly sample, 50 answers | Source compulsory | about 1 in 200 |
| Worse in Bangla than in English | Evaluation per language | 80 Bangla cases, limit 85 % | 87 % against 93 % |
| Customer data go to the provider | – | Contract, numbers masked | accepted, Lena, until June |
| People no longer check | Share sent unchanged | Above 95 % → talk about it | |

**Off switch:** flag `reply_assistant`, support can do it. Tested on 3 Nov.
**Next look:** March
```

(Made up.) That is a complete risk file for a medium system. If the page grows longer than two, nobody will read it.

The fourth row is one that is found in no security checklist, and it is typical for AI: the protection "a person checks" becomes weaker the **better** the system is.

## Levels, so that not everything takes equally long

| Level | Examples | Effort |
|---|---|---|
| **Low** | Internal search, titles for chats | One entry, owner, done |
| **Medium** | Drafts for customers, sorting | Page as above, evaluation, sample |
| **High** | Affects people's money, health, work, rights | In addition: outside view, tests per group, people decide, law checked |
| **No** | Secretly judging employees, deceiving | We don't do it |

Three questions decide on the level: Does it affect people in something important? Does it act by itself? Can a mistake be undone?

The point of levels is the **first** line. If a chat title needs the same form as a credit decision, everybody will avoid the form.

## What is special about AI risks

Many of your risks are ordinary ones: access, failure, data. In addition:

- **Wrong and convincing.** ([Why Models Make Things Up](/en/ai/why-models-make-things-up/))
- **Unequal.** Works for some groups less well. You only see it if you measure separately.
- **Changes without you.** A new model version, other inputs.
- **Can be talked into things.** ([Prompt Injection](/en/ai/prompt-injection/))
- **People rely on it too much.**
- **Dependence** on one provider.
- **Rights** to training data and outputs.

Use the list as a starting point in a conversation: 45 minutes per system, with somebody from the team, somebody from the business, and somebody who gets **the mistakes**. The third person knows the most.

## If ISO 42001 is required

A certificate confirms that you have a **system** for it, not that your AI is good. What you will need, roughly:

- Scope: what does it apply to? Choose it small.
- A policy from the management, short
- Roles, and people who have been trained for them
- Assessment of risks, and of the **effects on people and society** (typical for 42001)
- A list of controls, with a reason if one is left out
- **Evidence** that it is lived: evaluations, decisions, incidents, dates
- Internal checks, a review by management, improvement

For a small company without existing standards, reckon with many months. So first ask the customer: "Is a completed register with evaluation results enough for you?" Surprisingly often, yes.

And collect evidence where the work happens anyway: the evaluation run in the pipeline, the decision in the repository, the incident in the ticket. Whoever writes documents only for the inspection has them twice, and one of them is wrong. ([Policy as Code](/en/cloud-devops/policy-as-code/))

## Start in a month

| Week | What | Result |
|---|---|---|
| 1 | List: built, bought, used by people | 20–40 lines |
| 2 | Assign levels, an owner for each | Three to five that matter |
| 3 | One page for each of these | Risks with a number |
| 4 | Close the two largest gaps. Fix the date for the next look | Something has changed |

Then a short meeting every quarter: what is new, what happened, which accepted risks have expired? Half an hour. And new systems get their page **before** the release, as part of the normal process.

## Common mistakes

- **A committee without decisions.**
- **Principles on a poster**: "We are fair and transparent." By which number does one recognise it?
- **The same effort for everything.**
- **The owner is "the AI team".** It is the person who has the benefit.
- **Forgetting purchased software.**
- **Buying a tool for governance** before the list exists.

## Summary

- Both frameworks want the same: know what you have, understand and measure risks, decide, react.
- NIST is a free guide, and version 2.0 is a draft. ISO/IEC 42001 is a standard with a certificate.
- Begin with an honest list of all the systems, also bought ones and those that people use on their own.
- One page per important system: purpose, risks with a measurement, what remains, owner, off switch.
- Levels keep the effort appropriate. Evidence is created in the daily work.

## Check yourself

> [!QUESTION] A customer asks for ISO/IEC 42001. What does the certificate prove?
>
> - [ ] That the AI makes no mistakes
> - [x] That there is a working system for dealing with AI risks
> - [ ] That all laws are complied with
>
> It checks the management of it: roles, assessments, evidence, improvement. The quality of an individual answer is shown by your evaluations.

> [!QUESTION] A tool for internal chat titles and one for credit decisions. The same assessment?
>
> - [ ] Yes, equal treatment is fair
> - [ ] Yes, but only once a year
> - [x] No, the effort depends on what a mistake does to people
>
> If everything costs the same effort, it will be avoided or done superficially. The time is needed for the second.

> [!QUESTION] "A person checks every answer." 98 % are sent unchanged. What does this mean?
>
> - [x] Perhaps nobody really checks any more. Take a sample, and test it with wrong suggestions
> - [ ] The system is almost perfect
> - [ ] The checking can be abolished
>
> People get used to good suggestions. A control that never objects may no longer be one.

> [!QUESTION] Who should be the owner of the reply assistant in the register?
>
> - [ ] The provider of the model
> - [ ] The AI team, as it knows the technology
> - [x] The head of support, who has the benefit and knows the consequences
>
> The owner decides which mistakes are tolerable. For this, one has to know the customers and not the model.

**Next:** voluntary is one thing. What is a duty, and from when? [AI Laws Around the World: What Engineers Need to Know](/en/ai/ai-laws/).

**Read more:** NIST's page on the [AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework), with version 1.0, the draft of 2.0 and the playbook, full of concrete suggestions.
