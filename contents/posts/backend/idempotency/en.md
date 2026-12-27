---
title: "Idempotency: Make Retries Safe"
description: "The network broke off. Was the payment made or not? With a key per wish, a client may ask as often as it likes, and money moves only once."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [api, idempotency, postgresql, backend]
draft: true
---

Amina presses "Pay". The train goes into a tunnel. No answer. Has she paid or not?

She presses again. Perhaps she has now paid twice. If she does not press, perhaps she has not paid at all. **From the outside, one cannot know**: the request can have got lost, or only the answer.

The solution is not a better network. It is an API to which one can say the same thing twice without anything bad happening. This is called **idempotent**.

You need [REST API Design](/en/backend/rest-api-design/) and [an API with PostgreSQL](/en/backend/connect-api-to-postgresql/).

## What does idempotent mean?

Doing it once or five times leads to the **same state**.

| Action | Idempotent? |
|---|---|
| "Set the light to off" | Yes |
| "Switch the light over" | No |
| `PUT /profile` with the new name | Yes |
| `DELETE /orders/7` | Yes, after the first time it is simply gone |
| `POST /payments` | **No.** Each time is a new payment |

HTTP has already decided this: `GET`, `PUT` and `DELETE` must be idempotent, and `POST` need not be. That is why browsers and proxies may repeat the first ones by themselves, but not `POST`.

Often it is enough to express something differently. "Add 10 to the stock" becomes "The stock is 45". But for a payment or an order, this does not work. Two equal orders can really both be meant.

## A key for each wish

So the client says: "This is the same **wish** as before." It makes up a random key when the person presses the button, and sends the same one with each repetition:

```text
POST /payments
Idempotency-Key: 3f0c2d1e-7a51-4c53-9a0e-6f1b2f0f4c11

{ "amount": 40 }
```

```mermaid title="The answer got lost"
sequenceDiagram
  participant C as Phone
  participant S as Server
  participant D as Database
  C->>S: Pay 40, key k-1
  S->>D: Payment + key + answer
  S--xC: 201 (lost in the tunnel)
  C->>S: Pay 40, key k-1
  S->>D: Do I know k-1? Yes
  S->>C: 201, the same answer as before
```

Many payment services work this way, for example [Stripe](https://docs.stripe.com/api/idempotent_requests). A standard for the header is being [prepared](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/).

## Build it

You need a table for the keys:

```sql
CREATE TABLE idempotency (
  user_id text, key text, fingerprint text NOT NULL,
  status int, body jsonb, created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
```

And the route:

```js title="payments.mjs"
app.post('/payments', async (req, res) => {
  const user = req.userId
  const key = req.get('Idempotency-Key')
  if (!key) return res.status(400).json({ title: 'Idempotency-Key is missing' })
  const fingerprint = createHash('sha256').update(JSON.stringify(req.body)).digest('hex')

  const db = await pool.connect()
  try {
    await db.query('BEGIN')
    // The second request with this key waits here until the first has finished
    const mine = await db.query(
      `INSERT INTO idempotency (user_id, key, fingerprint) VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING RETURNING key`, [user, key, fingerprint])

    if (mine.rowCount === 0) {
      await db.query('ROLLBACK')
      const { rows: [old] } = await db.query(
        'SELECT * FROM idempotency WHERE user_id = $1 AND key = $2', [user, key])
      if (old.fingerprint !== fingerprint) {
        return res.status(422).json({ title: 'This key was used for another request' })
      }
      return res.status(old.status).json(old.body)
    }

    const { rows: [payment] } = await db.query(
      'INSERT INTO payment (user_id, amount) VALUES ($1, $2) RETURNING id::int, amount',
      [user, req.body.amount])
    await db.query('UPDATE idempotency SET status = 201, body = $3 WHERE user_id = $1 AND key = $2',
      [user, key, payment])
    await db.query('COMMIT')
    res.status(201).json(payment)
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally {
    db.release()
  }
})
```

Now five requests **at the same moment** with the same key, then the same key with another amount, and then a new key:

```text
201 {"id":1,"amount":40}
201 {"id":1,"amount":40}
201 {"id":1,"amount":40}
201 {"id":1,"amount":40}
201 {"id":1,"amount":40}
422 {"title":"This key was used for another request"}
201 {"id":2,"amount":40}
```

In the table, there are exactly two payments.

## Why exactly like this?

**The insertion decides, and not a question before it.** "Is the key there? No? Then pay" has a gap: two requests can both hear "no". With the `PRIMARY KEY`, only one can win. The others wait until the first has finished its transaction.

**Key, payment and answer are in one transaction.** If the server crashes in the middle, all three are gone, and the next attempt begins from the start. If the key were saved first and separately, there would be a key without a payment, for ever.

**The fingerprint** finds mistakes in the client. Somebody uses the same key for another amount. That must not silently return the old answer.

**The user belongs to it.** Otherwise somebody could guess the key of another person and get their answer.

## If somebody else does the work

It gets harder if the payment is not in your database but with a payment service. You cannot include a foreign server in your transaction. Then:

1. Save "I intend to pay, key k-1" and finish the transaction.
2. Call the service, and give it **your key** along. It has to be idempotent too.
3. Save the result.

If you crash between 2 and 3, a clean-up job finds the unfinished one and calls again with the same key. The service answers: "I have already done that."

So idempotency has to go through the whole chain. One link without it, and the guarantee is broken there.

## Not only for payments

Everywhere something can arrive twice, you need the same idea:

- **[Queues](/en/backend/background-jobs-and-queues/)** deliver "at least once". The worker has to be able to deal with doubles.
- **[Webhooks](/en/backend/webhooks/)** are sent again if you do not answer in time.
- **[Pipelines](/en/data-engineering/safe-reruns/)** are started again after an error.
- **Double clicks.** Switching off the button helps, but it is not a protection.

Often there is a **natural key** and you need no extra table: `UNIQUE (order_id)` in the table of invoices. A second invoice for the same order is then impossible.

## How long do you keep the keys?

As long as somebody could repeat it. For an app, 24 hours are common. Delete old ones with a nightly job, and write in the documentation how long they are valid.

And which answers do you save? Success, and clear refusals such as "card refused". But not a `503` because your database was away. The client **should** try that again and get a real result.

## In the client

- Make the key **when the person decides**, and not at each attempt. A new key with each repetition makes everything useless. This is the most frequent mistake.
- Keep it until an answer has come, also when the app is restarted.
- Repeat with [pauses](/en/backend/timeouts-retries-backoff/).
- For a really new wish, a new key.

## Common mistakes

- **Asking first and then inserting.**
- **A new key for each attempt.**
- **Saving the key in memory**, with two servers.
- **Saving temporary errors** as the final answer.
- **Trusting that the button is grey after a click.**

## Summary

- After a broken connection, nobody can know what happened. So it must be possible to repeat it safely.
- Idempotent means: several times has the same effect as once.
- The client makes up a key for each wish, and the server remembers the answer to it.
- Key and action belong in the same transaction, and the insertion decides who is first.
- The whole chain must be able to do it, including foreign services.

## Check yourself

> [!QUESTION] The client gets no answer to a `POST`. What does it know?
>
> - [ ] The request did not arrive
> - [ ] The server has carried it out
> - [x] Nothing for certain, both are possible
>
> The request or the answer can have got lost. From the outside, both look the same. So it has to be safe to ask again.

> [!QUESTION] Why is `SELECT` first and then `INSERT` not enough?
>
> - [x] Two requests can both see that the key is missing
> - [ ] `SELECT` is too slow
> - [ ] The database forgets the key in between
>
> Between the question and the insertion, there is time. With a primary key, the database decides, and only one can win.

> [!QUESTION] When does the app make a new key?
>
> - [ ] With every attempt
> - [x] When the person really wants to pay again
> - [ ] Once at the installation
>
> The key stands for the wish. All repetitions of the same wish carry the same key, so that the server recognises them.

> [!QUESTION] The database was away for a moment, and the server answered 503. Do you save this answer under the key?
>
> - [ ] Yes, every answer has to be saved
> - [ ] Yes, but only for an hour
> - [x] No, the next attempt should really try it
>
> Otherwise the client would get the old error again and again, although everything works. Save only final results.

**Next:** so far, everything was REST. When is something else better? [REST, GraphQL or gRPC](/en/backend/rest-graphql-grpc/).

**Read more:** how [Stripe](https://docs.stripe.com/api/idempotent_requests) describes it for its users.
