---
title: "Map How People Work Today"
description: "In the handbook, the process has five steps. In reality, it has fourteen, two of them on a yellow note. How to watch without being in the way, draw what you see, and find the place where it is worth it."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, customers, process]
draft: true
---

In the handbook: "1. Order arrives. 2. Check. 3. Approve. 4. Enter. 5. Confirm." Five steps, a clean diagram.

You sit beside Mrs Okafor for an hour. She opens the order, copies the number, opens a second program, searches, does not find it, removes the zeros at the front, finds it. Then she looks at a yellow note on the screen ("Customer 4417: always call first!"), picks up the phone, waits, notes something in a spreadsheet called `list_NEW_final2`, …

Fourteen steps. If you ask her, she says: "I check the order and enter it." She is not hiding anything. She no longer **notices** it. That is exactly why asking is not enough.

## Watch

**Before:** explain why you are there. "I want to see how the **work** goes, and not how well you do it. I won't tell your boss who does what." And keep to it. If your notes ever end up in an evaluation of a person, nobody in this company will show you anything again.

**While watching:**

- Sit **diagonally behind**, not beside. Ask them to work as always.
- Real cases, no example "for you". At least five, among them a difficult one.
- Ask only in pauses: "What did you just look for?" – "Why did you call there?"
- Do **not** say: "You can do that more easily with Ctrl+F." You are there to learn. The tip can wait.
- Write down the time: 10:04, 10:07, 10:15.

**What to look out for** (these are the gold mines):

| You see | Behind it often is |
|---|---|
| A note on the screen, a printed list | Something that the system does not know |
| Copying from one window to another | A missing connection |
| An Excel file of their own | The actual system |
| "I'll just ask Tom" | Knowledge in one head |
| Waiting, doing something else in the meantime | The most time is lost **between** the steps |
| A field filled with "x" or 1.1.1900 | A compulsory field that nobody needs |
| Checking twice | Something went wrong once |

And watch **two** people for the same task. If they do it differently, one of them knows something, or nobody has ever decided on how it should be.

If you cannot be there: a call with a shared screen. Less good, but far better than a description.

## Draw it

By hand, during or right after. You do not need a special notation. What you need are **lanes**: a row for each person or system. Then you see the handovers, and that is where things get stuck.

```mermaid title="An order, as it really goes"
sequenceDiagram
  participant K as Customer
  participant O as Mrs Okafor
  participant S as Old system
  participant T as Tom (stock)
  K->>O: Email with PDF
  O->>S: Search customer number (2 min)
  Note over O: Zeros at the front removed by hand
  O->>T: "Do we have 40 of these?" (phone)
  Note over T: Answers after 5 min … or 3 h
  T-->>O: Yes
  O->>S: Type in 12 fields (6 min)
  O->>K: Confirmation, by hand
```

At each step, write: **who, how long it takes, how long one waits before it, how often it goes wrong.** Even roughly.

Then add up both kinds of time. In this example: about 10 minutes of work, and up to 3 hours of waiting for Tom. Whoever only automates the typing (6 minutes) makes Mrs Okafor's life easier, but the customer still waits just as long.

This is the most frequent surprise in such pictures: **most of the time is not work, but waiting.**

## The exceptions

The normal case is quickly understood. The work is in the exceptions:

- "What about orders without a number?"
- "What if Tom is ill?"
- "What was the strangest one last month?"

Count them. Take the last 50 real cases, and sort them:

| Kind | Of 50 | Time |
|---|---|---|
| Normal | 31 | 10 min |
| Number missing or wrong | 9 | 20 min |
| Special agreement | 6 | 25 min |
| Something else | 4 | up to 2 h |

Thirty-one normal cases take 5 hours in total. The other nineteen take between 6 and 13. A solution that only handles the normal ones takes over 62 % of the cases, and less than half of the time. This is often still a good beginning. But you must know it **before** you promise something.

## Show it to the people

Take the picture back to them: "Did I understand it correctly?" Two things happen:

1. They correct you. ("No, for the large customers, it's completely different.") Good.
2. They see their own process for the first time as a whole. "Do we **really** do that twice?" Some problems solve themselves in this meeting, without any software.

The second one is no loss for you. If a compulsory field is abolished, and this saves two hours a day, you have done your job, and gained trust.

## Where is it worth it?

Mark the places with four questions:

1. **How much** does it cost: time × frequency?
2. **How annoying** is it? People gladly accept help with what they hate.
3. **How easy** is it to improve? Do I get at the data?
4. **What happens if it goes wrong?**

Do not start with the largest place, but with one that is **quite large, quite annoying and quite easy**. The first success buys you the time for the big one.

In the example: a list of the current stock that Mrs Okafor can see herself. No AI, no typing. One query, one table. The waiting disappears.

And note down what you leave alone **deliberately**. "Always call first with customer 4417" looks inefficient. Perhaps this call has kept the customer for ten years.

## What people don't say

- **Fear.** "Will this replace me?" If you hear the question, or the silence instead of it, answer honestly. If you do not know, say that. Never promise what you do not decide.
- **Pride.** The spreadsheet `list_NEW_final2` is somebody's work of years. Do not laugh at it. It is the best specification you will ever get: ask for a copy.
- **Rules that are broken**, because otherwise nothing would work. If you see a password on a note, do not report the person. Speak about the **cause**: why does the login not work?

## The result

One page that everybody understands:

```markdown title="process-orders.md"
# How an order goes today            watched on 3 days, 2 people, 14 cases
[picture]
**Per day:** 40 orders, about 9 hours of work, customer waits 4 h on average
**Where the time goes:** waiting for stock info (most), typing 12 fields, wrong numbers
**What nobody had written down:** zeros at the front; customer 4417; Tom's list
**The four kinds of cases:** table
**Suggestion for the beginning:** show the stock to order entry. Would save about 2 h of waiting per order
**What we don't touch:** calls to large customers
**Unclear:** what happens on the last day of the month?
```

Keep it. In three months, you will watch again, and place both pictures side by side. That is your proof.

## Common mistakes

- **Believing the handbook.**
- **Only the normal case**, only one person, only one day.
- **Giving tips while watching.**
- **Measuring work and overlooking waiting.**
- **Automating a step that nobody needs.**
- **Passing on names.**

## Summary

- People cannot tell you everything they do, as they no longer notice much of it. Watch.
- Pay attention to notes, copying, own spreadsheets and calls. There, the system lacks something.
- Draw lanes, and write working time **and** waiting time next to the steps.
- Count the exceptions. They are usually where the time goes.
- Begin with something quite large, annoying and easy, and keep the picture as the "before".

## Check yourself

> [!QUESTION] Mrs Okafor describes 5 steps, and you see 14. Why?
>
> - [ ] She is hiding something
> - [ ] She works in the wrong way
> - [x] She has done it so often that she no longer notices the small steps
>
> It is the same for all of us: describe how you tie your shoes. That is why watching beats asking for routine work.

> [!QUESTION] 10 minutes of work, up to 3 hours waiting for information. What should you look at first?
>
> - [x] How the information gets there without waiting
> - [ ] How the typing becomes faster
> - [ ] How she can work on two orders at the same time
>
> Even if the work took zero minutes, the customer would still wait 3 hours. The largest share of the time is between the steps.

> [!QUESTION] While watching, you see that somebody does something very awkwardly. What do you do?
>
> - [ ] Show the shortcut at once
> - [x] Note it down and ask later why it is done like this
> - [ ] Tell the boss
>
> As soon as you give advice, you are a teacher, and they show you what is "right" instead of what is real. And perhaps there is a good reason.

> [!QUESTION] 62 % of cases are normal, and take less than half of the total time. What does it mean for your plan?
>
> - [ ] The normal cases are not worth it
> - [ ] You have to solve all the exceptions first
> - [x] You can begin with them, but must not promise that all the time will be saved
>
> A solution for the normal ones is easy and useful. But the bulk of the time is in the exceptions, and the customer should know this beforehand.

**Next:** you have a picture, and ten places where one could begin. How does this become something you can build? [Break a Vague Problem into Parts You Can Build](/en/career/break-down-a-vague-problem/).

**Read more:** the Nielsen Norman Group on [contextual inquiry](https://www.nngroup.com/articles/contextual-inquiry/), the method behind it, and the British [guide to observing people at work](https://www.gov.uk/service-manual/user-research/contextual-research-and-observation).
