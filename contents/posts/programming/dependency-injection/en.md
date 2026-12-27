---
title: "Dependency Injection Without a Framework"
description: "A complicated name for a simple habit: do not fetch what you need, but have it given to you. Then code can be tested without a database, an internet connection or waiting until tomorrow."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [programming, design, testing, javascript]
draft: true
---

You write a function that reminds people of appointments on the day before. It works. Now the test: it would have to send a real email, with a real database, and it only works if there happens to be an appointment tomorrow.

```js title="reminders.mjs (hard to test)"
import { pool } from './db.mjs'
import { sendEmail } from './mail.mjs'

export async function remindAll() {
  const { rows } = await pool.query('SELECT … WHERE day = $1', [new Date()])
  for (const appointment of rows) await sendEmail(appointment.email, `See you at ${appointment.time}`)
}
```

The function **fetches** everything that it needs by itself: the database, the email and even the time. Nobody can give it anything else.

**Dependency injection** turns this round: the function **gets** what it needs. The word sounds like a big framework with hundreds of pages. In reality, it is a parameter.

You need [Functions](/en/programming/functions/) and [Testing Your Code](/en/programming/testing-your-code/).

## The change

```js title="reminders.mjs"
export function createReminders({ findDue, sendEmail, now = () => new Date() }) {
  return {
    async run() {
      let sent = 0
      for (const appointment of await findDue(now())) {
        await sendEmail(appointment.email, `See you at ${appointment.time}`)
        sent++
      }
      return sent
    },
  }
}
```

`createReminders` receives three things and returns an object that works with them. The function now knows **what** it needs (somebody who finds due appointments, somebody who sends), but no longer **who** that is.

`now = () => new Date()` has a default. In normal operation, one does not have to think of it.

## The gain: a test in milliseconds

```js title="reminders.test.mjs"
import test from 'node:test'
import assert from 'node:assert/strict'
import { createReminders } from './di.mjs'

test('sends one email for each appointment that is due', async () => {
  const outbox = []
  const reminders = createReminders({
    findDue: async day => day.toISOString().startsWith('2027-02-28')
      ? [{ email: 'amina@example.com', time: '9:30' }] : [],
    sendEmail: async (to, text) => { outbox.push({ to, text }) },
    now: () => new Date('2027-02-28T08:00:00Z'),
  })

  assert.equal(await reminders.run(), 1)
  assert.deepEqual(outbox, [{ to: 'amina@example.com', text: 'See you at 9:30' }])
})
```

```text
✔ sends one email for each appointment that is due (1.75ms)
```

No database, no email, and it is always 28 February 2027. The "email" is an array called `outbox`. Look at how **simple** the replacements are: they are ordinary functions. No library for mocks is needed.

Now you can also test what otherwise hardly works: What happens if the third email fails? If there is no appointment? At the change of the year?

## Who puts it together?

Somewhere, the real parts have to be connected. That happens at **one** place, at the very outside, when the program starts:

```js title="main.mjs"
import pg from 'pg'
import { createReminders } from './reminders.mjs'
import { createMailer } from './mail.mjs'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const mailer = createMailer({ apiKey: process.env.MAIL_KEY })

const reminders = createReminders({
  findDue: day => findDueAppointments(pool, day),
  sendEmail: mailer.send,
})

await reminders.run()
```

This place is called the **composition root**. It has a nice side effect: whoever reads it sees the whole program at a glance.

```mermaid title="Only the outermost file knows everybody"
flowchart TD
  M["main.mjs"] --> R["reminders<br/>(the rules)"]
  M --> D["PostgreSQL"]
  M --> E["Email service"]
  D -.is passed in.-> R
  E -.is passed in.-> R
```

`reminders` has no line `import pg`. You could change the database without opening this file. The rules do not depend on the technology, but the technology serves the rules. In thick books, this is called **dependency inversion**.

## With classes

In languages such as Java, C# or PHP, the same goes through the constructor:

```ts title="reminders.ts"
interface Mailer { send(to: string, text: string): Promise<void> }

class Reminders {
  constructor(private appointments: Appointments, private mailer: Mailer) {}
  async run(today: Date) { /* … */ }
}

new Reminders(postgresAppointments, smtpMailer)      // for real
new Reminders(fakeAppointments, fakeMailer)          // in the test
```

It is exactly the same idea.

## What should be passed in?

Not everything! Otherwise every function has twelve parameters. Good candidates are things that

- **go out**: database, network, files, email
- are **different each time**: the clock, random numbers, new ids
- will **probably be exchanged**: the payment provider, the storage

Import these directly, as always:

- Pure functions, such as `formatPrice`
- The standard library and data types
- Helper libraries without effects

If you ask yourself whether it is worth it: "Would I want to replace this in a test?"

## Sometimes there is an even simpler way

For a pure calculation, you do not have to pass the clock, but the **time**:

```js
const isExpired = (voucher, today) => voucher.until < today
```

And instead of passing in a database, you can pass in the **data** that were loaded from it. The function then decides, and somebody else reads and writes. That is the [first idea of functional programming](/en/programming/functional-programming/). If this is possible, prefer it. Injecting is for the code that has to connect things.

## Not too narrow, not too wide

What you ask for should describe **your need**, and not the technology:

| Not so good | Better |
|---|---|
| `query(sql)` | `findDue(day)` |
| `httpClient` | `getExchangeRate(currency)` |
| `s3` | `saveFile(name, data)` |

With `query(sql)`, the replacement in the test would have to understand SQL. With `findDue(day)`, it returns an array.

## The replacements can lie

A fake that always says "yes" does not show that the real email service refuses addresses without an `@`. So you need both: many quick tests with replacements for the rules, and **a few** [tests with the real thing](/en/programming/unit-integration-e2e-tests/) for the connection.

And if a test has ten lines of replacements for one line of checking, the function does too much.

## And the frameworks?

Spring, NestJS, Angular and others have **containers**: you write what a class needs, and the container puts everything together. For 300 classes, that can save work. The price: errors come only at the start, and it becomes harder to see who comes from where. In a framework that is built like this, use it. In a small project, `main.mjs` with 30 lines is clearer.

## Common mistakes

- **Passing in everything**, even `Math.max`.
- **An object with the whole world** (`services`, `context`) in every function. Then nobody sees any more what is really needed.
- **`new PgPool()` inside the function**, "only here". Then the test needs a database after all.
- **An interface for something that will only ever exist once** and never needs to be replaced.
- **Global variables that a test bends**, and which then disturb the next test.

## Summary

- Dependency injection means: what a function needs, it gets from outside.
- So it can be tested without a database, network and waiting.
- One place at the outside puts the real parts together.
- Pass in what goes out or is different each time. Import the rest normally.
- Even simpler is to pass in the data instead of the source.

## Check yourself

> [!QUESTION] What is dependency injection, in one sentence?
>
> - [ ] A framework for large companies
> - [x] A piece of code gets what it needs instead of fetching it itself
> - [ ] A way to install packages
>
> A parameter is enough for it. Frameworks only automate the putting together.

> [!QUESTION] Which of these would you **not** pass in?
>
> - [ ] The clock
> - [ ] The email service
> - [x] A function that formats a price
>
> It is pure: the same result every time, without an effect. In a test, it can simply be used as it is.

> [!QUESTION] A test needs to check what happens on 29 February. What helps?
>
> - [x] Passing in the time or a function `now`
> - [ ] Setting the clock of the computer
> - [ ] Waiting until the next leap year
>
> In the test, the function gets any date you like. Changing the computer's clock would influence everything else too.

> [!QUESTION] All your tests with replaced parts are green, but in operation no email is sent. What was missing?
>
> - [ ] More replacements
> - [x] At least one test with the real connection
> - [ ] A framework
>
> Replacements only behave as you imagine. Whether address, key and format are right is shown only by the real service, or one that is very similar.

**Next:** some solutions come up again and again, and have names: [Design Patterns Worth Knowing](/en/programming/design-patterns/).

**Read more:** Martin Fowler's [article](https://martinfowler.com/articles/injection.html), in which the name became known.
