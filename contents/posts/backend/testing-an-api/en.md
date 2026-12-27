---
title: "Testing an API with a Real Database"
description: "Start your API inside a test, send real requests to it, and use a real PostgreSQL database, so that the tests find the mistakes that really happen."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [testing, api, postgresql, nodejs]
draft: true
---

All tests are green. You deploy, and the first request fails, because there is a typing mistake in the SQL. The tests did not find it. They used a pretend database that always gave the answer that somebody had written into the test.

In a typical API, most of the interesting work happens **between** the parts: the request is read, a query is sent, and the result becomes an answer. In this post you test all of that together, with real requests and a real database. It is easier and faster than it sounds.

You need [Testing Your Code](/en/programming/testing-your-code/) and the notes API from [Connect an API to PostgreSQL](/en/backend/connect-api-to-postgresql/).

## Make the app testable

At the moment, `server.mjs` creates the app **and** starts it on port 4000. A test wants to start it on its own. So split the file: one part builds the app, the other one runs it.

```js title="app.mjs"
import express from 'express'
import { z } from 'zod'

const Note = z.strictObject({ text: z.string().trim().min(1).max(1000) })
const Id = z.coerce.number().int().min(1).max(2_147_483_647)

export function createApp(pool) {
  const app = express()
  app.use(express.json({ limit: '10kb' }))

  app.get('/notes', async (req, res) => {
    const { rows } = await pool.query('SELECT id, text, created_at FROM notes ORDER BY id LIMIT 50')
    res.json({ items: rows })
  })

  app.get('/notes/:id', async (req, res) => {
    const id = Id.safeParse(req.params.id)
    if (!id.success) return res.status(404).json({ title: 'Note not found', status: 404 })

    const { rows } = await pool.query('SELECT id, text, created_at FROM notes WHERE id = $1', [id.data])
    if (rows.length === 0) return res.status(404).json({ title: 'Note not found', status: 404 })
    res.json(rows[0])
  })

  app.post('/notes', async (req, res) => {
    const note = Note.safeParse(req.body)
    if (!note.success) return res.status(422).json({ title: 'The note is not valid', status: 422 })

    const { rows } = await pool.query(
      'INSERT INTO notes (text) VALUES ($1) RETURNING id, text, created_at',
      [note.data.text],
    )
    res.status(201).location(`/notes/${rows[0].id}`).json(rows[0])
  })

  app.use((error, req, res, next) => {
    const status = error.status ?? 500
    if (status >= 500) console.error(error)
    res.status(status).json({ title: status >= 500 ? 'Something went wrong' : 'Bad request', status })
  })

  return app
}
```

```js title="server.mjs"
import { createApp } from './app.mjs'
import { pool } from './db.mjs'

const server = createApp(pool).listen(process.env.PORT ?? 4000, () => console.log('Ready'))

// Finish the open requests, then close the connections
process.on('SIGTERM', () => server.close(() => pool.end()))
```

The routes did not change. The function gets the `pool` as a parameter instead of importing it, so whoever creates the app decides which database it uses.

## A database only for tests

Tests write and delete. Never let them near data that you need. Make a second database, with the same `schema.sql` or your [migrations](/en/databases/database-migrations/):

```bash
createdb -U postgres notes_test
psql -U postgres -d notes_test -f schema.sql
```

## The tests

```js title="api.test.mjs"
import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { createApp } from './app.mjs'
import { pool } from './db.mjs'

let server
let url

before(async () => {
  // These tests delete data, so refuse any database that is not for tests
  const { rows } = await pool.query('SELECT current_database() AS name')
  assert.match(rows[0].name, /_test$/)

  server = createApp(pool).listen(0) // 0 = any free port
  await new Promise(resolve => server.once('listening', resolve))
  url = `http://localhost:${server.address().port}`
})

beforeEach(() => pool.query('TRUNCATE notes RESTART IDENTITY'))

after(async () => {
  server.close()
  await pool.end()
})

function post(path, body) {
  return fetch(url + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('creates a note and finds it again', async () => {
  const created = await post('/notes', { text: "It's Amina's birthday" })
  assert.equal(created.status, 201)

  const found = await fetch(url + created.headers.get('Location'))
  assert.equal(found.status, 200)
  assert.equal((await found.json()).text, "It's Amina's birthday")
})

test('refuses a note without text, and stores nothing', async () => {
  const response = await post('/notes', { text: '   ' })
  assert.equal(response.status, 422)

  const { rows } = await pool.query('SELECT count(*)::int AS count FROM notes')
  assert.equal(rows[0].count, 0)
})

for (const id of ['99', 'abc', '99999999999']) {
  test(`answers 404 for the note ${id}`, async () => {
    const response = await fetch(`${url}/notes/${id}`)
    assert.equal(response.status, 404)
  })
}
```

```text
$ DATABASE_URL=postgres://postgres:secret@localhost:5432/notes_test node --test

✔ creates a note and finds it again (93.508792ms)
✔ refuses a note without text, and stores nothing (9.889209ms)
✔ answers 404 for the note 99 (5.273375ms)
✔ answers 404 for the note abc (6.636917ms)
✔ answers 404 for the note 99999999999 (3.468709ms)
ℹ tests 5
ℹ pass 5
ℹ fail 0
ℹ duration_ms 366.304583
```

(Shortened.) Five tests with a real server and a real database took less than half a second.

### What the parts do

- **`before`** runs once at the beginning. It starts the server on port `0`, which means "any free port". So the tests also run while your normal server is using port 4000.
- **`beforeEach`** runs before every test. `TRUNCATE` empties the table, and `RESTART IDENTITY` starts counting at 1 again. Each test begins with the same clean table, and no test depends on another.
- **`after`** closes everything. If you forget it, the program may never end.
- **The check for `_test`** is a seat belt. With the wrong `DATABASE_URL`, the tests stop before they delete anything:

```text
AssertionError [ERR_ASSERTION]: The input did not match the regular expression /_test$/. Input:

'notes'
```

### What the tests check

Look at the first test. It does not ask whether a certain function was called. It behaves like a client: create a note, follow the `Location` header, and read the note. You could rewrite the whole inside of the API, and this test would still be right.

The second test checks two things: the answer, **and** that nothing was stored. An API that answers `422` and saves the note anyway would pass a test that looks only at the status.

## A bug that a pretend database hides

Why does a test ask for note `99999999999`? In `app.mjs`, there is a limit for the id: `.max(2_147_483_647)`. That is the largest number that fits into the type `integer` in PostgreSQL. Remove the limit and run the tests again:

```text
✖ answers 404 for the note 99999999999 (6.899625ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:

  500 !== 404
```

And the log shows the reason:

```text
error: value "99999999999" is out of range for type integer
```

A visitor who types a long number would get "Something went wrong". JavaScript has no problem with the number. Only the real database does. A pretend one would have said "no such note", and the test would have been green.

## When a stand-in is right

A pretend part that replaces a real one is called a **test double**, or often a **mock**. It is the right choice for things that you do not control or do not want to happen in a test:

| Part | In tests |
|---|---|
| Your own code | Real |
| Your own database | Real |
| A payment or email service | A stand-in. You do not want to send 500 emails |
| The current time | A fixed value, if the result depends on it |

Our `createApp(pool)` shows how to do it: pass the part in from outside. An app that sends email could be `createApp({ pool, sendEmail })`, and the test passes a function that only remembers what it was given.

## What to test first

You do not need a test for every line. For each address, begin with these questions:

1. Does it work for a normal request?
2. What does it answer when the input is wrong?
3. What if the thing does not exist?
4. **What if somebody else's data is asked for?** This is the most important one as soon as you have users.

And for every bug that you repair, write a test that fails without the repair.

## Common mistakes

- **Tests that need each other**, such as "create" first and "read" after it. If one fails, all others do too.
- **Using the development database**, and losing your data.
- **Another database for the tests than for the app.** SQLite behaves differently from PostgreSQL, and you are testing the wrong thing.
- **Checking the complete answer when you mean one field.** Then every new field breaks ten tests.
- **Waiting with a fixed time**, such as one second, instead of waiting for something to happen. It is slow, and sometimes still too short.
- **Several test files on one database at the same time.** Node.js runs files in parallel, so one can empty a table that the other needs. Use `--test-concurrency=1`, or give each file its own database.

## Summary

- Separate building the app from starting it.
- Test through HTTP, as a client would.
- Use the same kind of database as in production, but a separate one.
- Start each test with a clean table.
- Replace only what you do not control, such as payments and email.

## Check yourself

> [!QUESTION] Why does the test start the server on port 0?
>
> - [x] So that the operating system chooses a free port
> - [ ] So that no real requests are sent
> - [ ] Because tests may not use the network
>
> Port 0 means "any free port". The requests are real, but they never leave your computer. The test asks the server which port it got.

> [!QUESTION] What can a real database find that a pretend one cannot?
>
> - [ ] A wrong status code for missing text
> - [ ] A route that does not exist
> - [x] A mistake in the SQL
>
> The pretend database gives the answer that you prepared, whatever the query says. Only the real one reads the SQL and checks types and rules.

> [!QUESTION] A test passes alone, but fails when all tests run. What is the likely cause?
>
> - [ ] The computer is too slow
> - [x] Another test left data behind
> - [ ] The port is not free
>
> Tests that share a table influence each other. Clean up before each test, so that every one begins in the same state.

> [!QUESTION] Your API sends an email after each sign-up. How do you test that?
>
> - [ ] Send real emails to yourself
> - [ ] Leave the sign-up without tests
> - [x] Pass in a stand-in that remembers what it should have sent
>
> You do not want real emails in a test, but you do want to know that the right one would have been sent. Everything else in the test can stay real.

**Next:** tests help you before a release. After it, you need to see what your server is doing: [Logging: What Your Server Should Write Down](/en/backend/logging/).

**Read more:** the documentation of the [Node.js test runner](https://nodejs.org/api/test.html).
