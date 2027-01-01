---
title: "The Mid-Level Backend Interview: What to Expect"
description: "The question is no longer whether you can build something, but whether one can leave it to you. Typical questions, good answers, and how to tell your stories."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, interview, backend, system-design]
---

In your first interviews, they asked: "What is an index?" Now they ask: "Our order page has been slow since Tuesday. What do you do?" There is no page in a book with the answer.

At the junior level, they check whether you can solve a clear task. At the mid level, they check whether one can **leave a whole function to you**: from the question to the design to the night when it breaks. This post shows how that sounds in an interview.

You need the parts of [this roadmap](/roadmaps/mid-level-backend-developer/), and some practice at work or in a serious project of your own.

## What changes

| | Junior | Mid level |
|---|---|---|
| Task | Clear, described | "Customers want to be able to cancel" |
| Questions about | What is it? | When, why, and what does it cost? |
| Mistakes | Find with help | Find yourself, and prevent them |
| Others | Ask | Also help and convince |

The words differ from company to company. In one, "mid level" means two years, and in another five. Look at the tasks in the advert, and not at the number of years.

## The usual parts

```mermaid title="Four to five conversations"
flowchart LR
  A["Short call"] --> B["Programming,<br/>close to practice"]
  B --> C["In depth:<br/>database, API,<br/>operation"]
  C --> D["Design<br/>a small system"]
  D --> E["Working<br/>together"]
```

## Programming

Often it is no longer a puzzle, but something from everyday work: "Here is a small service with a bug", "Add a limit", "Review this pull request."

What counts:

- **Ask before you write.** "Can the list be empty? May I change the interface?"
- **Say what you are thinking.**
- **Begin simply, and test.** Then improve.
- **Name what you leave out.** "In operation, I would add a time limit here."

Clarify beforehand whether an AI assistant is allowed. If it is, they will look at how you **check** its suggestions.

## In depth: questions with good short answers

**"Two people buy the last ticket at the same moment. How do you prevent it?"**
A condition in the change itself: `UPDATE … SET free = free - 1 WHERE id = $1 AND free > 0`, and look whether a row was changed. With more complicated rules, `FOR UPDATE` or Serializable with repetition. [More](/en/databases/transactions-and-isolation/)

**"A query is slow. How do you proceed?"**
First find out which one, by total time. Then `EXPLAIN (ANALYZE, BUFFERS)`: is much read and little left? A fitting index, and measure again. [More](/en/databases/read-a-query-plan/)

**"The client gets a timeout with a payment. What now?"**
Nobody knows whether it went through. So an idempotency key that is saved in the same transaction. Then one may repeat safely. [More](/en/backend/idempotency/)

**"How do you save something and send a message, without losing either?"**
Outbox: the message in the same transaction, a worker sends it, and the receiver recognises doubles. [More](/en/backend/outbox-pattern/)

**"You have to rename a column in a table with a lot of traffic."**
Expand and contract in several releases, because old and new code run at the same time. With `lock_timeout`. [More](/en/cloud-devops/zero-downtime-deployments/)

**"The other service is often slow. What do you do?"**
A time limit, few repetitions with growing random pauses, a circuit breaker, and an agreement about what the user sees in the meantime. [More](/en/backend/timeouts-retries-backoff/)

Notice the form: **the core in one sentence, then the reason, then a limit.** And stop. They will ask if they want more.

To test yourself on the other concepts, use [Backend Concepts for Interviews: A Revision Map](/en/career/backend-concepts-revision/).

## Design a small system

For example: "Build a service that sends reminders." 45 minutes. A proven order:

1. **Ask** (5 minutes). How many a day? How exact must the time be? What if one comes twice? What is not included?
2. **Estimate.** "100,000 a day are about one per second, and at 9 in the morning perhaps 100."
3. **The simplest version that works**, as a drawing: API, table, worker.
4. **Data and interface**, concretely: which columns, which index, which addresses.
5. **Where does it break?** The worker crashes after sending. Two workers take the same one. The email service is away.
6. **What grows?** Only now: more workers, partitions, a broker.

At the mid level, they do not want to see a system for a billion users. They want to see that you find the weak points of a **small** one, and do not build anything that is not needed. "For this amount, PostgreSQL is enough as a queue" is a strong sentence, if you can give the reason. For practice, [System Design from Zero](/roadmaps/system-design-from-zero/) helps.

## Your stories

"Tell us about a time when …" is asked in every company. Prepare **five real stories** from your work:

- Something that broke, and what you did
- A decision that you would make differently today
- A disagreement with somebody, and how it ended
- Something that you improved without being asked
- Somebody whom you helped

For each one: the **situation** in two sentences, **your** part, the **result**, best of all with a number, and what you **learned**.

> Our nightly import failed about twice a month, and somebody had to start it again by hand. I looked at the last ten failures: eight were timeouts with the same supplier. I added repetition with pauses, and made the import safe to run twice. Since then, it has failed once in six months. Today I would have built in the alarm first, because twice we only noticed it from a customer.

(An example. Take your own.) Say "I" for what you did, and "we" for the team. And tell of a **real** mistake. "I work too hard" is not one. Do not reveal anything confidential about your old company.

## If you do not know something

"I have not done that myself. I would expect …, and check it by …" is a good answer. At this level, they ask until you reach your limit, on purpose. The end of your knowledge is not a failure. What you do there is what they want to see.

## Your questions for them

- What would I be responsible for after three months?
- What happened in your last larger failure, and what did you change?
- How does code get into operation, and how often?
- Who decides about technical questions?
- What annoys the team most at the moment?

Listen to **how** they answer the second one. If they speak of a person who was to blame, you learn a lot about the place.

## Prepare in two weeks

| Days | What |
|---|---|
| 1–3 | Write down your five stories and tell them aloud |
| 4–8 | One subject a day from the list above, with an example that you run yourself |
| 9–11 | Three small designs, with a clock, with a friend |
| 12–13 | Small programming tasks without help |
| 14 | Rest, and write down your questions |

Speaking aloud is not optional. An answer that is clear in your head is often a tangle in your mouth the first time.

## Common mistakes

- **Building at once**, without asking.
- **Kafka, Kubernetes and five services** for 1,000 users.
- **Counting up words** without a reason.
- **Saying only "we".** They want to know what **you** did.
- **Talking badly about the old company.**

## Summary

- They check whether one can leave a whole task to you.
- Answers: the core, the reason, the limit. Then stop.
- With designs: ask, estimate, simplest version, weak points, and only then growth.
- Prepare five real stories with your part and a result.
- At the edge of your knowledge, show how you would find it out.

## Check yourself

> [!QUESTION] "Design a service for reminders." What do you do first?
>
> - [ ] Draw a message broker
> - [x] Ask about the amount, exactness and what happens with doubles
> - [ ] Choose a programming language
>
> The answers decide everything else. A service for 100 reminders a day looks different from one for ten million.

> [!QUESTION] You are asked about something that you have never used. Which answer shows the most?
>
> - [ ] Change the subject
> - [ ] Pretend that you know it
> - [x] Say so, make a reasoned guess, and explain how you would check it
>
> This is exactly how you will work later. A pretence usually comes out with the next question.

> [!QUESTION] What belongs in a story about a failure?
>
> - [x] What you did, what came of it, and what you changed afterwards
> - [ ] Whose fault it was
> - [ ] All the technical details
>
> They want to see that you take responsibility and learn something. Assigning blame shows the opposite.

> [!QUESTION] Your design manages the expected load with one database and two servers. The interviewer asks: "And with a hundred times as much?" What do you do?
>
> - [ ] Admit that the design was wrong
> - [x] Say what would be full first, and what you would then change
> - [ ] Say that this will never happen
>
> The simple design was right for the first question. Now show that you know its limits, and in which order you would extend it.

**Next:** you have finished [Become a Mid-Level Backend Developer](/roadmaps/mid-level-backend-developer/). Larger questions about whole systems are waiting in [System Design from Zero](/roadmaps/system-design-from-zero/).

**Read more:** practise explaining with the parts of this roadmap, and begin with those whose names you could not explain in one sentence.
