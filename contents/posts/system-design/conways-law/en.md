---
title: "Conway's Law: Teams Shape Systems"
description: "Four teams build a compiler, and it gets four phases. Why software looks like the organisation behind it, how to recognise it in your own system, and how to use it on purpose."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, teamwork, organisation, leadership]
draft: true
---

In your app, there are three ways to enter an address. In the shop, in the customer account, and in returns. Each one checks the postcode differently. Why? Because three teams built them, who sit on different floors and have different bosses.

Nobody planned that. And yet you could have predicted it from the organisation chart.

In 1968, Melvin Conway wrote down a sentence that is still the most useful one about software architecture:

> Organisations which design systems are constrained to produce designs which are copies of the communication structures of these organisations.

In simple words: **the system will look like the way people talk to each other.** It is not a rule that you have to follow. It is more like gravity. You can ignore it, but it does not ignore you.

## Why is this so?

Two parts of a system that are connected have to be **agreed** on. For this, people must talk. Within a team, this happens in passing. Between two teams, it takes a meeting, a ticket, a wait until next quarter.

So people avoid it. They rather build a second address form than wait three weeks for the other team. They push a task into the part that belongs to them, even if it does not fit there. Each time it is reasonable. Added up, borders arise in the software where there are borders between people.

```mermaid title="Above the organisation, below the system that comes out of it"
flowchart TB
  subgraph O["Organisation"]
    T1["Team website"] ~~~ T2["Team API"] ~~~ T3["Team database"]
  end
  subgraph S["System"]
    S1["Website"] --> S2["API"] --> S3["Database"]
  end
  O -. "is copied into" .-> S
```

This organisation is common: a team for each technology. And what does it produce? Three layers. That sounds tidy. But what does a wish look like? "Customers want to be able to leave the parcel with a neighbour." It needs a field on the website, a change to the API and a column. **Three teams, three plans, three releases.** Every wish goes through all of them.

## Recognise it in your own system

Take a sheet of paper, and draw two pictures: on the left the parts of the system, and on the right the teams. Connect which team works on which part. Now look for this:

- **A part with many teams.** Everybody changes it, and nobody is responsible. There the quality is usually the worst.
- **A team with many parts** that have nothing to do with each other. It is always switching, and knows none of them well.
- **Two parts that always change together**, and belong to different teams. This is where the waiting time is.
- **A strange interface** that nobody can explain. Often, two teams were once not on speaking terms there.
- **Parts that belong to nobody.** The team was dissolved in 2023.

Git helps you with it: who changed which folder in the past year? The answer is often different from what is on the chart.

## Use it on purpose

If the system follows the teams, you can turn the order round: **first decide what the system should look like, and then form the teams accordingly.** This is called the *inverse Conway manoeuvre*.

Instead of by technology, you divide by **what customers need**:

```mermaid title="One wish, one team"
flowchart TB
  subgraph A["Team ordering"]
    A1["Website part"] --- A2["API part"] --- A3["Own data"]
  end
  subgraph B["Team delivery"]
    B1["Website part"] --- B2["API part"] --- B3["Own data"]
  end
  subgraph C["Team payment"]
    C1["Website part"] --- C2["API part"] --- C3["Own data"]
  end
  A -- "clear interface" --> B
  A -- "clear interface" --> C
```

"Leave with a neighbour" is now a matter for **one** team, that can do everything that it needs. The borders between the teams are the same as those between the [areas of the business](/en/system-design/domain-driven-design/).

It has a price: the website could look different in three places. So you need something that connects, for example a common set of components.

## Four kinds of teams

The book *Team Topologies* by Matthew Skelton and Manuel Pais describes a useful order. There are only four kinds:

| Kind | Task |
|---|---|
| **Along the stream** (*stream-aligned*) | Has responsibility for one part that customers notice, from beginning to end. **Most** teams should be like this |
| **Platform** | Gives the others something that they can use themselves: releases, databases, observing |
| **Enabling** | Helps other teams to learn something for a few weeks, and then leaves again |
| **Complicated part** | Something that needs special knowledge, such as a video codec or a price model |

And three ways to work together: closely together **for a limited time**, as a service that one uses without a conversation, or as help. If two teams have been "working closely together" for a year, the border is in the wrong place.

The question behind it is: **how much can a team hold in its head?** A team that looks after 14 services only reacts any more. If you add something, take something else away.

## What this means for architects

**A drawing without teams is only half.** If you plan six services, write down next to each: who builds it, who gets up at night? If there are three teams, then six services are probably too many.

**Do not work against the organisation.** You can design a wonderful common module for addresses. If three teams with three goals should look after it, it will not last. Either one team gets it, with time for it, or you accept three forms.

**An interface between two teams needs more care** than one within a team: versions, documentation, tests of the contract. Within a team, a conversation is enough.

**Change the organisation or the system, but know which one.** "We need microservices" often means "our teams are in each other's way". Sometimes it is enough to put two people into another team.

**Remote work counts too.** Two teams in the same room and two teams with nine hours between them build different interfaces. With a large difference in time, there must be few, clear and well-documented connections.

And if a reorganisation is announced: be there. It is a decision about the architecture, even if nobody calls it that. In two years, the system will look like the new chart.

## What it is not good for

- **Not as an excuse:** "It's Conway, there is nothing we can do." It describes a pull, and not a fate.
- **Not as a reason to reorganise every six months.** Teams need many months until they work well together. Every change costs that again. Rather small corrections, and then peace.
- **It does not explain everything.** Some bad interfaces are simply bad.

## A practical start

1. Draw both pictures, on one afternoon, together with people from two or three teams.
2. Choose the **one** place that hurts most. Usually a wish that always needs four teams.
3. Look at the last ten wishes of this kind. Where did they wait, and for how long?
4. Try a small change: move one part to another team, or lend one person for three months.
5. Look again after a quarter.

You do not need to be a manager for this. Two pictures next to each other often have a stronger effect than any presentation.

## Common mistakes

- **Teams by technology**, and wondering why everything takes long.
- **Designing an architecture without asking who will run it.**
- **More services than teams can look after.**
- **A common module that belongs to nobody.**
- **"Working closely together" as a permanent state.**
- **Reorganising all the time.**

## Summary

- Systems take on the shape of the way in which people talk to each other.
- Teams divided by technology produce layers, and every wish goes through all of them.
- Turn it round: decide on the borders of the system, and form teams along them.
- Each part has exactly one team, and each team only as much as it can hold in its head.
- A reorganisation is a decision about architecture.

## Check yourself

> [!QUESTION] A company has one team for the website, one for the API and one for the database. What will the system probably look like?
>
> - [x] Three layers, and each new function goes through all three teams
> - [ ] One service for each part of the business
> - [ ] That has nothing to do with each other
>
> The borders between the teams become the borders in the software. And since wishes cut across them, everything takes long.

> [!QUESTION] What is the inverse Conway manoeuvre?
>
> - [ ] Dissolving all teams
> - [x] Forming the teams the way the system should look
> - [ ] Writing the documentation backwards
>
> If the system follows the teams anyway, then you begin with the teams.

> [!QUESTION] You are planning twelve new services for two teams. What do you think about?
>
> - [ ] Which language each one gets
> - [ ] What the services are called
> - [x] Whether two teams can really look after twelve services
>
> Each service needs updates, monitoring and somebody who understands it at night. Two teams can only hold so much in their heads.

> [!QUESTION] Two teams have been working on the same thing in daily meetings for a year. What does this suggest?
>
> - [ ] Excellent cooperation
> - [x] The border between them is in the wrong place
> - [ ] They need longer meetings
>
> Close cooperation is good for a limited time. If it never ends, the two parts probably belong together, or should be divided differently.

**Next:** how can you help other teams with their designs without holding them up? [Architecture Reviews That Help](/en/system-design/architecture-reviews/).

**Read more:** [Conway's original article](https://www.melconway.com/Home/Conways_Law.html), and the [key concepts](https://teamtopologies.com/key-concepts) of Team Topologies.
