---
title: "Reduce Toil: Automate the Right Work"
description: "Restart a server, reset a password, copy a certificate: it only takes five minutes, forty times a week. How to find the work that eats the team, and why the best automation is often deletion."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud-devops, sre, automation, teamwork]
draft: true
---

"Can you quickly give me access to the test database?" Five minutes. "The disk is full again." Ten minutes. "Please restart the worker." Three. On Friday, somebody in the operations team asks: "What did we actually do this week?" Nobody knows. Everybody was busy.

This work has a name: *toil*. The word comes from Google's book about site reliability engineering, and it does not simply mean "work that I do not like". It means something quite exact, and that is what makes it possible to do something about it.

## What is toil?

The more of these apply, the more it is toil:

- **By hand:** somebody types or clicks
- **Repeated:** not the first time, and not the last
- **Could be automated:** no human judgement is needed
- **Reactive:** something calls, and you respond
- **Without lasting value:** afterwards, everything is as before
- **Grows with the service:** twice as many customers, twice as much of it

The last point is the dangerous one. If toil grows with the number of customers, at some point the team consists only of toil. Then nobody has time for removing it, and it grows further.

What is **not** toil: planning, code review, talking to other teams, writing a postmortem. This may be tedious, but it changes something. Meetings are annoying, but they are not toil.

## Count first

Feelings deceive here. The one job that made everybody angry last week took an hour. The five-minute one took four.

For **two weeks**, everybody writes one line per interruption. No tool, a common table is enough:

| What | Minutes | Who asked | Judgement needed? |
|---|---|---|---|
| Access to test database | 5 | Developer | No |
| Restart worker | 3 + 20 to get back into it | Alarm | No |
| New certificate | 40 | Calendar | No |
| Why is the search slow? | 90 | Support | **Yes** |

Then group and add up. In the example of a made-up team:

| Kind | Times a month | Minutes each | Hours a month |
|---|---|---|---|
| Access | 48 | 8 | 6.4 |
| Restart worker | 30 | 23 | 11.5 |
| Certificates | 6 | 40 | 4 |
| Move test data | 4 | 120 | 8 |

Do not forget the **interruption**. Three minutes of work in the middle of concentration cost much more than three minutes.

Google's teams have an upper limit: at most 50 % of the time for this kind of operational work. The number is less important than having one. If you are above it, that is a signal to management that something else has to stop, and not a request to work harder.

## Four questions, in this order

Most people jump straight to automating. That is the third best answer.

```mermaid title="Automating only comes third"
flowchart TB
  A["1. Can it<br/><b>go away</b>?"] -->|"no"| B["2. Can its<br/><b>cause</b> be removed?"]
  B -->|"no"| C["3. Can people<br/><b>do it themselves</b>,<br/>or can it run alone?"]
  C -->|"no"| D["4. Can it be<br/><b>made shorter</b>?"]
```

**1. Can it go away?** The weekly report that somebody puts together by hand: who reads it? Leave it out for two weeks, and see whether anybody complains. The best line of automation is the one that you do not have to write.

**2. Can the cause go away?** The worker is restarted 30 times a month because its memory fills up. You can automate the restart. Then you have hidden a mistake very elegantly. Or you look for the leak. An automatic restart is fine as a **bridge**, but it needs a counter and a date.

**3. Self-service, or alone.** Access to the test database: the developer clicks, a rule checks, it is granted for eight hours, and is written down. Nobody was disturbed. This is often better than a script that only **you** may run.

**4. Shorter.** If it has to remain by hand, then as a clear guide with commands that can be copied. From 40 minutes to 10 is also a win.

## Is it worth it?

A simple calculation:

> Hours a month × 12 against hours for building **and** looking after it for a year

The restart costs 11.5 hours a month, so 138 a year. Finding the leak perhaps takes 16. Clear. Certificates cost 48 hours a year. Automatic renewal: 12 hours of work and almost none of care. Also clear.

And moving test data, 96 hours a year? A good solution perhaps costs 80, plus 20 a year for care. That only pays off in the second year. Perhaps something else first.

But there are reasons apart from time: does somebody make **mistakes** at 3 a.m.? Is only one person able to do it? Does it keep others waiting? A task of two hours a month in which the production database can be deleted by a typing mistake is worth automating at once.

## Automate in stages

From "by hand" to "by itself" is a ladder, and every step is useful:

1. **Written down.** Somebody else can do it.
2. **A script** that a person starts and watches.
3. **A button** for everybody who needs it, with checks and a log.
4. **By itself**, and a person is informed.
5. **By itself**, and nobody has to know. The system is built so that the case no longer exists.

Do not skip any. Whoever automates what they have never written down automates their own misunderstanding.

### What good automation can do

- **A dry run:** "I would delete these 14 files." First look, then act.
- **Repeatable** without damage. If it stops halfway, simply start it again.
- **A limit:** never more than 5 % of the machines at once. The great failures of automation are not wrong decisions, but right-looking ones made **on everything at the same time**.
- **It stops when unsure**, and calls a person instead of guessing.
- **It writes down** what it did and why.
- **An off switch** that everybody knows.

> [!WARNING]
> Automation takes away practice. If the failover happens by itself for two years, nobody can do it by hand any more on the one day it fails. Practise it on purpose. ([Chaos Engineering](/en/cloud-devops/chaos-engineering/))

## And AI agents?

They are now good at the grey area: reading a log, finding a suspicion, suggesting a guide, preparing a change. Let them **collect and suggest**, and let a person press the button, until you have seen for a few months that the suggestions are right. For tasks that are always the same, a script is better: cheaper, faster, and the same tomorrow as today.

And the limits from above apply to them doubly: few rights, small steps, a log.

## Making time

"We have no time to automate, since we have so much to do by hand." This is the trap. Ways out:

- **One person a week** takes all the interruptions, and the others are left in peace. The role rotates. Suddenly you see how much it is.
- **A fixed share**, one day a week for example, for removing. It is planned like a feature.
- **Always the largest one** first. One a month. After half a year, the team is a different one.
- **Whoever causes it feels it.** If one service produces 60 % of the alarms, its developers take part in on-call duty. ([Healthy On-Call](/en/cloud-devops/healthy-on-call/))
- **Do not accept new toil.** A new service only gets support if it can start, stop and scale by itself.

Tell others about the result: "Access used to take a day, now it takes two minutes. We won back 6 hours a month." Otherwise, nobody sees it, because work that has disappeared is invisible.

## Common mistakes

- **Automating what could be deleted.**
- **Restarting instead of repairing**, for ever.
- **Beginning with the most interesting task** instead of the largest.
- **A script that only one person understands.** Now it is toil with a risk.
- **No limit** on how much can be changed at once.
- **Counting toil as a reproach.** Then nobody writes it down any more.

## Summary

- Toil is by hand, repeated, without judgement or lasting value, and grows with the service.
- Two weeks of counting beat every feeling. Count the interruption too.
- First delete, then remove the cause, then self-service or automation, and then shorten.
- Automate in stages: with a dry run, a limit, a log and an off switch.
- Reserve time for it, take the largest one first, and show what was won.

## Check yourself

> [!QUESTION] What of this is toil?
>
> - [ ] Writing a postmortem
> - [x] Restarting the same worker by hand every other day
> - [ ] Planning the next quarter
>
> By hand, repeated, without judgement, and afterwards everything is as before. The other two change something permanently.

> [!QUESTION] A service needs a restart 30 times a month, because its memory fills up. What is the best lasting solution?
>
> - [ ] A script that restarts it every night
> - [ ] More memory
> - [x] Find and repair the leak
>
> The script hides the cause. It is fine as a bridge if somebody counts how often it runs, and there is a date for the repair.

> [!QUESTION] What protects best against the great damage that automation can do?
>
> - [x] A limit on how much it changes at once
> - [ ] A faster language
> - [ ] Letting it run at night
>
> A mistake on 5 % of the machines is a disturbance. The same on all of them is a failure of the company.

> [!QUESTION] What do you do before you automate something?
>
> - [ ] Choose a tool
> - [x] Ask whether it could simply go away, and otherwise write it down once
> - [ ] Ask for a budget
>
> A lot is done because it has always been done. And whatever cannot be described clearly cannot be automated correctly either.

**Next:** your automation is supposed to help in an emergency. Does it? [Chaos Engineering: Break Things on Purpose, Safely](/en/cloud-devops/chaos-engineering/).

**Read more:** the chapter [Eliminating Toil](https://sre.google/sre-book/eliminating-toil/) from Google's SRE book.
