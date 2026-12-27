---
title: "Event-Driven Architecture"
description: "Instead of calling five services, an order says 'I have been placed'. What this makes easier, what it makes harder, and how a process runs across several services."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, architecture, events, messaging]
draft: true
---

A customer orders. The order service calls the warehouse, the invoices, the email service and the statistics, one after the other. Then marketing wants loyalty points. So: another call. Then the statistics are down, and suddenly nobody can order any more. Because of the statistics!

It can be done the other way round. The order service says only **what has happened**: "Order 7 was placed." Whoever is interested listens. This is the core of **event-driven architecture**.

You need [Message Brokers](/en/backend/message-brokers/) and [The Outbox Pattern](/en/backend/outbox-pattern/).

## Turning the arrows round

```mermaid title="Left: the order knows everybody. Right: nobody"
flowchart LR
  subgraph before["Before: calls"]
    O1["Orders"] --> L1["Warehouse"]
    O1 --> R1["Invoices"]
    O1 --> S1["Statistics"]
  end
  subgraph after["After: events"]
    O2["Orders"] --> B[["order.placed"]]
    L2["Warehouse"] -.listens.-> B
    R2["Invoices"] -.listens.-> B
    S2["Statistics"] -.listens.-> B
  end
```

On the left, "Orders" must know everybody, wait for them, and handle their mistakes. On the right, it knows nobody. The loyalty points are a new listener, and in the order service, **not one line** changes. If the statistics are down, their events wait in the broker.

That is the gain: **independent** teams, and failures that stay where they are.

## What is an event?

Something that **has happened**. In the past tense, and it cannot be refused:

| Event | Command | Question |
|---|---|---|
| `order.placed` | `send_invoice` | `GET /orders/7` |
| "That is how it is" | "Please do this" | "How is it?" |
| Any number of listeners | Exactly one receiver | Exactly one answer |

If your "event" is called `email.should.be.sent`, it is a command in disguise. That is not forbidden, but then name it honestly.

```json title="order.placed"
{
  "id": "0193f2a1-7c1e-7d3a-9f51-2b8f6f0c1d22",
  "type": "order.placed",
  "source": "/orders",
  "time": "2027-03-01T09:30:00Z",
  "data": { "orderId": 7, "customerId": 42, "total": 4999, "currency": "EUR" }
}
```

For the envelope (id, type, source, time), there is an open standard, [CloudEvents](https://cloudevents.io/). And your events can be described with [AsyncAPI](https://www.asyncapi.com/), like an HTTP API with OpenAPI.

## How much goes in?

**Only the number:** `{ "orderId": 7 }`. Small, and never out of date. But every listener asks back, and the order service has to be reachable after all.

**Everything that is usually needed.** The listeners can work alone, even if the order service is down. But the events are an interface now. Every field that somebody uses, you can no longer simply remove.

Mostly the second is better, with moderation: what belongs to the event, but not the whole customer with the address. Private data in events are copied into every system, and are hard to delete there.

Martin Fowler describes these [kinds](https://martinfowler.com/articles/201701-event-driven.html) in more detail, and also why people often mean different things by the same word.

## The listener keeps its own copy

The warehouse needs the names of the products. It could ask the product service each time. Or it listens to `product.renamed` and keeps a small table of its own. Such a copy, built from events, is called a **projection**:

```js title="projection.mjs"
export function apply(orders, { type, data }) {
  const order = orders.get(data.orderId)
  switch (type) {
    case 'order.placed':
      orders.set(data.orderId, { status: 'placed', total: data.total }); break
    case 'order.paid':
      if (order) order.status = 'paid'; break
    case 'order.cancelled':
      if (order) order.status = 'cancelled'; break
    // unknown types are ignored: the sender may add new ones
  }
  return orders
}
```

If you keep all the events, you can delete this table at any time and build it anew by reading from the beginning. That is practical when you want a new evaluation, or have found a mistake in the old one.

If you go one step further and store **only** the events, and calculate every state from them, that is **event sourcing**. Good for account books, where every step must be traceable. For most other things, it is a lot of effort. The two are often mixed up: you can use events without storing everything as events.

## A process across several services

An order needs money, goods and a parcel. Each belongs to another service with a database of its own. A common [transaction](/en/databases/transactions-and-isolation/) does not exist. What if the payment has worked, but the goods are gone?

The answer is called a **saga**: a chain of steps, and for each step there is one that **makes up for it**.

| Step | If a later one fails |
|---|---|
| Reserve goods | Release the reservation |
| Take the money | Pay it back |
| Create a parcel | (the last step) |

"Make up for" is not "undo". A refund is a second booking, and the customer sees both on the account. For an email that has been sent, there is only a second email, with an apology. So the order of the steps matters: what is hardest to make up for comes **last**.

There are two ways to control it:

**Everybody reacts to everybody** (choreography): the warehouse hears `order.placed` and reserves, the payment hears `goods.reserved` and charges. With three steps, this is elegant. With ten, nobody knows any more how the whole works.

**One conducts** (orchestration): one part, such as the order service, remembers where each order is, and gives commands.

```mermaid title="One keeps the overview"
stateDiagram-v2
  [*] --> placed
  placed --> reserved: goods reserved
  placed --> cancelled: sold out
  reserved --> paid: money received
  reserved --> releasing: card refused
  releasing --> cancelled: goods released
  paid --> sent: parcel handed over
  sent --> [*]
  cancelled --> [*]
```

You can look at an order at any time and see where it is stuck. For everything about money, take this way. For long processes, there are programs such as Temporal that remember every step.

## What becomes harder

Honestly, it is quite a lot:

- **"Where is the bug?"** There is no longer a line of calls that you can read. Without a [trace id](/en/backend/observability/) in every event, you are lost.
- **Everything is a little late.** The customer orders, opens "My orders", and it is not there yet. See [Consistency Models](/en/system-design/consistency-models/).
- **Doubles and wrong order** are normal. Every listener must be [idempotent](/en/backend/idempotency/).
- **Changing events.** They are an interface. Only add fields, and never change a meaning. If you must: a new type, and both for a while.
- **Who listens at all?** Keep a list. Otherwise nobody dares to change anything.
- **Circles.** A causes B, B causes C, and C causes A again. On a Friday evening.

## When?

| Good | Rather not |
|---|---|
| Several listeners, and new ones come | One receiver that must answer now |
| The rest may happen later | The customer is waiting for the result |
| Several teams that should not wait for each other | One team, one program |
| Load that comes in waves | Simple saving and reading |

"Is the card valid?" needs an answer at once. That is a call. "The order was placed" is an event. Most systems need **both**.

And you do not have to have several services for this. In **one** program too, the order module can report an event, and other modules listen. That is a good practice, and if you have to divide it one day, the borders are already there.

## Begin small

1. Look for **one** place at which a service calls three others whose answer it does not need.
2. Let it write an event into the [outbox](/en/backend/outbox-pattern/), in addition.
3. Move **one** listener over. Compare for a week.
4. Then the next one. At the end, remove the calls.

## Common mistakes

- **Everything as events**, also questions and answers.
- **Saving and sending separately**, without an outbox.
- **Events that show the table**, such as `orders.row.updated`. Then everybody depends on your columns.
- **Long processes without anybody keeping the overview.**
- **No place for events that fail again and again.** You need a [dead letter queue](/en/backend/message-brokers/) and somebody who looks into it.

## Summary

- An event says what has happened. The sender does not know who listens.
- So parts become independent of each other, in changing and in failing.
- For processes across several services, there are sagas: each step has one that makes up for it.
- The price: later, harder to follow, doubles.
- Calls where an answer is needed at once, events for the rest.

## Check yourself

> [!QUESTION] Which of these is an event?
>
> - [x] `payment.received`
> - [ ] `send_receipt`
> - [ ] `GET /payments/7`
>
> It says what has happened, in the past tense. The second is a command to one receiver, and the third is a question.

> [!QUESTION] In a saga, the third step fails for good. What happens to the first two?
>
> - [ ] The database rolls them back
> - [ ] They stay as they are
> - [x] For each, a step runs that makes up for it, such as a refund
>
> There is no common transaction. Each service has already saved. So the whole is balanced by further steps.

> [!QUESTION] The login page must know whether the password is right. Event or call?
>
> - [ ] An event, because that is more modern
> - [x] A call, because the person is waiting for the answer
> - [ ] Both at the same time
>
> Without the answer, nothing can go on. After a successful login, `user.signed_in` can still be reported as an event.

> [!QUESTION] You want to rename a field in an event to which other teams listen. How?
>
> - [ ] Rename it and send a message in the chat
> - [ ] Rename it at night
> - [x] Send the old and the new one for a while, and remove the old one when nobody uses it any more
>
> Events are an interface like an API. Listeners change at their own speed, and old events may still be in the broker.

**Next:** the server knows about it. How does the browser find out? [Polling, Server-Sent Events and WebSockets](/en/system-design/polling-sse-websockets/).

**Read more:** Martin Fowler on [what people mean by "event-driven"](https://martinfowler.com/articles/201701-event-driven.html).
