---
title: "The Forward Deployed Engineer Interview: What to Expect"
description: "Five conversations, and in only two of them do you write code. What comes in each round, which stories you need, how to recognise a bad offer, and a plan for three weeks."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, interview, job-search]
draft: true
---

You have practised 150 algorithm tasks. The first conversation: "Tell me about a time when a user didn't want what you had built." The second: "Here is a CSV with 40,000 rows and a vague question. An hour." The third: "I'm the head of the warehouse, and I think your project is nonsense. Convince me."

The interview for this role tests what the job is: understanding, building, explaining, enduring. Whoever only practises the middle one of these is unprepared.

## The usual course

Companies differ a lot, and there is no standard. Guides that collect experiences from applicants typically describe five to seven steps over three to six weeks. These rounds occur most often:

| Round | Length | Content |
|---|---|---|
| **First call** | 30 min | Motivation, travel, salary, place |
| **Code** | 60 min | Practical: work with data, an API, repair something. Less often classical puzzles |
| **Decomposition** | 45–60 min | Vague problem, whiteboard |
| **System / solution design** | 60 min | Connect something to a customer's world |
| **Customer conversation** as a role play | 30–45 min | Difficult person, bad news |
| **Experience** | 45 min | Your projects, in depth |

Ask in the first call: "Which rounds are there, and what is important to you in each?" Good companies tell you. Whether AI assistants are allowed is something you should also ask.

## Code

Less "invert a tree", more "make this work". Typical:

- Two files with different spellings of customers: who appears in both? ([Messy Customer Data](/en/data-engineering/messy-customer-data/))
- An API with pages and limits: fetch everything, handle errors
- A small program with three mistakes: find them
- A page that displays something, in an hour

They look at whether you **ask** ("What should happen with empty rows?"), first get something small running, name edge cases, and explain what you are doing. A running simple solution with "Next I'd …" beats an elegant unfinished one.

If an AI assistant is allowed: say what you want from it, read the result, try it out, reject something when it is wrong. In the end you will be asked about a line. "The model wrote that" is no answer.

Classical tasks can come anyway. The basics (lists, dictionaries, sorting, simple graphs) must be there. ([The Coding Interview](/en/career/coding-interview/))

## Decomposition

There is a separate post on it: [The Decomposition Interview](/en/career/decomposition-interview/). In short: who decides what? One part, one user, one first version, doubts, summary.

## Solution design

"A hospital group wants to search discharge letters with AI. Five locations, two different systems, no data may leave the country. Design it."

The difference from a normal design interview: the difficulty is not the number of users, but the **environment**. You should ask about by yourself:

- How do we get at the data? Who allows it? ([No Good API](/en/backend/system-without-a-good-api/))
- Where does it run, who operates it? ([Customer's Cloud](/en/cloud-devops/deploy-in-a-customers-cloud/))
- Who may see what? Do we take over the rights from the old system?
- How do we notice wrong answers?
- What is usable after three weeks, in **one** location?
- What happens when we are gone?

If you raise three of these before drawing a box, you are ahead of most.

## The role play

Somebody plays a customer. The classics:

**The sceptic:** "We've already had three projects like this. Nothing worked."

> "What went wrong then?" … "I understand. I'd be sceptical, too. What would have to be different after two weeks for you to say: this time, it's not the same?"

Do not convince. First understand. Whoever begins with arguments has lost.

**Bad news:** "Tell the customer that the date won't be kept." Four sentences: what, what it means for them, options, what you need. No reasons first. ([Say No and Keep Trust](/en/career/say-no-and-keep-trust/))

**The impossible wish:** "We need it by Friday, with everything." What for? What is on Friday? What would be enough for that?

**The angry one:** "Your system deleted my orders!" First: "I'm sorry, that shouldn't happen. Is anything urgent stuck because of it right now?" Then facts. Not: "That can't be."

They look at your calm. A pause to think is all right. Sincerity is better than polished phrases.

## Your stories

Six stories, two minutes each. Write down keywords, not the text:

1. **You have found the real problem**, and it was a different one from the one that was ordered.
2. **Something was not used.** Why, and what did you do?
3. **You said no**, or delivered bad news.
4. **You had to learn something completely new** within days.
5. **You did something boring** so that it worked: data, documents, access.
6. **A conflict** with somebody. What was right about their view?

For each: situation (short), what **you** did (not "we"), result with a number, what you would do differently.

You do not need a customer project for it. A holiday job in a restaurant provides better stories for 1, 3 and 6 than many internships. And a project with a [real user](/en/career/fde-portfolio-project/) provides almost all six.

## "Why FDE?"

The question will come. Weak: "I like working with people." Better is a moment:

> "I built a tool for my aunt's shop. The moment when she no longer took out her notebook, was better than anything I'd coded before. And I learned more in the two days in the shop than in the four weeks before."

And know what is bad about the job. "What will annoy you about it?" – "The waiting for access, and that I sometimes throw away code. I can live with both, because …" Whoever only sees good things has not looked closely.

## What you ask

The interview goes in both directions. This title in particular hides very different work:

- "What did your last FDE do last week, day by day?"
- "How many days of travel were there last quarter, on average?"
- "How many customers at the same time? Who takes over afterwards?"
- "When did something from a customer project last go into the product? What was it?"
- "How do you measure whether I do my work well?"
- "What happens if sales have promised something that isn't possible?"
- "Whom do I call at 8 p.m. if I'm stuck at the customer's?"
- "Why did the last person leave the role?"

Warning signs: only general answers. "Everybody does everything." Pay that largely depends on contracts, although the advert spoke of development. Nobody can name a finished project. Eight customers at the same time.

## The offer

Clarify in writing: fixed salary, variable part and **what it depends on**, travel (days, class, compensation for time), overtime and on-call, where your place of work is, and shares in the company, if there are any. For a customer in another country: who takes care of the visa, taxes, insurance?

Travel time is life time. Convert the pay to **hours away from home**, and compare again.

## Three weeks

| Days | What |
|---|---|
| 1–2 | Read five adverts, note what they really want. Collect stories |
| 3–7 | Every day one practical code task, 60 minutes: data, API, repair |
| 8–12 | Every day one decomposition, aloud, with a clock |
| 13–14 | Two solution designs with a difficult environment |
| 15–16 | Role plays with a friend who is allowed to be nasty |
| 17 | Tell the six stories, record them, shorten them |
| 18 | The company: product, customers, last news. **Try out the product** |
| 19 | A complete run with somebody |
| 20 | Prepare your questions |
| 21 | Rest |

Day 18 is underestimated. Whoever says "I tried out your product yesterday, and got stuck at the import" has already done the job for a moment.

## If it is a no

Ask for one point that you could improve. Not everybody answers. Write down on the same evening which questions came. These rounds have a lot to do with practice, and the third time is much easier than the first.

And look beside it: Solutions Engineer, implementation engineer, support engineer, developer in a small company with customer contact. From all of these, a way leads there. ([FDE, Solutions Engineer or Consultant](/en/career/fde-or-solutions-engineer/))

## Common mistakes

- **Only practising algorithms.**
- **"We did …"** They want to know what **you** did.
- **Arguing in the role play** instead of listening.
- **Bluffing.** In this role, it is an exclusion criterion.
- **Asking no questions about travel and success criteria.**
- **Not having tried the product.**

## Summary

- Expect several rounds, only some of them with code. The course differs per company, so ask.
- Code is practical: data, connections, faults. Something that runs and is explained counts.
- In the design round, ask about access, operation, rights and what is usable after three weeks.
- In the role play, first understand and stay calm, then suggest.
- Six real stories and good questions decide on both sides.

## Check yourself

> [!QUESTION] In the role play, the head of the warehouse says: "Your project is nonsense." What do you do first?
>
> - [ ] List the advantages
> - [x] Ask what they have experienced, and what would have to be different
> - [ ] Refer to the decision of the management
>
> Behind the rejection there is almost always an experience. Whoever hears it learns the most important requirement, and has a conversation instead of a fight.

> [!QUESTION] The code task asks you to match two lists of customers. After 20 minutes, you have a simple version that works for most. What now?
>
> - [x] Show it, name the cases that it does not cover, and say what you would do next
> - [ ] Start again with a better method
> - [ ] Continue silently until it is perfect
>
> Something that runs, together with an honest description of its limits, is exactly how you work at a customer. Perfection in silence helps nobody.

> [!QUESTION] Which question protects you best from a job other than the one advertised?
>
> - [ ] "What is the company culture like?"
> - [ ] "Which technologies do you use?"
> - [x] "What did your last FDE do last week, day by day?"
>
> Concrete days cannot be embellished as easily as general descriptions. You immediately see how much is code, conversations, travel and sales.

> [!QUESTION] You have never worked with customers. Where do your stories come from?
>
> - [ ] You invent plausible ones
> - [x] From jobs, associations and a project with a real user
> - [ ] You leave this part out
>
> A situation with an angry guest or an unused tool shows the same abilities. Invented stories collapse at the second question.

**Next:** that was the last part of this series. Where would you like to go deeper? [All series](/series/) show further ways, for example [Become a Junior AI Engineer](/series/junior-ai-engineer/) or [Become a Mid-Level Backend Developer](/series/mid-level-backend-developer/).

**Read more:** Exponent's [guide to the FDE interview](https://www.tryexponent.com/blog/forward-deployed-engineer-interview-the-definitive-2026-guide-fde), with reports from several companies. A commercial provider, so take the numbers as a guide and not as a fact.
