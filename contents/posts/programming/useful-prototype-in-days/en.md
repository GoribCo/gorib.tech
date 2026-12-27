---
title: "Build a Useful Prototype in Days"
description: "On Friday, somebody should do real work with it. What you leave out, what you must never leave out, and how a prototype does not become the production system by accident."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [programming, fde, prototype, ai]
draft: true
---

Two teams get the same task. Team A shows a beautiful interface after two weeks. All the buttons are there, and the data are invented. "Great! When can we have it?" – "In four months." Team B shows an ugly page with one input field on day 4. But a real clerk processes ten of **her own** cases with it, and says: "This one's wrong. And this one. But these eight … can I keep it?"

Team B knows more. It knows that it is useful, where it is wrong, and that the data are good enough. Team A knows that people like nice interfaces.

A prototype is not a small product. It is a **question that has been built**.

## Which question?

Before you begin, write down one sentence:

> After this week, we want to know whether **[somebody]** can do **[a task]** with **[real data]** well enough that **[measurable]**.
>
> After this week, we want to know whether Mrs Diallo gets the five important values out of real supplier invoices, so that she only has to correct one in ten.

If the uncertainty is not technical ("Will people want this at all?"), then paper, a spreadsheet or a person who does it by hand behind the scenes is enough. That is the quickest prototype there is.

## What you leave out, and what not

| Leave out | Never leave out |
|---|---|
| Registration, roles, settings | Real (permitted) data, and difficult cases too |
| Beautiful design | An input of their own by the user |
| All cases except the most frequent | Seeing where a result comes from |
| Speed | Recording what happened |
| Automatic deployment | A login in front, and no secrets in the code |
| Tests for everything | Test cases for the central question |

The right column is the point. **Security does not become optional** because it is a prototype. A "quick test" with real customer data on a public address is a data breach. If data may not be used yet, take anonymised or invented ones that are built like the real ones, with their mistakes.

## A plan for five days

```mermaid title="A real person on the second day, not on the last"
flowchart LR
  A["<b>Mon</b><br/>Thin line from<br/>beginning to end,<br/>1 real case"] --> B["<b>Tue</b><br/>10 cases, show it<br/>to one person"] --> C["<b>Wed</b><br/>The two worst<br/>mistakes"] --> D["<b>Thu</b><br/>30 cases,<br/>measure"] --> E["<b>Fri</b><br/>Person works<br/>with it, decide"]
```

**Monday:** one single real case goes through completely, no matter how ugly. A file in, a result on the screen. If this does not work by the evening, you have learned the most important thing of the week (usually: access to the data).

**Tuesday:** ten cases. Show it to one user, 20 minutes. You will hear something that changes your plan. This is why it has to be Tuesday.

**Wednesday:** only the two most frequent mistakes. Not the fifteen others. Write those down.

**Thursday:** 30 cases with known answers. Now there is a number.

**Friday:** the user works with **their** cases, and you are silent. Then you decide together: go on, change, stop.

## Choose tools that you know

This is not the week for a new framework. Rule: at most **one** new thing, namely what you are testing.

A usual, sufficient set: Python with Streamlit or a small web app with Next.js. One file in SQLite or a PostgreSQL. One call to a language model with [fixed output](/en/ai/structured-output/). Nothing else. No queue, no Kubernetes, no agent framework.

For documents, the whole core can fit on one page:

```python title="core.py, the shape of the whole idea"
def process(document: bytes) -> dict:
    result = extract(document)            # the one call to the model, with a fixed schema
    result["problems"] = check(result)    # normal code: items + tax = total? date possible?
    save(document, result)                # everything, for reading later
    return result
```

The line `save` is the most underrated one. On Friday, you want to know what was tried on Tuesday at 15:20.

### With an AI assistant that writes code

Today, a coding assistant builds a presentable page in an hour. This changes something important: **building is no longer the bottleneck, but understanding.** So use the time gained not for more functions, but for more conversations and more real cases.

And three cautions:

- Finished-looking interfaces are misleading, for the customer and for you. "It's almost done!" No.
- Read what touches data, logins and secrets **yourself**.
- Several variants to try out are cheap now. Show two different ideas instead of one polished one.

## Make it honest

People take what they see for finished. So let them see that it isn't:

- A bar at the top: "Trial version. Results can be wrong. Until 14 June."
- Show the **source** next to each result: the place in the document, the row in the table. This lets people check, and builds more trust than any design.
- Say what it cannot do: "Only invoices in English and German."
- No invented functions. A button that does nothing raises questions that you do not want.

And tell the customer the difference beforehand, with a picture: "This is the model of the house, made of cardboard. You can walk through and say where the door should be. You can't live in it."

## Measure on Friday

Three numbers are enough:

1. **How many of 30 are right**, without correction?
2. **How long** does a case take with it, and how long without? (You have the "before" value from [watching](/en/career/map-how-people-work/).)
3. **What kinds of mistakes** are there, and does the person notice them?

And one sentence from the user, word for word. "Can I keep it?" is worth more than 87 %.

If the time saved is eaten up by checking, then it does not help, even at 95 %. This happens more often than you think.

## The decision

Agreed **beforehand** (Monday!): "From 24 of 30, we continue. Under 18, we stop. In between, one more week, but only one."

- **Go on:** what does it need for real operation? See below.
- **Change:** a different part of the problem, another group.
- **Stop:** a success. You have found out for the price of one week that it does not work. Say it exactly like this.

## Prototype → production

The most dangerous sentence of the project comes on Friday: "It works, just leave it running!" In half a year, 60 people depend on a script on your laptop.

What is missing is usually not visible. So have the list ready:

| Missing | Roughly |
|---|---|
| Rights: who may see what? | |
| What happens if the model or the network fails? | |
| Every difficult case that we set aside | |
| Monitoring, logs, somebody who is responsible | |
| Test cases that run with each change | |
| Deleting data, contract, [security review](/en/career/pass-a-security-review/) | |
| Tests, a second person who understands the code | |
| Costs with 100 times as many cases | |

Put a number of days beside each. This table explains better than any speech why "almost finished" still takes eight weeks.

**Throw away or build on?** Both are allowed, but decide it. The *core* (the prompt, the check, the test cases, the understanding) is usually kept. The *shell* is usually thrown away. And if it has to keep running for the moment: with an end date, few users, and somebody who is named as responsible.

## Common mistakes

- **Invented data.** Everything always works with them.
- **Beginning with the login page and the design.**
- **Only showing it at the end.**
- **Clicking yourself** instead of letting the user do it.
- **Real data on an open address.**
- **No agreed limit**, so that it goes on for ever.

## Summary

- A prototype answers a question. Write it down before you begin.
- Leave out everything that does not help with it. Never leave out: real difficult cases, the origin of results, recording, access control.
- Monday, one case goes all the way through. Tuesday, somebody sees it. Friday, somebody works with it.
- Say and show clearly that it is a trial.
- Decide by a limit fixed beforehand, and have the list to real operation ready.

## Check yourself

> [!QUESTION] What should be finished on Monday evening?
>
> - [ ] The database design for everything
> - [x] One real case that goes through from beginning to end, however ugly
> - [ ] The interface with example data
>
> This shows at once whether you get the data and whether the idea works at all. Everything else can be improved, but only if this line exists.

> [!QUESTION] May one leave out the login in a prototype with real customer data?
>
> - [ ] Yes, it is only a trial
> - [ ] Yes, if the address is hard to guess
> - [x] No. Either protected, or with invented data
>
> A leak is a leak, no matter how unfinished the program was. If protection takes too long, work with data that may be public.

> [!QUESTION] 27 of 30 results are right, but the user has to check each one for three minutes, and used to need three minutes for everything. What is your conclusion?
>
> - [x] It does not help yet. Checking must become quicker, by showing the source for example
> - [ ] 90 % is a success, go on
> - [ ] The user is too careful
>
> What counts is the time from beginning to end. The accuracy is only a part of it.

> [!QUESTION] On Friday, the customer says: "Just let it run like this!" What do you do?
>
> - [ ] Agree, they are pleased
> - [x] Show what is missing for real operation, and agree on a limited trial or on building it properly
> - [ ] Switch it off at once
>
> Otherwise the cardboard model becomes a house in which people live. A list with days per item makes the invisible work visible.

**Next:** the prototype needs to do something in other systems. [Tool Use: Let the Model Act](/en/ai/tool-use/).

**Read more:** [Prompts That Work](/en/ai/prompts-that-work/) and [Evaluation Sets](/en/ai/evaluation-set/), the two posts that you will need on Wednesday and Thursday.
