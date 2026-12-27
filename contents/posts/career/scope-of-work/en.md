---
title: "Write a Scope of Work: Goals, Limits and Success"
description: "'And of course it also has to work on mobile.' Of course? One and a half pages that everybody has understood the same way, prevent most quarrels in a project. With a complete example."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, planning, contracts]
draft: true
---

Week 6. You show the finished order page. "Nice", says the customer. "And where is the version for mobile phones?" – "That wasn't agreed." – "But it goes without saying!" Both are honestly surprised. Both have a different picture in their heads, and nobody noticed it in six weeks.

A *scope of work* (SOW) is the document that places the two pictures side by side **before** you start. It is not there to win afterwards. It is there so that there is no afterwards.

> [!NOTE]
> This is about the content that you as an engineer contribute. Payment, liability and rights belong in the contract, and to people who know about it. Never promise anything by email that changes the contract.

## What it has to answer

1. **Why?** Which problem, which number?
2. **What** will exist at the end?
3. **What not?**
4. **How do we recognise** that it is good?
5. **What do we need** from the customer, by when?
6. **When** is what ready?
7. **What happens** if something changes?

If it is longer than two pages, nobody reads it. Appendices are fine.

## A complete example

```markdown title="scope-realistic-times.md"
# Realistic delivery times for sales                      version 3, 24 May

**Why.** 18 % of deliveries are late. In 19 of 50 cases checked, the promised
time was unrealistic from the beginning. Goal: under 10 % by autumn.

**What there will be on 30 June**
1. A page on which sales enters an address and sees a realistic time.
2. The times come from the deliveries of the last 90 days, updated every night.
3. Login with your existing accounts.
4. Short instructions, and one training session of 45 minutes for 12 people.

**What does not belong to it**
- Mobile version. The page works on a phone, but is not optimised for it.
- Changes in the order system. The time is typed in by hand.
- Taking traffic and weather into account.

**How we recognise that it is good**
- For 100 past deliveries, the time shown was kept in at least 85.
- An answer in under 2 seconds.
- After 2 weeks, at least 9 of 12 people use it every day.

**What we need from you**
| What | Who | By |
|---|---|---|
| Read access to the delivery table | IT, Mr Sato | 28 May |
| One contact person in sales, 2 h a week | Mrs Diallo | 28 May |
| Decision about the 85 % | Mrs Diallo | 1 June |
If access comes later, the end moves by the same number of days.

**Dates.** 7 June: first version with real data. 18 June: trial with 3 people.
30 June: for all. 31 July: joint look at the numbers.

**If something changes.** New wishes go on a list. Every Friday, we decide together:
in exchange for something, later, or not. Changes to this page are made in writing.

**Afterwards.** From 1 August, your IT operates it. Handover: 25 to 31 July.
```

(An invented customer.) Now go through the points at which it usually goes wrong.

## "What does not belong to it"

The most important section, and the one most often missing. How do you find what belongs there?

- Everything that was mentioned in a conversation and is **not** included.
- Everything about which you think: "They probably know that."
- What comparable projects always argue about: phones, other languages, old data, training, support at night, reports.

Write it in a friendly way and precisely. "The page works on a phone, but is not optimised for it" is better than "no mobile version".

Then **read out exactly this section aloud** in the meeting. If somebody protests, you have just saved yourself week 6.

## Success that can be checked

"The system is user-friendly and fast" cannot be checked. So you will argue. For each criterion ask: could two people come to different results?

| Vague | Can be checked |
|---|---|
| "Fast" | "Under 2 seconds for 95 of 100 requests" |
| "Accurate" | "Kept in at least 85 of 100 past cases" |
| "Accepted by the users" | "9 of 12 use it every day after 2 weeks" |
| "All data" | "All deliveries since 1 January, except returns" |

With AI, this is even more important, as it **will** make mistakes. "The AI answers correctly" cannot be fulfilled. Better: "In 100 cases selected together, at least 90 are judged as right by Mrs Diallo. If unsure, it says so." Collect the 100 cases together, **before** you build. ([Evaluation Sets](/en/ai/evaluation-set/))

And do not promise results that you do not control. That late deliveries fall below 10 % depends on many. It is the **goal**. What you are responsible for is under "How we recognise that it is good".

## What you need from the customer

Projects like these seldom fail because of code. They wait. For access, a decision, one person. So it must be in there, with a name and a date, and with the consequence: "If later, then later."

That is not a threat. It helps your contact person: now they can say internally, "We need it by the 28th, otherwise everything moves."

Request access on the **first day**. It always takes longer than anybody says.

## Estimating dates

- Work out parts of at most three days each. What is larger, you have not understood yet.
- Add the waiting: access, holidays, approval, their release calendar. ("No changes in December.")
- Name a **range** as long as there are unknowns: "between 20 June and 10 July. I can say more precisely when I have seen the data."
- Plan an **early** date on which something real can be seen. Two weeks at most. It is your insurance against six weeks in the wrong direction.

More on this in [Estimate Work Honestly](/en/career/estimate-work-honestly/).

If you know very little: first agree on a small **preliminary step**. "One week, fixed price: we look at the data and tell you whether and how it can be done." This is more honest than a large promise, and customers like it, as they risk little.

## When something new is added

It always happens. That is good, as people are thinking about it. The mistake is saying "Yes, sure, we'll squeeze it in" five times, until the date is gone.

```mermaid title="Three honest answers to 'Could you also …'"
flowchart LR
  A["New wish"] --> B["Write it down,<br/>understand why"] --> C{"Friday:<br/>decide together"}
  C --> D["<b>Exchange</b><br/>this in, something<br/>else out"]
  C --> E["<b>Later</b><br/>list for the<br/>next step"]
  C --> F["<b>More</b><br/>time or money,<br/>in writing"]
```

How to say it: "Good idea. We can have it by the 30th if we leave out the training or the login. Or as the first thing in July. What is better for you?"

You are not saying no. You show the price and let them choose. And small things that really take ten minutes? Do them now and then, and **say** so: "That wasn't in it, but I've done it." If they are silent gifts, the expectation is created that everything is free. ([Say No, Reset Expectations and Keep Trust](/en/career/say-no-and-keep-trust/))

## Agreeing on it

1. Write version 1 yourself, after the first conversations. Not as a questionnaire to the customer.
2. Go through it **together**, 45 minutes, aloud. Do not send it by email and wait for "OK". "OK" often means "not read".
3. Ask: "What would disappoint you if you saw it on the 30th?"
4. Those who have to allow it (IT, security) read it too, **now**.
5. Improve, version number, confirm in writing.

And then **use** it. Bring it along every Friday, for one minute: where do we stand, what has changed? A document that is only taken out in a quarrel is a weapon. One that is on the table every week is a plan.

## Common mistakes

- **No section about what is not included.**
- **"User-friendly", "fast", "modern".**
- **Promising the business result** that depends on others.
- **Forgetting what the customer has to do.**
- **Eight pages**, which nobody has read.
- **Accepting additional things silently.**

## Summary

- A scope of work puts different ideas next to each other before it gets expensive.
- One and a half pages: why, what, what not, how to recognise it, what we need, when, what if.
- What does **not** belong to it is the most important section. Read it out aloud.
- Success criteria are good if two people would come to the same result.
- New wishes are exchanged, postponed or paid for, together and in writing.

## Check yourself

> [!QUESTION] Which section most likely prevents the quarrel in week 6?
>
> - [ ] The description of the technology
> - [ ] The date
> - [x] The list of what does not belong to it
>
> The quarrel comes from what one side took for granted. Only somebody who names it finds out in time that the other side thinks differently.

> [!QUESTION] Which criterion for an AI assistant can be checked?
>
> - [x] "In 100 jointly chosen cases, at least 90 are judged as right by Mrs Diallo"
> - [ ] "The assistant answers correctly"
> - [ ] "The users are satisfied"
>
> It says which cases, how many and who judges. "Correctly" without a number would be broken by the first mistake.

> [!QUESTION] The access promised for 28 May only comes on 10 June. What applies, if it was agreed as in the example?
>
> - [ ] You make up for it at the weekend
> - [x] The end moves by the same number of days
> - [ ] The project is cancelled
>
> It was named beforehand, so nobody is offended now. Say it **on 28 May** already, and not only on 30 June.

> [!QUESTION] "Could you also add an export?" Which answer is best?
>
> - [ ] "Sure, no problem"
> - [ ] "No, it's not in the contract"
> - [x] "Yes, if we move the training to July. Or directly afterwards. What do you prefer?"
>
> The first eats up your date without anybody noticing, the second your relationship. The third shows the price, and leaves the choice to the customer.

**Next:** you have access to a system that others built ten years ago. [Read Unfamiliar Code](/en/programming/read-unfamiliar-code/).

**Read more:** the British government's guide to the [discovery phase](https://www.gov.uk/service-manual/agile-delivery/how-the-discovery-phase-works) shows how a small preliminary step is agreed before something large is promised.
