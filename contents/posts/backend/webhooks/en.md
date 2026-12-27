---
title: "Webhooks: Send and Receive Events"
description: "Instead of asking every minute, let yourself be called. Receive webhooks so that nobody can forge them and nothing gets lost, and send them so that others trust you."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [webhooks, api, security, backend]
draft: true
---

Your shop needs to know when a payment has gone through. You could ask the payment service every ten seconds: "Paid yet?" That is 8,640 questions a day for one order, and the answer is nearly always no.

The other way is better: **"Call me when something happens."** You give the service an address, and it sends you a `POST` when there is news. This is a **webhook**: an API the other way round.

You need [HTTP](/en/backend/http-for-backend-developers/) and [Encryption, Hashing and Signing](/en/security/encryption-hashing-signing/).

## The three difficulties

A webhook is a normal request. That is why it is so popular, and that is why three questions arise:

1. **Is it genuine?** Your address is public. Anybody can send `{"type":"order.paid"}` to it.
2. **What if I am away at that moment?** Your server is just being restarted.
3. **What if it comes twice**, or in the wrong order?

## Receive

```mermaid title="Check, note, answer, and only then work"
sequenceDiagram
  participant P as Payment service
  participant S as Your server
  participant D as Database
  P->>S: POST /webhooks/payments, signed
  S->>S: Is the signature right?
  S->>D: Save it (number = primary key)
  S->>P: 204, within milliseconds
  S->>D: Later: a worker does the work
```

### 1. Check the signature

Sender and receiver share a secret. The sender calculates an HMAC from number, time and content, and sends it along. You calculate the same and compare:

```js title="webhook.mjs"
import { createHmac, timingSafeEqual } from 'node:crypto'

export function sign(secret, id, time, body) {
  return 'v1,' + createHmac('sha256', Buffer.from(secret, 'base64')).update(`${id}.${time}.${body}`).digest('base64')
}

export function verify(secret, headers, body, now = Date.now() / 1000) {
  const { 'webhook-id': id, 'webhook-timestamp': time, 'webhook-signature': given = '' } = headers
  if (!(Math.abs(now - Number(time)) <= 300)) return false  // too old, or not a number
  const expected = Buffer.from(sign(secret, id, time, body))
  return given.split(' ').some(one => {
    const received = Buffer.from(one)
    return received.length === expected.length && timingSafeEqual(received, expected)
  })
}
```

These headers follow [Standard Webhooks](https://www.standardwebhooks.com/), an open agreement that several providers use. Others have their own names, but the same idea. Tested with a real message, a changed one, and one that is ten minutes old:

```text
true
false
false
```

Three details are important:

- **The time is signed too.** Otherwise somebody who has recorded a genuine message could send it again a month later.
- **`timingSafeEqual`** instead of `===`, so that nobody can guess the signature from the time that the comparison takes.
- **Several signatures** are allowed, separated by a space. So the sender can change the secret without a gap.

> [!IMPORTANT]
> The signature is calculated from the **exact bytes**. If your framework first reads the JSON and you write it again, a space can be different, and nothing fits any more. So take the raw text: in Express with `express.raw({ type: 'application/json' })` for this one route.

### 2. Save first, then work

```js title="receive.mjs"
app.post('/webhooks/payments', express.raw({ type: 'application/json' }), async (req, res) => {
  const body = req.body.toString('utf8')
  if (!verify(process.env.WEBHOOK_SECRET, req.headers, body)) return res.status(401).end()

  await pool.query(
    `INSERT INTO webhook_event (id, payload) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [req.get('webhook-id'), body])
  res.status(204).end()
})
```

Answer **quickly**. Most senders wait only a few seconds, and then treat it as an error and send again. If you write an invoice, send an email and call another service first, you will be too slow one day, and do everything twice. The real work is done by a [worker](/en/backend/background-jobs-and-queues/).

`ON CONFLICT DO NOTHING` solves the doubles: the same number is saved only once.

### 3. Do not trust the order

"Paid" can arrive before "created", because the first attempt failed and was repeated. So take the message as a **hint** and fetch the current state yourself: "Something has changed with order 7. What does it look like now?" With that, neither the order nor a gap matters.

And because even good senders lose something now and then: compare **once a night**. Fetch all payments of the day through the normal API and see whether one is missing. Without this, you will find out from a customer.

## Send

Now you are the other side, and want to inform your customers' programs.

**Use an [outbox](/en/backend/outbox-pattern/).** The message is saved together with the change, and a worker sends it. Never directly from the request of a user: a slow foreign server would slow down yours.

**Try again, with growing pauses:** after 1 minute, 5 minutes, 30 minutes, 2 hours, and so on, for one to three days. After that, mark the address as broken and tell the customer. A page with "last deliveries" and a button "send again" saves you half of the support requests.

**A short time limit**, such as 10 seconds, and success only with a status from `200` to `299`.

**A number that stays the same** with all attempts. Otherwise the receiver cannot recognise doubles.

**Little content.** `{"type":"order.paid","data":{"id":7}}` is often better than the whole order. The receiver fetches the rest with its normal rights. So nothing private lands at an address that was typed in wrongly.

### The danger that many overlook

People type in **any address they like**, and your server calls it. What if somebody enters `http://localhost:5432` or the internal address of your cloud? Then a stranger uses your server to look into your network. This is called **SSRF**.

- Only `https`.
- Resolve the name, and refuse private and internal addresses (`10.…`, `192.168.…`, `127.…`, `169.254.…`, and the same for IPv6). Connect to exactly the address that you have checked.
- Do not follow redirects.
- Do not show the answer of the foreign server in full.
- Best of all: let this worker run in a network of its own that cannot get to anything internal.

## Try it on your own computer

The payment service cannot reach your laptop. Many have a command-line program that passes the messages on to you. Otherwise a **tunnel** helps, such as `cloudflared` or `ngrok`, which gives your computer a public address for some minutes. Do not leave it open.

And save some genuine messages as files. With them, you write [tests](/en/backend/testing-an-api/): a right one, one with a wrong signature, an old one, and the same one twice.

## Webhook or something else?

| Situation | Suits |
|---|---|
| Another company, now and then an event | Webhook |
| Your own services among each other | [Message broker](/en/backend/message-brokers/) |
| A browser wants news | Server-Sent Events or WebSocket |
| The receiver has no public address | Ask regularly |
| Thousands per second | A stream or a file to collect |

## Common mistakes

- **Not checking the signature**, "for the moment". Anybody can then order without paying.
- **Working first and answering afterwards.**
- **Assuming that each message comes once and in order.**
- **Calculating the signature from JSON that was written again.**
- **Calling any address** that somebody has entered.

## Summary

- A webhook is a request that comes to you when something happens.
- When receiving: check the signature, save, answer quickly, work later.
- Doubles and a wrong order are normal. The number and a look at the current state help.
- When sending: outbox, repetition, the same number, little content.
- Foreign addresses are dangerous for your own network.

## Check yourself

> [!QUESTION] Somebody finds out your webhook address and sends "order 7 has been paid". What protects you?
>
> - [ ] The address is long and nobody can guess it
> - [x] The signature, which cannot be calculated without the secret
> - [ ] HTTPS
>
> HTTPS protects the way, but anybody can open a connection. Addresses land in logs. Only the signature shows who wrote the message.

> [!QUESTION] Why do you answer before the work is done?
>
> - [x] Because the sender waits only briefly and otherwise sends again
> - [ ] Because the work is not important
> - [ ] Because the answer would otherwise be too large
>
> If it takes too long, the sender takes it for an error. Save the message safely, thank them, and do the work afterwards in peace.

> [!QUESTION] "Paid" arrives before "created". What is the best reaction?
>
> - [ ] Report an error to the sender
> - [ ] Throw it away
> - [x] Fetch the current state of the order and use that
>
> The order of messages is not guaranteed. If you take them as a hint to look, it does not matter which came first.

> [!QUESTION] Customers can enter an address to which you send webhooks. What do you have to prevent?
>
> - [ ] That two customers use the same address
> - [x] That your server calls internal addresses
> - [ ] That the address contains a hyphen
>
> Your server is inside your network and could reach things that are closed to the outside. So check where the name really leads.

**Next:** other programs should not only call you, but also act for your users: [OAuth 2.0 and OpenID Connect](/en/security/oauth-and-openid-connect/).

**Read more:** how [GitHub](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries) explains the check of the signature.
