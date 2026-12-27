---
title: "Domain Modelling: Put Business Rules in One Place"
description: "A booking with minus one seat, euros added to dollars, a cancelled order that is sent: build your objects so that such states cannot exist at all."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [backend, domain-modelling, design, javascript]
draft: true
---

In the database of a course provider, there is a course with 12 seats and 13 bookings. How did the thirteenth get in? In the web form, there is a check. But the import from a spreadsheet does not know it.

If a rule has to be checked by everybody who changes something, somebody will forget it. **Domain modelling** means building the rules **into the things themselves**, so that nobody can get past them. The "domain" is simply the field that your software is about: courses, parcels, loans.

You need [Organise a Backend](/en/backend/organise-a-backend/).

## First the words

Before you write code, listen to the people who do the work. How do **they** speak?

> "A customer reserves a seat. When the course is full, they go on the waiting list. When it has begun, the booking is closed."

In this, there is nearly everything: **course, seat, waiting list**, **reserve, close**, and two rules. Use exactly these words in the code. If the office says "reserve" and your method is called `addEntry`, you have to translate in every conversation, and mistakes happen there.

If a word means two things, that is an important discovery. For the sales team, a "customer" is somebody who has asked. For accounting, it is somebody who has paid. These are then two different things in the code, in two modules. In [domain-driven design](https://martinfowler.com/bliki/DomainDrivenDesign.html), such an area with its own language is called a **bounded context**.

## An object that protects itself

```js title="booking.mjs"
export class Booking {
  #seats = new Map()
  #status = 'open'

  constructor(id, { capacity }) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('A course needs at least one seat')
    this.id = id
    this.capacity = capacity
  }

  get free() { return this.capacity - this.#seats.size }

  reserve(person) {
    if (this.#status !== 'open') throw new Error('Booking is closed')
    if (this.#seats.has(person)) throw new Error(`${person} already has a seat`)
    if (this.free === 0) throw new Error('No seat is free')
    this.#seats.set(person, 'reserved')
  }

  close() { this.#status = 'closed' }
}
```

```js
const course = new Booking('python-1', { capacity: 2 })
course.reserve('Amina')   // ok
course.reserve('Amina')   // Amina already has a seat
course.reserve('Tom')     // ok
course.reserve('Lin')     // No seat is free
```

`#seats` is **private**. From outside, nobody can write into it. The only way leads through `reserve`, and there are the rules. The web form, the import and the support script all have to go through the same door.

A sentence that must always be true, such as "never more bookings than seats", is called an **invariant**. Write them down first. They are the heart of the model.

Compare that with an object that has only fields, and with `course.seats.push(…)` in seven places. The rules are then somewhere, and nobody knows whether they are complete.

## Small values with rules

A price is not just a number:

```js title="money.mjs"
export class Money {
  constructor(cents, currency) {
    if (!Number.isInteger(cents)) throw new Error('Cents must be a whole number')
    this.cents = cents
    this.currency = currency
    Object.freeze(this)
  }

  plus(other) {
    if (other.currency !== this.currency) throw new Error(`Cannot add ${other.currency} to ${this.currency}`)
    return new Money(this.cents + other.cents, this.currency)
  }

  toString() { return `${(this.cents / 100).toFixed(2)} ${this.currency}` }
}
```

```js
String(new Money(1999, 'EUR').plus(new Money(1, 'EUR')))   // 20.00 EUR
new Money(1999, 'EUR').plus(new Money(100, 'USD'))         // Cannot add USD to EUR
```

This is a **value object**. Two euros are two euros; it does not matter which. It never changes: `plus` returns a new one. Good candidates are money, email address, period, weight, coordinates.

| | Entity | Value object |
|---|---|---|
| Example | A course, a customer | 20 euros, a period |
| When are two the same? | Same id | Same content |
| Does it change? | Yes, over time | No, a new one is made |

The gain: whoever gets a `Money` does not have to check again whether it is valid. It could not have come into being otherwise.

(`toFixed(2)` fits euros. Some currencies have no cents, and others have three digits. For showing it, use `Intl.NumberFormat`.)

## States that cannot exist

Look at this order:

```js
{ paid: true, sent: false, cancelled: true, trackingNumber: 'X1' }
```

Paid, cancelled, not sent, but with a tracking number? Four fields allow many combinations, and most of them are nonsense. Better is **one** status with the data that belong to it. In [TypeScript](/en/programming/typescript-basics/), you can even describe it so that the wrong one cannot be written at all:

```ts
type Order =
  | { status: 'open' }
  | { status: 'paid'; paidAt: Date }
  | { status: 'sent'; paidAt: Date; trackingNumber: string }
  | { status: 'cancelled'; reason: string }
```

And draw which steps are allowed:

```mermaid title="The life of an order"
stateDiagram-v2
  [*] --> open
  open --> paid: pay
  open --> cancelled: cancel
  paid --> sent: send
  paid --> cancelled: cancel and refund
  sent --> [*]
  cancelled --> [*]
```

Show this picture to somebody from the office. In five minutes, you will hear: "But what if a parcel comes back?" This question is cheap now, and expensive in three months.

## What belongs together?

If two people take the last seat at the same moment, both see "one free". The object cannot prevent that alone, because there are two copies of it in memory. The database has to help.

So decide what must be saved **together** as one unit: here the course with its seats. This is called an **aggregate**. Load it as a whole, change it, and save it as a whole, in one [transaction](/en/databases/transactions-and-isolation/), with a lock or a version number:

```sql
UPDATE course SET data = $2, version = version + 1
WHERE id = $1 AND version = $3
```

If no row was changed, somebody was faster. Load it again and repeat.

Keep aggregates **small**. "The customer with all their orders of ten years" is much too large. Between aggregates, only store the id.

And let the database keep the simplest rules too: `UNIQUE (course_id, person_id)`, `CHECK (capacity > 0)`, `NOT NULL`. It is the last wall.

## When not to?

If your app only saves and shows data, such as a list of addresses, all this is too much. Then a form, a [check of the input](/en/backend/validating-input/) and a table are enough.

A good sign that it is worth it: people say "except when …", "only if …", "but not after …". And even then, it is worth it only for the part that makes your product special. For login or invoices, there are finished solutions.

## Common mistakes

- **Starting with tables.** They describe how something is stored, and not what is allowed.
- **Empty objects with `setStatus()`.** Anybody can set anything.
- **Technical words** such as `DataManager` or `processItem`. Nobody in the office knows them.
- **Copying the names of the patterns** without having a rule that needs protection.
- **Checking only in the form.**

## Summary

- Use the words of the people who know the subject.
- Put rules into the object, and leave only doors that check them.
- Small values such as money check themselves and never change.
- Build states so that nonsense cannot be expressed.
- Save together what must be right together, and let the database help.

## Check yourself

> [!QUESTION] Why is `#seats` private?
>
> - [x] So that nobody can get past the rules in `reserve`
> - [ ] So that hackers cannot read it
> - [ ] So that it needs less memory
>
> If everybody could write into it, each place would have to check the rules itself. The import from the example would have been possible again.

> [!QUESTION] Which of these is a value object?
>
> - [ ] A customer
> - [ ] An order
> - [x] A period from 3 to 9 May
>
> Two periods with the same dates are the same. A customer stays the same person, even if the name and address change.

> [!QUESTION] An order has the fields `paid`, `sent` and `cancelled`, each true or false. What is the disadvantage?
>
> - [ ] Three fields need too much space
> - [x] Combinations are possible that make no sense
> - [ ] Databases do not know true and false
>
> "Cancelled and sent" can be stored, although it must not exist. One status with clear steps leaves out such cases.

> [!QUESTION] Two people reserve the last seat in the same moment. Is the check in `reserve` enough?
>
> - [ ] Yes, it runs in both cases
> - [ ] Yes, if the server is fast enough
> - [x] No, saving also needs a lock or a version number
>
> Both have loaded a copy with one free seat. Only the database sees both and can refuse the second.

**Next:** how do you bring old code into such a form without breaking it? [Refactoring](/en/programming/refactoring/).

**Read more:** Martin Fowler on [domain-driven design](https://martinfowler.com/bliki/DomainDrivenDesign.html).
