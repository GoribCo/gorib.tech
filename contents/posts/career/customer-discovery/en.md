---
title: "Customer Discovery: Ask Before You Build"
description: "'Would you use this?' – 'Yes, great idea!' Then nobody uses it. How to ask so that people cannot be polite, which seven questions work almost always, and when you should be silent."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, customers, interviews]
draft: true
---

You describe your idea: "An assistant that automatically writes your weekly report. Would you use that?" The head of department: "Yes, that would be super!" You build for four weeks. Then it turns out: she never writes the report herself. A colleague does it in ten minutes, and nobody reads it.

She did not lie. You asked her to say something nice about your idea, and she was friendly.

*Discovery* means finding out what the real problem is **before** you build. It mostly consists of questions, and most people's questions are bad. Fortunately, this can be learned in an afternoon.

## The basic rule

**Ask about the past, and not about the future.** About the future, everybody is an optimist. The past really happened.

| Bad | Why | Better |
|---|---|---|
| "Would you use this?" | Politeness | "How do you do it today?" |
| "Is this a problem for you?" | Everybody says yes | "When did it last happen? What did you do?" |
| "What functions do you want?" | They design, instead of you | "What did you want to achieve with it?" |
| "How much time does it cost you?" | Guessed | "Can we go through last Tuesday together?" |
| "Would you pay for it?" | Costs nothing to say | "What have you already tried? What did it cost?" |

The last one is especially revealing. If a problem really hurts, people have already done **something**: a spreadsheet, a tool, an intern. If nobody has ever tried anything, it is probably not that important.

And do not talk about your idea. As soon as you have told it, they judge **it**, and no longer describe their day. The book *The Mom Test* has put it nicely: ask so that even your mother could not lie to you out of love.

## Whom do you ask?

Not only the person who invited you. At a customer, there are at least four kinds, and they know different things:

```mermaid title="The person who pays is rarely the one who uses it"
flowchart TB
  A["<b>Pays</b><br/>wants a result,<br/>knows the budget"]
  B["<b>Uses it</b><br/>knows how it<br/>really works"]
  C["<b>Must allow it</b><br/>IT, security, law,<br/>works council"]
  D["<b>Is affected</b><br/>gets the result, or<br/>loses a task"]
  A --- B
  C --- D
```

The most frequent mistake is speaking only with the first. They describe how it **should** be. The second person shows you the note stuck to the screen, with which it really works.

The third is asked too late. "We are not allowed to send patient data to a cloud" is a sentence that you want to hear in week 1, and not in week 8.

And the fourth is seldom asked at all. If somebody fears for their job, no interface in the world will help.

Four to six conversations usually are enough for one process. When you no longer hear anything new, you are done.

## The conversation

30 to 45 minutes. Two of you if possible: one asks, one writes.

**Opening:** "I'd like to understand how this works for you. I don't have a solution yet, and I'm not selling anything today. There are no wrong answers, and I'm particularly interested in what is annoying."

**Then these seven**, in about this order:

1. "What are you responsible for? What does a good day look like?"
2. "Tell me about the **last time** that you did X. From the beginning."
3. "What happened then?" (Repeat this as often as necessary.)
4. "What was the most tedious part of it?"
5. "What do you do when it goes wrong? When was the last time?"
6. "What have you already tried?"
7. "What should I have asked that I didn't ask?"

The seventh is not a polite ending. It often brings the best answer of the whole conversation.

**And be silent.** After an answer, count to three in your head. Most people then add something, and what they add is the truth: "… well, to be honest, we don't use that field at all."

### Dig deeper

People tell you solutions: "We need an export to Excel." Ask for what is behind it:

> "What do you do with the export?" – "I send it to accounting." – "And what do they do with it?" – "They type it into their system."

You do not need an export. You need a connection. Or accounting needs access. "What do you do with it then?" two or three times usually leads to the real problem. It must sound curious, and not like an interrogation.

## Hear the numbers

Always try to come away with three numbers: **how often, how long, how many people**. Not guessed, but from a real example:

> "How many of these did you have yesterday?" – "Oh, about 30." – "And this one took us just now … 6 minutes?" – "This was an easy one."

30 × 6 minutes × 4 people = 12 hours **per day**. Now you know whether it is worth it, and you have the "before" value for later. Without this value, you will not be able to prove in three months that anything has improved.

## Write it down immediately

Within an hour, as long as you can still hear the voice:

```markdown title="conversation-03.md"
# Selim, dispatcher, 8 years here            14 May, 35 min, on site
**Quotes**
- "The system says 14:00, but I know that Karim is never there before 15:00."
- "I print it, because the screen forgets my notes."
**What he does** (last Tuesday): prints the list → notes in pencil → phones 6 drivers
**Numbers:** 30 changes a day, about 6 min each
**What he already tried:** own spreadsheet, "but then there were two truths"
**Surprise:** the drivers' real times are only in his head
**Open:** who else knows the times? What happens when he is on holiday?
```

Quotes **word for word**, not your interpretation. "The screen forgets my notes" is much more useful than "User wants a comment function". And separate what you **saw** from what you **suspect**.

A recording only with consent, and only if it is really necessary. Many speak more openly without one.

## From conversations to a problem

After five conversations, put the notes side by side. What occurs in at least three? Write **one** sentence:

> **Who** has **which problem**, **when**, and **what does it cost** them?
>
> Four dispatchers each correct about 30 delivery times a day by phone, because the real times of the drivers are in no system. This costs about 12 hours a day, and when one is on holiday, deliveries are late.

There is no solution in this sentence. That is intended. Read it out to the people. If they say "Yes, **exactly**!", you have it. If they say "Mm, yes", you haven't yet.

And be ready for the result that the original request was the wrong one. "They ordered a chatbot, but the problem is the times of the drivers." This is the most valuable sentence that you can bring back. How you say it so that nobody loses face: "I found something that costs you more than what we talked about. May I show you?"

## Practise

With a friend, 20 minutes. Topic: the last time they bought something expensive. Rules: only questions about the past, no opinion of your own, no suggestion. Record it, with their permission, and count afterwards:

- How many minutes did **you** speak? Target: under 20 %.
- How many questions could be answered with yes or no?
- How often did you interrupt?

The first time is shocking for almost everybody. After three times, it is much better.

## Common mistakes

- **Pitching your idea** and asking for applause.
- **Speaking only with the boss.**
- **Asking about functions** instead of the last time.
- **Filling the silence.**
- **Taking "That would be nice" for a need.**
- **Writing notes the next day.**

## Summary

- Ask about the last real case, not about opinions and the future.
- Speak with those who pay, use, must allow and are affected.
- Listen for 80 % of the time, stay silent after answers, and ask for the purpose behind a wish.
- Take numbers with you: how often, how long, how many. They are your "before".
- The result is a sentence about the problem to which people say "Yes, exactly".

## Check yourself

> [!QUESTION] Which question brings you the most reliable answer?
>
> - [ ] "Would a tool for this help you?"
> - [ ] "How important is this to you, from 1 to 10?"
> - [x] "Tell me about the last time that this happened"
>
> What really happened, people can describe in detail. For the future and for numbers on a scale, they guess, and mostly politely.

> [!QUESTION] Somebody asks for an export to Excel. What do you do first?
>
> - [x] Ask what they do with the file afterwards
> - [ ] Estimate the effort
> - [ ] Offer PDF as well
>
> The wish is a solution that somebody has already thought up. Behind it is often something different, such as a missing connection between two systems.

> [!QUESTION] You ask whether they have tried to solve it already. The answer: "No, never." What does this suggest?
>
> - [ ] A great opportunity, nobody has thought of it
> - [x] The problem is perhaps not as painful as they say
> - [ ] The people are not innovative
>
> Whoever really suffers from something improvises at least a spreadsheet. It is no proof, but a reason to ask further.

> [!QUESTION] The head of department describes the process exactly. Is that enough?
>
> - [ ] Yes, she is responsible for it
> - [ ] Yes, if she has a diagram
> - [x] No, talk to the people who do it every day, too
>
> She knows how it is supposed to be. The deviations, notes and tricks are known only by those who do it, and they are what decides about your project.

**Next:** people tell you a lot, but not what they no longer notice themselves. So look. [Map How People Work Today](/en/career/map-how-people-work/).

**Read more:** Rob Fitzpatrick's [The Mom Test](https://www.momtestbook.com/), a short book on exactly this, and the British government's [guide to user research](https://www.gov.uk/service-manual/user-research).
