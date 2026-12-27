---
title: "The Security Architect Interview"
description: "'Here is our system. What worries you?' Whoever begins with encryption has often already lost. The rounds, a complete example, and how to show that you can say yes as well as no."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [career, interview, security, architecture]
draft: true
---

On the board is a drawing: an app, an API, a database, a payment provider. "What worries you?" The candidate begins: "Is TLS 1.3 switched on? Is the database encrypted? Is there a WAF? Do you use a SIEM?" All good questions. After five minutes, the other person asks: "And what of that would you do **first**, if you had one person and one month?" Silence.

A security architect is not hired in order to know everything that is possible. They are hired to **choose**, and to do so in a way that others go along with.

General things about senior interviews are in [The Senior Engineer Interview](/en/career/senior-engineer-interview/). This is about what is particular here.

## The rounds

| Round | They look at |
|---|---|
| **Analyse a system** (threat modelling, live) | Asking, order, what matters |
| **Design something secure** from the beginning | Identity, data, separation, operation |
| **Depth:** login, cryptography, cloud, web | Do you understand it, or do you know the words? |
| **An incident** as a conversation | Calm, order, communication |
| **Say no, and yes** | Influence, compromise |
| **Code or configuration** | Can you find a hole, and suggest a repair? |

## Analyse a system: an example

The drawing from above: a clinic app. Patients book appointments and see their results. A strong answer has this structure:

**1. What is valuable?** "What would be the worst for you?" – *Somebody reads the results of others.* – "Then I look at this first. Standing still would be annoying, and wrong appointments too, but this is about trust." Two minutes, and everything afterwards has a direction.

**2. Who, and why?** "I think of three: a curious other patient, somebody with a stolen password, and an employee who looks up a neighbour." Not: "hackers".

**3. Follow the data.** "I take one result, and follow it: where does it come from, where does it lie, who touches it, where does it leave?" While drawing, two things appear that were not on the board: an email with the result as an attachment, and an export for billing.

**4. Three worries, in order:**

> 1. "Does the API check that this result belongs to **this** person, or only that they are logged in? This is the most frequent mistake, and it hits the most valuable thing."
> 2. "The attachment. As soon as it has been sent, nobody controls it. Better a notification with a link."
> 3. "Employees can see everybody. I would limit it to their own patients, with a log that the patient can see."

**5. What not?** "Encryption of the database: yes, but it helps against none of these three. The WAF: later."

**6. One month, one person:** "Week 1: a test that tries every route with a foreign number. Week 2: the attachment out. Then the log."

The difference from the first candidate is not more knowledge. It is **the order**, and the courage to leave something out. ([Security Risk](/en/security/security-risk/))

## Designing

Usual tasks: login for a company with 5,000 people and 200 apps. A system for many business customers. A way for partners to deliver files. An assistant with AI that sees customer data.

A framework that carries you through all of them:

```mermaid title="Five questions, always in this order"
flowchart LR
  A["What is<br/>valuable?"] --> B["Who is who?<br/><i>people, services,<br/>agents</i>"] --> C["Who may<br/>what? Where is<br/>it decided?"] --> D["What if one<br/>part falls?"] --> E["How do we<br/>notice it?"]
```

The fourth one distinguishes architects: "Assume that this service has been taken over. What does the attacker reach?" If the answer is "everything", draw another wall. ([Zero Trust](/en/security/zero-trust/))

And say what it **costs**: money, but also annoyance. "This makes each login two seconds longer." A design that people work around protects nobody.

## Depth

They choose a topic and go down until you no longer know. Be able to explain these from memory, with a drawing:

- What happens in a login with OpenID Connect? What is `state` there for, what is PKCE for, and what must the server check about the token?
- Why does a [passkey](/en/security/passkeys-and-mfa/) protect against phishing, and a code by SMS not?
- [Envelope encryption](/en/security/key-management/): what happens when the key is exchanged?
- What does [row-level security](/en/security/multi-tenant-systems/) protect against, and what not?
- How does somebody get from an SSRF hole to the cloud account?
- What changes with [post-quantum cryptography](/en/security/post-quantum-cryptography/), and what doesn't?
- Why does a good prompt not protect an [agent](/en/security/ai-agent-security/)?

And one that sounds easy and separates people: "**Explain it to somebody from sales.**" Practise two of these topics without a single abbreviation.

## Saying no, and yes

"The team wants to go live on Friday. You have found something. What do you do?" They want to hear neither "block!" nor "all right".

> "First, how bad is it really: is it reachable, what is behind it? If patients can see the results of others: no, and I'd call the head of product **myself** straight away. If it is a missing header: yes, with a ticket for next week. In between, I'd look for a way to go live **anyway**: without this one function, only for 5 % of users, or with an additional alarm. And who bears the risk? If the head of product accepts it, then in writing, with a date."

So: weigh it up, a way to **yes**, a clear responsibility. If you have a real story like that, tell it. In particular one in which you were **wrong**, too strict or too lenient.

## The incident

"It is 17:00. A customer sends you a screenshot with data of a different customer." What do you do in the first hour? Say aloud: confirm it, somebody leads, stop the damage (switch off the function?), save evidence, who else is affected, deadlines, what do we tell the customer **today**? ([Prepare for a Serious Incident](/en/security/prepare-for-a-serious-incident/))

They look at whether you stay calm, and whether you think of **people** and not only of logs.

## Code

You are shown 30 lines. Find the mistake **and** say how it would be impossible in future: "Here, the check for the owner is missing. I'd repair the line. But I'd also ask why it was possible to forget it, and move the check to where the data is fetched." The second sentence is the architect.

## Certificates?

Some job adverts ask for them (CISSP, CCSP and others). They help to get through the first filter, and give you an overview. They do not replace any of the rounds above. If you have to choose: one real project that you can talk about for 40 minutes brings more.

Without a security title so far? Many come from development or operations. Then your stories are: a design that you made more secure, a kind of mistake that you got rid of, a threat modelling that you led. This counts fully, because you know how teams work.

## What you ask

- "Which security decision of the last year was wrong?"
- "Whom does this role report to? Who can overrule it?"
- "When did security last prevent something, and when did it make something possible?"
- "How does the team learn that it has to ask you?"
- "What happened in the last incident? What is different today?"
- "Which risks have been accepted deliberately? By whom?"

If nobody can answer the last one, then your first task is clear. And also how difficult it will be.

## Ten days

| Days | What |
|---|---|
| 1–3 | Analyse three systems aloud, 30 minutes each: shop, clinic, chat |
| 4–5 | Depth: login flow and one topic of your choice, with a drawing |
| 6 | Design: one task with the five questions |
| 7 | Stories: a no, a yes, a mistake, an incident |
| 8 | Explain two topics without technical terms to somebody |
| 9 | Practise finding holes in code |
| 10 | Rest |

## Common mistakes

- **Going through a checklist** instead of asking what is valuable.
- **Everything is equally important.**
- **Only no.**
- **Products instead of principles.** "I would use tool X."
- **Bluffing about cryptography.**
- **Telling secrets** from the last company. In no other job does it do as much damage.

## Summary

- They are looking for somebody who chooses: what is valuable, who wants it, what first?
- Follow the data through the system, name three worries in order, and say what can wait.
- When designing, always ask what happens if a part has been taken over, and how one notices.
- Show a way to yes, with clear responsibility for the remaining risk.
- Be able to explain a few topics down to the bottom, and also in simple words.

## Check yourself

> [!QUESTION] "Here is our system. What worries you?" How do you begin?
>
> - [ ] By asking whether everything is encrypted
> - [x] By asking what would be the worst thing that could happen to the company
> - [ ] By listing the OWASP Top 10
>
> Only then can you say what is important. Everything else is a list that fits every system, and therefore none.

> [!QUESTION] What makes the answer to a hole in the code the answer of an architect?
>
> - [x] Repair the line, and suggest how this kind of mistake becomes impossible
> - [ ] Name the exact CVE number
> - [ ] Find out who wrote it
>
> One line helps today. A changed structure helps with the next hundred.

> [!QUESTION] The team wants to go live on Friday, and you have found something medium. What shows maturity?
>
> - [ ] Block on principle
> - [ ] Agree so that nobody is angry
> - [x] Look for a safe way to go live, and settle who bears the rest
>
> Security is there so that the company can do something safely. A no is right if the damage is great, but it is not the only answer.

> [!QUESTION] You are asked in depth about a cryptographic method that you only know roughly. What do you do?
>
> - [ ] Describe it confidently
> - [x] Say what you know and where it ends, and how you would find out or whom you would ask
> - [ ] Say that nobody needs it
>
> In this field, false certainty is dangerous. Knowing one's own limit is part of the job.

**Next:** AI appears in every one of these systems by now. The next role builds it from the ground up. [Become a Senior AI Engineer or AI Architect](/series/senior-ai-engineer/).

**Read more:** [Threat Modelling](/en/security/threat-modelling/), the method behind the most important round, for practising.
