---
title: "Logging: What Your Server Should Write Down"
description: "Write logs that answer questions: one line per request, a level, an id that connects the lines, and no passwords or private data."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [logging, nodejs, backend, debugging]
draft: true
---

A customer writes: "Yesterday evening my order did not work." On your computer everything is fine. You cannot attach a debugger to yesterday. The only witness is what your server wrote down, and there you find:

```text
here
error!!
undefined
here 2
```

A **log** is the diary of your program. A good one answers questions about a time when you were not there: What happened? When? To which request? Why? In this post you build one for an Express API.

You need [Your First Server](/en/backend/first-nodejs-server/).

## Lines that a machine can read

A sentence such as `Order 7 loaded in 17 ms` is nice for people. But try to find all requests that took longer than one second. You would have to take sentences apart.

So write each entry as one line of JSON, with fields. This is called **structured logging**. Every log tool can search and count it. You could do it with `console.log(JSON.stringify(…))`. A small library such as [Pino](https://getpino.io/) adds the time, levels and protection for secrets:

```bash
npm install express pino
```

```js title="log.mjs"
import pino from 'pino'

export const log = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: { level: label => ({ level: label }) },
  redact: ['password', 'token', '*.password', '*.token'],
})
```

### Levels

A level says how important a line is, so that you can choose what you want to see:

| Level | Use it for | Example |
|---|---|---|
| `error` | Something failed, and a person should look at it | An order could not be saved |
| `warn` | Strange, but the program could go on | The second attempt worked |
| `info` | Normal events that matter | A request finished, the server started |
| `debug` | Details for searching a bug | Which values a function got |

In production you usually show `info` and everything above it. When you need more, start the server with `LOG_LEVEL=debug`. You do not have to change the code.

A visitor who types a wrong password is **not** an `error`. The program did exactly what it should. If every small thing is an error, nobody notices the real one.

## One line per request

```js title="server.mjs"
import { randomUUID } from 'node:crypto'
import express from 'express'
import { log } from './log.mjs'

const app = express()

// Gives each request an id, and writes one line when it is finished
app.use((req, res, next) => {
  const start = performance.now()
  req.log = log.child({ requestId: randomUUID() })
  res.set('X-Request-Id', req.log.bindings().requestId)
  const path = req.path // Express can change it later

  res.on('finish', () => {
    const ms = Math.round(performance.now() - start)
    req.log.info({ method: req.method, path, status: res.statusCode, ms }, 'request finished')
  })
  next()
})

app.get('/orders/:id', async (req, res) => {
  req.log.debug({ orderId: req.params.id }, 'loading order')
  if (req.params.id === '13') throw new Error('The price is missing')
  res.json({ id: req.params.id })
})

app.use((error, req, res, next) => {
  req.log.error({ err: error }, 'request failed')
  res.status(500).json({ title: 'Something went wrong', requestId: req.log.bindings().requestId })
})

app.listen(process.env.PORT ?? 4000, () => log.info('server started'))
```

The function in `app.use` runs for each request, and the `finish` event comes when the answer has been sent. Then we know the status and how long it took. Ask for order 7 and order 13:

```text
{"level":"info","time":"2026-12-26T22:26:46.763Z","pid":84819,"hostname":"server-1","requestId":"79d0a66b-e70e-4c86-8c1c-8ba3d247909e","method":"GET","path":"/orders/7","status":200,"ms":17,"msg":"request finished"}
{"level":"error","time":"2026-12-26T22:26:46.799Z","pid":84819,"hostname":"server-1","requestId":"b0ea44de-8f1c-48a1-b513-bf8173aadf9f","err":{"type":"Error","message":"The price is missing","stack":"Error: The price is missing\n    at …"},"msg":"request failed"}
{"level":"info","time":"2026-12-26T22:26:46.801Z","pid":84819,"hostname":"server-1","requestId":"b0ea44de-8f1c-48a1-b513-bf8173aadf9f","method":"GET","path":"/orders/13","status":500,"ms":2,"msg":"request finished"}
```

(The stack trace is shortened, and the name of the computer is replaced.)

## The id that connects everything

A busy server works on many requests at once, and their lines are mixed. Which error belongs to which request? Look at the last two lines above: they have the same **`requestId`**.

`log.child` makes a logger that adds this id to every line by itself. That is why the routes use `req.log` and not `log`.

The visitor gets the id too:

```text
$ curl http://localhost:4000/orders/13
{"title":"Something went wrong","requestId":"b0ea44de-8f1c-48a1-b513-bf8173aadf9f"}
```

They do not see what went wrong inside. But if they send you this id, you find the exact lines in seconds.

```mermaid title="From a complaint to the cause"
flowchart LR
  A["Customer sends<br/>the request id"] --> B["Search the log<br/>for the id"]
  B --> C["Find the error<br/>and its stack trace"]
  C --> D["Repair the bug<br/>and add a test"]
```

If your system has several services, pass the id on in a header, so that all of them write the same one.

## What must not be in a log

Logs are copied, sent to other services, and read by many people. So they are a bad place for secrets. Leave out:

- passwords, session tokens, API keys, and headers such as `Authorization` and `Cookie`,
- card numbers and health data,
- personal data that you do not need for finding a problem. Often the id of a user is enough, and the name and email address are not needed.

The setting `redact` in `log.mjs` is a safety net:

```js title="redact.mjs"
import { log } from './log.mjs'

log.info({ user: { email: 'amina@example.com', password: 'mango-river-42' } }, 'sign-up')
```

```text
{"level":"info",…,"user":{"email":"amina@example.com","password":"[Redacted]"},"msg":"sign-up"}
```

The password is hidden. But the email address is there, because nobody listed it, and a password in a field called `pwd` would be visible as well. So do not log whole objects such as `req.body` or `req.headers`. **Name the fields that you want.**

Many countries have laws about personal data, and they apply to logs too. Decide how long you keep them, and delete older ones automatically.

## Where the lines go

Your program only writes to its normal output, as `console.log` does. It does not have to know about files. The system around it collects the lines, for example Docker or your hosting service, and most of them show the log on a web page.

While you develop, JSON is hard to read. A second tool can make it pretty, only on your computer:

```bash
node server.mjs | npx pino-pretty
```

## Good messages

- **Say what happened, and with what.** `{ orderId: 7 }, 'payment refused'` is better than `payment problem`.
- **Keep the text always the same**, and put what changes into fields. Then you can count how often it happens.
- **Log an error once**, in the place where you handle it. If each function on the way logs it too, one problem looks like five.
- **Log the error object**, not only its message. The stack trace shows the place.

## Logs are not everything

A log tells the story of single events. To see whether the server is healthy **as a whole**, you count things: how many requests, how many errors, how long they take. These numbers are called **metrics**. A small project can get far with a log and a service that checks every minute whether your site still answers. Add more when you have a question that the log cannot answer.

## Common mistakes

- **Logging whole requests**, with passwords in them.
- **`error` for things that are normal.**
- **Nothing at all when things go well.** Without a line for normal requests, you cannot tell "no problems" from "no visitors".
- **Local time without a time zone.** Use UTC in ISO 8601, as here.
- **A line for each step of a loop.** It costs time and storage, and hides what matters.
- **An empty `catch`.** An error that nobody writes down never happened, until a customer calls.

## Summary

- Write one line of JSON per event, with fields that you can search.
- Use levels, and keep `error` for real problems.
- Give each request an id, put it into every line, and show it to the visitor when something fails.
- Never log secrets, and log as little personal data as possible.
- Write to the normal output and let the system collect it.

## Check yourself

> [!QUESTION] A visitor types a wrong password. Which level fits?
>
> - [ ] `error`, because the login failed
> - [x] `info`, because the program worked as it should
> - [ ] None, because logins are always secret
>
> For the visitor it failed, but not for the program. `error` is for problems that a person has to look at. Many failed logins in a short time can be worth a `warn`.

> [!QUESTION] What is the request id good for?
>
> - [x] Finding all lines that belong to one request
> - [ ] Recognising the same visitor the next day
> - [ ] Making the request faster
>
> Every request gets a new one. The lines of many requests are mixed in the log, and the id brings those of one request together.

> [!QUESTION] Is it a good idea to log `req.body` when an order fails?
>
> - [ ] Yes, the more information the better
> - [ ] Yes, because `redact` hides everything private
> - [x] No, log only the fields that you need
>
> The body can contain addresses, passwords and other private data. `redact` knows only the names that you gave it, and cannot recognise the rest.

> [!QUESTION] Why is `{ ms: 1250 }, 'request finished'` better than `'Request finished in 1250 ms'`?
>
> - [ ] It takes less space
> - [x] You can search for all requests above 1000 ms
> - [ ] Numbers cannot be written inside a text
>
> With a field, a tool can compare, sort and calculate. From a sentence, it would first have to cut out the number.

**Next:** the `ms` in your log shows which requests are slow. Often the best repair is to remember the answer: [Caching](/en/system-design/caching/). After that, pack your app so that it runs everywhere: [Docker Basics](/en/cloud-devops/docker-basics/).

**Read more:** the [documentation of Pino](https://getpino.io/), and the OWASP [logging cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
