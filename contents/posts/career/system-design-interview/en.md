---
title: "The System Design Interview: What to Expect"
description: "45 minutes, an open question and no right answer. What is judged, how to use the time, sentences that help, and how to practise alone."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, interview, system-design, communication]
draft: true
---

"Design a news feed." Then silence. A whiteboard, 45 minutes, and somebody who is looking at you in a friendly way.

With a programming task, you know at the end whether it works. Here, there is no right solution. That makes many people nervous. But it is also a relief: you cannot "fail to find it". You are being watched while **thinking**, and that can be practised.

You need the parts of [System Design in Practice](/series/system-design-in-practice/), above all the [method](/en/system-design/system-design-method/).

## What is judged

It is written down in many companies, in words similar to these:

| They look at | A good sign | A bad sign |
|---|---|---|
| **Clarifying** | Asks what matters most | Draws after 30 seconds |
| **Design** | Works from beginning to end | Boxes without a connection |
| **Depth** | Can go into detail in two places | Everything stays on the surface |
| **Weighing up** | "I take A, because …, the price is …" | "One uses Kafka for this" |
| **Conversation** | Takes up hints | Ignores questions |

Notice what is **not** there: "names many technologies".

## What is expected depends on the level

- **Junior:** a simple design that works. Often, there is no such interview yet.
- **Mid level:** a complete design, with sensible numbers and the most important weak points. Hints are allowed.
- **Senior:** you lead the conversation yourself, find the difficult place without help, and go deep there.
- **Above:** in addition the way there, the costs, several teams, and what one had better not build.

If you apply as a senior and the other person has to ask every question, it is not enough, even if every answer is right.

## The 45 minutes

```mermaid title="Keep an eye on the clock"
flowchart LR
  A["0–8<br/>What and<br/>how well?"] --> B["8–12<br/>Numbers"]
  B --> C["12–20<br/>Interface,<br/>data"]
  C --> D["20–28<br/>Simple version,<br/>complete"]
  D --> E["28–42<br/>Go deep:<br/>1 or 2 places"]
  E --> F["42–45<br/>Sum up"]
```

The most frequent reason for a bad result is **time**. 20 minutes of questions, and then there is no design. Or 25 minutes about the first box. Say aloud where you are: "I have 25 minutes left. I would now like to finish the simple version and then go into the distribution. Is that all right?"

### The beginning

Write visibly for both:

```text
Must:     post, see the feed of people I follow, scroll
Not:      comments, advertising, search
Order:    quick > available > fresh
People:   10 million a day (assumption)
```

Three to five questions are enough. Choose those whose answer changes the design. If the other person says "You decide", then decide: "Then I take 10 million a day. If it were 10,000, I would do it differently, and I will say how."

### Numbers

Two minutes, rounded, aloud. And always a **conclusion**: "So 6,000 reads and 60 writes per second. Reading is what I have to take care of."

### The simple version

Draw few boxes, and give each arrow a meaning. Then tell **one request** all the way through. That is the best check of your own design.

### Going deep

This is where it is decided. Perhaps you choose the place: "The most interesting is what happens with people who have 20 million followers. May I go into that?" Or the other person asks. For two topics, you should be able to talk down to the column and the command. [The heart of the chat](/en/system-design/design-a-chat-app/) or the [account book](/en/system-design/design-a-payment-system/) are examples of this depth.

### Summing up

"We have X. It meets A and B. The weakest place is C. With another week, I would look at D first." Three sentences. Many forget them, although they are the last impression.

## Sentences that help

| Situation | Sentence |
|---|---|
| You must choose | "There are two ways. I take the first, because here … counts more than …" |
| You notice a mistake | "Wait, that does not work if … I will change it." |
| You do not know something | "I have not worked with that. I would expect … and check it by …" |
| You need a moment | "Let me think for half a minute." |
| You get a hint | "Good point. That means that …" |
| Something is too much | "I would not build this now, but from … on." |

Correcting your own mistake is a **good** sign. It shows that you check yourself.

## Questions that almost always come

**"What if this one here fails?"** (and points at a box.) Go through your drawing beforehand and have an answer for each.

**"And with ten times as many people?"** Say what becomes full first, and only then what you change.

**"Why not …?"** (another database, another way.) That is not always criticism. Name one advantage of the other, and why yours fits better here. Or say: "You are right, that would be simpler."

**"How do you notice that something is wrong?"** One or two [measurements](/en/backend/observability/) that a person would feel: how long does the feed take, how many payments are "unknown"?

**"How do you get there from today's system?"** In [small steps](/en/cloud-devops/zero-downtime-deployments/), with both next to each other for a while.

## The questions behind the questions

There are hundreds of tasks, but few basic patterns:

| Task | It is really about |
|---|---|
| URL shortener, paste service | Many reads, creating keys |
| Feed, timeline | Prepare or collect |
| Chat, live scores | Open connections, order |
| Tickets, hotel, ride | Give away something exactly once |
| Payment, wallet | Correctness, doubles |
| Search, suggestions | Preparing, index |
| File storage, video | Large files, CDN, processing in the background |
| Statistics, clicks | Many small writes, sums |
| Limits, scheduled jobs | Counting and distributing work |

If you know one example of each row well, almost nothing will surprise you. The first question to yourself is therefore: "Which row is this?"

## Practise

**Alone:** set a clock to 45 minutes, take a task, and **speak aloud**. Record it. Listening is unpleasant, and works. Only then look at a solution.

**With two:** one asks, one draws, then change. Whoever asks learns at least as much. If you find nobody, an AI assistant can play the interviewer: "Ask me one question at a time, and at the end tell me the three weakest points." Do not let it give you the solution.

**In everyday life:** look at an app that you use, and ask: "How would I build that? What breaks first?" And read how companies describe their failures.

Eight tasks done properly bring more than 50 read ones. A possible plan:

| Week | What |
|---|---|
| 1 | The method, estimates, [URL shortener](/en/system-design/design-a-url-shortener/) and [feed](/en/system-design/design-a-news-feed/) |
| 2 | [Chat](/en/system-design/design-a-chat-app/), [payment](/en/system-design/design-a-payment-system/), and repeat the first two without looking |
| 3 | Three unknown tasks with a clock, two of them with another person |

## On the day

- Ask beforehand **which tool** is used for drawing, and try it out. Fighting with arrows costs five minutes.
- Have paper and water next to you.
- If you are asked about a task that you know: say so. "I have practised something similar." Then an honest conversation follows, and a deeper one.
- Need more time, larger writing or another form because of a disability? Ask for it. That is a normal request.

And if it goes badly? Write down the same evening what you were asked and where you got stuck. This list is the best preparation for the next one.

## Common mistakes

- **Reciting a solution learned by heart.** The second question exposes it.
- **Not listening**, although three hints were given.
- **Every product name, no reason.**
- **Only the happy path.** Failures and doubles belong to it.
- **Forgetting the end.** Stop on time and sum up.

## Summary

- They judge how you clarify, design, weigh up and talk, and not whether you know "the" solution.
- Divide up the time, and say aloud where you are.
- First a simple, complete version, and then depth in one or two places.
- Behind hundreds of tasks, there are about ten patterns.
- Practise aloud, with a clock and with a second person.

## Check yourself

> [!QUESTION] After 25 minutes, you are still discussing requirements. What do you do?
>
> - [ ] Go on until everything is clear
> - [x] Write down assumptions, say the time, and draw the simple version
> - [ ] Jump directly to sharding
>
> Without a complete design, there is nothing to discuss in depth. Open questions can be noted as assumptions and changed later.

> [!QUESTION] While explaining, you notice that your design has a mistake. What is best?
>
> - [ ] Hope that nobody notices
> - [ ] Begin again from the start
> - [x] Say it, explain it briefly and correct it
>
> This is what happens at work every day. Whoever finds their own mistakes is trusted with more.

> [!QUESTION] You are asked: "Why not MongoDB?" What is a good answer?
>
> - [x] "It would also be possible. Here, I need transactions over several tables, and so I stay with PostgreSQL."
> - [ ] "MongoDB is bad."
> - [ ] "Good, then we take MongoDB."
>
> It shows that you know the other way and have a reason. The second is a judgement without an argument, and the third shows that you had none.

> [!QUESTION] The task is: "Design a system for booking hotel rooms." What is it really about?
>
> - [ ] Many open connections
> - [x] Giving away one room for one night exactly once
> - [ ] Large files
>
> There are other parts too, such as the search. But the heart is the same as with tickets and drivers: a decision that may succeed only once.

**Next:** you have finished [System Design in Practice](/series/system-design-in-practice/). To go deeper into the code behind it, go on with [Become a Mid-Level Backend Developer](/series/mid-level-backend-developer/).

**Read more:** Google's chapter on [designing large systems](https://sre.google/workbook/non-abstract-design/) shows how professionals talk about such a design.
