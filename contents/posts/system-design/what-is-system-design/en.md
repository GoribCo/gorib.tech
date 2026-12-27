---
title: "What System Design Is: Requirements and Trade-offs"
description: "System design means choosing, not collecting technologies. Learn to ask what a system must do and how well, and to say what each choice costs."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [system-design, architecture, requirements, beginners]
draft: true
---

"Build a chat for our school", somebody says. One person draws servers, queues and five databases on the board. Another asks: "How many pupils are there? Do messages have to be kept? What happens if it is down for an hour?"

The second person is doing system design.

**System design** means deciding which parts a system has, what each one does and how they work together, **so that it does what is needed, well enough, at a price that is acceptable**. The boxes on the board are only the result. This post is about the thinking before them.

It helps to know [the parts of an app](/en/system-design/parts-of-an-app/).

## Two kinds of requirements

**What must it do?** These are the *functional* requirements:

- Pupils can write messages in the group of their class.
- They can read what was written while they were away.
- Teachers can delete a message.

**How well must it do it?** These are the *non-functional* requirements, also called quality goals:

| Question | A weak answer | A useful answer |
|---|---|---|
| How fast? | "Very fast" | A message appears within one second for 95 of 100 messages |
| How many people? | "Many" | 800 pupils, about 200 at the same time after school |
| How reliable? | "Always" | It may be down for some minutes at night, not during lessons |
| What may be lost? | "Nothing" | No message that was shown as sent |
| Who may see what? | "It should be secure" | Only members of a class see its messages |
| What may it cost? | "Cheap" | At most 20 euros a month |

The second group usually decides what the design looks like. A chat for 800 pupils and a chat for 800 million people do the same things. But the first runs on one small server, and the second needs thousands.

Useful answers have **numbers**. Without them, two people can agree on "fast" and mean different things.

## Every choice costs something

There is no best design, only one that fits. Each decision gives you something and takes something away. This is called a **trade-off**. Some of them come up everywhere:

| You get | You pay with |
|---|---|
| Faster answers from a cache | Sometimes old data |
| A second server, in case one fails | More money, and more to look after |
| Many small services for many teams | Calls over the network that can fail |
| Data copied to another continent | Copies that are a moment behind |
| Strict checks before saving | Slower writing |

So the word "should" is not enough in a design. The complete sentence is: "We choose **A** because of **reason**, and we accept **disadvantage**."

> We keep all messages in one PostgreSQL database, because 800 pupils write little and we know it well. We accept that the chat is down while the database is updated, about ten minutes a month, at night.

If you cannot name the disadvantage, you have not found it yet.

## A way to work

```mermaid title="From a wish to a design"
flowchart TD
  A["1. What must it do?<br/>And what not?"] --> B["2. How well?<br/>Collect numbers"]
  B --> C["3. Draw the simplest thing<br/>that could work"]
  C --> D["4. Follow one request through it"]
  D --> E["5. Where does it break first?"]
  E --> F["6. Improve this one place,<br/>and say what it costs"]
  F --> E
```

Try it with the school chat:

1. **What?** Messages in groups, reading later, deleting. **Not:** video calls, pictures, private messages. Saying what you leave out is half of the work.
2. **How well?** The table above.
3. **The simplest thing:** one server, one database. The page asks for new messages every few seconds.
4. **Follow one request:** Rafael writes "Homework?". The server checks that he belongs to the class and saves the message. The next time Lucía's page asks, she gets it. All parts are there.
5. **Where does it break first?** Two hundred open pages that ask every two seconds make 100 requests per second. Most of the answers are "nothing new". A small server can do that, but the message can arrive up to two seconds late, and our goal was one.
6. **Improve:** ask more often, or keep a connection open through which the server can send at once. The second is faster and wastes less, but is more complicated to run. For a first version, asking every second is enough.

Notice what did not happen: nobody added a queue or a second database. No number asked for it.

## Write it down

A design that is only in your head cannot be criticised, and it will be forgotten. One page is enough:

- **Goal**, in two sentences.
- **Requirements**, with numbers, and what is left out.
- **A drawing** with the parts and arrows.
- **Decisions**, each with its reason and its disadvantage.
- **Open questions.**

Show it to somebody who did not help to write it. Their first question usually finds the weakest point.

## What good designs have in common

- They are **as simple as the numbers allow**. Each part can break, and somebody has to understand it at three in the morning.
- They expect **failure**. The question is not whether a server stops, but what happens then.
- They can **change**. You will be wrong about something. It is better to be able to replace a part than to guess the future.

## Common mistakes

- **Beginning with a technology.** "We use Kafka" is an answer. What was the question?
- **Copying a famous company.** Its design solves its problems, with its number of engineers. You have neither.
- **Requirements without numbers.**
- **Hiding the disadvantages.** They will come out anyway, later and at a higher price.
- **Planning for a million users with ten.** Know what you would do when they come. Do not build it yet.

## Summary

- System design means making choices that fit the requirements.
- Ask what the system must do, and how well, in numbers.
- Every choice has a price. Name it.
- Begin with the simplest design, find where it breaks first, and improve that place.
- Write it down on one page.

## Check yourself

> [!QUESTION] Which of these is a useful quality goal?
>
> - [ ] "The page has to be very fast"
> - [ ] "We use the newest technology"
> - [x] "95 of 100 searches take less than half a second"
>
> You can measure it, and everybody understands the same thing. "Very fast" can mean anything, and a technology is not a goal.

> [!QUESTION] Somebody suggests a design and says that it has no disadvantages. What does that tell you?
>
> - [x] They have not found the disadvantages yet
> - [ ] It is the best design
> - [ ] It must be very expensive
>
> Every choice gives something and costs something. Ask what would make them decide differently. Often the disadvantage then appears.

> [!QUESTION] A chat for 800 people and one for 800 million do the same things. Why are their designs so different?
>
> - [ ] Large companies like complicated designs
> - [x] The quality goals are different, such as the number of people
> - [ ] They use other programming languages
>
> What a system does is only half of the requirements. How many people, how fast and how reliable decide which parts are needed.

> [!QUESTION] You have drawn the simplest design that could work. What comes next?
>
> - [ ] Add a cache, a queue and a second database, to be safe
> - [ ] Start again with a different technology
> - [x] Find out where it would break first with your numbers
>
> The numbers show you which place needs work. Without them, you add parts that solve problems you do not have.

**Next:** "fast" can mean two very different things: [Latency and Throughput](/en/system-design/latency-and-throughput/).

**Read more:** the chapter on [designing large systems](https://sre.google/workbook/non-abstract-design/) in Google's free *Site Reliability Workbook* goes through a real example. It is more advanced.
