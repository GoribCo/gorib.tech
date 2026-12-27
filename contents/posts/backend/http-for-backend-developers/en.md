---
title: "HTTP for Backend Developers: Methods, Status Codes and Headers"
description: "See what really travels between a client and your server, choose the right method and status code, and learn why sending the same request twice can be a problem."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [http, api, backend, beginners]
draft: true
---

An app sends an order to your server. The phone loses its connection, so the app sends the order again. Does the customer now get one parcel or two? And if something was wrong with the order, how does the app find out what?

[HTTP](/glossary/#http) has an answer to both questions, but only if your [backend](/glossary/#backend) uses it as intended. The **method** says what the client wants, the **status code** says how it went, and the **headers** carry the details. In this post you look at real requests and learn what each part promises.

[How the Web Works](/en/networking/how-the-web-works/) explains how a request reaches a server. Here we stay with the request itself.

## A server to practise with

You need [Node.js](/en/programming/modules-and-npm/) and `curl`, which sends requests from the [command line](/en/operating-systems/command-line-basics/). This server stores short notes. You do not have to understand the code yet, because the next part of the series builds a server step by step. Save it and start it:

```js title="practice-server.mjs"
import { createServer } from 'node:http'

const notes = new Map()
let nextId = 1

// Sends a status code, headers and, if there is one, a JSON body
function send(res, status, body, headers = {}) {
  if (body === undefined) return res.writeHead(status, headers).end()
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers })
  res.end(JSON.stringify(body) + '\n')
}

async function readJson(req) {
  let text = ''
  for await (const chunk of req) text += chunk
  return JSON.parse(text)
}

createServer(async (req, res) => {
  const [, collection, id] = req.url.split('/')
  if (collection !== 'notes') return send(res, 404, { error: 'No such address' })

  const allowed = id ? ['GET', 'PUT', 'DELETE'] : ['GET', 'POST']
  if (!allowed.includes(req.method)) {
    return send(res, 405, { error: `${req.method} is not possible here` }, { Allow: allowed.join(', ') })
  }

  let note
  if (req.method === 'POST' || req.method === 'PUT') {
    if (!req.headers['content-type']?.startsWith('application/json')) {
      return send(res, 415, { error: 'Send JSON' })
    }
    try {
      note = await readJson(req)
    } catch {
      return send(res, 400, { error: 'The body is not valid JSON' })
    }
    if (typeof note?.text !== 'string') return send(res, 422, { error: 'A note needs a text' })
  }

  if (req.method === 'POST') {
    const newId = String(nextId++)
    notes.set(newId, { id: newId, text: note.text })
    return send(res, 201, notes.get(newId), { Location: `/notes/${newId}` })
  }
  if (!id) return send(res, 200, [...notes.values()])
  if (!notes.has(id)) return send(res, 404, { error: 'No such note' })
  if (req.method === 'PUT') notes.set(id, { id, text: note.text })
  if (req.method === 'DELETE') {
    notes.delete(id)
    return send(res, 204)
  }
  send(res, 200, notes.get(id))
}).listen(4000, () => console.log('Listening on http://localhost:4000'))
```

```bash
node practice-server.mjs
```

Leave it running and open a second terminal for the commands. On Windows, use Git Bash, so that the quotes work as shown.

## What a request looks like

This command sends a new note. `-H` adds a header, `-d` adds a body, and `-v` shows everything that is sent and received:

```bash
curl -v -H 'Content-Type: application/json' -d '{"text":"Buy rice"}' http://localhost:4000/notes
```

```text
> POST /notes HTTP/1.1
> Host: localhost:4000
> User-Agent: curl/8.14.1
> Accept: */*
> Content-Type: application/json
> Content-Length: 19
>
< HTTP/1.1 201 Created
< Content-Type: application/json
< Location: /notes/1
< Date: Sat, 26 Dec 2026 21:59:38 GMT
< Connection: keep-alive
< Keep-Alive: timeout=5
< Transfer-Encoding: chunked
<
{"id":"1","text":"Buy rice"}
```

(Lines about the connection are left out.) Lines with `>` went to the server, and lines with `<` came back. Both have the same shape:

| Part | Request | Response |
|---|---|---|
| **First line** | Method and path: `POST /notes` | Status code: `201 Created` |
| **Headers** | `Content-Type`, `Accept`, … | `Content-Type`, `Location`, … |
| **Empty line** | Ends the headers | Ends the headers |
| **Body** | `{"text":"Buy rice"}` | `{"id":"1","text":"Buy rice"}` |

curl chose `POST` by itself, because we gave it a body. For other methods, you write `-X` and the name.

HTTP is **stateless**: each request stands alone, and the server does not have to remember the one before. If the server needs to know who is asking, the client must say so in every request, usually in a header.

> [!NOTE]
> HTTP/2 and HTTP/3 send the same information in a compact binary form, so it does not look like this on the network. Methods, status codes and headers mean the same in all versions.

## Methods: what the client wants

| Method | Meaning | Safe | Idempotent |
|---|---|---|---|
| `GET` | Give me this | Yes | Yes |
| `POST` | Take this and process it, often by creating something | No | No |
| `PUT` | Store this at this address, and replace what is there | No | Yes |
| `PATCH` | Change a part of it | No | No |
| `DELETE` | Remove it | No | Yes |

The last two columns are promises that other programs rely on.

**Safe** means that the client only wants to read. Browsers, search engines and caches send `GET` requests whenever they like. So never delete or change something on a `GET`: a search engine that follows the link `/notes/1/delete` would delete the note.

**Idempotent** means that sending the request twice has the same effect on the server as sending it once. This is the answer to the question about the order.

### Send it twice

Send the same `POST` again, then ask for all notes:

```text
$ curl -H 'Content-Type: application/json' -d '{"text":"Buy rice"}' http://localhost:4000/notes
{"id":"2","text":"Buy rice"}

$ curl http://localhost:4000/notes
[{"id":"1","text":"Buy rice"},{"id":"2","text":"Buy rice"}]
```

Two notes. With orders, that would be two parcels. Now do the same with `PUT`, which names the address of the note:

```text
$ curl -X PUT -H 'Content-Type: application/json' -d '{"text":"Buy rice and lentils"}' http://localhost:4000/notes/1
{"id":"1","text":"Buy rice and lentils"}

$ curl -X PUT -H 'Content-Type: application/json' -d '{"text":"Buy rice and lentils"}' http://localhost:4000/notes/1
{"id":"1","text":"Buy rice and lentils"}
```

There is still one note 1, with the same text. When a connection breaks, the client often cannot know whether the request arrived. After a `PUT` or `DELETE` it can simply try again. After a `POST` it cannot, unless the server has a way to recognise the repeated request. Payment systems often use an **idempotency key** for this: a unique value that the client sends with each new order and repeats when it retries.

Idempotent is about the effect, not about the answer:

```text
$ curl -i -X DELETE http://localhost:4000/notes/2
HTTP/1.1 204 No Content

$ curl -i -X DELETE http://localhost:4000/notes/2
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":"No such note"}
```

(`-i` shows the status and headers. From here on, `Date` and the connection headers are left out.) The second answer is different, but the result is the same: note 2 is gone.

These promises are not automatic. HTTP defines what `PUT` and `DELETE` should mean, and **your code** has to keep to it.

### QUERY, the new method

Sometimes a search is too large or complicated for the address, for example with thirty filters. Many APIs use `POST` for that, but then nobody can see that it only reads. In June 2026, [RFC 10008](https://www.rfc-editor.org/rfc/rfc10008.html) defined a method for this case: `QUERY` is safe and idempotent like `GET`, and has a body like `POST`. It is new, so check that your framework, proxies and clients support it before you use it. For a normal search, `GET` with a query such as `/notes?text=rice` remains the simple choice.

## Status codes: how it went

The first digit is the most important part. `2xx` means that it worked, `3xx` means "look elsewhere" or "use your copy", `4xx` means that the client has to change something, and `5xx` means that the server failed.

That difference matters to programs. A client that gets `503` can wait and try again. Trying again after `400` is useless, because the same request will be just as wrong.

### When it worked

- **`200 OK`**: here is the answer.
- **`201 Created`**: something new exists. The `Location` header says where, as in our first request.
- **`202 Accepted`**: I have it, and will work on it later.
- **`204 No Content`**: done, and there is nothing to send back.

### When the request is the problem

Our server has a different answer for each kind of mistake. Try them:

```text
$ curl -i -H 'Content-Type: application/json' -d '{text: Tea}' http://localhost:4000/notes
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":"The body is not valid JSON"}

$ curl -i -H 'Content-Type: application/json' -d '{"title":"Tea"}' http://localhost:4000/notes
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/json

{"error":"A note needs a text"}

$ curl -i -X DELETE http://localhost:4000/notes
HTTP/1.1 405 Method Not Allowed
Content-Type: application/json
Allow: GET, POST

{"error":"DELETE is not possible here"}
```

| Code | Use it when |
|---|---|
| `400 Bad Request` | The request cannot be understood, for example because of broken JSON |
| `401 Unauthorized` | You do not know who is asking: the login is missing or wrong |
| `403 Forbidden` | You understood the request, but refuse it. Often, the user is known but not allowed to do this |
| `404 Not Found` | There is nothing at this address |
| `405 Method Not Allowed` | The address exists, but not for this method. The `Allow` header must list the ones that work |
| `409 Conflict` | It does not fit the current state, for example because the name is already taken |
| `415 Unsupported Media Type` | The body has a format that you do not accept |
| `422 Unprocessable Content` | The format is right, but the content is not |
| `429 Too Many Requests` | The client asks too often. See [Rate Limiting](/en/backend/rate-limiting/) |

Three of them cause confusion:

- **`401` or `403`?** Despite its name, `401 Unauthorized` is about **who you are**. `403` is about **what you may do**. After `401`, signing in can help.
- **`403` or `404`?** If a user must not even know that something exists, answer `404`. The HTTP standard allows this.
- **`400` or `422`?** Many APIs use `400` for both, and that is fine. Choose one way and use it everywhere.

Node.js writes `Unprocessable Entity`, the older name of `422`. Programs should look only at the number.

### When the server is the problem

- **`500 Internal Server Error`**: something unexpected happened, usually a [bug](/glossary/#bug) in your code.
- **`502 Bad Gateway`**: a server in front of your app got an invalid answer from it.
- **`503 Service Unavailable`**: too busy, or closed for maintenance. A `Retry-After` header can say when to try again.
- **`504 Gateway Timeout`**: a server in front of your app waited too long for it.

If you see `502` or `504`, look at the app **behind** the server that answered.

> [!WARNING]
> Do not send the details of a `500` to the client. Error messages and stack traces can show file names, database tables and other things that help an attacker. Write them to your log, and send a short general message.

## Headers: the details

Headers are `Name: value` lines. Upper and lower case make no difference in the names: `Content-Type` and `content-type` are the same header. These are the ones you need first:

| Header | Sent by | What it says |
|---|---|---|
| `Content-Type` | Both | The format of the body, such as `application/json` |
| `Accept` | Client | The formats that the client would like to get |
| `Authorization` | Client | Proof of who is asking, often a token |
| `Cookie`, `Set-Cookie` | Client, server | Small values that the browser keeps and sends back |
| `Location` | Server | The address of the new thing, or where to go instead |
| `Cache-Control` | Mostly the server | Who may keep a copy, and for how long. See [Caching](/en/system-design/caching/) |
| `Retry-After` | Server | How long to wait before trying again |

`Content-Type` is the one that beginners forget. If you leave it out, curl says that the body is a web form, and our server refuses it:

```text
$ curl -i -d '{"text":"Tea"}' http://localhost:4000/notes
HTTP/1.1 415 Unsupported Media Type
Content-Type: application/json

{"error":"Send JSON"}
```

The body was fine. Only the label was wrong.

> [!IMPORTANT]
> A client can write anything into its headers. Never trust a header such as `X-User-Id: 1` just because it is there. A login has to be checked by the server.

## How a server decides

Put together, a server can go through these questions, and stop at the first "no":

```mermaid title="From a request to a status code"
flowchart TD
  A[Request arrives] --> B{Does the address exist<br/>for this method?}
  B -->|No| B1[404 or 405]
  B -->|Yes| C{Do we know who asks?}
  C -->|No| C1[401]
  C -->|Yes| D{May they do this?}
  D -->|No| D1[403 or 404]
  D -->|Yes| E{Is the content right?}
  E -->|No| E1[400, 415 or 422]
  E -->|Yes| F{Did our work succeed?}
  F -->|No| F1[500 or 503]
  F -->|Yes| G[200, 201 or 204]
```

Public addresses skip the two questions about the user. Our practice server does too, so do not put it on the internet. It also accepts a body of any size, which a real server must limit.

## Common mistakes

- **`200` for everything.** An answer such as `200 OK` with `{"error": "not found"}` misleads caches, monitoring and clients that check only the code.
- **`500` for bad input.** If the client sent something wrong, say so with a `4xx`. Otherwise you search for a bug in your server that is not there.
- **Changing data with `GET`.** Sooner or later, a program will open that link.
- **Secrets in the address.** Addresses end up in logs and in the browser's history. Send tokens in a header.
- **Repeating a `POST` without thinking.** First make sure that the server can recognise the second one.
- **An error without an explanation.** The code tells the program what kind of problem it is. The body should tell the developer what to repair. [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html) defines a common JSON format for this.

## Summary

- A request has a method, a path, headers and sometimes a body. A response has a status code instead of the method and path.
- Safe methods only read. Idempotent methods can be repeated without a further effect.
- `POST` is neither, so a retry can create something twice.
- `4xx` means that the client must change something. `5xx` means that the server failed.
- `Content-Type` tells the other side how to read the body.

## Check yourself

> [!QUESTION] An app sends `PUT /notes/7`, and the connection breaks before an answer arrives. What can the app do?
>
> - [ ] Nothing, because the note may be stored twice
> - [x] Send the same request again
> - [ ] Send it as `POST` instead, to be safe
>
> `PUT` is idempotent: storing the same content at the same address twice leaves one note with that content. A `POST` could create a second one.

> [!QUESTION] A signed-in user tries to delete another user's note. Which status code fits?
>
> - [x] `403 Forbidden`
> - [ ] `401 Unauthorized`
> - [ ] `500 Internal Server Error`
>
> The server knows who is asking, so signing in again would not help. The user is not allowed to do it. `404` is also possible if the user should not learn that the note exists.

> [!QUESTION] Your API gets valid JSON, but the required email address is missing. What should it answer?
>
> - [ ] `200`, with an error message in the body
> - [ ] `500`, because the code could not go on
> - [x] `422` or `400`, with a message that names the missing field
>
> The client made the mistake and can repair it, so it needs a `4xx` and an explanation. `200` would tell programs that everything worked.

> [!QUESTION] Why is a link like `GET /notes/7/delete` dangerous?
>
> - [ ] `GET` requests are never encrypted
> - [x] Programs open `GET` links on their own and expect no change
> - [ ] A server cannot run code for a `GET` request
>
> `GET` promises to only read. A search engine or a browser that loads pages in advance may follow the link, and the note is gone.

**Next:** write a server like this one yourself, starting from an empty file: [Your First Server with Node.js](/en/backend/first-nodejs-server/).

**Read more:** MDN's reference of [methods](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods), [status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) and [headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers), and the HTTP standard itself, [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html).
