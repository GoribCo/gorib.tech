---
title: "Design a Chat App"
description: "Messages must arrive, once and in order, also for somebody whose phone is off. A design in seven steps, with a tested heart of forty lines."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, chat, websockets, interview]
draft: true
---

"Are you coming?" You press "Send", and the train goes into a tunnel. Did it arrive? You press again. On the other side, "Are you coming?" now stands there twice, or not at all, or after the answer.

A chat seems simple: text from A to B. The difficulty is in four words: **arrive, once, in order**. And that with phones that are offline half of the time.

We use the [method in seven steps](/en/system-design/system-design-method/).

## 1. What must it do?

- Two people, or a group with up to 200, write to each other.
- Whoever was offline gets everything afterwards.
- One sees "sent", "delivered" and "read".
- Several devices per person show the same.

**Not included:** calls, search, groups with 100,000 members (that is a [feed](/en/system-design/design-a-news-feed/) and no longer a chat).

## 2. How well?

1. **No message gets lost.** If "sent" is shown, it is safe.
2. **The order in a chat is the same for everybody.** Between different chats, it does not matter.
3. **Quick:** under half a second if both are online.
4. **Private.**

## 3. How much?

- 10 million people a day, each sending 40 messages: 400 million a day, about 4,600 per second, at the peak perhaps 20,000.
- One message with everything has 300 bytes: 120 GB a day, 44 TB a year.
- At the peak, 2 million people are connected at the same time. With 50,000 connections per server, that is 40 servers.

What follows from this? **Writing** is the large part, unlike in most apps. 44 TB a year do not fit into one database for long, so we have to [divide](/en/system-design/sharding/). And there are many open connections.

The first version for 10,000 people? **One** server and **one** PostgreSQL. The heart below is the same.

## 4. Interface and data

Between app and server, a [WebSocket](/en/system-design/polling-sse-websockets/), because both sides send often:

```text
→ { "type": "send", "chatId": 1, "clientId": "0193…", "text": "Are you coming?" }
← { "type": "sent", "clientId": "0193…", "number": 52 }
← { "type": "message", "chatId": 1, "number": 53, "from": 9, "text": "Five minutes!" }
→ { "type": "read", "chatId": 1, "upTo": 53 }
```

```sql title="chat.sql"
CREATE TABLE chat (
  id          bigint PRIMARY KEY,
  last_number bigint NOT NULL DEFAULT 0
);
CREATE TABLE message (
  chat_id   bigint NOT NULL REFERENCES chat,
  number    bigint NOT NULL,
  sender_id bigint NOT NULL,
  client_id uuid NOT NULL,
  text      text NOT NULL,
  sent_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (chat_id, number),
  UNIQUE (chat_id, sender_id, client_id)
);
CREATE TABLE member (
  chat_id   bigint NOT NULL REFERENCES chat,
  user_id   bigint NOT NULL,
  delivered bigint NOT NULL DEFAULT 0,   -- up to which number?
  read      bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (chat_id, user_id)
);
```

There are three ideas in it.

**A number per chat.** Not the time, because [clocks lie](/en/system-design/consistency-models/). Each chat counts 1, 2, 3, … So the order is clear, and everybody notices a **gap**: after 51 comes 53? Then fetch 52.

**An id from the app** (`client_id`). It is made up once, when you press "Send". If the app sends again because of the tunnel, it is the same. So the server [recognises](/en/backend/idempotency/) the double.

**"Read" is one number**, and not a tick for each message. "Amina has read up to 53." In a group with 200 people and 1,000 messages, that is 200 numbers instead of 200,000 ticks.

## 5. The heart

```js title="chat.mjs"
import { pool } from './pool.mjs'

export async function sendMessage({ chatId, senderId, clientId, text }) {
  const db = await pool.connect()
  try {
    await db.query('BEGIN')
    const { rows: [chat] } = await db.query(
      'UPDATE chat SET last_number = last_number + 1 WHERE id = $1 RETURNING last_number', [chatId])
    const { rows: [message] } = await db.query(
      `INSERT INTO message (chat_id, number, sender_id, client_id, text)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (chat_id, sender_id, client_id) DO NOTHING RETURNING number`,
      [chatId, chat.last_number, senderId, clientId, text])
    if (message) { await db.query('COMMIT'); return message.number }

    await db.query('ROLLBACK')               // sent twice: give the number of the first
    const { rows: [first] } = await db.query(
      'SELECT number FROM message WHERE chat_id = $1 AND sender_id = $2 AND client_id = $3',
      [chatId, senderId, clientId])
    return first.number
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally {
    db.release()
  }
}
```

Tested with 50 messages from three people at the same time, and then one that was sent three times at once:

```text
same one 3 times [ '51', '51', '51' ]
{ n: 51, min: 1, max: 51 }
```

51 messages, numbers 1 to 51, no gap, no double. The `UPDATE` on the chat locks this one row, so that two messages in the **same** chat go one after the other. Different chats do not disturb each other. That is exactly what we wanted.

Only **after** the `COMMIT` does the app get "sent".

### The way of a message

```mermaid title="Save first, then distribute"
sequenceDiagram
  participant A as Amina
  participant S1 as Server 1
  participant D as Database
  participant V as Pub/sub
  participant S2 as Server 2
  participant T as Tom
  A->>S1: send (clientId)
  S1->>D: Number 52, saved
  S1->>A: sent, 52
  S1->>V: Chat 1: 52
  V->>S2: Chat 1: 52
  S2->>T: message 52
  T->>S2: delivered up to 52
```

Tom's connection is on another server. So the message goes through a common channel. If it is lost there, nothing bad happens, because it is in the database.

### Whoever was away

When the app connects again, it says for each chat which number it has last: "Chat 1: 47." The server sends everything after it:

```sql
SELECT number, sender_id, text FROM message
WHERE chat_id = $1 AND number > $2 ORDER BY number LIMIT 200;
```

This **one** query solves the tunnel, the switched-off phone, the new device and lost distribution. That is the most important idea of this design: quick distribution is only a **convenience**. Fetching by number is the safety.

If the app is closed, a [push message](/en/system-design/design-a-notification-system/) is sent. It only wakes it up.

## 6. Where does it break?

**Two million connections.** Servers that only hold connections, separate from those that process messages. So one can be renewed without the other. If one of them dies, 50,000 apps connect elsewhere, after a random pause.

**Too much data for one database.** Shard key: `chat_id`. All messages of a chat lie together, and every query of the heart has this key. "All chats of Amina" is a second, small table, divided by `user_id`. With such amounts, many take a database such as Cassandra or ScyllaDB, which is built for a lot of writing. The table remains the same in principle.

**A very lively group.** The counter of one chat is one row, and allows perhaps some hundred messages per second. For people who write by hand, that is plenty.

**"Is typing …" and "online".** Send them through the channel, but **never save** them. If one is lost, nobody notices. And "online" is dear: whoever comes online with 300 contacts creates 300 messages. So calculate it only for the chats that are open on the screen at the moment.

**Pictures.** Not through the chat. Upload to the [object storage](/en/system-design/object-storage/), and send the address.

## 7. And privacy?

With what we have built, the operator can read everything. With **end-to-end encryption**, only the devices can. The server passes on what it cannot read.

This changes the design: search only works on the device. A new device does not automatically have the old messages. Push texts must be decrypted on the device. And in groups, the keys have to change when somebody leaves.

**Never build this yourself.** There are open, tested protocols: the one by [Signal](https://signal.org/docs/), and [MLS](https://www.rfc-editor.org/rfc/rfc9420.html) for groups.

Even with encryption, the operator knows **who** writes to **whom** and **when**. That is a lot. Keep it as briefly as possible.

And plan from the beginning: blocking people, reporting messages, and deleting an account.

## Summary of the decisions

| Decision | Because | Price |
|---|---|---|
| Number per chat | Clear order, gaps are noticed | One row is locked briefly |
| Id from the app | Sending again is safe | One index more |
| Save, then distribute | Nothing gets lost | Some milliseconds |
| Fetch from number X | One way for all failures | The app has to remember the number |
| Shard by chat | All queries hit one shard | "My chats" needs a table of its own |

## Common mistakes

- **Ordering by the time of the phone.**
- **Confirming before it is saved.**
- **Relying on the open connection** as the only way.
- **A tick for each message and person.**
- **Beginning with 40 servers.**

## Summary

- A chat is a numbered list per conversation, and everybody remembers how far they have got.
- An id from the app makes sending again harmless.
- Distribution over open connections is for speed, and fetching by number is for safety.
- Divide by chat, so that everything that belongs together stays together.
- End-to-end encryption changes the design, so decide early, and use a tested protocol.

## Check yourself

> [!QUESTION] The app does not get a "sent" and sends the message again. Why does it not appear twice?
>
> - [ ] The server compares the texts
> - [x] It has the same `clientId`, and the database allows it only once
> - [ ] The second one is thrown away after a minute
>
> Comparing texts would be wrong, since one may well write "Yes" twice. The id belongs to one press of the button.

> [!QUESTION] Tom's phone receives message 53, but the last one was 51. What does the app do?
>
> - [x] It asks for everything after 51
> - [ ] It shows 53 and ignores the gap
> - [ ] It deletes the chat and loads it anew
>
> The gap shows that something is missing. With the number, it can fetch exactly that.

> [!QUESTION] The pub/sub channel is down for one minute. Which messages are lost?
>
> - [ ] All from this minute
> - [ ] Those to groups
> - [x] None, they are in the database and are fetched afterwards
>
> The message is saved before it is distributed. The channel only determines how quickly it appears.

> [!QUESTION] Why is `chat_id` a better shard key than `sender_id`?
>
> - [ ] It is shorter
> - [x] All messages of a conversation are together, and one opens a chat and not a sender
> - [ ] There are fewer chats than people
>
> With `sender_id`, opening a group with 200 members would have to ask many shards and sort the results.

**Next:** one message to 200 people is a chat. To 20 million, it is a feed: [Design a News Feed](/en/system-design/design-a-news-feed/).

**Read more:** the [documents by Signal](https://signal.org/docs/) about how messages are encrypted.
