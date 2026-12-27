---
title: "What a Forward Deployed Engineer Does"
description: "Monday in the warehouse of a customer, Wednesday debugging their VPN, Friday a demo for the head of logistics. What this job consists of, who it suits, and what the adverts leave out."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, customers, roles]
draft: true
---

A software company sells a planning system to a logistics firm. The contract is signed, and everybody is pleased. Three months later, nobody uses it. The product works. But the data come from a system from 2009, the shift leaders keep their real plan on a whiteboard, and the login does not fit.

Somebody would have to go there, look at the whiteboard, write the connection to the old system, and stay until the shift leaders open the new plan in the morning **voluntarily**.

This somebody has a job title: *Forward Deployed Engineer*, FDE.

## In one sentence

An FDE is a software developer who works closely with **one** customer, often in their building, and is responsible for something being **used** at the end, and not only delivered.

The term became known through Palantir, where such engineers were called "Deltas". Since AI products came up, many companies have been looking for them. The reason is simple: a language model by itself solves nothing. It has to be connected to the data, the rights and the habits of a company, and these are different everywhere.

## A week

An invented but typical week. The customer is a hospital, and the topic is the discharge letters.

| Day | What |
|---|---|
| **Monday** | On site. Sit beside two doctors, and watch how a letter comes about. Discovery: half the time goes into looking for lab values |
| **Tuesday** | Look at the lab data. The same value has three names. Write a table to translate them |
| **Wednesday** | The connection is blocked by the firewall. Three hours with the network team. In the afternoon, 20 lines of code |
| **Thursday** | Build a first version that puts the lab values in one place. Try it on 30 old cases |
| **Friday** | Show it to the doctors. "Great, but where is the unit?" Plan the next week. Write a note to your own product team: "The third customer who needs this translation" |

Look at how much of it is "real" programming: perhaps a third. The rest is watching, understanding, waiting for access, explaining. Whoever finds that a waste of time will not be happy.

## The five activities

```mermaid title="From the problem to daily use, and back into the product"
flowchart LR
  A["Understand<br/>the problem"] --> B["Cut it<br/>down"] --> C["Build and<br/>connect"] --> D["Put into<br/>operation"] --> E["Make sure<br/>it is used"]
  E -->|"what do others<br/>need too?"| F["Your own<br/>product"]
  E --> A
```

1. **Understand.** What costs people time, money or nerves here? Not: what does the contract say?
2. **Cut it down.** From "We want AI in the hospital" to "All the lab values for one patient in one place, until the 20th".
3. **Build and connect.** Often with the product of your own company, plus code around it.
4. **Put it into operation**, in an environment that belongs to others: their rules, their logins, their updates.
5. **Make sure it is used.** Watch, adjust, train, hand over.

And the arrow back: what you learn at the customer should flow into your own product. How much of this really happens differs a lot. In some companies, FDEs contribute code to the core product. In many others in 2026, according to observers of the industry, this has become rare. If it is important to you, ask about it.

## What you are responsible for

The difference from normal development is best seen in the question of when something is **finished**:

| Developer in a product team | FDE |
|---|---|
| The function is merged and tested | People use it, and their number has improved |
| Requirements come from product management | You find out yourself what is needed |
| One code base, well known | A different, unknown environment each time |
| Many users, seldom met | 20 users whose names you know |
| Quality is measured over years | It must help in weeks, and then last for years |

The last row is the constant tension of this job. Quick enough so that somebody believes in it. Good enough so that it does not collapse in half a year.

## What you need to be able to do

**Technically:** broad rather than deep. An API, a database, a small interface, containers, something about networks and logins, and today usually language models with evaluation. You do not have to be the best in any of them. But you have to be able to bring something **from beginning to end** on your own. The second stage of this series lists the basics.

**With people:** ask, listen, explain, say no in a friendly way. Not "be a sales talent". Many good FDEs are rather quiet people. What they have in common is genuine curiosity: why do you do it like this?

**With uncertainty:** nobody gives you a finished task. On some days, you do not know whether you will get access to the data. You have to be able to stand this and still get something done every day.

## What the adverts leave out

- **Waiting.** For access, approval, the one person who knows the old system. Good FDEs have a second task for this at any time.
- **Travel.** Between "now and then" and half the time. It sounds good at 24, and is something to be calculated with a family. Ask for **last quarter's** number and not for the usual one.
- **You are between two chairs.** The customer wants a special solution, and your company wants something it can sell again. Both are right.
- **Old technology.** The most important system of the customer is from 2009, and there is no documentation.
- **Little code that lasts.** Some of what you write is needed for one customer only.
- **Loneliness.** You are often the only one from your company there. Fixed calls with colleagues are not a luxury.
- **Your success is not visible in the code.** You have to be able to tell it: before, after, number.

## What speaks for it

- You see **what your work does**. A nurse says: "I get home on time today." There is no ticket system that gives you this.
- You learn in two years how five industries work.
- You bring something from the problem to operation, completely. This is rare in large teams.
- It is a good way to become a founder, a product manager or an architect, since you learn to find the right problem.

## Is it for me?

Answer honestly, yes or no:

1. Do I find it interesting how an accountant works?
2. Can I sit in a room for an hour, and mostly listen?
3. Do I like a solution that is ugly but helps tomorrow, better than a beautiful one in three months?
4. Can I tell a stranger that I don't know something?
5. Am I all right with a plan that changes on Wednesday?
6. Would I like to finish something myself, including the boring part?

Five or six times yes: try it. Three or fewer: a good product team may make you happier. That is not a judgement about ability.

Little experience at present? Some companies take people soon after their studies, and others ask for many years. The title says little about it, only the advert does. And you can practise the core at any time: find somebody with a real problem, and solve it to the end. This is the subject of [a post of its own](/en/career/fde-portfolio-project/) in this series.

## Try it out this week

Choose somebody who has nothing to do with IT: a relative with a shop, the secretary of a club. Ask: "Show me what annoys you most every week." Watch for 30 minutes. Do not suggest anything. Write down what you saw.

If you want to know more afterwards than before, you have found out something about yourself.

## Common mistakes

- **Taking it for a job in sales**, or for normal development with travel.
- **Building what was ordered** without having looked at the problem.
- **Being proud of the code** that nobody uses.
- **Not asking about travel, on-call duty and the share of development** in the interview.
- **Believing that one has to be loud.**

## Summary

- An FDE works close to a customer, and is responsible for something being used at the end.
- The work is: understand, cut down, build and connect, put into operation, make sure it is used.
- Only a part of it is programming. The rest is watching, explaining and clearing the way.
- What is needed is breadth, curiosity and calm with unclear situations.
- Companies mean very different things by the title. Ask for concrete numbers.

## Check yourself

> [!QUESTION] When is a project finished for an FDE?
>
> - [ ] When the code is merged
> - [x] When people use it in their daily work, and something has improved
> - [ ] When the customer has signed
>
> A delivered system that nobody opens has not solved a problem. That is exactly the gap for which the role exists.

> [!QUESTION] On Monday, you watch two doctors for hours, and write no code. Is that wasted time?
>
> - [ ] Yes, the customer pays for software
> - [ ] Only if they do not explain anything
> - [x] No, you see where the time really goes, and no requirement says this
>
> In the example, the finding was: half the time goes into searching for lab values. Nobody had written that down.

> [!QUESTION] Which question tells you most in an interview about the real work?
>
> - [x] "How many days were you at the customer last quarter, and what did you write code for?"
> - [ ] "Is the job varied?"
> - [ ] "What does FDE stand for at your company?"
>
> The title is used differently everywhere. Concrete numbers from the recent past cannot be talked round easily.

> [!QUESTION] What should happen when the third customer needs the same small addition?
>
> - [ ] Build it a third time, quietly
> - [x] Tell your product team, so that it can become a part of the product
> - [ ] Charge the customer more
>
> What you learn on site is valuable beyond this one customer. Otherwise, the same work is created again and again.

**Next:** the adverts also list Solutions Engineers, consultants and Agent Engineers. What is what? [FDE, Solutions Engineer or Consultant: The Differences](/en/career/fde-or-solutions-engineer/).

**Read more:** The Pragmatic Engineer on [forward deployed engineers](https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers), with voices from several companies and an update from 2026, and Marty Cagan's [view of the role](https://www.svpg.com/forward-deployed-engineers/) as a part of product development.
