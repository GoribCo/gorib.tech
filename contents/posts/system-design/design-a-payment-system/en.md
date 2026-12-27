---
title: "Design a Payment System"
description: "Never charge twice, never lose a cent, and be able to explain every amount two years later. An account book, a state for each payment, and a comparison every night."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, payments, consistency, interview]
draft: true
---

With a feed, nobody notices if a post is missing. With a payment system, somebody notices **every** cent. And the most unpleasant case is not "refused". It is: "We do not know."

You send the card payment to the provider. After 30 seconds: no answer. Did the customer pay? If you try again, they may pay twice. If you do not, they may get goods without paying.

This design is about living with "we do not know". We use the [method in seven steps](/en/system-design/system-design-method/), and you need [Idempotency](/en/backend/idempotency/).

> [!NOTE]
> This is a learning design. Real payment systems fall under laws and rules that depend on the country. For a real one, get advice from people who know them.

## 1. What must it do?

We are a marketplace: customers pay, we keep a fee, and the shops get the rest.

- Accept a payment by card.
- Pay back, in full or in part.
- Pay out to the shops once a week.
- Be able to say at any time who is owed how much, and why.

**Not included:** handling card numbers ourselves. See below.

## 2. How well?

1. **Correct.** Before everything else.
2. **Traceable.** Nothing is ever changed or deleted.
3. **Available**, but in doubt rather "Please wait a moment" than wrong.
4. Fast? Some seconds are fine. People are used to it.

## 3. How much?

100,000 payments a day are about one per second, and at the peak perhaps 20. **One** PostgreSQL is easily enough. We do not need to divide anything.

That is typical: with money, the amount is rarely the problem. That is why you may choose the strictest settings without worrying about the speed.

## 4. The account book

The beginner's mistake is a column `balance` that is changed. If it says 4,850 and should be 5,000, nobody can find out why.

Accountants solved this over 500 years ago: **double-entry bookkeeping**. Nothing is changed. Each movement is written down, and always from somewhere **to** somewhere. The sum of each transfer is **zero**.

```sql title="ledger.sql"
CREATE TABLE account (id text PRIMARY KEY, currency text NOT NULL);
CREATE TABLE transfer (
  id         uuid PRIMARY KEY,
  reason     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE entry (
  transfer_id uuid NOT NULL REFERENCES transfer,
  account_id  text NOT NULL REFERENCES account,
  amount      bigint NOT NULL CHECK (amount <> 0),   -- in the smallest unit
  PRIMARY KEY (transfer_id, account_id)
);
```

Amounts are [whole numbers](/en/programming/why-0-1-plus-0-2-is-not-0-3/) in the smallest unit: 50.00 euros are 5000. Careful: not every currency has two decimal places. The yen has none, and the Kuwaiti dinar has three.

```js title="ledger.mjs"
export async function book(id, reason, entries) {
  const sum = entries.reduce((total, [, amount]) => total + amount, 0)
  if (sum !== 0) throw new Error('Entries must add up to zero')

  const db = await pool.connect()
  try {
    await db.query('BEGIN')
    const { rowCount } = await db.query(
      'INSERT INTO transfer (id, reason) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, reason])
    if (rowCount === 1) {
      for (const [account, amount] of entries) {
        await db.query('INSERT INTO entry VALUES ($1, $2, $3)', [id, account, amount])
      }
    }
    await db.query('COMMIT')
    return rowCount === 1            // false: this was already booked
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally {
    db.release()
  }
}
```

A customer pays 50 euros. 48.50 are for the shop, and 1.50 is our fee:

```js
await book(id, 'order 7 paid', [
  ['provider', -5000],     // the provider owes us this
  ['shop:7',    4850],     // we owe this to the shop
  ['fees',       150],     // our income
])
```

Tested: the same call five times at once booked **exactly once** (`true, false, false, false, false`). An attempt with entries that do not add up to zero was refused. After a full refund:

```text
fees       150
provider     0
shop:7    -150
total        0
```

You see the business rule at once: the shop now owes us 1.50, because we keep the fee. Whether that is right is a decision by the business. But it is **visible**, and not hidden in a calculation.

A balance is now the sum of the entries. If this becomes slow, save intermediate sums, but the entries remain the truth. And take the right to `UPDATE` and `DELETE` on this table away from the app. A mistake is corrected by a **counter-booking**.

## 5. The way of a payment

```mermaid title="'Unknown' is a state of its own"
stateDiagram-v2
  [*] --> created
  created --> sent: to the provider
  sent --> paid: confirmed
  sent --> refused: refused
  sent --> unknown: no answer
  unknown --> paid: asked, yes
  unknown --> refused: asked, no
  paid --> refunded: paid back
  refused --> [*]
```

1. **Save** the payment with a number of its own, status `created`. **Before** anybody else is asked.
2. Send it to the provider, with **our number as the idempotency key**.
3. Answer? Change the status and write the entries, in **one** transaction.
4. No answer? Status `unknown`. **Not** "failed".

A worker takes care of the unknown ones: it asks the provider "What happened to our number X?", or sends it again with the **same** key. Both are safe. In addition, the provider sends a [webhook](/en/backend/webhooks/). Whichever comes first wins, and the second finds everything done.

What does the customer see? "We are checking your payment. You will get an email." Not "Error, please try again". That is an invitation to pay twice.

Changes of status go only in one direction and only from the right state:

```sql
UPDATE payment SET status = 'paid'
WHERE id = $1 AND status IN ('sent', 'unknown');
```

If no row was changed, somebody else was faster.

### Card numbers: do not touch

Whoever saves or passes on card numbers has to meet the strict rules of the [PCI standard](https://www.pcisecuritystandards.org/) in full. So let the customer enter the card into a field that comes **from the provider** (a page of its own or an embedded one). You only get a token. A small part of the rules remains for you even then.

## 6. Where does it break?

| What happens | What saves us |
|---|---|
| The customer clicks twice | One payment per order: `UNIQUE (order_id)` for open and paid ones |
| Our server crashes after sending | The status is `sent`. The worker asks |
| The webhook comes twice | The status change works only once |
| The webhook never comes | The worker asks after 5 minutes |
| Two refunds at the same time | Lock the payment, and check the sum of the refunds |
| The provider is down | `503` and "Please later", perhaps a second provider for **new** payments |

> [!WARNING]
> Never send a payment with status `unknown` to a **second** provider. The first may have charged it. Only after a clear "no" is a new attempt allowed.

## 7. Trust nobody, not even yourself

Every night: the **reconciliation**. The provider supplies a file with everything that it has booked. Compare each line with your account book:

- With them and with us, the same amount: good.
- Only with them: we have missed a payment. The customer has paid and gets nothing!
- Only with us: we believe we have money that never came.
- Different amount: fees, currency, or a mistake.

Every difference becomes a case that a person looks at. In a new system, there are some in the first week, and each shows you a bug. A design without this step is not finished, no matter how good the rest is.

And three calculations that run all the time, with an alarm:

```sql
SELECT sum(amount) FROM entry;                                         -- must be 0
SELECT transfer_id FROM entry GROUP BY 1 HAVING sum(amount) <> 0;      -- must be empty
SELECT count(*) FROM payment
WHERE status = 'unknown' AND created_at < now() - interval '1 hour';   -- should be 0
```

(With several currencies, calculate the sum per currency. Never add euros to yen.)

**Paying out** is the most dangerous part, because the money is then really gone. A second person confirms large sums. A new bank account has a waiting time. And there is an upper limit per day.

## Common mistakes

- **A column `balance` that is overwritten.**
- **Treating a timeout as a refusal.**
- **Amounts as decimal numbers.**
- **Relying only on webhooks.**
- **No reconciliation**, "because our code is right".

## Summary

- Correct and traceable come before fast. The amounts are usually small.
- Every movement is written into the account book as a transfer that adds up to zero, and is never changed.
- "Unknown" is a state of its own. Ask, or repeat with the same key.
- Card numbers stay with the provider.
- Compare with the provider every night.

## Check yourself

> [!QUESTION] The provider does not answer. Which status does the payment get?
>
> - [ ] Refused
> - [ ] Paid
> - [x] Unknown
>
> Both others would be a guess. In the state "unknown", a worker asks until there is a clear answer.

> [!QUESTION] An entry in the account book is wrong. How do you correct it?
>
> - [x] With a further booking that balances it
> - [ ] With `UPDATE`
> - [ ] Delete it and write it anew
>
> The mistake and the correction remain visible. Two years later, one can still see what happened.

> [!QUESTION] What does "the sum of all entries is zero" show?
>
> - [ ] That we have no profit
> - [x] That no money appeared or disappeared in the books
> - [ ] That all customers have paid
>
> Each amount comes from an account and goes to another. If the sum is not zero, there is a mistake somewhere, and you know it at once.

> [!QUESTION] The nightly comparison finds a payment that only the provider knows. What does it mean?
>
> - [ ] Nothing, it can be ignored
> - [ ] The provider is wrong
> - [x] A customer was charged and we do not know about it
>
> This is one of the worst cases for the customer. Without reconciliation, you would only learn of it through a complaint.

**Next:** things that move, and two people who want the same car: [Design a Ride-Hailing App](/en/system-design/design-a-ride-hailing-app/).

**Read more:** the basics of [transactions](/en/databases/transactions-and-isolation/) and the [outbox](/en/backend/outbox-pattern/), on which this design rests.
