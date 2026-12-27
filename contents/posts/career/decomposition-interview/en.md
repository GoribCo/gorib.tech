---
title: "The Decomposition Interview: Practise with Open Problems"
description: "'A city wants fewer accidents. You have 45 minutes.' There is no right solution, and yet there are many wrong ways. A structure, a complete example, and six problems to practise with."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, interview, problem-solving]
draft: true
---

"A city wants to have fewer traffic accidents. They have data. What do you do? You have 45 minutes." The candidate: "I would train a model that predicts accidents." The interviewer writes something down and asks: "And what does the city do with the prediction?" Pause. "They could … look at it?"

The *decomposition round* is typical for forward deployed roles. Palantir made it known, and others have adopted it. You get a vague, real problem, a whiteboard, and mostly no code. There is no solution that they are waiting for. They want to see **how you think when nobody tells you what to do**.

How to break down problems at work is in [Break a Vague Problem into Parts](/en/career/break-down-a-vague-problem/). Here is how to do that in 45 minutes, aloud, with somebody watching.

## What they look at

| They look at | Good | Weak |
|---|---|---|
| **Asks** before solving | "Whom does it help? What do they do today?" | Begins to draw at once |
| **Structure** | Everybody can see where you are | Jumps back and forth |
| **Users** | Names who does what differently | "The system analyses" |
| **Choice** | "I'll begin with this, because …" | Everything at once |
| **Data with doubts** | "Where does it come from? What is missing?" | "We have the data" |
| **Reacts** to new information | Changes the plan | Defends the first one |

The last one is tested deliberately. In the middle, somebody will say: "By the way, the police do not want to share the data." This is not nastiness. It is an ordinary Tuesday in this job.

## The structure

```mermaid title="45 minutes, about a quarter only for questions"
flowchart LR
  A["<b>Understand</b><br/>10 min<br/>goal, people,<br/>today"] --> B["<b>Divide</b><br/>8 min<br/>parts, where is<br/>the loss?"] --> C["<b>Choose</b><br/>3 min<br/>one part, why"] --> D["<b>Design</b><br/>14 min<br/>user, data,<br/>first version"] --> E["<b>Doubt</b><br/>7 min<br/>what goes wrong,<br/>measure"] --> F["Sum up<br/>3 min"]
```

Write the five words at the top of the board. Then the other person sees that you have a plan, and so do you.

## An example: fewer accidents

**Understand.** Ask, and accept the answers:

> "What does the city count as an accident?" – *Those with injured people.* "How many?" – *About 800 a year.* "Who is asking us, and what can they change?" – *The traffic department. They can change crossings, signs, traffic lights. No police.* "What is their budget?" – *Enough for about 10 crossings a year.* "How do they decide today?" – *By complaints from citizens.*

Now you know the most important thing: **the decision is "Which 10 crossings?"** Not "predict accidents". Say it aloud: "Then I'd state the problem as follows: help the department to choose the ten places each year at which a change prevents the most injuries. Is that right?"

This sentence is the turning point of the conversation. Half of the candidates never say it.

**Divide.**

> To choose well, they need to know: (a) where it happens, (b) why there, (c) what helps against it, (d) what it costs. And afterwards: (e) did it work?

**Choose.** "I begin with (a) and (b). Without them, the rest hangs in the air. (e) I'd plan from the beginning, since we need the numbers from before."

**Design.** Start with a person:

> "Mrs Alam from the traffic department plans the year in September. She opens a list of the 40 worst places, sorted by injured people in the last 5 years **in relation to the traffic**. She clicks on one, and sees a sketch: 9 of 14 accidents when turning left, in the dark. She makes a note, compares, and chooses."

Then the data: "Accident reports from the police: place, time, injuries, cause. Traffic counts, if there are any. I'd expect: places are inaccurate, slight accidents are missing, and the cause is free text. First version: only the reports, on a map, by hand for 50 cases. A language model could sort the free text into ten kinds. I'd check 100 of them."

**The surprise:** "The police will not share the reports before next year." –

> "Then what do we have today? The complaints, perhaps the ambulance service, data on where vehicles brake hard. Ambulance trips say where and when, but not why. I'd begin with these for (a), and **go and look** at the 20 worst places for (b). It isn't perfect, but for September, better than complaints."

This is exactly what they wanted to see.

**Doubt.** "What can go wrong: a crossing seems dangerous because more people cycle there. That is why in relation to the traffic. Poorer areas perhaps report less, then we miss them. And if we choose the worst places of one year, they will be better next year even without us, by chance. So I'd compare with similar crossings that were not changed."

**Sum up.** "So: the decision about ten places. First version in three weeks, with ambulance data and visits. Success: injuries at the changed places against similar ones, after a year. The first thing I'd do tomorrow: sit down with Mrs Alam and watch how she decides today."

## Sentences that help

- "Before I solve something, I'd like to understand who does what with it."
- "May I assume that …? If not, it changes …"
- "I see three parts. I'd begin with the second, because the most depends on it."
- "I don't know this area. How does it work today?"
- "This is a guess. I'd check it by …"
- "I notice that I'm getting lost in details. Back to the goal."

The last one is not a weakness. Whoever notices it and corrects it scores points.

## If you get stuck

- **No idea of the industry:** good, ask. "What does somebody do there on a Monday morning?"
- **Everything seems important:** ask yourself which part, if solved alone, would already help somebody.
- **Silence:** think aloud. "I'm torn between two things: …"
- **They contradict you:** "Interesting, then the assumption is wrong. This changes …" Never: "Yes, but …"

## Six problems to practise with

45 minutes each, aloud, with a clock, ideally with somebody who throws in a surprise after 20 minutes:

| Problem | Surprise after 20 min |
|---|---|
| A hospital wants shorter waiting times in the emergency department | The computer system cannot be changed |
| A supermarket chain wants to throw away less food | The branch managers do not trust the head office |
| An aid organisation wants to distribute help faster after floods | There is no network for the first three days |
| An airline wants fewer missed connections | Only 10 % of the data on luggage are right |
| A bank wants to answer complaints in one day instead of nine | The staff council demands to be consulted |
| A farmers' cooperative in Bangladesh wants better prices for rice | Half of the members have no smartphone |

After each: record it, and listen to it. Three questions: how long until I asked who uses it? Did I name **one** decision that changes? What did I do with the surprise?

After five, you will notice that they all have the same skeleton. Then you are ready.

## A variant with code or data

Some companies combine it: you get a table and are supposed to find something out, or build a small part in an hour, often with an AI assistant. The structure is the same. First: "What will be decided with it?" Then look at the data (empty, double, impossible), say what you doubt, something small that runs, and an honest limitation at the end.

## Common mistakes

- **A solution in the first minute**, usually "a model that predicts".
- **Questions as a ritual**, without using the answers.
- **Forgetting the user.** "The platform integrates the data."
- **Wide instead of deep:** ten ideas, none thought through.
- **Clinging to the first plan.**
- **No end.** The last minutes belong to the summary.

## Summary

- They test how you think in uncertainty, and not whether you know the solution.
- First understand who decides what. State the problem again in one sentence.
- Divide, choose one part with a reason, design starting from a person, and doubt your data.
- Surprises belong to it. Change the plan aloud and calmly.
- Practise aloud with a clock. The skeleton is always the same.

## Check yourself

> [!QUESTION] "A city wants fewer accidents." What is the best first question?
>
> - [ ] "How many data records are there?"
> - [ ] "Which programming language do you use?"
> - [x] "Who wants this, and what can they change?"
>
> The answer (the traffic department, ten crossings a year) changes the whole problem: from a prediction to a decision on places.

> [!QUESTION] In the middle, they say: "You don't get these data." How do you react?
>
> - [x] "Then: what do we have? With that, we can …, but not …"
> - [ ] "Without the data, it can't be solved"
> - [ ] Continue as planned, and hope that they come after all
>
> It is a deliberate test of how you deal with obstacles. A smaller, honest way is what somebody at a customer needs every week.

> [!QUESTION] Which sentence shows most clearly that you think of the user?
>
> - [ ] "The platform integrates all the sources in real time"
> - [x] "Mrs Alam opens the list in September and chooses ten places from it"
> - [ ] "The interface is user-friendly"
>
> A person, a time, a decision. From this it follows which data are needed, how fresh they must be, and what can be left out.

> [!QUESTION] You know nothing about the industry in the task. What do you do?
>
> - [ ] Hide it as well as possible
> - [ ] Ask for a different task
> - [x] Say so, and ask how it works today
>
> With each new customer, you will know nothing about the industry. Learning quickly by asking is precisely what is being tested.

**Next:** this is one of several rounds. What else can you expect? [The Forward Deployed Engineer Interview: What to Expect](/en/career/fde-interview/).

**Read more:** Exponent's guide to the [decomposition interview](https://www.tryexponent.com/blog/decomposition-interview), with more example tasks. It is a commercial provider, but the article is free.
