---
title: "Your First Server with Node.js"
description: "Build a small JSON server from an empty file: answer requests, choose routes, read a body, and keep running when a request is broken."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [nodejs, http, backend, beginners]
draft: true
---

A normal program starts, does its work and ends. A server is different. It starts and then waits, perhaps for months, and answers everybody who asks, also those who send nonsense. How do you write a program like that?

In this post you build one from an empty file, using only what comes with Node.js. It stores short notes and answers with JSON. Along the way, one bad request will crash it, and you will repair that. Later you will probably use a framework, and then you will know what it does for you.

You need [Node.js](/en/programming/modules-and-npm/), and the ideas from [HTTP for Backend Developers](/en/backend/http-for-backend-developers/): methods, status codes and headers.

## The smallest server

Save this as `server.mjs`:

```js title="server.mjs"
import { createServer } from 'node:http'

const server = createServer((req, res) => {
  res.end('Hello!\n')
})

server.listen(4000, () => console.log('Listening on http://localhost:4000'))
```

Start it:

```text
$ node server.mjs
Listening on http://localhost:4000
```

The program does not end. Open the address in your browser, or use a second terminal:

```text
$ curl http://localhost:4000
Hello!
```

Three things happen in these few lines:

- **`createServer`** gets a function. Node.js calls it once for **every request**.
- **`req`** is the request: what the client sent. **`res`** is the response: what you send back. `res.end` sends the last part and finishes the answer.
- **`listen(4000)`** waits for requests on port 4000. A [port](/en/networking/how-the-web-works/) is a numbered door of your computer, and only one program can wait behind each.

Stop the server with `Ctrl + C`. After each change to the file, you have to start it again, or let Node.js do that for you:

```bash
node --watch server.mjs
```

If you see this error, another program already uses the port, often an older copy of your own server. Stop it, or choose another number:

```text
Error: listen EADDRINUSE: address already in use :::4000
```

## Choose an answer: routes

So far, every address gives the same answer. A real server looks at the method and the path. Each pair with its own answer is called a **route**.

```js title="server.mjs"
import { createServer } from 'node:http'

const notes = [{ id: 1, text: 'Buy rice' }]

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body) + '\n')
}

const server = createServer((req, res) => {
  console.log(req.method, req.url)
  const { pathname, searchParams } = new URL(req.url, 'http://localhost')

  if (req.method === 'GET' && pathname === '/notes') {
    const search = searchParams.get('search') ?? ''
    return send(res, 200, notes.filter(note => note.text.includes(search)))
  }
  send(res, 404, { error: 'Not found' })
})

server.listen(4000, () => console.log('Listening on http://localhost:4000'))
```

```text
$ curl http://localhost:4000/notes
[{"id":1,"text":"Buy rice"}]

$ curl "http://localhost:4000/notes?search=tea"
[]

$ curl http://localhost:4000/about
{"error":"Not found"}
```

What is new:

- **`send`** does what every answer needs: it writes the status code and the `Content-Type` header, turns the value into JSON text, and finishes.
- **`req.url`** contains the path **and** the query, such as `/notes?search=tea`. `new URL` takes them apart. It needs a complete address, so we give it `http://localhost` as the beginning. Only the path and the query matter here.
- **`return`** before `send` is important. Without it, the function goes on and tries to answer a second time.
- **The last line** answers everything that no route wanted, with `404`.

The server also writes each request to its own terminal, which helps when something goes wrong:

```text
GET /notes
GET /notes?search=tea
GET /about
```

## Read what the client sends

To create a note, the client sends a body. It may be large and arrive slowly, so Node.js gives it to you in pieces, called **chunks**. You collect them until the body is complete:

```js title="server.mjs (add this above createServer)"
async function readJson(req) {
  let text = ''
  for await (const chunk of req) text += chunk
  return JSON.parse(text)
}
```

`for await` is a loop that waits for the next piece. While it waits for one client, the server can answer others. Because the function has to wait, it is `async`, and so is the function that uses it. If that is new, read [Fetching Data](/en/frontend/fetching-data/) first.

Add `async` to the function in `createServer`, and a second route before the last line:

```js title="server.mjs (change this)"
const server = createServer(async (req, res) => {
  // … the first route stays as it is

  if (req.method === 'POST' && pathname === '/notes') {
    const { text } = await readJson(req)
    const note = { id: notes.length + 1, text }
    notes.push(note)
    return send(res, 201, note)
  }
  send(res, 404, { error: 'Not found' })
})
```

```text
$ curl -H 'Content-Type: application/json' -d '{"text":"Call Amina"}' http://localhost:4000/notes
{"id":2,"text":"Call Amina"}

$ curl http://localhost:4000/notes
[{"id":1,"text":"Buy rice"},{"id":2,"text":"Call Amina"}]
```

## One bad request stops everything

Now be a careless client, and send something that is not JSON:

```text
$ curl -H 'Content-Type: application/json' -d '{text: Tea}' http://localhost:4000/notes
curl: (52) Empty reply from server

$ curl http://localhost:4000/notes
curl: (7) Failed to connect to localhost port 4000 after 0 ms: Could not connect to server
```

The second request was fine, and still nobody answers. Look at the first terminal: the program has ended.

```text
SyntaxError: Expected property name or '}' in JSON at position 1 (line 1 column 2)
    at JSON.parse (<anonymous>)
    at readJson (server.mjs:13:15)
```

(Shortened.) `JSON.parse` threw an error, nobody caught it, and Node.js stops a program when that happens. In a small script, that is useful. In a server, one visitor has just switched it off for everybody.

So a server needs **one place that catches every error**:

```mermaid title="Every request ends with an answer"
flowchart TD
  A[Request arrives] --> B[Find the route and do the work]
  B -->|It worked| C[Send 200 or 201]
  B -->|The client's mistake| D[Send 4xx with an explanation]
  B -->|Our mistake| E[Write the error to the log]
  E --> F[Send 500 with a general message]
```

## The complete server

Here is the whole file with that repair. Replace yours with it:

```js title="server.mjs"
import { createServer } from 'node:http'

const PORT = process.env.PORT ?? 4000
const MAX_BODY = 100_000 // characters

const notes = [{ id: 1, text: 'Buy rice' }]

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body) + '\n')
}

// An error that carries the status code for the client
function httpError(status, message) {
  return Object.assign(new Error(message), { status })
}

async function readJson(req) {
  if (Number(req.headers['content-length']) > MAX_BODY) throw httpError(413, 'The body is too large')
  let text = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    text += chunk
    if (text.length > MAX_BODY) throw httpError(413, 'The body is too large')
  }
  try {
    return JSON.parse(text)
  } catch {
    throw httpError(400, 'The body is not valid JSON')
  }
}

async function handle(req, res) {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost')

  if (req.method === 'GET' && pathname === '/notes') {
    const search = searchParams.get('search') ?? ''
    return send(res, 200, notes.filter(note => note.text.includes(search)))
  }
  if (req.method === 'POST' && pathname === '/notes') {
    const body = await readJson(req)
    if (typeof body?.text !== 'string') throw httpError(422, 'A note needs a text')
    const note = { id: notes.length + 1, text: body.text }
    notes.push(note)
    return send(res, 201, note)
  }
  throw httpError(404, 'Not found')
}

const server = createServer(async (req, res) => {
  console.log(req.method, req.url)
  try {
    await handle(req, res)
  } catch (error) {
    if (error.status) return send(res, error.status, { error: error.message })
    console.error(error)
    send(res, 500, { error: 'Something went wrong' })
  }
})

server.listen(PORT, () => console.log(`Listening on http://localhost:${PORT}`))
```

The routes have moved into `handle`, and the function in `createServer` only calls it and catches what goes wrong. That gives two kinds of errors:

- **Errors that we expect**, made with `httpError`. They carry a status code and a message that the client may read. (`Object.assign` adds the status to the error.)
- **Errors that we do not expect**, which means [bugs](/glossary/#bug). They go to the log with all details, and the client gets only "Something went wrong".

Send the careless requests again:

```text
$ curl -H 'Content-Type: application/json' -d '{text: Tea}' http://localhost:4000/notes
{"error":"The body is not valid JSON"}

$ curl -H 'Content-Type: application/json' -d 'null' http://localhost:4000/notes
{"error":"A note needs a text"}

$ curl http://localhost:4000/notes
[{"id":1,"text":"Buy rice"}]
```

The server is still there. Three more details are worth a look:

- **`MAX_BODY`** limits the size of a body. Without a limit, a client could send data until the [memory](/glossary/#ram) of your computer is full. The code checks the size that the client announces, and then counts, because a client does not have to tell the truth.
- **`req.setEncoding('utf8')`** makes sure that a letter such as `চ` or an emoji is not damaged. These take several bytes, and a piece can end in the middle of one.
- **`process.env.PORT`** reads a setting from outside the program. Many hosting services tell your server in this way which port to use. If there is none, `??` chooses 4000. Try it with `PORT=5000 node server.mjs`.

## What is still missing

This server is good for learning, and not ready for the internet:

- **The notes are only in memory.** When you restart the server, they are gone. A [database](/glossary/#database) solves this, later in this series.
- **There is no login.** Everybody can read and write everything.
- **There is no encryption.** In production, HTTPS is usually handled by a server or service in front of your app.
- **The checks are small.** An empty text is accepted, for example.

## With a framework

With ten routes, the `if` lines become hard to read. A **framework** gives you routes, body reading and error handling in a tested form. This is the heart of the same server with [Express](https://expressjs.com/), version 5, after `npm install express`:

```js title="express.mjs"
import express from 'express'

const notes = [{ id: 1, text: 'Buy rice' }]
const app = express()
app.use(express.json({ limit: '100kb' }))

app.get('/notes', (req, res) => {
  res.json(notes)
})

app.post('/notes', (req, res) => {
  const note = { id: notes.length + 1, text: req.body.text }
  notes.push(note)
  res.status(201).json(note)
})

app.listen(4000, () => console.log('Listening on http://localhost:4000'))
```

You recognise every part: a method, a path, `req`, `res`, a status code and a size limit. [Fastify](https://fastify.dev/) and [Hono](https://hono.dev/) are other popular choices with the same ideas.

Should you use one? For a real app, usually yes, because it saves work and has met more strange requests than you have. For a tiny tool with two routes, `node:http` is enough and there is nothing to keep up to date.

## Common mistakes

- **No answer.** If a path through your code never calls `res.end`, the client waits and waits. Make sure that every request gets an answer.
- **Two answers.** A forgotten `return` leads to `ERR_HTTP_HEADERS_SENT`. Each request gets exactly one.
- **Forgetting `await`.** Then you work with a promise and not with the data, and an error can slip past your `catch`.
- **Slow calculations in a request.** Your JavaScript runs one step at a time. If one request calculates for five seconds, all others wait. Waiting for a file or a database is no problem.
- **Changing the code but not restarting.** Use `--watch` while you work.
- **Sending error details to the client.** They belong in your log.

## Summary

- A server is a program that waits, and runs your function for every request.
- A route is a method and a path with their own answer. Everything else gets `404`.
- A body arrives in pieces. Collect them, limit the size, and expect it to be broken.
- Catch errors in one place: `4xx` with an explanation for the client's mistakes, `500` and a line in the log for yours.
- Frameworks do the same work with less code.

## Check yourself

> [!QUESTION] A client sends broken JSON, and after that nobody can reach the server. What happened?
>
> - [ ] The port was closed because the request was dangerous
> - [x] An error was not caught, so the program ended
> - [ ] The server is still reading the broken body
>
> Node.js ends a program when nobody catches an error. A server needs a place that catches everything and still sends an answer.

> [!QUESTION] What does `req.url` contain for `http://localhost:4000/notes?search=tea`?
>
> - [ ] The complete address
> - [ ] `/notes`
> - [x] `/notes?search=tea`
>
> It has the path and the query together. If you compare it with `/notes`, the route is not found as soon as somebody adds a query. That is why the code takes it apart first.

> [!QUESTION] Your browser keeps loading and shows nothing, but the server printed `GET /notes`. What is the likely cause?
>
> - [x] The code never finished the response for this request
> - [ ] The server uses the wrong port
> - [ ] The server has crashed
>
> The request arrived, so the port is right and the program is running. The client waits until the server finishes the answer with `res.end`.

> [!QUESTION] Why does the server limit the size of the body?
>
> - [ ] JSON does not allow long texts
> - [ ] Large bodies cannot be sent with `POST`
> - [x] A client could fill the server's memory
>
> The server collects the whole body in memory before it uses it. Without a limit, one client can use up the memory and stop the server for everybody.

**Next:** your server has two routes. Before it gets twenty, plan them well: [REST API Design](/en/backend/rest-api-design/).

**Read more:** the Node.js guide [Anatomy of an HTTP transaction](https://nodejs.org/learn/http/anatomy-of-an-http-transaction), the documentation of [`node:http`](https://nodejs.org/api/http.html), and [why you should not block the event loop](https://nodejs.org/learn/asynchronous-work/dont-block-the-event-loop).
