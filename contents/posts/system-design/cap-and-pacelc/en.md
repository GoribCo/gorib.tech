---
title: "The CAP Theorem and PACELC in Plain Words"
description: "'Choose two of three' is misleading. What CAP really says, why the more important choice comes on normal days, and how to decide for each piece of data."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, distributed-systems, databases, consistency]
draft: true
---

Two bank machines in two cities. Both know the balance of your account: 100 euros. Then the line between them is cut. You stand at machine A and want 100 euros. At the same moment, your partner stands at machine B and wants the same.

What should the machines do?

- **Pay out.** Then the bank might have paid 200 from an account with 100.
- **Refuse.** "Please try again later." The bank is safe, and you have no money for dinner.

There is **no third possibility**. As long as the machines cannot speak to each other, no technology in the world helps. That is the CAP theorem. The rest is details, but important ones.

You need [Database Replication](/en/databases/replication/).

## The three letters

- **C, consistency:** everybody sees the same, newest value, as if there were only one copy.
- **A, availability:** every server that is running gives a real answer, and not an error.
- **P, partition tolerance:** the system goes on working even if messages between the servers get lost.

The well-known sentence says: "Choose two." It is misleading, because **P is not a choice**. Cables are cut, switches fail, a server pauses for ten seconds and seems dead. Whoever has several servers has partitions, whether they want them or not.

So the honest version is:

> **If** the connection is interrupted, you must choose: rather a correct answer or an error (**CP**), or rather an answer that is perhaps old (**AP**).

```mermaid title="The choice comes only in a failure"
flowchart TD
  Q{"Can the servers<br/>speak to each other?"}
  Q -->|Yes| N["Both possible:<br/>correct and available"]
  Q -->|No| W{"What is worse?"}
  W -->|"A wrong answer"| C["CP: refuse<br/>'Please try later'"]
  W -->|"No answer"| A["AP: answer,<br/>perhaps with old data"]
```

## Two misunderstandings

**"C is the C from ACID."** No. With [transactions](/en/databases/transactions-and-isolation/), consistency means: the rules of the data are kept. In CAP, it means: all copies look like one.

**"Our database is CP" (or AP).** Seldom so simple. The words in the theorem are very strict, and many real systems are strictly speaking neither, or something different depending on the setting. Martin Kleppmann explains this in an article with a [clear title](https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html). Better ask: "What exactly does **this operation** do if the connection is gone?"

## The more important question: every other day

Partitions are rare. Perhaps some minutes a year. What about the rest of the time?

Here **PACELC** helps, an extension by Daniel Abadi. Spoken as a sentence:

> If there is a **P**artition, choose between **A** and **C**. **E**lse, choose between **L**atency and **C**onsistency.

Because even if everything is fine, being sure costs time. If a value must be correct in Europe **and** in Asia, a message has to travel there and back before you may say "saved". That is 150 to 250 ms, with every write. The speed of light does not negotiate.

| | Wait for the others | Answer at once |
|---|---|---|
| Writing takes | Long, especially across continents | Short |
| If the first server dies right now | Nothing lost | The last changes may be gone |
| Reading from a copy | Newest value (if done properly) | Perhaps old |

This choice you make **with every single request**. That is why it shapes a system more than the rare failure.

## A dial: how many must agree?

Some databases, such as Cassandra, let you choose per request. There are N copies. A write is successful when W have confirmed. A read asks R and takes the newest.

100,000 attempts with 3 copies, reading directly after writing:

| W | R | W + R | Old value read |
|---|---|---|---|
| 1 | 1 | 2 | 66.7 % |
| 2 | 1 | 3 | 33.3 % |
| 1 | 2 | 3 | 33.1 % |
| **2** | **2** | **4** | **0 %** |
| 3 | 1 | 4 | 0 % |
| 1 | 3 | 4 | 0 % |

(Simulated with random copies, before the others have caught up.) The rule: if **W + R > N**, the two groups always overlap, and at least one that is asked knows the newest value. With 2 and 2, one of three servers may also fail, and everything goes on. This is called a **quorum**.

In real life, there are still special cases, such as two writes at the same time or a write that failed halfway. A quorum helps a lot, but it does not replace a transaction.

## Why three, and not two?

With two servers and a cut line, each thinks: "The other one is dead, I take over." Now there are two bosses, and both accept changes. That is called **split brain**, and putting it together again afterwards is painful.

With three, there is a **majority**: two that see each other may go on. The one on its own knows that it is in the minority, and stops. That is why such systems have 3, 5 or 7 members. A fourth brings nothing: with 4, you need 3, and so only one may fail, as with 3.

## Decide per data, not per system

The most important practical lesson: in **one** app, there are both.

| Data | What is worse? | Choice |
|---|---|---|
| Account balance, last seat | Wrong | Correct, otherwise refuse |
| Login, permissions | Mostly wrong | Correct. Somebody who was blocked must be out |
| Number of likes | No answer | Quick, may be old |
| Shopping basket | No answer | Accept, and put together later |
| Product description | No answer | Quick, from the cache |

Ask those who know the business. "Would you rather refuse customers for five minutes, or have to apologise to three of them because of a double booking?" Many shops prefer the second. That is a legitimate decision, and it is not yours alone.

And bank machines? In reality, many go on paying out small amounts without a connection. The bank accepts a limited loss, because angry customers would be more expensive. So even at a bank, it is about money and not about a theorem.

## And with only one database?

If you have **one** PostgreSQL and everything goes there, none of this concerns you. If it is gone, it is gone. The question begins with the first copy: do you read from a [replica](/en/databases/replication/)? Then you have chosen "perhaps old", even if nobody wrote it down.

A cache is a copy too. And so is the browser of the user.

## Common mistakes

- **"We take CA."** That only exists with a single server.
- **One label for the whole system.**
- **Thinking only of the failure**, and forgetting the time on normal days.
- **Buying a database that spans the world** for an app whose users all live in one country.
- **Two servers that monitor each other**, without a third.

## Summary

- If the connection between copies is gone, you must choose between correct and available.
- The rest of the time, you choose between quick and certain. That is PACELC.
- With W + R > N, reading and writing overlap.
- Three or five members, so that there is a majority.
- Decide for each kind of data, together with the business.

## Check yourself

> [!QUESTION] What does the CAP theorem say in plain words?
>
> - [x] If the servers cannot speak to each other, you can have correct or available answers, but not both
> - [ ] A system always has exactly two of three good properties
> - [ ] Distributed systems are never correct
>
> The choice arises only in an interruption. As long as the connection works, both are possible.

> [!QUESTION] 5 copies. You write to 3. How many do you have to ask when reading, in order to surely meet the newest value?
>
> - [ ] 2
> - [x] 3
> - [ ] 5
>
> W + R must be greater than N: 3 + 3 = 6 > 5. With 2, it could happen that you ask exactly the two that do not know it yet.

> [!QUESTION] What does PACELC add?
>
> - [ ] That one also needs encryption
> - [ ] That partitions never happen
> - [x] That even without a failure, certainty costs time
>
> Whoever waits for the confirmation of distant copies has slower answers, with every request. This happens every day, not only in a failure.

> [!QUESTION] In a shop, how should the shopping basket behave when a connection has failed?
>
> - [ ] Refuse, until everything is correct
> - [x] Accept the change and put it together later
> - [ ] Delete the basket
>
> A basket that contains one article too many annoys less than a shop where nothing can be put in. At the last seat of a flight, it would be different.

**Next:** between "always the newest" and "some time or other", there are many useful steps: [Consistency Models](/en/system-design/consistency-models/).

**Read more:** Daniel Abadi's paper on [PACELC](https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf).
