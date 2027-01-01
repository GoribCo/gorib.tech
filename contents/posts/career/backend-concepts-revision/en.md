---
title: "Backend Concepts for Interviews: A Revision Map"
description: "32 concepts that come up again and again, each in one sentence, with the catch that interviewers ask about and a link to the full explanation."
author: gorib-tech
date: 2027-01-01
level: intermediate
tags: [career, interview, backend, system-design]
draft: true
---

The interview is next week. You have read about caching, sharding and idempotency at some time. But could you explain them now, in two sentences, to a stranger? And which ones have you forgotten without noticing?

This page is for finding that out. It does not replace learning. It shows you **where your gaps are**, so that you use the week for them, and not for what you already know.

## What a good answer sounds like

"A cache stores data so that it is faster." That is correct, and it is an answer from a dictionary. The interviewer learns only that you have heard the word.

A strong answer has three parts:

1. **What it is**, in one sentence.
2. **Which problem it solves.**
3. **What the catch is**: what it costs, and how it fails.

> "A cache keeps a copy in a faster place, so that the database is not asked the same thing a thousand times. The difficult part is the copy getting old. For prices, I would keep it only briefly, and delete it when a price changes."

The third part makes the difference. People who have only read about a tool talk about its advantages. People who have used it talk about its catch.

## How to use this page

1. Cover the right-hand columns, and say aloud what you know about each concept, with its catch.
2. Mark each one: **safe**, **shaky** or **no idea**.
3. Read the linked post for everything that is not safe. Begin with "no idea".
4. Do it again after two days, and only with the shaky ones.

Aloud is important. In your head, everything sounds clear.

## APIs

| Concept | In one sentence | The catch |
|---|---|---|
| [REST](/en/backend/rest-api-design/) | Each thing has an address, and HTTP methods say what to do with it | Actions such as "cancel" do not fit neatly, and a client often gets too much or too little |
| [JWT](/en/security/login-sessions-tokens/) | A signed token that says who you are, without a look into the database | It is hard to take back before it expires, and everybody can **read** it |
| [Rate limiting](/en/backend/rate-limiting/) | A limit on how many requests each client may send | With several servers, they have to count together. By IP address, you hit whole schools |
| [Webhook](/en/backend/webhooks/) | The other service calls you when something happens | It can be forged, come twice or never arrive: check the signature, and fetch what is missing |
| [API gateway](/en/system-design/api-gateway/) | One entrance in front of many services, for login, limits and routing | One more step, and if it fails, everything is closed |

## Data

| Concept | In one sentence | The catch |
|---|---|---|
| [SQL or NoSQL](/en/databases/sql-or-nosql/) | Fixed tables with relations and transactions, or other shapes for special needs | "NoSQL scales better" is not a reason. Which queries do you have? |
| [Index](/en/databases/database-indexing/) | A sorted extra structure, so that the database does not read the whole table | Every write has to update it too, and it takes up space |
| [Transaction](/en/databases/transactions-and-isolation/) | Several changes, of which all happen or none | At the usual level, two people can still overwrite each other's changes |
| [Connection pool](/en/databases/connection-pools/) | Open connections are kept and shared | More is not faster, and a connection that is not given back blocks everybody |
| [Caching](/en/system-design/caching/) | A copy in a faster place | When is the copy too old? And what if [it is suddenly empty](/en/system-design/cache-problems/)? |
| [Replication](/en/databases/replication/) | The same data on several machines | The copies are a little behind, and it does not help with writing |
| [Read-write splitting](/en/databases/replication/) | Write to the primary, read from the copies | You save your name, and still see the old one |
| [Sharding](/en/system-design/sharding/) | Different rows on different machines | No simple joins across them any more, and a badly chosen key overloads one machine |

## Consistency

| Concept | In one sentence | The catch |
|---|---|---|
| [CAP theorem](/en/system-design/cap-and-pacelc/) | If the connection between the copies breaks, you must choose: correct or available | It is **not** "choose two of three". Without a break, you can have both |
| [Eventual consistency](/en/system-design/consistency-models/) | If nobody changes anything more, all copies agree at some point | "At some point" has no time limit, and users see old data until then |
| [Idempotency](/en/backend/idempotency/) | Doing it twice has the same effect as once | You have to save the key **together with** the change, or there is still a gap |

## When something fails

| Concept | In one sentence | The catch |
|---|---|---|
| [Timeout](/en/backend/timeouts-retries-backoff/) | Do not wait for an answer for ever | Afterwards, you do not know whether the work was done |
| [Retry with backoff](/en/backend/timeouts-retries-backoff/) | Try again, and wait longer each time, with some randomness | It multiplies the load at the worst moment, and is only safe with idempotency |
| [Circuit breaker](/en/system-design/circuit-breaker/) | After many failures, do not call the service for a while | It needs timeouts, or it never notices anything |
| [Bulkhead](/en/system-design/graceful-degradation/) | Each part gets its own limited share, so that one cannot take everything | Reserved places can stand empty while others wait |
| [Fallback](/en/system-design/graceful-degradation/) | A substitute if the first choice does not work | It is rarely tested, and can make things worse if it does more work |
| [Graceful degradation](/en/system-design/graceful-degradation/) | Lose an extra, and keep the core | Somebody has to decide beforehand what is an extra |
| [Dead letter queue](/en/backend/message-brokers/) | A separate place for messages that fail again and again | It is useless if nobody looks into it |

## Growing and running

| Concept | In one sentence | The catch |
|---|---|---|
| [Load balancing](/en/system-design/load-balancing/) | One address, and the requests are shared among many servers | The servers must not keep anything for themselves, such as sessions |
| [Health check](/en/system-design/load-balancing/) | Ask regularly whether a server can work | If it also checks the database, a short problem there takes out **all** servers |
| [Graceful shutdown](/en/cloud-devops/deploy-your-first-api/) | Take nothing new, finish what is open, and then stop | It has a time limit. Long jobs have to survive being cut off |
| [Horizontal scaling](/en/system-design/load-balancing/) | More machines instead of a larger one | The database behind them often becomes the next bottleneck |
| [Autoscaling](/en/cloud-devops/requests-limits-autoscaling/) | Machines come and go with the traffic | It reacts with a delay, so keep a reserve |
| [Asynchronous processing](/en/backend/background-jobs-and-queues/) | Answer now, and do the slow part later | The user has to find out if it fails later |
| [Message queue](/en/backend/message-brokers/) | Sender and receiver do not have to be ready at the same time | Messages can come twice, and the queue can grow without anybody noticing |
| [Monolith or microservices](/en/system-design/modular-monolith-or-microservices/) | One program, or many that are released separately | Many services cost network, operation and consistency. Start with good borders in one program |
| [Observability](/en/backend/observability/) | Metrics, traces and logs show what is happening inside | Too much data is expensive, and without a shared id, it does not fit together |

## They belong together

In the conversation, it seldom stays with one concept. A good interviewer pulls at a thread: "And what happens then?" So learn **chains**, not single words:

```mermaid title="One question leads to the next"
flowchart TD
  A["The service does<br/>not answer"] --> B["Timeout"]
  B --> C["Try again:<br/>retry with backoff"]
  C --> D["Was it done twice?<br/>Idempotency"]
  C --> E["It stays broken:<br/>circuit breaker"]
  E --> F["What does the user see?<br/>Fallback"]
```

Two more threads to practise:

- **The database is slow** → index → cache → "how old may it be?" → copies for reading → "I don't see my change" → sharding, only if writing is the problem.
- **Sending the email takes 3 seconds** → queue → "what if the worker crashes?" → message comes twice → idempotency → it always fails → dead letter queue.

Tell each thread aloud, as a story, in two minutes.

## If you do not know something

Nobody knows all 32. Say it calmly, and show how you think: "I have not worked with sharding yet. As I understand it, the data is divided by a key. I suppose that questions across all parts then become difficult. Is that right?"

That is a good answer. An invented one is usually noticed at the second question.

## Common mistakes

- **Learning definitions by heart**, and having nothing to say to "why?".
- **Naming only advantages.**
- **Using every concept in the design task.** "First a simple version, and a cache only if we need it" is stronger than ten boxes.
- **Reading silently** instead of speaking aloud.
- **Learning what you already know**, because it feels good.

## Summary

- A strong answer says what it is, which problem it solves, and what the catch is.
- Test yourself first, and then read only about the gaps.
- Learn chains of questions, and not single words.
- "I don't know, but I suppose …" is better than inventing something.

## Check yourself

> [!QUESTION] "What is an index?" Which answer leaves the best impression?
>
> - [ ] "It makes queries faster"
> - [ ] "A B-tree with a logarithmic depth and linked leaves"
> - [x] "It finds rows without reading the whole table, but every write has to update it too"
>
> It names the problem and the price, in words that everybody understands. Details about the B-tree are good if somebody asks for them.

> [!QUESTION] You repeat a payment request after a timeout. What must be there so that this is safe?
>
> - [x] Idempotency: the server recognises the same request again
> - [ ] A larger timeout
> - [ ] A circuit breaker
>
> After a timeout, you do not know whether the payment went through. Only if the server recognises the repetition does nobody pay twice.

> [!QUESTION] What does the CAP theorem really say?
>
> - [ ] You can choose any two of three properties
> - [x] If the connection between the copies breaks, you must choose between correct and available
> - [ ] Distributed databases are never correct
>
> You cannot choose whether networks break. So the question is only how you behave **then**. This is a popular follow-up question, because many people have learned the short version.

> [!QUESTION] You have one week, and 20 of the 32 concepts are safe. What do you do first?
>
> - [ ] Read through all 32 again
> - [ ] Learn the safe ones even better
> - [x] Read about the ones you have no idea of, and then explain them aloud
>
> You win the most where there is nothing yet. Afterwards, speaking aloud shows whether you have really understood it.

**Next:** how the conversation goes: [The Mid-Level Backend Interview](/en/career/mid-level-backend-interview/) and [The System Design Interview](/en/career/system-design-interview/).

**Read more:** the whole way, in order, is in the roadmap [Prepare for a Software Engineering Interview](/roadmaps/software-engineering-interview/).
