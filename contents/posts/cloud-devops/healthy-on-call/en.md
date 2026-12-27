---
title: "Healthy On-Call for a Whole Organisation"
description: "Four people carry the nights for twelve teams. Two have already resigned. How large a rota has to be, how many alarms are too many, and how whoever builds something also feels what they have built."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud-devops, sre, on-call, leadership]
draft: true
---

At 3:12, the phone rings: "Disk 81 % full." It is not urgent. But now you are awake. At 4:40, again. In the morning, you sit in a meeting, somebody asks why you are so quiet, and your partner at home asks how long this will go on.

On-call duty is the part of our work that reaches into people's bedrooms. With one team, you can improve the [alarms](/en/cloud-devops/good-alerts/). For a whole organisation, it is a question of **design**, like an architecture: who carries what, how much is allowed, and what happens if it becomes more?

## The numbers

A few figures by which you can see whether it is healthy. Several come from Google's SRE book:

| Question | Healthy | Alarm |
|---|---|---|
| How many people in a rota? | At least 6, better 8, for one place | Under 5 |
| How often is somebody on duty? | At most one week in six | Every third week |
| Calls that wake somebody | Under 2 a week | More than 2 per **shift** of 12 hours |
| Share of alarms on which something was really done | Over 80 % | Under half |
| Followed up during the day | Every one | "We know that one already" |

Measure them for **each team**, once a month, and show them to everybody. Without this, only those who suffer know about it.

The number that shows the most: **who was woken up how often?** Not the average. In almost every rota, there is one person who takes over more than the others.

## Who carries what?

```mermaid title="Three models, from the usual to the healthy one"
flowchart TB
  A["<b>Central</b><br/>One team for everything"] --> A1["Knows the systems badly.<br/>Whoever builds feels nothing"]
  B["<b>You build it, you run it</b><br/>Every team its own"] --> B1["Good feedback.<br/>Small teams collapse"]
  C["<b>Mixed</b><br/>Teams for their own things,<br/>platform for the foundation"] --> C1["Usually the best<br/>from 5 teams on"]
```

The strongest reason for "whoever builds it, runs it" is not justice, but **feedback**. If the person who chose the threshold is woken by it, it is changed on the next day. If somebody else is woken, there is a ticket.

But a team of four cannot carry a rota around the clock. Then:

- **Put two teams together** that do similar things, and that practise with each other.
- **Only during working hours**, for services that can wait until the morning. Ask honestly: which of your services has to be repaired at 3 a.m.? In many companies, it is a third.
- **A central first level** that only does what is in the guide, and calls the team for the rest. This only works with good guides, and is a bridge.
- **Follow the sun:** two or three places in different time zones, so that nobody works at night. The best solution, if you have the size for it.

Whoever takes over a service may set **conditions**: a dashboard, a guide, less than two alarms a week, a contact person. If the conditions are no longer met, the service goes back to the team that builds it.

## A good shift

**Before:** a handover, 15 minutes, spoken. What was going on, what is unusual, which releases are coming up?

**During:** whoever is on duty is **not planned in** for projects. In quiet weeks, they improve alarms and guides. Two roles help: a first person, and a second who steps in if the first does not answer, or if it becomes too much.

**After a night with a call:** come later or stay at home. Without asking. It is a rule, not a favour, so that nobody has to be the hero.

**Money or time:** on-call duty is work and is paid, waiting included. In many countries, the law regulates how much rest there has to be. Ask HR before you make a plan. Volunteer work out of love for the product ends in resignations.

**Swapping** must be easy, and without a reason. Children, exams, a concert.

And: nobody is **alone**. Everybody may call somebody else at any time, and it is never a sign of weakness. Say it often, and do it yourself as an experienced person.

## New people

Nobody is on call in their first week. A path over about two months:

1. **Read along:** see all alarms, without responsibility.
2. **Accompany:** two shifts alongside somebody. Discuss every alarm.
3. **The other way round:** they take the lead, the experienced person is beside them.
4. **Practise:** old incidents as a game. "It is 14:05, this alarm comes. What do you do?" One hour a month, for everybody.
5. Alone, with somebody they may call.

The fear before the first shift is normal. It usually comes from "What if I don't know?" The answer has to be clear: "Then you call. In 5 minutes, not in 50."

## Every alarm gets an answer

The most important habit. After each shift, for **each** call, one of four:

1. **Repair the cause**, with a ticket that has priority.
2. **Change the alarm:** other threshold, longer waiting time, only during the day.
3. **Delete it.** Nobody has done anything because of it? Then it goes.
4. **Automate** the reaction, and count how often it happens.

"Ignore it, that is always like this" is not on the list. That is how people learn to look away, and then the real one comes.

For the organisation, one rule helps: **if a rota has more than two calls per shift for two weeks in a row, new features stop**, and the team only repairs until it is quiet. Written down beforehand, agreed with management. This makes people take on-call duty into account when planning. The [error budget](/en/cloud-devops/slos-and-error-budgets/) works in the same way, for customers.

## What only works for everybody together

As soon as you have more than a handful of teams:

- **One** tool for alarms and shift plans, and one register: which service belongs to whom?
- **The same severity levels**, so that "Level 1" means the same everywhere.
- **The same procedure** for large incidents that affect several teams. ([Incident Response](/en/cloud-devops/incident-response/))
- **Common guides:** each alarm has a link. What does it mean, what do I check, what may I do, whom do I call?
- **Monthly figures** for each team, and somebody who does something when they are bad.
- **Learning from each other:** once a month, a team tells of an incident. The next team has the same mistake lying around.

With AI assistants, there is now help: they collect logs, recent changes and similar cases before a person is awake, and suggest something. That often saves the first ten minutes. But calling a person less often is only healthy if the **cause** is gone, and not if a machine restarts something 40 times a night without anybody noticing.

## Convincing management

People who are worn out cost more than an additional position. Say it in numbers:

> "Team Payment was woken 19 times in November. Two of six people want to leave the rota. If one resigns, it takes about half a year until somebody new is at the same level. For three weeks of repair work, we expect to get from 19 to about 5."

And add: tired people make mistakes, and those cause the next incident. This is not a matter of comfort but of reliability.

## Common mistakes

- **Always the same people**, because they are the best at it.
- **Alarms about causes** (CPU, disk) instead of about what customers notice.
- **On-call duty on top of a full week.**
- **Heroes who are praised for night work.** This rewards the fire, and not the prevention.
- **Counting only the number of incidents**, and not who was woken.
- **New people alone in their first month.**

## Summary

- Six to eight people, at most one week in six, less than two wake-ups a week: measure it for each team.
- Whoever builds should feel it, but small teams need partners, or only working hours.
- Whoever is on duty is not planned in for projects, rests after a night, and is paid.
- Every alarm leads to a repair, a change, deletion or automation.
- If it is too much, features stop. Agree on this before it happens.

## Check yourself

> [!QUESTION] A team of three is to take over on-call duty around the clock. What do you say?
>
> - [ ] Good, whoever builds it runs it
> - [x] That is too few. Combine with another team, or only during working hours
> - [ ] Each person takes ten days in a row
>
> Three people would be on duty every third week, and at the first holiday, every second. That does not last long.

> [!QUESTION] An alarm wakes somebody up every second night, and each time nothing has to be done. What happens next?
>
> - [ ] The person learns to ignore it
> - [ ] It goes to the second person
> - [x] It is changed or deleted on the next day
>
> An alarm without an action only teaches people to look away. That is more dangerous than no alarm at all.

> [!QUESTION] Why should those who build a service be involved in on-call duty?
>
> - [x] They feel the effects, and can change the cause themselves
> - [ ] As a punishment for mistakes
> - [ ] Because they are cheaper
>
> The shortest feedback is the best. A threshold that wakes you yourself is quickly corrected.

> [!QUESTION] Somebody was called at 3:12 and worked until 4:30. What applies the next morning?
>
> - [ ] Normal start, it was only a good hour
> - [x] Rest comes first. They begin later or stay at home, by rule
> - [ ] They may ask the boss
>
> If they have to ask, many do not. A rule protects also those who think they could manage.

**Next:** you have run systems, built platforms and protected people. How do you show this in a conversation? [The Senior SRE and Platform Interview](/en/career/senior-sre-interview/).

**Read more:** the chapter [On-Call](https://sre.google/workbook/on-call/) in Google's SRE workbook, with numbers and examples.
