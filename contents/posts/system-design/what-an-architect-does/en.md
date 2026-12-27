---
title: "The Architect's Job: Decisions That Are Hard to Change"
description: "Not the person who draws the most boxes. What an architect really does all week, which decisions belong there and which do not, and how to remain useful to the people who write the code."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, leadership, career, decisions]
draft: true
---

In many companies, there is an architect who draws diagrams. The teams nod, and build something else. After two years, the diagram describes a system that does not exist, and the system is one that nobody has thought through.

In other companies, there is no architect. There, too, somebody decides that all services share one database. Only that nobody noticed that it was a decision.

**Architecture always comes into being.** The question is only whether somebody thinks about it. This post is about what that work consists of.

## What is architecture?

There are many definitions. The most useful one is:

> Architecture is the set of decisions that are **expensive to change later**.

Which database, how the parts are divided, who may write which data, how services trust each other. Not: which library formats the date.

From this follows the first task: **recognise** which decisions are of this kind. And the second, which is even more important: turn as many of them as possible into ones that are **easy** to change.

| Easy to reverse | Hard to reverse |
|---|---|
| Framework inside **one** service | Public API with 200 customers |
| Name of an internal function | Format of the ids in all tables |
| Which queue, behind a clear interface | Data of all customers in one table without a separation |
| A feature behind a flag | Personal data in a log that is never deleted |

For the left side: decide quickly, let the team do it, try it out. For the right side: take your time, ask, write it down. Most teams do it the other way round. They discuss frameworks for weeks, and decide about the ids in passing.

## What do you do all week?

```mermaid title="A circle, and drawing is only a small part of it"
flowchart LR
  A["Understand:<br/>goals, limits,<br/>people"] --> B["Options<br/>with prices"] --> C["Help to<br/>decide, and<br/>record it"] --> D["Accompany:<br/>code, reviews,<br/>questions"] --> E["Check:<br/>does it really<br/>turn out so?"] --> A
```

- **Listening.** What does the business want in two years? What are the teams afraid of? What does operation complain about?
- **Translating.** "We are going to India" means: data in the country, slow phones, other payment methods, other holidays. And the other way: "We need two months for the database" means for the management: "Otherwise we cannot sell in December."
- **Comparing options**, always with their disadvantages.
- **Seeing connections.** Each team sees its own part well. Hardly anybody sees that three teams are building the same thing right now, or that a small change here opens a gap there.
- **Saying no.** Every technology that comes in has to be looked after for ten years.
- **Reducing risks:** try out the most uncertain part first.

## Find out what is uncertain, early

A good architect asks in every project: **which assumption would bring everything down if it were wrong?** And has it checked in the first two weeks, with as little code as possible:

- "The old system can deliver 500 orders per second." → Try it. Today.
- "The provider has an interface for refunds." → Get an account, call it once.
- "The model recognises 95 % of the receipts." → 100 real receipts.

A **spike** (a small experiment to throw away) costs three days. The same discovery after six months costs the project. And it is a good feeling to say: "We don't know yet, but we will on Friday."

In the same spirit: first build a **thin way through the whole system** (*walking skeleton*). One button, one service, one row in the database, released to production. It can do almost nothing. But everything is connected, and all later work happens on something that runs.

## The last responsible moment

You do not have to decide everything at the beginning. At the beginning, you know the least.

So ask with every decision: **until when can we leave this open, without it becoming more expensive?** Not later, but not earlier either. If you have an interface for "store files", it does not matter for months which storage is behind it.

But be honest about it. "We will decide that later" is only good if you have written down **when**, and what you want to find out by then. Otherwise it is called putting off.

## Do architects have to write code?

They need to know what it feels like. Otherwise they suggest things that look wonderful on paper and hurt every day. You do not have to take the most important task of a team, since you would only be holding it up. But:

- Review pull requests regularly, and not only the large ones
- Build the experiments yourself
- Repair a mistake or an old test now and then
- Sit in on incidents and read [the reports](/en/cloud-devops/blameless-postmortems/)

Whoever only sees the system in diagrams soon knows a different system.

## Teams decide, and you make it possible

If every decision has to pass across your desk, you are the bottleneck. And you are also wrong more often, since the teams know their part better. A division that works:

- **The team decides alone** on whatever stays inside its borders.
- **The team decides, and tells others**, if it affects somebody: as a [short record](/en/system-design/architecture-decision-records/).
- **Decided together:** a few things that apply to everybody. How services log in to each other. Which data may go where. How something gets into production.

Keep the third list short, ten points at most. And give a reason for each. "Because I said so" does not hold until Friday.

Good rules come with help. "All services must have traces" becomes a template in which they are already built in. Then the right way is the easy one.

There does not have to be a person with this title, by the way. In many good teams, several experienced people share the work. What counts is that it is **done**, and that everybody knows by whom.

## How do you know whether you are good?

Hard, because the effect shows after years. Some signs:

- Teams come to you **before** they decide, and willingly.
- A new colleague understands in a week how it all fits together.
- Changes that used to touch five teams now touch one.
- Projects seldom fail on something that could have been known.
- You can go on holiday.

And bad signs: you are the only one who understands the diagram. Decisions wait for you. You hear about important changes from the incident report.

## Common mistakes

- **Solving tomorrow's problems.** A system for ten million users, with 4,000 today.
- **Falling in love with a technology**, and looking for a place to use it.
- **The ivory tower:** drawings, but no contact with code and operation.
- **Deciding everything alone.**
- **No price.** "This is the right architecture" is not a sentence that an architect should say. "It costs us X, and brings Y" is.
- **Forgetting the people.** A design that four people have to run at night, who have never done this before, is a bad design.

## Summary

- Architecture is the decisions that are expensive to change. It comes into being with you or without you.
- Decide what is easily reversible quickly, and take care with the rest. Better: make it reversible.
- Test the most uncertain assumption first, with an experiment that you throw away.
- Let teams decide within their borders. Keep a few common rules, and make them easy to follow.
- Stay close to the code, the operation and the people.

## Check yourself

> [!QUESTION] Which of these decisions deserves the most care?
>
> - [ ] Which library formats dates in one service
> - [x] In which form customers' ids are given out in the public API
> - [ ] What the internal helper functions are called
>
> Others build on the ids. They end up in foreign databases, and practically can never be changed again.

> [!QUESTION] A project depends on whether the old system can deliver fast enough. When do you check this?
>
> - [x] In the first two weeks, with a small experiment
> - [ ] In the final test before the release
> - [ ] Not at all, the documentation says that it is fast
>
> The most uncertain assumption with the greatest consequences comes first. Then a no costs three days instead of six months.

> [!QUESTION] A team wants to use a different test library within its service. What do you do as an architect?
>
> - [ ] Call a meeting of all teams
> - [ ] Forbid it, for the sake of unity
> - [x] Let the team decide
>
> It stays inside the team's borders and can easily be reversed. Your attention is needed elsewhere.

> [!QUESTION] What does "the last responsible moment" mean?
>
> - [ ] Put off all decisions until the day of the release
> - [x] Leave a decision open as long as this costs nothing, and use the time to learn
> - [ ] The person responsible decides on the last day
>
> At the beginning, you know the least. But you need to know until when it can stay open, and what you want to find out.

**Next:** "It should be fast and secure" is not a goal. How do you make it one? [Quality Attributes](/en/system-design/quality-attributes/).

**Read more:** [Who Needs an Architect?](https://martinfowler.com/ieeeSoftware/whoNeedsArchitect.pdf) by Martin Fowler, a short classic about exactly this question.
