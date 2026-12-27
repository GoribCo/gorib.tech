---
title: "Pass a Customer's Security Review"
description: "A spreadsheet with 214 questions, date: Friday. How to answer honestly without losing the contract, what a 'no' has to look like, and which folder saves you the work the next time."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, fde, compliance, customers]
draft: true
---

The project is agreed, everybody wants to start. Then an email arrives from "Vendor Risk Management": a spreadsheet with 214 questions. "Do you encrypt data at rest? Do you have a tested business continuity plan? Please attach evidence." Date: Friday.

The first reflex is to write "Yes" everywhere. The second is to pass it on to somebody who does not exist. Both cost weeks.

The people behind the spreadsheet do not want to stop you. They have to answer for it if your product becomes the way through which their customer data get out. If you make their work easy, they become your allies.

## What they really want to know

The 214 questions can be reduced to seven:

1. **Which of our data** do you get, and where are they?
2. **Who** can access them, with you and with your providers?
3. **How** are they protected: encryption, login, separation from other customers?
4. **How do you develop** and close holes?
5. **How do you notice** something, and how quickly do we learn of it?
6. **What happens** if you fail, or no longer exist?
7. **Can you prove it?**

If you answer these on **two pages** and with one picture, and send them with the spreadsheet, half of the queries disappear.

```mermaid title="The most useful picture: which data go where?"
flowchart LR
  U["Employees of<br/>the customer"] -->|"login via the<br/>customer's provider"| A["Our application<br/><i>EU, region …</i>"]
  A --> D["Database<br/><i>encrypted,<br/>90 days</i>"]
  A -->|"text without names"| M["Model provider<br/><i>contract, no training,<br/>30 days</i>"]
  A --> L["Logs<br/><i>without content</i>"]
```

Draw **every** arrow, also the awkward one to the model provider. If they find it themselves later, everything else becomes doubtful.

## Answering

Three rules:

**1. Only what is true today.** "We encrypt all backups" is a promise with consequences. In many contracts, the completed questionnaire is an appendix. A wrong yes is worse than a no.

**2. Short, concrete, with evidence.**

| Weak | Good |
|---|---|
| "Yes." | "Yes. AES-256, managed by the cloud provider. Applies to the database, files and backups. Evidence: appendix 3" |
| "We take security very seriously." | (Delete.) |
| "Industry standard." | "TLS 1.2 and 1.3. Older versions are switched off" |
| "Yes, we do pentests." | "Annually, last in March 2026 by an outside company. Summary on request, under an NDA" |

**3. "Not applicable" needs a reason.** "Not applicable: we have no office with servers of our own. The data centres belong to provider X, whose report is attached."

If you do not understand a question, ask what risk is behind it. Often it comes from a time when every provider had a server room.

## A good no

You will have to answer some with no. This is normal, and it surprises nobody. What matters is what follows:

```markdown
**Question 87:** Do you have a certified information security management system (ISO/IEC 27001)?

**No, not yet.** We are 14 people.
**What we do instead:** the controls from appendix 5, checked by us every six months.
An outside pentest every year.
**Plan:** SOC 2 Type II, start in January, report expected in autumn 2027.
**For this project:** we get no personal data, only item numbers and quantities.
```

A no with **substitute, plan and assessment** is accepted much more often than one expects. The last line is the strongest: **reduce the risk instead of justifying it.** If you do not get certain data at all, 40 questions are superfluous.

So before you fill in anything: do we really need this data? Names? Dates of birth? Is it enough to work with numbers and let the customer keep the key?

## If it is about AI

These questions have been appearing everywhere for some time. Prepare the answers:

- Which model, which provider, in which country is it calculated?
- Are our data used for **training**? (Contract, not a guess.)
- How long are inputs stored? Who can see them?
- What happens with false answers? Where does a person decide?
- What can somebody achieve who hides instructions in a document? What rights does the system have? ([Security for AI Agents](/en/security/ai-agent-security/))
- How do you test this? ([Red Teaming](/en/ai/red-team-an-ai-system/))
- How do we learn that you are changing the model?

"The AI doesn't store anything" is an answer that you should only give if you have read it **in the contract**.

## The course of it

| When | What |
|---|---|
| **In the first week** of the project | Ask: "Is there a security review? Who does it, how long does it take, may I see the questions already?" |
| Before filling in | A 30-minute call with the reviewer: which data, which picture? Clarify which parts apply at all |
| Filling in | One person coordinates. The technicians answer their parts, one reads everything |
| Handing in | With the two pages and the picture. Name the open points **yourself** |
| Queries | Answer within one day. Keep a list |
| At the end | Conditions, in writing: who, what, by when? |

The first line saves the most. Reviews take three to eight weeks, and usually start much too late. Start it in parallel to your prototype with invented data.

The call beforehand is the second big saving. You learn that the reviewer is mainly worried about **one** thing. And they learn that a reasonable person is behind the spreadsheet.

## Not only paper

Some customers look for themselves: a scan of your address from outside, a pentest, an inspection of rights. Do that yourself beforehand:

- [ ] Headers and TLS of your public addresses checked
- [ ] No test system reachable from outside
- [ ] No known critical hole in your packages
- [ ] Every account of former colleagues deleted
- [ ] A second factor for everybody with access to customer data
- [ ] A backup really restored, with a date
- [ ] `security.txt`, and somebody answers it

A list for a whole application is in the [Security Checklist](/en/security/security-checklist/).

If they find something: thank them, say how bad it is, repair it, report back. How you deal with a hole is often a more important test than the hole.

## The folder

After the first questionnaire, you have everything. Do not lose it:

```text
trust/
  overview.md            the two pages
  data-flow.svg          the picture
  answers.csv            question, answer, evidence, owner, checked on
  evidence/              pentest summary, reports of the providers, policies
  subprocessors.md       who gets which data, where
  open-points.md         our honest "no"s, with a plan
```

The next spreadsheet will have 190 other questions, of which you have already answered 150. Language models are good at finding the matching answer in **your** folder. But a person reads every single one before it goes out: the model otherwise likes to answer "Yes".

Every answer has an **owner** and a date. "Checked: March 2025" is no longer an answer in December 2026.

Larger products publish the folder as a *trust page*. Many customers then no longer send any spreadsheet at all. There are also common question catalogues, such as the CAIQ of the Cloud Security Alliance. Whoever fills it in once can offer it instead: "Is this enough for you?"

## When it gets stuck

- **An impossible requirement:** "All employees must be in the EU." Ask for the purpose. Perhaps "Only people in the EU have access to the data" is enough.
- **Contradictions** between the project team and security at the customer: bring both to one table. It is their conflict, not yours.
- **They want something that improves your product anyway** (logs of access, single sign-on). Pass it on to your product team, with the note: "Third customer who is asking for this."
- **A real gap.** Then say so, and suggest starting smaller: one department, no personal data, limited to three months.

And do not let sales talk you into a "yes" that is not one. A sentence that helps: "I can't sign that, but I can write this."

## Common mistakes

- **"Yes" everywhere.**
- **Only asking about the review when everything is finished.**
- **Hiding a provider.**
- **Marketing sentences.**
- **Taking the reviewer for an enemy.**
- **Beginning again from zero with each customer.**

## Summary

- Behind hundreds of questions are seven. Answer them on two pages, with a picture of the data flows.
- Write only what is true today, concretely and with evidence.
- A good no contains a substitute, a plan and why the risk is small here. Fewer data is the best answer.
- Ask about the review in the first week, and call the person who does it.
- Collect answers and evidence in a folder, with an owner and date.

## Check yourself

> [!QUESTION] "Are backups encrypted?" You are not sure. What do you write?
>
> - [ ] "Yes", as this is usual nowadays
> - [x] Nothing yet. You check it, and then write what is true, with evidence
> - [ ] "Not applicable"
>
> The answer can become a part of the contract. A wrong yes comes to light at the worst moment, namely after an incident.

> [!QUESTION] Which addition makes a "no" most acceptable?
>
> - [ ] "Other customers didn't mind"
> - [ ] "We are a small company"
> - [x] What you do instead, by when it will be solved, and why the risk is small here
>
> The reviewer has to justify the decision internally. With these three points, you give them the justification.

> [!QUESTION] When do you ask about the security review?
>
> - [x] In the first week, and work with invented data in the meantime
> - [ ] When the prototype is finished
> - [ ] When the spreadsheet arrives
>
> It often takes weeks. If it runs in parallel, nobody waits. And you learn early on what your design has to fulfil.

> [!QUESTION] The system could work without the names of customers. Why is this so valuable for the review?
>
> - [ ] The database becomes smaller
> - [x] A large part of the questions and of the risk disappears
> - [ ] Then nobody checks any more
>
> Data that you do not have cannot get lost. This convinces more than any description of protection.

**Next:** while the review is running, you build the first version. [Build a Useful Prototype in Days](/en/programming/useful-prototype-in-days/).

**Read more:** the Cloud Security Alliance's [STAR](https://cloudsecurityalliance.org/star) with its question catalogue CAIQ. It shows what customers will ask you, sorted by topic.
