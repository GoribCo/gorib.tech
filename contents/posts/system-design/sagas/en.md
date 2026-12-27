---
title: "Sagas: Transactions Across Services"
description: "Stock, payment and delivery each have their own database, so there is no ROLLBACK for all. How to undo in steps, how it survives a crash, and the question of what the customer sees in between. With code to try out."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, microservices, transactions, system-design]
draft: true
---

An order needs three things: reserve goods, charge the card, order the delivery. In one program with one database, this is a [transaction](/en/databases/transactions-and-isolation/): everything or nothing.

Now these are three services with three databases. The card has been charged, and then the delivery service says: "We don't deliver there." There is no `ROLLBACK` that takes the money back. Somebody has to do it, and it had better not be the customer on the phone.

## Why not one large transaction?

There is a procedure for this, *two-phase commit*: a coordinator asks everybody "Can you?", and only if all say yes does it say "Do it!". Between the two, everybody holds their locks and waits. If the coordinator dies just then, they wait for ever. In addition, everybody has to support it, and the card company does not.

It has its place inside databases. Between services, it is hardly used.

## The idea: many small ones, and a way back

A **saga** is a row of ordinary, small transactions. For each step, there is a step that makes its effect good again (*compensation*):

```mermaid title="Forwards, and if something fails, back again in reverse order"
flowchart LR
  A["Reserve<br/>stock"] --> B["Charge<br/>card"] --> C["Order<br/>delivery"] --> D["Done"]
  C -- "fails" --> E["Refund<br/>money"] --> F["Release<br/>stock"] --> G["Undone"]
```

The important difference: **a compensation is not an undo.** A rollback makes it as if nothing had ever happened. A refund is a second booking. The customer sees both on the statement. An email that has been sent cannot be called back, but only followed by a second one: "Sorry, …"

## A saga that survives a crash

The coordinator writes down after every step where it is. If the process dies, another one continues from there:

```python title="saga.py"
import json, sqlite3

db = sqlite3.connect("saga.db", isolation_level=None)
db.execute("CREATE TABLE IF NOT EXISTS saga (id TEXT PRIMARY KEY, step INT, state TEXT, data TEXT)")

def reserve(d):   print("  stock: reserved")
def release(d):   print("  stock: released")
def charge(d):
    if d["card"] == "empty": raise ValueError("card declined")
    print("  payment: charged")
def refund(d):    print("  payment: refunded")
def ship(d):
    if d["to"] == "moon": raise ValueError("no delivery there")
    print("  delivery: ordered")
def cancel(d):    print("  delivery: cancelled")

STEPS = [(reserve, release), (charge, refund), (ship, cancel)]

def save(id, step, state, data):
    db.execute("REPLACE INTO saga VALUES (?, ?, ?, ?)", (id, step, state, json.dumps(data)))

def run(id, data=None):
    row = db.execute("SELECT step, state, data FROM saga WHERE id = ?", (id,)).fetchone()
    step, state, data = (row[0], row[1], json.loads(row[2])) if row else (0, "forward", data)
    while state == "forward" and step < len(STEPS):
        try:
            STEPS[step][0](data)
            step += 1
        except ValueError as error:
            print("  !", error)
            state = "back"
        save(id, step, state, data)
    while state == "back" and step > 0:
        STEPS[step - 1][1](data)
        step -= 1
        save(id, step, state, data)
    print(id, "->", "done" if state == "forward" else "undone")
```

Four orders, tried out:

```text
o-1 (all fine)            stock reserved, payment charged, delivery ordered        -> done
o-2 (card empty)          stock reserved, ! card declined, stock released          -> undone
o-3 (to the moon)         stock reserved, payment charged, ! no delivery there,
                          payment refunded, stock released                         -> undone
o-4 (process dies after step 2, a new one takes over)
                          stock reserved, payment charged, … dies …,
                          delivery ordered                                         -> done
```

Look at the fourth line: nothing was charged twice, because the table says that step 2 is done.

But there is a small gap. What if the process dies **after** the card was charged, but **before** that was saved? Then the new one charges again. You cannot close this gap with a better order. The answer is that every step has to be **safe to repeat**: the call to the payment service carries a key (`o-4:charge`), and a second call with the same key does nothing. See [Idempotency](/en/backend/idempotency/). This applies to the compensations just as well.

## Who leads?

**Orchestration:** one place knows the whole process and tells the others what to do, as in our code.
**Choreography:** nobody leads. Each reacts to the [events](/en/system-design/event-driven-architecture/) of the others: "Goods reserved" → payment charges → "Paid" → delivery starts.

| | Orchestration | Choreography |
|---|---|---|
| Where is the process written? | In one place | Spread over all services |
| "Where is order 4711?" | One look | A search through many logs |
| Adding a step | Change one place | Possibly change several services |
| Dependence | The coordinator knows everybody | Only events are known |
| Good for | More than 3 steps, compensations, money | 2 to 3 steps, simple reactions |

If you are not sure, take orchestration for everything that has to be undone. With five services that react to each other, after a year nobody knows any more why something happens.

## In what order?

The order of the steps is a design decision, and it can save you much trouble:

1. First everything that **often fails** and is easy to undo: check, reserve.
2. Then the step after which there is no way back (*pivot*): the final charge.
3. After it, only things that **certainly work in the end**, and are repeated until they do: send the confirmation, update the statistics.

So you need a compensation only for the first part. Even better: use steps that are made for being undone. Card companies know "reserve" and "charge" as two separate steps. A reservation that is released is not even visible on the statement.

And sometimes the best compensation is a person. "Refund did not work five times" belongs in a list that somebody looks at in the morning, and not in an endless loop.

## What do others see in between?

This is the part that is most often forgotten. A transaction hides everything unfinished. A saga does **not**. For two seconds (or two hours), the order exists, but is not yet paid.

So:

- **Give the state a name:** `waiting for payment`, `being prepared`, `cancelled`. Not just "exists" or "does not exist".
- **Show it honestly.** "We are checking your payment" is better than "Order successful", followed by a cancellation.
- **Protect against changes in between.** If a saga is running for this order, a second one (such as "change the address") has to wait or be refused.
- **Reserve instead of deduct.** `available = in stock - reserved`. Otherwise two sagas take the last kettle.

Ask the experts what is allowed to be visible for how long. Often there has been a rule for it since the days of paper.

## Timeouts

What if a service does **not answer at all**? The step has neither worked nor failed. Then:

- Repeat, with pauses ([backoff](/en/backend/timeouts-retries-backoff/)). It is harmless, because it is safe to repeat.
- After a limit: turn round. The compensation must also be able to deal with the step **never having happened**. "Release a reservation that does not exist" is a success, and not an error.
- And it can arrive before the step itself, if messages overtake each other. Then the service has to remember: "For this id, nothing more may be reserved."

## Build it yourself?

For one process with three steps: yes, a table like the one above plus a job that looks for sagas that have got stuck.

If you have many of them, with waiting for days, timeouts and versions, look at programs for *durable execution* (Temporal, or the workflow services of the clouds). There you write the process as ordinary code, and the program saves each step. That takes a lot off your hands, and is one more system to run.

What you need in any case: a page that shows all running sagas, **how old** they are, and what they are waiting for. A saga that has been stuck for three days is an order for which nobody feels responsible.

## Do you need it at all?

First ask whether these steps really have to be in **separate** services. If reserving and ordering always belong together, one database with one transaction is simpler, faster, and always right. A large number of sagas between the same two services is a sign that the [border](/en/system-design/domain-driven-design/) is in the wrong place.

## Common mistakes

- **Only programming the good way.** The way back is half of the work.
- **Steps that must not be repeated.**
- **Compensations that can fail**, without anybody noticing.
- **Charging the card first**, and then checking whether the goods are there.
- **Keeping the state in memory** instead of in a table.
- **Telling the customer "successful"** while it is still running.

## Summary

- Across services, there is no shared rollback. A saga undoes with counter-steps.
- Save after every step, and make each step safe to repeat. Then it survives a crash.
- One coordinator is easier to understand than many reactions.
- First what often fails, then the point of no return, then what certainly works.
- In between, others see unfinished states. Give them names.

## Check yourself

> [!QUESTION] What is the difference between a compensation and a rollback?
>
> - [ ] None, only the name is different
> - [x] A compensation is a new action. The first one remains visible
> - [ ] A compensation is faster
>
> A refund is a second booking. Others may have seen the state in between and acted on it.

> [!QUESTION] The process dies directly after the card was charged, before that was saved. What protects the customer?
>
> - [x] The charge carries a key, and a second call with it does nothing
> - [ ] The table with the state
> - [ ] A faster computer
>
> The state is missing exactly at this moment. Only a step that is safe to repeat closes the gap.

> [!QUESTION] Which order is best?
>
> - [ ] Charge the card, check the stock, send the confirmation
> - [ ] Send the confirmation, charge the card, check the stock
> - [x] Reserve the stock, charge the card, send the confirmation
>
> What often fails and is easy to undo comes first. After the charge come only things that will work in the end.

> [!QUESTION] The compensation "release reservation" arrives, but there is no reservation with this id. What does the service do?
>
> - [ ] Report an error, so that the saga stops
> - [x] Report success, and remember that this id must not be reserved any more
> - [ ] Create a reservation and then delete it
>
> The aim has been reached: nothing is reserved. An error would only block the way back.

**Next:** instead of only the current state, you can also store everything that has happened. [Event Sourcing and CQRS](/en/system-design/event-sourcing-and-cqrs/).

**Read more:** the [saga pattern](https://microservices.io/patterns/data/saga.html) at microservices.io, with more variants.
