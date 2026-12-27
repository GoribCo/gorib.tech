---
title: "Blameless Postmortems"
description: "Sara typed the wrong command. If the report ends there, the next person will type it too. How to investigate an incident so that people speak openly and something really changes."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, incidents, teamwork, postmortem]
draft: true
---

"Cause: human error. Measure: be more careful."

This is in thousands of reports, and it has never prevented anything. Next month, somebody else is tired and types the same command. For the system still allows a single wrong command to delete production.

A **postmortem** is the investigation after an incident. **Blameless** does not mean that nobody is responsible. It means: we assume that everybody did what seemed right to them, with what they knew at that moment. And then we ask why it seemed right.

You need [Incident Response](/en/cloud-devops/incident-response/), because the record from there is the material.

## Why without blame?

Not out of kindness, but because of the **information**. Whoever has to fear trouble says: "I don't know exactly what happened." Then you investigate a story with holes. Whoever does not have to fear anything says: "I had two terminals open and thought I was in test. They look exactly the same." And there you have a real cause, which can be repaired.

| With blame | Without blame |
|---|---|
| "Why did you not check that?" | "What did you see at that moment?" |
| "Sara deleted the table." | "The command deleted the table. There was no question before it." |
| "That should have been noticed." | "What would have made it noticeable?" |

A little trick when writing: say the **role** instead of the name ("the person on call").

## When do you write one?

Decide beforehand, so that it does not look like a punishment: with severity 1 and 2, when data were lost, when somebody had to be woken at night, and when it **nearly** went wrong. The near misses are the cheapest lessons.

Within a few days, while everybody still remembers. A meeting of 45 to 60 minutes, for which somebody has prepared the timeline.

## What is in it

```text title="Template"
Title, date, severity, authors
Summary            3 sentences that a stranger understands
Effect             who, how many, for how long, what did it cost?
Timeline           with times, from the record
How did it happen? the contributing causes
What went well?
What did not go well?
Where were we lucky?
Measures           what, who, by when
```

**The effect in numbers:** "From 14:05 to 14:29, about 30 % of the payments failed, around 1,200 attempts. 700 of them succeeded later." And not: "some users had problems".

**"Where were we lucky?"** is the most valuable question. "It happened at 14:00, and not at night." "The backup was from this morning by chance." Luck today is the incident of tomorrow.

## Not the cause, but the causes

You often hear of the "five whys". It is a good beginning, but it leads along **one** line to **one** answer. In reality, several things come together:

```mermaid title="Several conditions had to come together"
flowchart LR
  A["Payment provider<br/>became slow"] --> F["Payments fail"]
  B["Time limit was 30 s"] --> F
  C["Only 20 connections<br/>for everything"] --> F
  D["No alarm for<br/>slow answers"] --> G["Noticed after 9 min"]
  F --> H["24 min of failure"]
  G --> H
```

Remove **one** of these, and the incident would have been smaller or would not have happened. The provider will be slow again. You cannot change that. The other three you can.

Look at three times separately, because the measures are different:

1. How could it **arise**?
2. Why was it not **noticed** earlier?
3. What made the **repair** take so long?

Often, 3 is the most useful. You will not prevent all the failures. But a way back in two minutes instead of twenty helps with all of them.

## Beware of hindsight

Afterwards, everything is clear: "The warning was in the log, after all!" Yes. Together with 4,000 other lines that nobody had to look at. If you write "should have", stop, and ask instead: **What did the person see, and why did their decision make sense?**

The same goes for "he did not follow the instructions". Why not? Were they out of date? Would nobody get anything done if they followed all of them? Then the instructions are the finding.

## Measures that change something

| Weak | Strong |
|---|---|
| "Be more careful" | The command asks for the name of the database |
| "Write documentation" | The wrong way does not exist any more |
| "Train everybody" | Production has a red terminal and needs a second login |
| "Improve the monitoring" | Alarm: payments slower than 3 s for 5 minutes |

From strong to weak: **remove the possibility**, let it be **checked automatically**, make it **noticeable**, write it down, admonish.

Each measure has **one person**, **one date**, and a ticket in the normal list. And there are **few**: three that get done are better than twelve that lie around. After four weeks, somebody looks at whether they are finished. If they are not, the postmortem was only a conversation.

If the measure is larger than the risk, then say that too: "We accept this, because …" is an honest result.

## An example, in short

> **Summary.** On 3 March, from 14:05 to 14:29, about 30 % of the payments failed, because our provider answered slowly and our service waited for too long. Money was not lost.
>
> **Contributing causes.** The time limit was 30 seconds, the standard of the library, and nobody had decided on it. All calls share 20 connections. These were occupied by the waiting ones, so quick payments failed too.
>
> **Good.** Going back was finished in four minutes, and quickly excluded the release.
>
> **Not good.** Customers reported it before the alarm. The switch to the second provider had never been practised.
>
> **Luck.** The only person who knew the second provider was in the office.
>
> **Measures.** Time limit of 3 s and a [circuit breaker](/en/system-design/circuit-breaker/) (Joel, 10 March). Alarm on slow payments (Mina, 6 March). Practise the switch with everybody on call (Sara, 20 March).

(A made-up case. The contents are typical.)

## The conversation

- **At the beginning,** somebody says the rule aloud: "We assume that everybody did their best with what they knew."
- Whoever leads the meeting was **not** the main person in the incident, if possible.
- Go through the timeline together, and only **then** talk about measures. Otherwise everybody defends their favourite solution.
- If a sentence sounds like blame, turn it round: "What would have made it easy for anybody else to do the same?"
- If the management takes part, it listens. One sentence such as "Who was that?" from above destroys months of trust.

## Then: share it

Put all of the postmortems in one place where the whole company can read them. After a year, read them together. You will see patterns: "In 6 of 14 cases, a time limit was missing." That is worth more than any single report.

Some companies publish them for their customers as well. An honest report gains trust.

## And if somebody really acted wrongly?

Intent, or repeated disregard after clear agreements, is a matter for the manager, in private, and **not** for the postmortem. This is very rare. If you mix the two, you pay with the openness of all the others.

## Common mistakes

- **Stopping at the human.** There, the investigation begins.
- **Looking for exactly one cause.**
- **Twelve measures without names.**
- **Only for large failures.** The near miss teaches the same thing for free.
- **Writing it and never reading it again.**

## Summary

- Without blame, people tell what really happened. That is what it is about.
- Ask why the action made sense at that moment.
- Several causes come together. Look at arising, noticing and repairing separately.
- Few measures, with a person and a date, and as strong as possible.
- Collect and share them, and look for patterns.

## Check yourself

> [!QUESTION] The report says: "Cause: the person on call typed the wrong command." What is missing?
>
> - [ ] The name of the person
> - [x] Why the command was possible and seemed right
> - [ ] A warning to the whole team
>
> The next person can type the same command. Only a change to the system prevents that.

> [!QUESTION] Which measure is the strongest?
>
> - [ ] A note in the documentation
> - [ ] A training for all
> - [x] The dangerous command is no longer possible in production
>
> What is not possible does not depend on whether somebody is tired. The others help only if people think of them.

> [!QUESTION] Something nearly went wrong, but nobody noticed anything. Is a postmortem worth it?
>
> - [x] Yes, one learns the same thing without the damage
> - [ ] No, nothing happened
> - [ ] Only if the management asks for it
>
> The conditions were all there, and only chance prevented the damage. Next time, chance may be missing.

> [!QUESTION] During the meeting, somebody says: "He should have seen that." How do you react?
>
> - [ ] Agree, so that it goes on quickly
> - [x] Ask what could be seen at that moment, and what would have made it clear
> - [ ] End the meeting
>
> In hindsight, everything is obvious. The question leads back to what can be improved.

**Next:** not every danger comes from inside. Who actually built what you deliver? [Software Supply Chain Security](/en/security/software-supply-chain/).

**Read more:** Google's book on the [culture of postmortems](https://sre.google/sre-book/postmortem-culture/).
