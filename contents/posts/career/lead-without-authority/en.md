---
title: "Lead Without Authority: Decisions Across Teams"
description: "You know what would be right, but the other teams do not report to you. How to win people over before the meeting, how a decision really gets made, and what to do if you lose."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [career, leadership, teamwork, communication]
draft: true
---

You have prepared for two weeks. The analysis is right, the diagrams are beautiful, and the solution saves everybody work. In the meeting, you present it to four teams. Everybody nods. Three months later, exactly one team has done something: yours.

At this point, many conclude: "I need more authority." But even with the title, it would not have worked. People who are ordered to do something do the minimum. The work of a senior consists to a large part of getting people to do something whom you cannot order to. That can be learned, and it has little to do with charm.

## Why does nobody join in?

Seldom because they are stupid or lazy. Usually one of these:

- **It is not their problem.** You feel the pain, and they do not.
- **They have other goals**, which their boss measures them by.
- **They hear about it for the first time**, together with ten others, and do not want to ask a stupid question.
- **They see a risk** that you do not see, and are too polite to say so.
- **They had a different idea**, and nobody asked them.
- **It is not clear what they are supposed to do on Monday.**

"Everybody nods" does not mean "yes" in any of these cases. It means: "I want this meeting to be over."

## 1. Begin with the problem, not with the solution

If you come with a finished solution, others can only be for or against. If you come with a problem, they can think along.

> "In the last three months, four of our failures began at a border between two teams, because someone changed a field. Do you know this too? How is it with you?"

Now listen. Perhaps they do not have the problem. Then your solution is not the right one for them. Perhaps they have a worse one. Then it becomes a common problem, and that is the only fuel that lasts for months.

And bring **numbers** or **stories**. "It cost us 11 days last quarter" is something different from "It is annoying".

## 2. Before the meeting comes the meeting

The most important rule of this post: **nobody should hear anything new in the large meeting.**

Talk beforehand with each important person individually, 20 to 30 minutes:

- "I am working on something that would affect you. I would like to understand what I am overlooking."
- "What would have to be true for you to join in?"
- "What is the worst thing that could come out of this for you?"
- "Who else should I ask?"

Then change your proposal, visibly: "Jonas pointed out that … So we now do it this way." Whoever finds their own thought in it will defend it.

This is not a trick, and not politics behind closed doors. It is respect: people get time to think, and can say no without losing face. And you find the mistake in your plan in a conversation of two, and not in front of twenty people.

```mermaid title="The decision is made on the way there"
flowchart LR
  A["Understand<br/>the problem"] --> B["Individual<br/>conversations"] --> C["Draft, one page,<br/>open to all"] --> D["Improve"] --> E["Short meeting:<br/>only open points"] --> F["Decision,<br/>in writing"] --> G["Help with<br/>the first step"]
  D --> B
```

## 3. Write it down

One to three pages: problem, proposal, alternatives, what each team would have to do, what is still open. (How: [Technical Design Document](/en/career/technical-design-document/).)

A text has advantages that no presentation has. Everybody can read it in peace, also those who do not like to speak in groups, are in another time zone or do not speak the language perfectly. Objections are written down next to the sentence. And in half a year, everybody still knows what was meant.

## 4. Clarify how the decision is made

The most frequent reason for endless discussion: nobody knows **who** decides, and **by when**. So ask it at the beginning, and write it in the document:

- **Who decides?** One person, by name. Often it is not you.
- **Who must be asked?** Those who have to live with it.
- **Who is informed?**
- **By when?** "On Thursday the 14th, Priya decides."

Agreement among everybody is not necessary, and with more than five people hardly possible. What you need is that everybody has been **heard**, and then joins in, even if they would have decided differently: "I see it differently, but I support it."

Also distinguish between two kinds of decisions. What can easily be **reversed** should be decided quickly, by few people, and tried out. Only what is hard to reverse deserves weeks.

## 5. Make joining in easy

"All teams please move to the new format by June" is an order without power. Compare:

- "I have done the first two services **with you**. It took half a day."
- "Here is a script that does 80 %."
- "This is what the pull request looks like. You only have to check it."
- "On Wednesday from 2 to 4, I am there if something gets stuck."

If the right way is also the **easiest** one, you hardly have to convince anybody. New projects get the good variant from a template, without anybody having to decide anything.

And begin with one team that **wants** to. If they tell others after four weeks "It really helps", that counts more than all your slides.

## Building trust before you need it

Whether people follow you is mostly decided before you open your mouth:

- **You keep your word**, in small things too.
- **You help others**, without an ulterior motive. Whoever has had help from you at 2 o'clock at night listens to you differently.
- **You say "I don't know"**, and "I was wrong".
- **You name others.** "The idea came from Mei." In public, and also when she is not there.
- **You understand their world:** what are they measured by? What is keeping them awake at night at the moment?

You cannot make up for this in the week before the decision.

## When people are against it

**Listen for longer than is comfortable.** Then repeat it in your own words: "You are worried that you will be woken at night because of a service that is not yours. Is that right?" Often half of the resistance disappears when somebody has been properly understood.

**Look for the interest behind the position.** "We do not want Kafka" is a position. "We are three people, and cannot run another system" is an interest. For the second, there may be a solution: somebody else runs it.

**Separate facts from values.** Whether something is fast enough can be measured. Then stop arguing, and measure. Whether we prefer speed or safety is a question for whoever is responsible for the goals. No amount of discussion among engineers will decide this.

**Never win in front of an audience.** If you show somebody up in the large round, you win the point and lose the person.

## If you get stuck: go upwards, together

Two teams cannot agree, and it is blocking. Then *escalating* is not telling tales, but correct, if you do it **together**:

> "We have two options. We agree on the facts, but not on what is more important: the date or the operating costs. Here is one page. We need a decision by Friday."

Both have read the page, and both think it is fair. Whoever goes to the boss secretly has lost the other team for years.

## If you lose

It will happen. Your proposal is rejected, and you are convinced that this is wrong.

1. Say once more, clearly and in writing, what risk you see. Calmly, and without "I told you so".
2. Then **join in**, properly. Not half-heartedly, and no whispering in the corridor.
3. Agree on what you will look at: "If we have more than 5 incidents by June, we talk again."
4. Think about whether the other side was right after all. It happens more often than one would like.

The exception: if it is about safety, the law or people being harmed. Then "I join in" is not enough. Say it clearly, in writing, and to those who are responsible.

## How do you recognise that it works?

Not by the number of meetings. But by this: other teams **ask you** before they decide. Things go on when you are on holiday. Somebody presents your idea as their own, and you are happy about it.

The last point is hard. But that is exactly when it no longer depends on you.

## Common mistakes

- **Presenting a finished solution**, and expecting applause.
- **Taking silence for agreement.**
- **Wanting to convince everybody** before anything happens.
- **Convincing people, and then leaving them alone** with the work.
- **Being right at any price.** Few people like working with somebody who is always right.
- **Doing everything yourself**, because it is quicker. Once, yes. Not twenty times.

## Summary

- People join in with a common problem, and rarely with a foreign solution.
- Speak to the important ones individually first, and change your proposal visibly.
- Settle at the start who decides, and by when.
- Make the first step easy, and begin with those who want to.
- If you cannot agree, go upwards together. If you lose, support it, and agree on a sign for talking again.

## Check yourself

> [!QUESTION] In the meeting, everybody nods at your proposal. What do you know now?
>
> - [ ] That everybody agrees and will join in
> - [x] Very little. Ask each one individually what is against it and what the first step is
> - [ ] That the proposal is perfect
>
> Silence and nodding often mean "I have no time to argue". The real objections come out in a conversation of two.

> [!QUESTION] What do you do **before** the large meeting?
>
> - [x] Talk to the most important people individually, and take in their objections
> - [ ] Send the 60 slides on the evening before
> - [ ] Keep the topic secret, so that nobody can prepare against it
>
> Nobody should hear anything new there. Then you only talk about what is really still open.

> [!QUESTION] The other team says: "We do not want a new broker." What is the best answer?
>
> - [ ] "But it is the standard"
> - [ ] "The management will decide it anyway"
> - [x] "What worries you about it?"
>
> Behind the no is a reason, for example too few people for operation. For this, there may be a solution.

> [!QUESTION] A decision has gone against you. What now?
>
> - [ ] Carry on with your own solution in secret
> - [x] Name the risk in writing, then support it properly, and agree on when to look at it again
> - [ ] Say in every meeting that it was wrong
>
> This is how you stay somebody whom people listen to next time. And if you were right, there is an agreed way back.

**Next:** all of this comes up when you apply for such a role. [The Senior Backend and Architect Interview](/en/career/senior-backend-interview/).

**Read more:** [StaffEng](https://staffeng.com/) collects stories of people who lead in technology without being managers.
