---
title: "Message Brokers: Kafka, RabbitMQ and Cloud Queues"
description: "A queue forgets what is done, a log remembers everything. This one difference explains most of the choice, and often you need neither."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [messaging, kafka, rabbitmq, architecture]
draft: true
---

An order comes in. Then the invoice should be written, the warehouse informed, an email sent and the statistics updated. If the order service calls all four one after the other, it is as slow as their sum, and as fragile as the weakest.

Better: it says **once** "An order was placed", and whoever is interested takes care of it. The one that accepts and distributes such messages is a **message broker**.

You need [Background Jobs and Queues](/en/backend/background-jobs-and-queues/).

## Commands and events

These two are often mixed up:

| | Command | Event |
|---|---|---|
| Sentence | "Send this email" | "An order was placed" |
| Who decides? | The sender knows who should do it | The sender does not know who listens |
| Receivers | Exactly one | None, one or many |
| Name | `send-email` | `order.placed` |

With events, you can add a fifth receiver next year without changing the order service. The price: nobody sees any more at a glance what happens after an order.

## Two kinds of brokers

### The queue: a stack of slips

One worker takes a slip, does the work, and says "done". Then the slip is **gone**. If the worker fails, it goes back onto the stack, and somebody else takes it.

This is how **RabbitMQ** and **Amazon SQS** work. If several receivers want the same message, each gets a queue of its own, into which it is copied.

### The log: a book

Every message is written into a book, one after the other, and **stays** there, for days or for ever. Each reader has a bookmark, and reads at their own speed.

This is how **Apache Kafka** works, and **Redpanda** and **Amazon Kinesis** too.

```mermaid title="Taken away, or only read"
flowchart TD
  subgraph Q["Queue"]
    direction LR
    A["Message"] --> B["Worker"] --> C["Gone"]
  end
  subgraph L["Log"]
    direction LR
    D["1 · 2 · 3 · 4 · 5"] --> E["Invoices<br/>is at 5"]
    D --> F["Statistics<br/>is at 2"]
  end
```

From this one difference, nearly everything follows:

| | Queue | Log |
|---|---|---|
| Read again from last week | No | **Yes**, move the bookmark back |
| A new receiver sees old messages | No | Yes |
| One message is stuck | The others go on | It holds up those behind it |
| Each message with its own delay or priority | Yes | No |
| Very many messages per second | Good | Very good |
| Good for | Tasks | A history of what has happened |

## Order and partitions

"The customer has changed the address" and "the parcel is sent" must be processed in the right order. With several workers, the second can overtake the first.

In Kafka, a **topic** is divided into **partitions**. Within one, the order is kept, and between them it is not. You choose with a **key** what belongs together:

```text
key = order number

partition 0:  7: placed   7: paid   12: placed   7: sent
partition 1:  9: placed   3: paid   9: cancelled
```

All messages about order 7 land in partition 0, and are read by the same reader. Within one group, one partition has at most one reader. So with 6 partitions, at most 6 work in parallel, and a seventh is idle.

Choose a key that spreads well. With `country`, one partition gets half of the world.

## "Exactly once" does not exist on the way

All of them promise at best **at least once**. A worker processes the message, crashes before it says "done", and the message comes again. The other way round, "at most once", loses some.

If a broker advertises "exactly once", read the small print: that usually applies within its own system, and not to the email that you send.

So: every receiver must be able to deal with doubles. [Idempotency](/en/backend/idempotency/) shows how, with the number of the message in a table.

## What you always have to plan

**The poisoned message.** One slip makes every worker crash. It goes back onto the stack, and the next one crashes. After five attempts, it belongs in a separate place, a **dead letter queue**. And somebody must look into it. An alarm at "more than zero" is good.

**The backlog.** The number of waiting messages, or in Kafka the **lag** of a reader. If it grows for ten minutes, you process more slowly than new ones arrive. This is the most important number in your monitoring.

**The form of the message.** It is a promise, just like an [API](/en/backend/api-versioning/). Only add, do not rename. Old messages are still in the book when your new code reads it. For many teams, a **schema registry** helps, which refuses changes that do not fit.

**What is in it?** Only `{"id": 7}`, and everybody asks the order service? Or all the data? With little, it is always up to date, but there are many questions. With a lot, the receivers are independent, but the data can be old. Often the middle is right: the id, the time, and what most need.

```json
{
  "id": "0f9b…",
  "type": "order.placed",
  "time": "2027-01-10T09:12:44Z",
  "data": { "orderId": 7, "customerId": 42, "total": 4000, "currency": "EUR" }
}
```

(There is a standard for this envelope, called **CloudEvents**.)

## Which one?

```mermaid title="Take the smallest that is enough"
flowchart TD
  A{"Is it only background<br/>work of one app?"} -->|yes| B["A table in your<br/>database"]
  A -->|no| C{"Must one read<br/>the history again, or are<br/>there huge amounts?"}
  C -->|yes| D["A log:<br/>Kafka or a service for it"]
  C -->|no| E{"Are you in<br/>a cloud?"}
  E -->|yes| F["Its queue:<br/>SQS, Pub/Sub, Service Bus"]
  E -->|no| G["RabbitMQ"]
```

- **PostgreSQL as a queue** is enough for longer than most people think, for thousands of jobs per minute. You already have it, and task and data are in the same transaction.
- **A cloud queue** has nothing to maintain, and you pay per message.
- **RabbitMQ** runs everywhere, is flexible in distributing, and has been proven for many years.
- **Kafka** is excellent for streams of data, and a piece of work of its own. Since version 4, it no longer needs ZooKeeper, which made it simpler. But somebody still has to understand partitions, storage and groups.

Do not take Kafka because it is in the job advert. If you have 200 messages an hour, it is a lorry for a bag of bread.

## When not at all?

If you need the **answer** at once ("Is this article in stock?"), a normal call is right. A question over a queue and an answer over another one is a phone call by letter.

And a broker is one more part that can fail. Then what? You will need an answer to "The database has saved, but the message did not go out." It is in the [next post](/en/backend/outbox-pattern/).

## Common mistakes

- **Kafka for ten background jobs.**
- **Relying on "exactly once".**
- **No place for poisoned messages**, or one that nobody looks into.
- **Expecting an order** across all partitions.
- **Passwords or whole customer files** in messages that lie in the log for a year.

## Summary

- A broker separates those who report something from those who react to it.
- A queue forgets what is done. A log keeps it and can be read again.
- An order exists only within one partition. The key decides what belongs together.
- Messages can come twice, so receivers must be idempotent.
- Begin with your database, and take a broker when there is a reason.

## Check yourself

> [!QUESTION] You want to calculate last month's statistics again, from all the events. What do you need?
>
> - [ ] A queue such as SQS
> - [x] A log such as Kafka, that still has the old messages
> - [ ] A dead letter queue
>
> In a queue, processed messages are gone. In a log, you put the bookmark back and read again.

> [!QUESTION] All messages about one order must be processed in the right order. What do you do in Kafka?
>
> - [x] Take the order number as the key
> - [ ] Use as many partitions as possible
> - [ ] Give each message a priority
>
> The same key always leads to the same partition, and there the order is kept. Between partitions, there is no guarantee.

> [!QUESTION] One message makes every worker crash. What should happen?
>
> - [ ] It is tried until it works
> - [ ] It is deleted silently
> - [x] After some attempts, it goes to a separate place and somebody is told
>
> Trying for ever blocks the work and the others behind it. Deleting loses information. The separate place gives you time to look.

> [!QUESTION] A small shop wants to send emails in the background. What is a good start?
>
> - [ ] A Kafka cluster with three servers
> - [x] A table with jobs in the existing database
> - [ ] A service of its own for each email
>
> This needs no new system, and the job is saved together with the order. A broker can still come if it becomes necessary.

**Next:** how do the data and the message both arrive for certain? [The Outbox Pattern](/en/backend/outbox-pattern/).

**Read more:** the [tutorials](https://www.rabbitmq.com/tutorials) for RabbitMQ, and the [documentation of Kafka](https://kafka.apache.org/documentation/).
