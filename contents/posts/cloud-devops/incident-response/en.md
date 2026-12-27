---
title: "Incident Response: The First Hour"
description: "The shop is down, twelve people are typing in the chat, and nobody decides anything. Clear roles, first stop the damage and then look for the cause, and messages that calm people down."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, incidents, on-call, communication]
draft: true
---

14:07. "Is the shop down for you too?" Within three minutes, twelve people are in the chat. Three are looking at the database. Two restart something, without saying so. One asks every five minutes when it will be finished. The support does not know what to tell the customers. It takes two hours, and afterwards nobody can say what actually helped.

The technology was only half of the problem. In an incident, a group needs **order**, and one can practise that.

## The first five minutes

1. **Declare it.** Say aloud: "This is an incident. I am taking the lead." Better once too often. Closing it after ten minutes costs nothing.
2. **One place.** A channel of its own, or a call. All discussions there.
3. **How bad?** Who is affected, since when, what does not work?
4. **Get help**, according to the severity.
5. **Tell the outside**, that you know about it.

| Severity | Meaning | Reaction |
|---|---|---|
| **1** | Nobody can buy, or data are lost or leaked | Everybody who is needed, at once, day and night |
| **2** | An important part fails, or many are affected | On call, at once |
| **3** | Annoying, there is a way around it | During working hours |

Define this **beforehand**, with examples from your own system. At three in the morning, nobody wants to debate it. If in doubt, take the higher one.

## Three roles

```mermaid title="One leads, some repair, one informs"
flowchart TD
  L["Lead:<br/>decides, keeps the overview"] --> T["Technology:<br/>investigates and repairs"]
  L --> K["Communication:<br/>customers, support, management"]
  T -- "found, suggestion" --> L
```

- **The lead** does not repair. They ask: What do we know? What are we trying? Who is doing it? By when? If you see the lead typing commands, somebody is missing in this role.
- **Technology:** a few people. Each says what they are doing **before** they do it: "I am going back to version 41."
- **Communication:** keeps everybody away from the others who only want to know how it stands.

In a small team, one person has two roles. But the lead should always be named, and handed over clearly: "Rafi, you are taking the lead now." – "I am taking the lead."

## First stop, then understand

The most important rule, and the most difficult for technicians: **first the users must be well again. The cause can wait.**

Ask first: **What was changed last?** Most failures begin with a change: a release, a setting, a flag, a migration.

| Way out | When |
|---|---|
| [Go back](/en/cloud-devops/zero-downtime-deployments/) to the last version | There was a release just before |
| Switch off a [flag](/en/cloud-devops/canary-and-feature-flags/) | A new function |
| Turn off a part ("recommendations are off") | An additional service is dragging everything down |
| More servers, or limit requests | Too much load |
| Switch over to the replica | The database is gone |
| Read-only operation | Data are in danger |

Going back is right even if you are **not** sure that it is the cause. It costs five minutes, and excludes half of the possibilities. (Exception: the release changed the database in such a way that the old version no longer works.)

Before you restart something, secure the traces in one minute: logs, a memory dump, a screenshot. They are gone afterwards.

> [!WARNING]
> If an **attack** is suspected, other rules apply: do not delete or restart anything hastily, call the security team, and discuss it outside of the systems that may be affected. An attacker may be reading along in the chat.

## Searching without chaos

When going back does not help:

1. **Write down what is known:** since 14:05, only payments, only in Europe, 30 % of them.
2. **Collect guesses**, and divide them: "Mina looks at the database, Joel at the payment provider."
3. **Change one thing at a time.** With two, you do not know what helped, or what made it worse.
4. **Say the result**, also if it is negative: "The database is ruled out, the connections are normal."
5. **Every 15 to 20 minutes, a summary by the lead:** what do we know, what are we doing, when is the next one?

The trap is called "fixation": everybody looks at the first idea for 40 minutes. So the lead asks: "What would we expect to see if this were **not** the cause?"

## The record

Write down with the time what happens. The channel already does half of the work, if everybody writes there:

```text
14:05  alarm: 30 % of the payments fail
14:07  incident declared, severity 1, lead: Sara
14:12  release at 13:58 suspected, going back to 41
14:16  version 41 is running, errors unchanged
14:21  Joel: the provider answers only after 9 s
14:26  time limit reduced from 30 s to 3 s, second provider switched on
14:29  errors at 0.4 %, watching
14:50  over
```

(A made-up example.) You need this for the [postmortem](/en/cloud-devops/blameless-postmortems/). Afterwards, memory puts everything into a nicer order.

## Speaking to the outside

Silence is worse than bad news. Customers forgive a failure sooner than the feeling that nobody noticed it.

**First message**, within about 15 minutes, although you do not know much yet:

> We know that payments are currently failing for some customers. We are working on it. Orders already placed are safe. Next update at 14:45, or earlier.

Rules:

- **What do people notice**, and what does it mean for them? Not: "increased latency in the payment gateway".
- **What can they do** in the meantime?
- **When is the next message?** And keep to it, even if there is nothing new.
- **No guesses** about the cause, and no promise of a time that you do not know.
- **No blame**, for a provider either.

And one message when it is over. The status page must run **somewhere else**, and not on the servers that are down.

If personal data are affected, periods set by law begin to run (in the EU, usually 72 hours to the authority). So bring in the responsible people early.

## Longer than an hour

- **Replace people.** After a few hours, the quality of decisions falls. Hand over with a written state.
- Send home whoever is not needed. They are the next shift.
- Food and breaks are the task of the lead.

## When is it over?

Not when the first chart becomes green. Wait 20 to 30 minutes, check with a real purchase, and look at whether queues have been worked off. Then declare the end, thank everybody, and **enter the date for the postmortem**.

What was provisional is noted: "The second provider is still switched on by hand." Otherwise it stays that way for ever.

## Practise

Nobody learns this in an emergency. Once a quarter, for one hour: somebody thinks of a failure ("the database is read-only"), and the others play it through at the table. You will find: a runbook that is out of date, access that two people do not have, a telephone number that is wrong. That is exactly what it is for.

## Common mistakes

- **Nobody leads**, because everybody believes that somebody else does.
- **Searching for the cause while the users are waiting.**
- **Changing something silently.**
- **Waiting with the message** until one knows everything.
- **Heroes** who solve everything alone. One day, they are on holiday.

## Summary

- Declare it early, one place, one lead.
- Roles: lead, technology, communication. The lead does not repair.
- First reduce the damage, usually by going back, and then search for the cause.
- One change at a time, say everything aloud, write it down with the time.
- Tell the outside soon, honestly and regularly.

## Check yourself

> [!QUESTION] Eight minutes after a release, the errors rise. You do not know whether it is because of it. What do you do?
>
> - [ ] Read the code of the release until the cause is clear
> - [x] Go back, and investigate afterwards
> - [ ] Wait to see whether it gets better
>
> Going back is quick and usually safe. If it was not the reason, you have excluded much, and lost only minutes.

> [!QUESTION] What does the person who leads do?
>
> - [ ] They repair the most difficult part
> - [ ] They explain the technology to the management
> - [x] They keep the overview, distribute tasks and decide
>
> Whoever is deep in a log no longer sees the rest. The communication is taken over by somebody else if possible.

> [!QUESTION] It is 14:20, and you do not know the cause yet. What do you write to the customers?
>
> - [x] What does not work, that you are working on it, and when the next message comes
> - [ ] Nothing, until the cause has been found
> - [ ] That it will be over in ten minutes
>
> People want to know whether you have noticed it. A promise that you cannot keep costs more trust than none.

> [!QUESTION] Two people each change a setting at the same time, and the errors disappear. What is the problem?
>
> - [ ] None, it works
> - [x] Nobody knows what helped, or whether one of them does harm
> - [ ] The record becomes too long
>
> One of the two changes may be useless or cause the next failure. One at a time, and announced.

**Next:** it is over, and everybody is tired. What do you learn from it? [Blameless Postmortems](/en/cloud-devops/blameless-postmortems/).

**Read more:** Google's workbook on [responding to incidents](https://sre.google/workbook/incident-response/).
