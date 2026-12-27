---
title: "Connect an API to PostgreSQL"
description: "Give your API a memory: connect it to PostgreSQL with a pool, pass values safely, and handle a missing row and a database that does not answer."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [nodejs, postgresql, api, backend]
draft: true
---

Your API stores notes in a list in memory. You restart the server, and all notes are gone. If you start it twice to serve more people, each copy has different notes.

The data has to live outside the program, in a [database](/glossary/#database). In this post you connect an Express API to PostgreSQL. It is not much code, but a few details decide whether it is safe and still works on a bad day.

You need [Your First Server](/en/backend/first-nodejs-server/), [Validating Input](/en/backend/validating-input/) and [SQL Basics](/en/databases/sql-basics/), where you also find how to start PostgreSQL.

## The table

Make a database and a table in `psql`:

```text
CREATE DATABASE notes;
\c notes
```

```sql title="schema.sql"
CREATE TABLE notes (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  text       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

## The connection

[`pg`](https://node-postgres.com/) is the most common PostgreSQL library for Node.js. In a new folder:

```bash
npm init -y
npm install express zod pg
```

Opening a connection to a database takes time: the two sides have to find each other and check the password. Doing that for each request would be slow. So a server keeps a few connections open and lends them out. This is a **connection pool**.

```mermaid title="Requests share a few connections"
flowchart LR
  A[Request 1] --> P[Pool]
  B[Request 2] --> P
  C[Request 3<br/>waits a moment] --> P
  P --> D1[Connection 1]
  P --> D2[Connection 2]
  D1 --> DB[(PostgreSQL)]
  D2 --> DB
```

```js title="db.mjs"
import pg from 'pg'

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10, // at most 10 connections at the same time
  connectionTimeoutMillis: 5000, // give up after 5 seconds
})

// A waiting connection can break, for example when the database restarts
pool.on('error', error => console.error('Database connection lost:', error.message))
```

The address of the database, with its password, comes from outside, in the variable `DATABASE_URL`. It looks like this:

```text
postgres://user:password@localhost:5432/notes
```

It does not belong in the code, because code is shared and passwords are not.

Without `connectionTimeoutMillis`, a request may wait forever when the database does not answer. And without the last line, a connection that breaks while it is waiting in the pool would stop your whole program.

## The API

```js title="server.mjs"
import express from 'express'
import { z } from 'zod'
import { pool } from './db.mjs'

const Note = z.strictObject({ text: z.string().trim().min(1).max(1000) })
const Id = z.coerce.number().int().min(1).max(2_147_483_647)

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

const server = app.listen(process.env.PORT ?? 4000, () => console.log('Ready'))

// Finish the open requests, then close the connections
process.on('SIGTERM', () => server.close(() => pool.end()))
```

Start it, with your own password:

```bash
DATABASE_URL=postgres://postgres:secret@localhost:5432/notes node server.mjs
```

```text
$ curl -H 'Content-Type: application/json' -d '{"text":"Buy rice"}' http://localhost:4000/notes
{"id":1,"text":"Buy rice","created_at":"2026-12-26T22:23:32.805Z"}

$ curl -H 'Content-Type: application/json' -d "{\"text\":\"It's Amina's birthday\"}" http://localhost:4000/notes
{"id":2,"text":"It's Amina's birthday","created_at":"2026-12-26T22:23:32.825Z"}
```

Now stop the server with `Ctrl + C`, start it again, and ask for the notes:

```text
$ curl http://localhost:4000/notes
{"items":[{"id":1,"text":"Buy rice","created_at":"2026-12-26T22:23:32.805Z"},{"id":2,"text":"It's Amina's birthday","created_at":"2026-12-26T22:23:32.825Z"}]}
```

They are still there.

## Look closely at the queries

### Values go separately

```js
pool.query('SELECT id, text, created_at FROM notes WHERE id = $1', [id.data])
```

`$1` is a **placeholder**. The text of the query and the values travel to the database separately, so a value can never become part of the command. That is why the apostrophes in `It's Amina's birthday` are no problem.

> [!WARNING]
> Never build a query by putting a value into the text, as in `` `… WHERE id = ${id}` ``. An attacker can then send a piece of SQL instead of a value. [SQL Injection](/en/security/sql-injection/) shows how that looks.

### The answer is always a list

`rows` is a list, even if you ask for one id. If it is empty, there is no such note, and the client gets `404`. The database does not treat that as an error, so you have to look.

`RETURNING` in the `INSERT` gives back the new row with its `id` and time. You do not need a second query.

### There is a limit

`LIMIT 50` looks unimportant while you have two notes. With two million, the query without it would fill the memory of your server.

### Some types surprise you

JavaScript numbers are not exact for every value that PostgreSQL can store. To lose nothing, `pg` gives you some types as text:

```js title="types.mjs"
import { pool } from './db.mjs'

const { rows } = await pool.query("SELECT 19.90::numeric AS price, count(*) AS notes, now() AS time FROM notes")
console.log(rows[0])
await pool.end()
```

```text
{ price: '19.90', notes: '2', time: 2026-12-26T22:23:34.511Z }
```

`numeric` and `bigint` arrive as text, and `count(*)` is a `bigint`. If you add 1 to `'2'`, you get `'21'`. Convert it with `Number()` when you know that it is small, and keep money as text or in whole cents.

## When the database is away

Stop PostgreSQL, or use a wrong port in `DATABASE_URL`, and ask again:

```text
$ curl http://localhost:4000/notes
{"title":"Something went wrong","status":500}
```

The client learns only that something went wrong. The server's own log has the reason:

```text
Error: connect ECONNREFUSED 127.0.0.1:5999
```

In Express 5, an error in an `async` route goes to your error handler by itself. In Express 4, it does not, and older examples therefore wrap each route in `try` and `catch`.

## Shut down politely

When you release a new version, the old server gets a signal called `SIGTERM`, which means "please stop". The last line of `server.mjs` then takes no new requests, finishes the open ones, and closes the connections. Without it, some people would get an error during each release.

## SQL, query builder or ORM?

You will also meet tools that write the SQL for you:

| Way | Good | Less good |
|---|---|---|
| **SQL** with `pg` | You see exactly what happens | You write more by hand |
| **Query builder**, such as [Kysely](https://kysely.dev/) | Checks names and types while you write | One more thing to learn |
| **ORM**, such as [Prisma](https://www.prisma.io/docs) or [Drizzle](https://orm.drizzle.team/) | Little code for simple tasks | Can hide slow queries |

Begin with SQL. All the others make SQL in the end, and when something is slow, you have to read it.

## Common mistakes

- **A new pool for each request.** Make one when the program starts, and share it.
- **Putting values into the text of a query.**
- **The password in the code or in Git.**
- **Forgetting `await`.** Then `rows` is `undefined`.
- **One query per row in a loop.** For 50 notes with their authors, that is 51 trips to the database. A `JOIN` needs one.
- **Showing database errors to clients.** They contain names of tables and columns.

## Summary

- Data that must survive belongs in a database, not in the memory of a program.
- A pool shares a few connections among many requests.
- Pass values with `$1`, never inside the text.
- Check for an empty result, limit long ones, and know which types arrive as text.
- Read the address of the database from the environment.

## Check yourself

> [!QUESTION] What does a connection pool do?
>
> - [ ] It keeps a copy of the data in memory
> - [ ] It opens a new connection for each request
> - [x] It keeps some connections open and lends them to requests
>
> Opening a connection takes time, and a database can only have a limited number. A pool uses the same few again and again. A copy of the data would be a cache.

> [!QUESTION] `pool.query('SELECT … WHERE id = $1', [99])` finds nothing. What happens?
>
> - [x] `rows` is an empty list, and your code has to react
> - [ ] The query throws an error
> - [ ] `rows` is `null`
>
> Finding nothing is a normal answer. Your code looks at `rows.length` and sends a `404`.

> [!QUESTION] You calculate `rows[0].count + 1`, and the result is `"21"` instead of 3. Why?
>
> - [ ] PostgreSQL counted wrongly
> - [x] `count(*)` arrives as text, so `+` puts the two together
> - [ ] The pool returned two answers
>
> `count(*)` has the type `bigint`, which can be larger than a JavaScript number can hold exactly. The library therefore gives you text. Convert it with `Number()`.

> [!QUESTION] Why are the values not written directly into the text of the query?
>
> - [ ] Because the text would be too long
> - [ ] Because PostgreSQL does not understand numbers
> - [x] Because a value could then be read as a command
>
> With a placeholder, the database gets the command and the values separately. Whatever the client sends stays a value, also if it contains quotes or SQL words.

**Next:** soon you will need another column, in a database that already has real data. [Database Migrations](/en/databases/database-migrations/) shows how to change tables without losing anything.

**Read more:** the documentation of [node-postgres](https://node-postgres.com/), especially on [pooling](https://node-postgres.com/features/pooling) and [parameterized queries](https://node-postgres.com/features/queries).
