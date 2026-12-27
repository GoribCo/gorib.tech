---
title: "The Senior Backend and Architect Interview"
description: "They no longer check what you know, but how you decide when nothing is clear. Typical questions, an architecture task from beginning to end, and how to tell a story about a decision that went wrong."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [career, interview, architecture, backend]
draft: true
---

"Design a system for bookings." That is all. No number, no goal, no limits. You ask: "How many bookings a day?" The interviewer smiles: "What would you expect?"

At this level, the lack of clarity is not carelessness. It is the test. In the job, nobody will give you a clear task either. This post shows what is tested in interviews for senior, staff and architect roles, and how to prepare. It belongs to the series [Become a Senior Backend Engineer or Architect](/series/senior-backend-engineer/).

## What is different?

| | Mid level | Senior and above |
|---|---|---|
| Task | A function, clearly described | A problem, unclear |
| Reach | Your own service | Several teams, several years |
| Good answer | A solution that works | Two solutions, the price of each, and a choice |
| Mistakes | "I repaired it" | "I changed it so that nobody can make it any more" |
| People | Works well with others | Makes others better, and moves teams |

The same title means very different things in different companies. In one, an architect writes code every day, and in another, never. Ask before the first conversation: "What would be different in a year if I do the job well?"

## Typical conversations

```mermaid title="Often five conversations over one or two days"
flowchart LR
  A["Architecture<br/>task"] --> B["A real project<br/>of yours,<br/>in depth"] --> C["Code or<br/>review"] --> D["Leadership<br/>and conflict"] --> E["With the<br/>product side"]
```

There is usually still programming, but it is more about clarity than about tricks. Sometimes you get somebody else's code, and are to say what you would do with it: see [Code Review](/en/career/code-review/). Practise it. Those who have only drawn diagrams for three years are noticed here.

## Questions, and how a good answer sounds

The pattern is almost always: **it depends on X and Y. If X, then this. In your case, I would take …, because … The price is …**

**"Monolith or microservices?"**
How many teams, and do they get in each other's way? With one or two, I would build one program with strict inner borders, and take out a part when there is a reason that I can name. → [How to choose](/en/system-design/modular-monolith-or-microservices/)

**"How do you find the borders between services?"**
By the language of the people in the business, and by what changes together. I check a border with the last ten real changes. → [Domain-Driven Design](/en/system-design/domain-driven-design/)

**"An order needs stock, payment and delivery, in three services. How does it stay right?"**
No shared transaction. A saga with saved progress, steps that can be repeated safely, and counter-steps. And first I would ask whether these really have to be three services. → [Sagas](/en/system-design/sagas/)

**"Can you guarantee exactly once?"**
Not the delivery. But the effect: at least once, plus a key in the same transaction as the work. → [Delivery Guarantees](/en/system-design/delivery-guarantees/)

**"The traffic triples tomorrow. What breaks first?"**
Usually the database, or the number of connections to it. I would measure what each request needs, and limit what is accepted, so that we do not collapse but refuse a part. → [Load Shedding](/en/system-design/load-shedding/)

**"The average is fine, but customers complain. What do you do?"**
Look at p99 and at single slow traces, by customer. Often it is a queue, a lock, or one customer with a hundred times the data. → [Tail Latency](/en/system-design/tail-latency/)

**"Do we need a second region?"**
What for: failure, distance, law? What does an hour of downtime cost? Often three zones and a practised restore are enough. → [Multi-Region](/en/system-design/multi-region/)

**"How do you replace a system that is 15 years old?"**
In pieces, behind a facade, with a comparison between old and new in secret. No big switch. → [Legacy](/en/system-design/replace-a-legacy-system/)

**"How reliable does it have to be?"**
I would agree with the product side on a number, and on what happens when it is not met. → [SLOs](/en/cloud-devops/slos-and-error-budgets/)

## The architecture task

"Design a booking system for doctors' appointments." 45 minutes. One possible division:

**Minutes 0 to 8: clarify, and make assumptions aloud.** "I assume 5,000 practices, 200,000 bookings a day, one country. Is that roughly right?" Then the three things that must **not** go wrong: no double booking. Health data is protected. When the system is down, the practice still has to know who is coming today.

The third one is what makes you stand out. It comes from thinking about the practice, and not about the database.

**Minutes 8 to 12: calculate.** 200,000 a day is about 2 per second, perhaps 20 at the peak on Monday at 8 o'clock. Searching for free appointments is perhaps 50 times as much. So: "This is not a problem of size. One PostgreSQL is enough. I will put the time into correctness and data protection." Whoever begins with sharding here has not calculated.

**Minutes 12 to 25: the design.** The simplest one that fulfils the conditions. Then **one** point in depth, and say why this one:

```sql
CREATE EXTENSION btree_gist;

ALTER TABLE appointment ADD CONSTRAINT no_double_booking
  EXCLUDE USING gist (doctor_id WITH =, during WITH &&)
  WHERE (status <> 'cancelled');
```

"Two bookings at the same time cannot both get through here, no matter how many servers are running. The database guarantees it, and not our code."

**Minutes 25 to 35: what breaks?** The reminder service is down: appointments still go through, and reminders are caught up on. The database is down: the practice has the list for today on its own device. Somebody gets the wrong rights: every access to patient data is recorded.

**Minutes 35 to 42: how it goes on.** How do we get it into operation? One practice first, then ten. How do the old appointments get in? What do we measure? What does it cost? What would I do differently with ten times the size?

**Minutes 42 to 45: summarise.** "The three decisions were … The one that I am least sure about is …"

The last sentence is no weakness. It shows that you know where to look next.

### What interviewers write down

- Did they ask before they drew?
- Did they name a price for every decision?
- Did they react to a hint, or defend their idea?
- Did it stay understandable for somebody who is not technical?
- Did they say what they would **not** build?

## Your project, in depth

You will be asked about one thing for 45 minutes, down to the floor. Choose one that was large enough for others to be involved, and one you really decided on. Prepare:

- **The situation before**, with a number
- **Two options that you did not take**, and why
- **What you would do differently today**
- **What the business got from it.** "Faster" is not enough. "Support has 30 % fewer calls about it" is
- **Who else took part**, and what they contributed

Draw it from memory beforehand. If you get stuck at "What happened exactly when it failed?", you did not own that part. Then say so.

## Questions about people

They carry at least as much weight as the technology. For each, prepare **one real story**, in four steps: situation, what **you** did, result, what you learned from it.

- "Tell me about a decision that turned out to be wrong."
- "When were you unable to convince a team? What did you do then?" → [Lead Without Authority](/en/career/lead-without-authority/)
- "How did you help somebody get better?"
- "When did you say no to the product side?"
- "What did you deliberately **not** build?"

For the first one, take a **real** mistake with consequences. "I am too perfectionist" is not an answer. A good one: "I decided on microservices when we were seven people. After a year, we joined four of them together again. I had copied what large companies do, without asking about our size. Since then, I write down for each decision under which condition it would be wrong." (That is an example. Tell yours.)

## Ask them questions too

- Which decision of the past two years would you make differently today?
- How is it decided when two teams do not agree?
- How much of my week would be code, conversations, documents?
- What have you tried here already, without success?
- What happens with the budget for old problems?

Listen to whether they name real mistakes. Whoever claims that everything is going well does not want to tell you something, or does not know it.

## How to prepare

1. Write down **five decisions** from the last years, each with alternatives, price and result. That is material for almost every question.
2. Practise three architecture tasks **aloud**, with a clock and a person who interrupts.
3. For each building block that you like to use, know **one** reason against it.
4. Practise estimating: per second, per day, per gigabyte. See [Back-of-the-Envelope](/en/system-design/back-of-the-envelope/).

## Common mistakes

- **Drawing at once.**
- **The largest architecture for a small problem.**
- **Naming tools without a reason:** "Here I would take Kafka."
- **Never naming a disadvantage.**
- **"We" for everything.** Nobody knows afterwards what you did.
- **Speaking badly about the old team.**

## Summary

- The unclear task is the test. Ask, assume aloud, calculate.
- Every answer has a condition, a choice and a price.
- The simplest design that fulfils the conditions wins, and one part goes into depth.
- Prepare real stories, also of mistakes and conflicts.
- Say what you would not build, and what you are not sure about.

## Check yourself

> [!QUESTION] "Design a booking system." What do you do first?
>
> - [ ] Draw the services
> - [ ] Choose the database
> - [x] Ask about the most important things, and say your assumptions aloud
>
> Without a goal and size, you cannot justify any decision. This is exactly what is being observed.

> [!QUESTION] You calculate 20 bookings per second at the peak. What follows for the design?
>
> - [ ] Sharding across eight databases
> - [x] One database is enough. The difficulty lies elsewhere, such as in correctness and data protection
> - [ ] The numbers are not important
>
> The calculation shows what you do **not** need. Saying that is one of the strongest signals in this conversation.

> [!QUESTION] "Tell me about a wrong decision." Which answer is good?
>
> - [x] A real one, with consequences, and with what you have done differently since then
> - [ ] "I cannot think of any"
> - [ ] A mistake that a colleague made
>
> They want to see whether you learn. Without a real mistake, it sounds as if you have never carried responsibility, or do not notice.

> [!QUESTION] The interviewer says: "What if the message arrives twice?" What do they probably want?
>
> - [ ] To tell you that you have failed
> - [ ] That you defend your design
> - [x] To see how you react to a gap. Think it through, and change the design
>
> A hint is an offer. "Good point, then I need a key here" is a better answer than any justification.

**Next:** the same questions, but for whole companies and many systems: [Become a Software Architect](/series/software-architect/).

**Read more:** practise with this site's design tasks, for example [a payment system](/en/system-design/design-a-payment-system/).
