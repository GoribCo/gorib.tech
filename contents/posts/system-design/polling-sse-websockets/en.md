---
title: "Polling, Server-Sent Events and WebSockets"
description: "The parcel has been sent, and the page should show it without reloading. Three ways to bring news to the browser, with code, and a simple rule for choosing."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, real-time, websockets, backend]
draft: true
---

Somebody orders food and stares at the page: "In preparation". Now the driver leaves. The server knows it. The browser does not.

In [HTTP](/en/backend/http-for-backend-developers/), the browser asks and the server answers. The server cannot simply say something by itself. To get news to the browser nevertheless, there are three ways. Many people take the most complicated one at once, because it sounds like "real time". Usually a simpler one is enough.

## Way 1: ask regularly (polling)

```js title="poll.js"
async function poll() {
  try {
    const response = await fetch('/orders/7/status')
    show(await response.json())
  } finally {
    setTimeout(poll, document.hidden ? 60_000 : 5_000)
  }
}
poll()
```

Simple, works everywhere, and every server can do it. The news arrives after 2.5 seconds on average. If nobody is looking at the page (`document.hidden`), it asks less often.

What does it cost? 10,000 open pages that ask every 5 seconds are 2,000 requests per second. Almost all get "nothing new". With an `ETag`, the answer is a short `304`, and from a cache it is cheap. But it remains a lot of asking for little news.

**Long polling** is a variant: the server does not answer at once, but holds the request until there is something new, or for 30 seconds. Then the browser asks again. The news arrives immediately. This is an older trick that is still used where nothing else gets through.

## Way 2: Server-Sent Events (SSE)

The browser asks **once**, and the answer never ends. The server writes another line whenever something happens:

```js title="page.js"
const events = new EventSource('/events')
events.onmessage = event => show(JSON.parse(event.data))
```

That is all in the browser. On the server:

```js title="sse.mjs"
import { createServer } from 'node:http'

const events = []            // the last events, so that nobody misses one
const listeners = new Set()

export function publish(data) {
  const event = { id: events.length + 1, data }
  events.push(event)
  for (const res of listeners) send(res, event)
}
const send = (res, { id, data }) => res.write(`id: ${id}\ndata: ${JSON.stringify(data)}\n\n`)

export const server = createServer((req, res) => {
  if (req.url !== '/events') return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })

  const last = Number(req.headers['last-event-id'] ?? events.length)
  for (const event of events.slice(last)) send(res, event)   // what was missed

  listeners.add(res)
  const alive = setInterval(() => res.write(': still here\n\n'), 15_000)
  req.on('close', () => { clearInterval(alive); listeners.delete(res) })
})
```

What goes through the line is plain text:

```text
id: 2
data: {"status":"packed"}
```

The best part: if the connection breaks, the browser **connects again by itself**, and says which number it saw last (`Last-Event-ID`). The server sends what is missing. In the test, a second connection with the number 2 received exactly events 3 and 4.

SSE goes only in **one** direction, from the server to the browser. For the other one, you have normal requests with `POST`. That is enough for status displays, notifications, live scores, and the [answers of a language model](/en/ai/stream-answers/) that appear word by word.

> [!NOTE]
> With the old HTTP/1.1, browsers allow only 6 connections to one address, for all tabs together. The seventh tab hangs. With HTTP/2 or 3, this problem is gone. So use it.

## Way 3: WebSockets

A connection that stays open and in which **both** can speak at any time:

```js title="ws.mjs"
import { WebSocketServer } from 'ws'

const wss = new WebSocketServer({ port: 4000 })

wss.on('connection', socket => {
  socket.alive = true
  socket.on('pong', () => { socket.alive = true })
  socket.on('error', console.error)
  socket.on('message', data => {
    for (const other of wss.clients) {
      if (other !== socket && other.readyState === other.OPEN) other.send(data.toString())
    }
  })
})

setInterval(() => {                       // who does not answer is gone
  for (const socket of wss.clients) {
    if (!socket.alive) { socket.terminate(); continue }
    socket.alive = false
    socket.ping()
  }
}, 30_000)
```

```js title="page.js"
const socket = new WebSocket('wss://chat.example/room/7')
socket.onmessage = event => show(event.data)
socket.send('Hello')
```

It begins as an HTTP request and then changes to a [protocol of its own](https://www.rfc-editor.org/rfc/rfc6455.html). Good for games, drawing together, and chats with a lot going on.

But you now have to take care of everything that HTTP and SSE gave you as a present: connecting again, fetching what was missed, noticing dead connections (that is what the `ping` is for), permissions, and formats. Libraries help with this.

## Comparison

| | Polling | SSE | WebSocket |
|---|---|---|---|
| Direction | Browser asks | Server → browser | Both |
| Delay | Seconds | At once | At once |
| Connects again | Not needed | By itself | You build it |
| Normal HTTP | Yes | Yes | Only the beginning |
| Many open connections | No | Yes | Yes |
| Effort | Tiny | Small | Large |

```mermaid title="The simplest that is enough"
flowchart TD
  A{"May the news be<br/>some seconds late?"}
  A -->|Yes| P["Polling"]
  A -->|No| B{"Does the browser send<br/>often and quickly too?"}
  B -->|No| S["Server-Sent Events"]
  B -->|Yes| W["WebSocket"]
```

If the page is **closed**, none of them helps. For that, there are push messages by the operating system: see [Design a Notification System](/en/system-design/design-a-notification-system/).

## With several servers

With one server, it is simple: it knows all the connections. With three, Amina is connected to server 1, and the change happens on server 3. How does server 1 find out?

```mermaid title="Everybody hears everything, and passes on what concerns its people"
flowchart LR
  O["Change on<br/>server 3"] --> V[["Valkey pub/sub<br/>or a broker"]]
  V --> S1["Server 1"]
  V --> S2["Server 2"]
  V --> S3["Server 3"]
  S1 --> A["Amina"]
  S2 --> T["Tom"]
```

Valkey or Redis with publish/subscribe is enough for this in most cases. It keeps nothing: whoever is not connected at the moment misses the message. So the truth stays in the database, and after connecting again, the browser fetches what it has missed.

This leads to the most robust pattern of all: **send only a hint**. "Order 7 has changed." The browser then fetches the state with a normal request. So permissions, formats and caches work as always, and a lost hint does little harm if the page also asks once a minute.

## What to plan for

**Many open connections.** Each costs some memory, but hardly any processor time. Some ten thousand per server are possible. The limits are often elsewhere: open files of the operating system, the [load balancer](/en/system-design/load-balancing/).

**Time limits in between.** Many load balancers cut a connection that has been silent for 60 seconds. Hence the line `: still here` every 15 seconds. And some collect the answer before they pass it on. For SSE, this must be switched off (with nginx: `X-Accel-Buffering: no`).

**A new version.** If a server restarts, 20,000 browsers connect again at the same time. So they should wait a [random time](/en/backend/timeouts-retries-backoff/) before.

**Permissions.** Check them when connecting **and** later. If somebody is logged out, the connection must be closed. With WebSockets, also check the `Origin` header. Otherwise a foreign site can connect in the name of your visitor, because cookies are sent along.

**Too much news.** If the price changes 100 times per second, nobody can read it. Collect, and send at most a few times per second.

**Slow receivers.** If somebody is on a bad train connection, what they have not yet received piles up in your memory. Set a limit, and close the connection if it is exceeded.

## Common mistakes

- **WebSockets for something that changes every ten minutes.**
- **Relying on every message arriving**, without a way to fetch what was missed.
- **`setInterval` for polling.** If an answer takes longer than the interval, the requests overtake each other. Better `setTimeout` after the answer.
- **Not noticing dead connections.** A phone in a tunnel does not say goodbye.
- **A secret in the address** (`?token=…`), because addresses land in logs.

## Summary

- Polling is simple and enough if seconds do not matter.
- SSE brings news at once in one direction, and connects again by itself.
- WebSockets are for quick exchange in both directions, and you have to do more yourself.
- With several servers, a broker distributes the news.
- Send hints, keep the truth in the database, and let the browser fetch what it has missed.

## Check yourself

> [!QUESTION] A page should show the progress of an export that takes about two minutes. What do you take?
>
> - [ ] WebSockets, because it is real time
> - [x] Polling every few seconds, or SSE
> - [ ] Nothing, one has to reload
>
> Only the server has something to say, and a few seconds do not matter. Both ways need little code and no special infrastructure.

> [!QUESTION] What can SSE do by itself that you have to build with WebSockets?
>
> - [x] Connect again, and say which event was the last
> - [ ] Send from the browser to the server
> - [ ] Transfer pictures
>
> `EventSource` reconnects by itself and sends `Last-Event-ID`. So the server can deliver what is missing.

> [!QUESTION] With one server, live messages work. With three, only some people receive them. Why?
>
> - [ ] The browsers are too old
> - [ ] WebSockets do not work with several servers
> - [x] The change happens on one server, and the others do not hear about it
>
> Each server knows only its own connections. A common channel such as Valkey pub/sub distributes the news to all.

> [!QUESTION] Why does the server send a line every 15 seconds, although nothing has happened?
>
> - [ ] So that the browser shows a clock
> - [x] So that nobody in between cuts the silent connection
> - [ ] To measure the speed
>
> Load balancers and routers often close connections on which nothing happens. In addition, it shows whether the other side is still there.

**Next:** now you have all the parts together. The first large design: [Design a Chat App](/en/system-design/design-a-chat-app/).

**Read more:** MDN on [EventSource](https://developer.mozilla.org/en-US/docs/Web/API/EventSource) and on the [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API).
