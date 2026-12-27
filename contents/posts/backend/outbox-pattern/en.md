---
title: "The Outbox Pattern: Save Data and Send a Message Safely"
description: "The order is saved, but the message never went out. Or the other way round. Put both into one transaction, and let a small program do the sending."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [messaging, postgresql, architecture, reliability]
draft: true
---

These two lines look harmless:

```js
await db.query('INSERT INTO shop_order …')
await broker.publish('order.placed', { id: 7 })
```

If the server crashes **between** them, there is an order of which the warehouse never learns. The customer waits for ever.

Turn them round? Then the warehouse packs a parcel for an order that does not exist, because the saving failed. There is no order of the two lines that is safe. This is called the **dual write** problem, and it occurs everywhere two systems are supposed to know the same thing.

You need [Transactions](/en/databases/transactions-and-isolation/) and [Message Brokers](/en/backend/message-brokers/).

## Why does a transaction not help?

A transaction applies to **one** database. The broker is another system and takes no part in it. If you send **inside** the transaction and it is then undone, the message is already out.

There are methods that bind several systems together (two-phase commit). They are slow, block when one of them fails, and many brokers cannot do it.

## The idea: an outgoing tray

In an office, one does not run to the post with each letter. One puts it into the **outgoing tray**, and somebody takes it away later.

That is what we do too. The tray is a **table in the same database**. The order and the note "please send this" are in one transaction: both, or neither.

```mermaid title="First note it, then send it"
flowchart LR
  subgraph T["One transaction"]
    A["Order"] ~~~ B["Row in the outbox"]
  end
  S["Your API"] --> T
  R["Relay"] -->|"1. read what is unsent"| T
  R -->|"2. send"| K["Broker"]
  R -->|"3. tick it off"| T
  K --> E["Receiver"]
```

## Build it

```sql
CREATE TABLE outbox (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type       text NOT NULL,
  payload    jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at    timestamptz
);
CREATE INDEX outbox_unsent ON outbox (id) WHERE sent_at IS NULL;
```

`transaction` is the small helper with `BEGIN`, `COMMIT` and `finally` from [Connection Pools](/en/databases/connection-pools/).

**1. Save order and message:**

```js title="orders.mjs"
const placeOrder = (id, total) => transaction(async db => {
  await db.query('INSERT INTO shop_order VALUES ($1, $2)', [id, total])
  await db.query('INSERT INTO outbox (type, payload) VALUES ($1, $2)',
    ['order.placed', { id, total }])
})
```

**2. The relay**, a small program that runs all the time, sends what is still there:

```js title="relay.mjs"
const relay = send => transaction(async db => {
  const { rows } = await db.query(
    `SELECT * FROM outbox WHERE sent_at IS NULL
     ORDER BY id LIMIT 100 FOR UPDATE SKIP LOCKED`)
  for (const message of rows) {
    await send(message)
    await db.query('UPDATE outbox SET sent_at = now() WHERE id = $1', [message.id])
  }
  return rows.length
})
```

`SKIP LOCKED` allows two relays to run at the same time, in case one of them fails.

**3. The receiver** remembers what it has already done:

```js title="receiver.mjs"
const receive = message => transaction(async db => {
  const { rowCount } = await db.query(
    'INSERT INTO seen VALUES ($1) ON CONFLICT DO NOTHING', [message.id])
  console.log(message.type, message.payload, rowCount ? 'email sent' : 'already done, skipped')
})
```

## Let it crash

Now the test that counts. We place an order, then the same again (refused), and let the relay crash **after** the sending, but **before** the tick:

```text
refused: duplicate key value violates unique constraint "shop_order_pkey"
order.placed { id: 1, total: 40 } email sent
crash before the note "sent"
order.placed { id: 1, total: 40 } already done, skipped
sent: 1
sent: 0
```

Line by line:

- The refused order left **no** message behind. Both were undone.
- The first message arrived. Then the crash.
- After the restart, the relay sends it **again**, because the tick was missing.
- The receiver knows the number, and skips it.

So the outbox does not guarantee "exactly once". It guarantees **at least once**, and nothing gets lost. The rest is done by the receiver. This is the same agreement as with [idempotency](/en/backend/idempotency/), and both halves belong together.

> [!NOTE]
> If the receiver really sends an email, "remember" and "send" are again two systems. If it crashes in between, there is an email too many or too few. Give the email service the number as an idempotency key if it can do that, or decide which of the two is less bad.

## The other side: an inbox

The table `seen` has a name too: **inbox**. In it, the receiver saves the number **in the same transaction** as its own changes. That is the mirror image of the outbox. Delete old numbers after some weeks, but not before the broker could still repeat something.

## How does the relay notice something new?

| Way | Delay | Effort |
|---|---|---|
| Look every second | Up to 1 s | Very small |
| `LISTEN`/`NOTIFY`, and also every 30 s | A few ms | Small |
| Read the log of the database ([Debezium](https://debezium.io/)) | A few ms | Large, one more system |

Begin with the first. One query per second is nothing for a database. `NOTIFY` is only a tap on the shoulder: it gets lost if nobody is listening. That is why the regular look stays.

The third way, **change data capture**, reads the changes directly from the log of the database. It is powerful if many tables and systems are involved. For one service, it is too much.

## What else you need

- **Clean up.** Delete what was sent after some days, otherwise the table grows for ever.
- **Watch it.** The most important number is the **age of the oldest unsent message**. If it is above one minute, the relay is standing still. Set an alarm for it.
- **A limit for attempts.** One broken message must not block all the others. Count the attempts and put it aside after ten.
- **The order.** With one relay, sorted by id, it is mostly right. But careful: a transaction with a smaller id can finish **later** than one with a larger id. If the order for one object really matters, give the message a version number, and let the receiver ignore older ones.
- **Do not hold the transaction for too long.** Send in small groups. If the broker is slow, 100 messages can take a while, and during that time a connection is occupied.

## Do you need it at all?

| Situation | What suits |
|---|---|
| The job is done by your own app | A [jobs table](/en/backend/background-jobs-and-queues/) in the same database is already an outbox |
| Losing one is harmless, such as statistics | Send directly, and live with it |
| Other systems must learn of it, for certain | Outbox |

Many libraries for jobs with PostgreSQL let you add a job inside your own transaction. Then you get this for free.

## Common mistakes

- **`publish` inside the transaction**, in the belief that it is then safe.
- **Sending after the `COMMIT`**, "that will be fine". It is, until the day it is not.
- **A receiver that cannot deal with doubles.**
- **No alarm for the age** of the oldest message.
- **Never cleaning up.**

## Summary

- Two systems cannot be changed safely with two commands one after the other.
- Write the message into the same database, in the same transaction.
- A relay sends it and ticks it off. After a crash, it sends again.
- The receiver recognises doubles by the number.
- Watch the age of the oldest unsent message.

## Check yourself

> [!QUESTION] You save the order, and after that send the message. The server crashes in between. What is the result?
>
> - [ ] Neither of them has happened
> - [x] An order of which nobody learns
> - [ ] A message without an order
>
> The database has finished, and the message was never sent. Nobody notices it until the customer asks.

> [!QUESTION] What does the outbox guarantee?
>
> - [ ] Each message arrives exactly once
> - [ ] Each message arrives within a second
> - [x] No message is lost, but some can arrive twice
>
> If the relay crashes between sending and ticking off, it sends again. Therefore the receiver needs a protection against doubles.

> [!QUESTION] Why does the message go into the same database as the order?
>
> - [x] Because both can then be saved in one transaction
> - [ ] Because a broker is too expensive
> - [ ] So that the customer can read it
>
> A transaction only applies within one database. So either both are there or neither is.

> [!QUESTION] Which number tells you soonest that the relay is standing still?
>
> - [ ] The number of orders per day
> - [x] The age of the oldest unsent message
> - [ ] The size of the database
>
> It grows as soon as nothing is sent any more, even when there are only a few messages. The number of unsent ones alone says less.

**Next:** and how does a message get to another company? [Webhooks](/en/backend/webhooks/).

**Read more:** the [description of the pattern](https://microservices.io/patterns/data/transactional-outbox.html) by Chris Richardson.
