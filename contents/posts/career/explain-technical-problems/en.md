---
title: "Explain Technical Problems to Any Audience"
description: "'The race condition in the webhook handler caused duplicate inserts.' The managing director nods and has understood nothing. How to explain the same thing in three ways, without talking down to anybody."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, communication, writing]
draft: true
---

"What happened yesterday?" asks the managing director. "There was a race condition in the webhook handler, and because the endpoint wasn't idempotent, there were duplicate inserts." – "Aha. And … is that bad?"

You said everything, and answered nothing. The person wanted to know: have customers paid twice? Will it happen again? Do I have to call somebody?

Explaining is not simplifying until it is wrong. It means answering the question that this person **really has**, in words that they already know.

## Whom, what for?

Before every explanation, two questions, ten seconds:

1. **What does this person decide or do** afterwards?
2. **What do they already know?**

The same incident, three times:

> **To the managing director** (Do I have to act?):
> "Yesterday between 14:00 and 14:20, 31 customers were charged twice. Everybody has their money back since this morning. The cause has been fixed. You don't need to do anything. If a customer calls: Mrs Lind has the list."
>
> **To the support team** (What do I say?):
> "If somebody asks: yes, it was charged twice, and was refunded this morning. It takes up to 3 days to be visible on the account. Here is the list, and here is a text for an answer."
>
> **To the administrator** (Can it happen to us as well?):
> "The payment provider sent the same message twice within 50 ms. Our program checked whether it already existed, and both checks said no. Now the database prevents it with a unique key. If you process messages from them too: check that."

None of these is "the dumbed-down version". All are complete for their purpose. And every one begins with what matters **to them**.

## The most important thing first

At school, we learned: introduction, middle, result. At work, it is the other way round. The first sentence is the result.

```mermaid title="Whoever stops reading after one sentence still knows the most important thing"
flowchart TB
  A["<b>What does it mean for you?</b><br/>1 sentence"] --> B["<b>What happens now?</b><br/>who, by when"] --> C["<b>Why?</b><br/>2 to 3 sentences"] --> D["<b>Details</b><br/>for those who want them"]
```

A test: delete everything after the first sentence. Would the person act correctly?

## Technical terms

You do not have to avoid all of them. The rule is: **at most one new word per explanation**, and it gets translated at once.

> "The program was not *idempotent*, which means: if it gets the same message twice, it does it twice."

If the word is never needed again, leave it out altogether. And do not translate one foreign word with another ("That's a kind of mutex").

Use **their** words. If they say "job" for an order, you do as well. It is the simplest politeness there is, and saves many misunderstandings.

| You think | Say |
|---|---|
| Latency | "how long one waits" |
| Migration | "the move of the data to the new system" |
| Deployment | "putting the new version into operation" |
| API | "the connection between the two programs" |
| Technical debt | "shortcuts that cost us time at every change today" |
| Hallucination | "the program invented something that sounds right" |

## Comparisons

A good comparison replaces a page. A bad one leads astray. It should come from **their** world, and fit in the point that matters:

> To the head of a warehouse, about a queue: "It's like your ramp. If ten trucks come at once, they wait. None of them is lost, but it takes longer. We're building a second ramp."

Then say where it **stops**: "Unlike trucks, the orders can overtake each other." Otherwise, somebody will continue with the comparison and come to the wrong conclusions.

And only one. Whoever goes from ramp to kitchen to motorway creates confusion.

## Numbers that one can feel

- "0.5 % error rate" → "Of your 400 orders a day, two are wrong."
- "99.9 % availability" → "It may be down for about 43 minutes a month."
- "300 ms slower" → usually irrelevant. Or: "One notices it when typing."
- "1.2 TB" → "It takes about a day to copy it over your line."

Always convert to **their** quantity: per day, per person, per order.

## Check without examining

"Did you understand?" is always answered with yes. Better:

- "What would be the most important question from your colleagues when you tell them about it?"
- "What does this mean for your plan next week?"
- "I'm not sure whether I explained it well. What came across?"

The last one puts the responsibility where it belongs: with you.

And watch out for signs: if somebody no longer asks anything, they have usually switched off, and not understood. Stop, and draw.

**Draw.** A pen and three boxes solve most misunderstandings in a minute. The other person can point at it: "And what happens **here**?" An ugly drawing by hand is better than a finished slide, since one dares to change it.

## Bad news

Four sentences, in this order, as early as possible:

1. **What is it?** "We will not make the 30th."
2. **What does it mean for you?** "The training for your team has to be moved."
3. **What are we doing?** "Two options: smaller on the 30th, or everything on 14 July."
4. **What do I need from you?** "Which is better for you? I need to know by Thursday."

Not first the ten reasons. Whoever begins with reasons sounds as if they are defending themselves, and the other person waits nervously for the actual message. The reasons come if they ask.

And do not hide it in the middle of a long email. A call first, then in writing.

## Writing

Most explanations are read, and mostly on a phone between two meetings.

- Subject line = the message. "Order entry: down from 20:00 to 21:00 on Tuesday", and not "Information on maintenance work".
- One email, one topic, one request. **Who does what by when**, on a line of its own.
- Short sentences. If you have to breathe while reading aloud, divide it.
- Read it once as the recipient: what would I ask? Answer that in it.
- Instructions: numbered, one action per step, with a picture and the expected result.

An assistant can help: "Here is my explanation. The reader runs a warehouse and doesn't know IT. Which words will they not understand, and what will they ask?" Take that as a hint and not as a text to be sent. It does not know what the person already knows, and likes to smooth out the important.

## In another language, or with different experience

Many of your customers speak English as a second or third language, and perhaps so do you. Then:

- Simple verbs, no idioms ("let's park that", "ballpark").
- Send the most important things in writing before the meeting.
- Pauses. And "Please say it in your language, we'll find somebody" is a good offer.
- In some teams, nobody contradicts in the group. Ask in private afterwards.

A person who asks simple questions about your subject is an expert in another. Whoever runs a warehouse for 20 years would explain it to you just as patiently. If you explain in a way that makes them feel stupid, they will not ask next time, and you will not learn of the problem.

## Practise: three sentences

Take something that you built this week. Write three sentences about it, for each of:

1. your grandmother
2. the person who pays for it
3. a new colleague in the team

Then read them to somebody. Where do they frown? Ten minutes a week. After two months, you will be known as "the one who can explain it".

## Common mistakes

- **Beginning with the cause.**
- **"Simply"** and "actually quite easy". For the other person, it is not.
- **Everything that you know**, instead of what they need.
- **"Did you understand?"**
- **Four comparisons in a row.**
- **Bad news in the last paragraph.**

## Summary

- Think first about what the person does with it, and then about what you know.
- The result first, then what happens now, then why. Details at the end.
- At most one new technical term, translated at once. Use their words.
- One comparison from their world, with its limit. Convert numbers to their day.
- Tell bad news early, in four sentences, with options.

## Check yourself

> [!QUESTION] Customers were charged twice. With which sentence do you begin for the managing director?
>
> - [ ] "The webhook handler was not idempotent"
> - [x] "31 customers were charged twice, everybody has their money back, and it can't happen again"
> - [ ] "First I'd like to explain how our payment process works"
>
> It answers the three questions that they have: how bad, solved, will it come again? The cause can follow if they want it.

> [!QUESTION] How do you find out whether your explanation has arrived?
>
> - [ ] "Did you understand everything?"
> - [ ] By repeating it once more
> - [x] "What does this mean for your plan next week?"
>
> To the first, everybody says yes. If somebody has to apply it, you both see at once what is still unclear, and nobody is embarrassed.

> [!QUESTION] "The error rate is 0.5 %." How does this become understandable for the head of order entry?
>
> - [x] "Of your 400 orders a day, about two are wrong"
> - [ ] "This is very little"
> - [ ] "That's 5 per mille"
>
> Now they can judge it: two a day, somebody can check that. "Very little" is your judgement and not theirs.

> [!QUESTION] The date cannot be kept. How do you tell the customer?
>
> - [ ] In the weekly report, under "Other"
> - [x] At once, in a call: what, what it means for you, two options, what I need
> - [ ] With a detailed list of the reasons first
>
> The earlier they know, the more they can still change. Reasons first sound like excuses and hide the message.

**Next:** sometimes, the best explanation is not enough, because the answer is no. [Say No, Reset Expectations and Keep Trust](/en/career/say-no-and-keep-trust/).

**Read more:** the American government's [guide to plain language](https://digital.gov/guides/plain-language), with many before-and-after examples.
