---
title: "Write a Technical Design Document"
description: "Two pages before two months of work: write down the problem, the choices and the risks, collect objections while they are cheap, and get a decision."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, communication, architecture, planning]
draft: true
---

Three weeks of work. You open the pull request, and somebody writes: "But we have had a service for that since last year." Or: "That will not work with the Japanese customers." They are right. You could have known that on the first day, if you had asked.

A **design document** is this question, on paper. You describe what you intend to do and why, **before** you build it, and others can object while a change costs only a sentence.

You need no special knowledge. An example of what you have built helps, though.

## When do you need one?

| Write one | Do not write one |
|---|---|
| Several weeks of work | A day |
| Several teams are affected | Only your own code |
| Hard to undo (data, public API) | Easy to change |
| There are several good ways | There is only one obvious way |
| It is about money, security, private data | A normal bug |

If you are not sure: half a page. That often shows that it was more complicated than you thought. Or that it is clear, and you can begin.

## The structure

```markdown title="design.md"
# Customers cancel orders themselves

Author: Amina · Status: in discussion · Decision by: 20 January

## In short
Customers should be able to cancel an order until it is sent. We add a
status "cancelled" and one address to the API. Refunds run in the
background through the existing payment service. About three weeks.

## The problem
The support team cancels about 30 orders a week by hand. Customers wait
a day on average, and 4 of them last month got a parcel they no longer wanted.

## Goals
- A customer can cancel until the parcel is handed over
- The money is back within 5 days
- Under 5 cancellations a week by hand

## Not goals
- Cancelling single items of an order
- Returns after delivery

## Proposal
(the way, with a drawing, the changes to data and API)

## Alternatives
(what else would be possible, and why not)

## Risks and open questions
- What if the warehouse packs the parcel at this very moment?
- Does accounting need a cancellation invoice? → Tom asks until Friday

## Introduction
Behind a flag, first for our own staff, then 10 %, then everybody.
We watch: cancellations per day, failed refunds.
```

The numbers in it are invented. In yours, they should be real. "A lot of work for the support team" convinces nobody, and "30 a week" does.

### The parts that decide

**In short.** Many people read only this. After it, they should know what will happen, and what it costs.

**Not goals.** The most underrated part. It prevents half of all discussions, because somebody always asks "And what about returns?".

**Alternatives.** This is where trust is made. Whoever shows only one way has perhaps only seen one. For each, two or three honest sentences:

| | Cancel in the shop | Only a form that sends an email | Buy a finished tool |
|---|---|---|---|
| Effort | 3 weeks | 2 days | 1 week and a monthly fee |
| Solves the problem | Yes | Only the writing | Yes |
| Disadvantage | We have to maintain it | The work stays | Does not know our warehouse |

Always also mention **"do nothing"**. Sometimes it is the best.

**Open questions.** Do not hide them. "I do not know this yet" is an invitation to help. With a name and a date, they become work.

## Show it

One drawing often replaces a page. For something that happens over time, this form is good:

```mermaid title="The difficult case: both at once"
sequenceDiagram
  participant C as Customer
  participant S as Shop
  participant W as Warehouse
  C->>S: Cancel order 7
  S->>W: Please stop order 7
  alt Not yet packed
    W->>S: Stopped
    S->>C: Cancelled, the money is on its way
  else Already handed over
    W->>S: Too late
    S->>C: Please use the return
  end
```

Draw the **difficult** case, and not the simple one. That is where the questions are.

## Decisions that remain

A design document is a plan, and gets old. But single decisions remain important: "Why did we take PostgreSQL as a queue?" For this, there are very short notes, called **ADR** (architecture decision record), directly in the repository:

```markdown title="docs/decisions/0012-jobs-in-postgresql.md"
# 12. Background jobs in PostgreSQL

Date: 2027-01-14 · Status: accepted

## Situation
We have about 2,000 jobs a day, and expect ten times as many at most.

## Decision
We use a table in PostgreSQL, and no message broker.

## Consequences
+ Job and data are in one transaction, and there is nothing new to maintain
- Above some hundred jobs per second, we would have to change
```

Never change an old one. If you decide differently, write a new one that replaces it. So one can still understand years later what people knew at that time. There are [examples](https://adr.github.io/) of the form.

## From paper to decision

1. **Begin early and unfinished.** Show one page after a day to **one** person whom you trust.
2. **Talk to those affected** before you send it round. Nobody likes to learn from a document that their system is going to change.
3. **Send it round with a date.** "Please comment by Thursday. After that, I decide with Lin."
4. **Answer every comment.** Change the text, and do not only write it in the margin.
5. **If it goes in circles:** half an hour together, only about the open points. Begin with ten minutes of silent reading, because many will not have read it.
6. **Write the decision at the top**, with a date and names. Then build.

Agreement by everybody is not necessary. It is enough that everybody was heard, somebody decides, and all then go along with it.

## Write so that it is read

- **The most important thing first.** Not the history.
- **Short sentences, and concrete words.** "We save the time of the cancellation" instead of "A persistence of the relevant metadata takes place".
- **Explain what a new colleague would not know.**
- **Two to five pages.** Longer ones are not read. Details belong in an appendix.
- **Read it aloud.** Where you stumble, the reader will too.

An AI assistant can help you shorten, or ask it: "Which questions would a critical colleague have?" But the thinking must be yours. A smooth text with seven pages that says nothing is worse than ten honest lines.

## Afterwards

If you notice while building that something is different from what you thought: change the document, briefly. And some weeks after the release, look again: were the goals reached? Which risk really occurred? Three sentences are enough. From this, you learn more than from the next book about architecture.

## Common mistakes

- **Writing it when everything is already built.** Then it is an excuse, and not a design.
- **Beginning with the solution** and not mentioning the problem.
- **Bad alternatives on purpose**, so that one's own looks good.
- **Every detail of the code.** That will change anyway.
- **No date and nobody who decides.** Then it is discussed for ever.

## Summary

- Write a design document when a mistake would be expensive or hard to undo.
- Problem, goals, not goals, proposal, alternatives, risks, introduction.
- Honest alternatives and open questions create trust.
- Ask early, set a date, and record the decision.
- Keep single important decisions as short notes in the repository.

## Check yourself

> [!QUESTION] For which task is a design document worth it?
>
> - [ ] Correcting a typing mistake
> - [x] Changing how orders are stored, which affects three teams
> - [ ] A new button on an internal page
>
> It concerns many, and is hard to undo. For the other two, writing would take longer than doing it.

> [!QUESTION] Why do you list "not goals"?
>
> - [x] So that everybody knows what this project deliberately does not solve
> - [ ] So that the document becomes longer
> - [ ] So that one can blame others for it
>
> Many discussions arise because each has something else in mind. The border saves time, and also protects you while building.

> [!QUESTION] There is an important question that you cannot answer. What do you do in the document?
>
> - [ ] Leave it out, it looks unprofessional
> - [ ] Guess, and write it as a fact
> - [x] Write it down as open, with who will find it out by when
>
> Perhaps a reader knows the answer. If you hide it, it appears again in the middle of the work, when it is expensive.

> [!QUESTION] A decision from last year turns out to be wrong. What happens to the old ADR?
>
> - [ ] It is deleted
> - [x] It stays, and a new one replaces it
> - [ ] It is rewritten so that it is right
>
> The old one explains why it was decided like that at the time. Without it, somebody might repeat the same way again.

**Next:** you can build, measure, explain and decide. Show it: [The Mid-Level Backend Interview](/en/career/mid-level-backend-interview/).

**Read more:** how design documents are [used at Google](https://www.industrialempathy.com/posts/design-docs-at-google/), and a collection on [ADRs](https://adr.github.io/).
