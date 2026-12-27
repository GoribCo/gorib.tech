---
title: "Architecture Reviews That Help"
description: "A committee that says yes or no after three weeks slows everybody down and prevents little. How a review becomes help: early, small, with good questions and without a stamp. With a page of questions to take along."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, teamwork, leadership, decisions]
draft: true
---

Every second Thursday, the architecture board meets. Teams have to present their design, with 30 slides, to seven people who hear about it for the first time. After 40 minutes, somebody asks: "Why don't you use our standard broker?" The team has already been building for five weeks. It gets a "no", or a "yes, but".

Next time, the team presents only what is certain to please. And two others do not come at all.

This has the opposite effect of what was intended. The studies by DORA over many years also point in this direction: approval by an outside body slows down releases, without a sign that fewer changes fail because of it. But the idea behind it is good: four eyes from outside see what the team has overlooked. It just has to be done differently.

## What is a review for?

Not for control. For three things:

1. **Finding expensive mistakes early**, when they still cost one hour to change.
2. **Connecting knowledge:** "Team delivery already has this. Talk to Mei."
3. **Learning**, on both sides.

If it does not serve any of these, leave it out.

## Four rules

**1. Early.** The best moment is when there are still two or three options, and nothing has been built. A draft of one page is enough. If somebody comes with a finished solution, a review can only annoy.

**2. Only what needs it.** Not every change. A simple test:

```mermaid title="Most things do not need a review"
flowchart TD
  A["A new design"] --> B{"Hard to reverse, or does<br/>it affect other teams?"}
  B -- "No" --> C["The team decides<br/>and writes it down briefly"]
  B -- "Yes" --> D{"New personal data, money,<br/>or a way in from outside?"}
  D -- "No" --> E["Review with<br/>2 to 3 people"]
  D -- "Yes" --> F["Review with security<br/>or data protection as well"]
```

**3. The right people, and few.** Somebody who has done something similar before. Somebody who will be affected. Somebody who runs it at night. Three are enough. A fixed committee of seven hardly ever has the right knowledge for this particular question.

**4. The team decides.** Reviewers give advice. The team has to take every objection seriously and **answer** it in writing, but it may decide otherwise. It will have to live with it, after all. The exceptions are few, and are written down beforehand: law, security, and the short list of things that apply to everybody.

This way of working is called the *advice process*. It sounds risky. In practice, people are more careful when they decide themselves than when a committee takes the responsibility away from them.

## How it goes

**Before:** the team sends one to three pages, at least two days earlier: problem, options, preferred one, and **what it is unsure about**. (Form: [design document](/en/career/technical-design-document/).) The reviewers read it and write comments. Most things are already settled there.

**The conversation, 45 minutes:**

| Minutes | What? |
|---|---|
| 0–5 | Everybody has read it. The team says what it wants help with |
| 5–35 | The open questions, the most important first |
| 35–42 | What do we take with us? Who does what? |
| 42–45 | Was this useful for you? |

No presentation. If somebody has not read it, they read it now, in silence, for ten minutes. That is still faster than slides.

**After:** the decision with its reasons goes into an [ADR](/en/system-design/architecture-decision-records/), the same day, including the objections that were not followed.

## Ask instead of judging

The difference between help and an examination is mostly in the sentences:

| Instead of | Better |
|---|---|
| "That does not scale" | "What load do you expect in a year? What happens at three times as much?" |
| "Why don't you use Kafka?" | "What else did you look at, and why did it drop out?" |
| "That is wrong" | "I don't understand how it stays right if both write at the same time. Can you play it through?" |
| "We always do it like this" | "We had a problem with this in 2024. Shall I tell you about it?" |

This is not politeness for its own sake. With a question, you may learn that the team has long since thought about it. And if they have not, they notice it themselves, and that sticks.

Say what is **good** as well, and why. And distinguish clearly: "This is a risk that I would really worry about" and "this is a matter of taste, ignore it if you like". Otherwise the team treats all 14 comments as equally heavy.

## Questions to take along

You do not need to ask all of them. Choose the five that fit this design.

**Problem**
- What happens if we do nothing?
- How will we recognise in six months that it was worth it?

**Design**
- What is the simplest version that would solve the problem? Why is it not enough?
- Which decision in it is the hardest to reverse?
- Which assumption would bring everything down? Has it been tried out?
- What did you deliberately leave out?

**When it breaks**
- What does the user see if this part is missing?
- What happens if the same message comes twice, or the network is cut in the middle?
- Who notices it, and how? What does the person on call do?

**Data**
- Who may write this data? Is there exactly one place?
- What is personal in it, and when is it deleted?
- How would you restore it?

**Security**
- What could somebody do who has a valid login, but bad intentions? ([Threat Modelling](/en/security/threat-modelling/))

**Life**
- How does it get into production, and how out again?
- What does it cost per month, today and with ten times as much?
- Who looks after it in two years?

The last question brings the most honest silences.

## A second form: looking at what exists

Reviews are usually only about new things. But the largest risks are in what has been running for years. So once a year, take half a day for an important system:

1. The team explains it with **one** [diagram](/en/system-design/c4-model/).
2. Everybody names, first silently on notes, the greatest risks: what will hurt us in the next twelve months?
3. Sort by probability and damage.
4. For the first three: **one** next step, one name, one date.

More than three is only a list that nobody works through.

## When the conversation gets stuck

- **Two opinions, no facts:** then agree on an experiment. "Priya measures it by Tuesday."
- **A question of taste:** the team decides. Next topic.
- **A question of the goals** (speed or cost?): this is not a technical question. Take it to whoever is responsible for the product.
- **Somebody wants to win:** back to the question that the team asked at the beginning.

And if as a reviewer you believe that a serious mistake is happening: say it once clearly, in writing, with the reason and with what you suggest. After that, it is the team's decision, except with the few things that are not theirs to decide.

## Does it work?

Once per quarter, ask those who came with a design: "Did it help you?" And look at three things:

- **How long** from the question to the answer? More than a week is too long.
- **How often** was something changed because of it? Never: nobody needs it. Always: they come too late, or you interfere too much.
- **Do teams come by themselves?** That is the best sign of all.

## Common mistakes

- **Reviews after the work is done.**
- **A committee with a stamp**, and without responsibility for the consequences.
- **Everything has to go through it.**
- **Showing off:** the reviewer proves how much they know.
- **14 comments without a ranking.**
- **Not writing down what was decided, and why.**

## Summary

- A review is meant to help, not to approve: early, small, with the right people.
- Only for what is hard to reverse or affects others.
- The team decides, and answers objections in writing. The few exceptions are fixed beforehand.
- Good questions beat judgements. Say which of your points are really important.
- Also look at what has existed for a long time, and take three steps at most from it.

## Check yourself

> [!QUESTION] When does a review bring the most?
>
> - [ ] Shortly before the release
> - [x] When there are still several options, and nothing has been built
> - [ ] After the first failure
>
> At this point, a change costs an hour. After five weeks of work, everybody only defends what exists.

> [!QUESTION] Reviewer and team do not agree about which library is better. Who decides?
>
> - [x] The team that will live with it
> - [ ] The person with the higher title
> - [ ] The committee, in the next meeting in two weeks
>
> The advice must be heard and answered. The responsibility stays with those who will have to deal with the consequences.

> [!QUESTION] Which sentence helps the most?
>
> - [ ] "That does not scale"
> - [ ] "I would have done it differently"
> - [x] "What happens if both write at the same time? Can we play it through?"
>
> It names a concrete situation, and lets the team find the gap itself, or show that there is none.

> [!QUESTION] You have written 14 comments. What do you still do?
>
> - [ ] Look for six more
> - [x] Mark the two or three that you really worry about, and call the rest optional
> - [ ] Send them to the team's boss
>
> Without a ranking, the important ones get lost among matters of taste.

**Next:** in all this, you depend on people who do not have to listen to you. [Lead Without Authority](/en/career/lead-without-authority/).

**Read more:** [Scaling the Practice of Architecture, Conversationally](https://martinfowler.com/articles/scaling-architecture-conversationally.html), a detailed description of the advice process.
