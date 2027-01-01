---
title: "Load Balancing: Share the Work Between Servers"
description: "Build a small load balancer, watch what happens when a server dies, and learn how to share requests fairly and what your app must do so that it works."
author: gorib-tech
date: 2026-12-26
updated: 2027-01-01
level: beginner
tags: [load-balancing, system-design, nodejs, availability]
---

Your app has become popular, and the server is too slow in the evening. You could rent a larger one. That works until there is no larger one, and until the day when this single machine fails and everything is gone.

The other way is to run **several** servers. But your visitors know only one address. So something has to stand in front, take every request, and pass it on to one of them. That is a **load balancer**.

You need [the parts of an app](/en/system-design/parts-of-an-app/). To try the code, you need Node.js.

## Larger, or more?

| | Larger machine (**vertical** scaling) | More machines (**horizontal** scaling) |
|---|---|---|
| Changes in the app | None | It must be stateless |
| Limit | The largest machine that you can buy | Very high |
| If one fails | Everything is down | The others go on |
| Effort | Small | A load balancer, and more to watch |

A larger machine is a good first step, because it is simple. Do not be ashamed of it. When you can no longer accept that one failure stops everything, you need more machines.

## Build one

First, a tiny app that says who it is:

```js title="app.mjs"
import { createServer } from 'node:http'

const port = Number(process.argv[2])

createServer((req, res) => {
  res.end(req.url === '/health' ? 'ok\n' : `Answer from ${port}\n`)
}).listen(port)
```

Then the load balancer:

```js title="balancer.mjs"
import { createServer, request } from 'node:http'

const servers = [4001, 4002, 4003].map(port => ({ port, healthy: true }))
let next = 0

// Ask every server once per second whether it is alive
setInterval(() => {
  for (const server of servers) {
    fetch(`http://localhost:${server.port}/health`, { signal: AbortSignal.timeout(500) })
      .then(res => { server.healthy = res.ok })
      .catch(() => { server.healthy = false })
  }
}, 1000)

createServer((req, res) => {
  const healthy = servers.filter(server => server.healthy)
  if (healthy.length === 0) return res.writeHead(503).end('No server available\n')

  const { port } = healthy[next++ % healthy.length] // one after the other
  const forward = request({ port, path: req.url, method: req.method, headers: req.headers }, answer => {
    res.writeHead(answer.statusCode, answer.headers)
    answer.pipe(res)
  })
  forward.on('error', () => {
    if (res.headersSent) return res.destroy()
    res.writeHead(502).end('This server did not answer\n')
  })
  req.pipe(forward)
}).listen(4000, () => console.log('Balancer on http://localhost:4000'))
```

Start everything, and ask four times:

```bash
node app.mjs 4001 & node app.mjs 4002 & node app.mjs 4003 &
node balancer.mjs
```

```text
$ curl http://localhost:4000/
Answer from 4001
Answer from 4002
Answer from 4003
Answer from 4001
```

(One line for each call.) The client knows only port 4000. Behind it, the servers take turns.

## When a server dies

Stop the server on port 4002 and go on asking at once:

```text
This server did not answer
Answer from 4003
Answer from 4001
```

One visitor was unlucky. The balancer did not know yet that 4002 was gone. About a second later:

```text
Answer from 4003
Answer from 4001
Answer from 4003
Answer from 4001
```

Now nobody notices any more. What made the difference is the **health check**: every second, the balancer asks each server at `/health` whether it is alive, and passes requests only to those that answer. When the server comes back, it gets work again automatically.

```mermaid title="Only healthy servers get requests"
flowchart LR
  U["Visitors"] --> LB["Load balancer"]
  LB --> A["Server 4001<br/>healthy"]
  LB -.->|health check fails| B["Server 4002<br/>gone"]
  LB --> C["Server 4003<br/>healthy"]
```

This is also how you release a new version without a break: take one server out, update it, put it back, and go on with the next.

Could the balancer send the failed request to another server instead of showing an error? For a `GET`, yes, and real ones do that. For a `POST`, it is dangerous, because the first server may have done the work [before it died](/en/backend/http-for-backend-developers/).

## Who gets the next request?

Our balancer uses the simplest method. There are others:

| Method | How it chooses | Good for |
|---|---|---|
| **Round robin** | One after the other | Similar servers and similar requests |
| **Least connections** | The one with the fewest open requests | Requests that take very different times |
| **Weighted** | Stronger servers get more | Machines of different size |
| **By hash** | The same user or address always goes to the same server | Caches in the memory of a server |
| **Two random choices** | Pick two at random, take the less busy one | Many balancers that do not know of each other |

If you are not sure, start with least connections or round robin. The method is rarely the first problem.

## What your app must do

If any server can answer any request, no server may keep something that only it knows.

- **Sessions.** If the login is stored in the memory of server 1, the visitor is signed out as soon as server 2 answers. Keep [sessions in a database](/en/security/login-sessions-tokens/) or a shared cache.
- **Uploaded files.** Put them into an [object storage](/en/system-design/object-storage/), not onto the disk of one server.
- **Counters and limits.** Five allowed attempts per server make fifteen with three servers.
- **Tasks at a fixed time.** If each server sends the daily email, people get three.

Many balancers can always send a visitor to the same server. This is called a **sticky session**. It helps old apps, but it hides the problem: when this server dies, the session is lost anyway.

## The visitor's address

Your app now sees every request coming from the load balancer, so all visitors seem to have the same IP address. The balancer therefore adds a header with the real one, usually `X-Forwarded-For` or the standardised `Forwarded`.

Be careful: a client can send this header too. Tell your framework to believe it only if it comes from **your** balancer. Otherwise anybody can pretend to have a different address, and get around a [rate limit](/en/backend/rate-limiting/).

## And if the load balancer dies?

Good question. It is now the one place through which everything goes. So in serious systems, there are at least two of them, and the second takes over if the first one fails. Cloud providers offer load balancers that work like that inside. For most teams, this is a better use of time than building it themselves.

The database behind the servers is also still alone. More app servers do not help if the database is the slow part. They can even make it worse, because they ask it more.

## How does it know the servers?

In our example, the three ports are written in the code. That is enough as long as the servers stay the same. But with [autoscaling](/en/cloud-devops/requests-limits-autoscaling/) or containers, they come and go all day, each time with a new address.

So there has to be a list that is always up to date. Keeping and asking this list is called **service discovery**:

- **Joining:** a new server is entered in the list, by itself or by the platform that started it.
- **Leaving:** it signs off when it stops. If it crashes, the health check notices, and it is taken out.
- **Asking:** whoever wants to reach "the order service" asks for the **name** and gets addresses that work.

You rarely build this yourself. In Kubernetes, a [Service](https://kubernetes.io/docs/concepts/services-networking/service/) gives a changing group of pods one fixed name in DNS. In the cloud, the load balancer gets the list from the group of servers behind it. In your code, there is then only a name, such as `http://orders`.

## In real life

Our 40 lines are for understanding. Do not use them in production. They lack encryption, protection against slow clients, and years of experience. Use:

- a service from your cloud or hosting provider,
- [NGINX](https://nginx.org/en/docs/http/load_balancing.html), [HAProxy](https://www.haproxy.org/) or [Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy), if you run it yourself.

You will read about **layer 4** and **layer 7**. A layer 4 balancer passes on connections without looking inside, which is very fast. A layer 7 balancer, like ours, understands HTTP. It can decide by path or header, for example send `/api` somewhere else.

## Common mistakes

- **State in the servers.** The app works with one server and behaves strangely with two. Try it with two early.
- **A health check that is too simple or too strict.** If it checks the database too, a short problem there takes **all** servers out at once.
- **No spare capacity.** If three servers are 90% busy and one fails, the other two cannot carry its work, and fall one after the other.
- **A second server too early.** If one is 10% busy and a short break is acceptable, you do not need it yet.

## Summary

- A load balancer gives many servers one address and shares the requests among them.
- Health checks take broken servers out and put them back.
- The app must be stateless: sessions, files and counters live outside the servers.
- Leave enough room for the failure of one server.
- The balancer must not be alone either.
- If servers come and go, service discovery keeps the list of them up to date.

## Check yourself

> [!QUESTION] After you added a second server, visitors are signed out again and again. What is the likely reason?
>
> - [ ] The load balancer deletes cookies
> - [x] Each server keeps the sessions in its own memory
> - [ ] The second server is slower
>
> The login was stored on one server, and the next request went to the other. Put the sessions where both can find them.

> [!QUESTION] What does a health check do?
>
> - [x] It finds out which servers may get requests
> - [ ] It repairs broken servers
> - [ ] It counts the visitors
>
> The load balancer asks each server regularly. Whoever does not answer gets no more work until it answers again. Somebody else has to restart it.

> [!QUESTION] Three servers run at 90% load. One fails. What happens?
>
> - [ ] The other two take over without a problem
> - [ ] The load balancer slows down the visitors
> - [x] The other two are overloaded and may fail as well
>
> Together they had 270% of the work of one server. Two can do 200%. Plan so that the rest can carry everything if one is missing.

> [!QUESTION] When is one larger server the better choice?
>
> - [ ] Never, several are always better
> - [x] When the app is small and a short break is acceptable
> - [ ] When the app has to run without any break
>
> It is simple and needs no change in the app. But if it fails, everything stops. If that is not acceptable, you need at least two.

**Next:** the fastest request is one that never reaches your servers: [Caching](/en/system-design/caching/), and then [CDNs](/en/system-design/cdn/), which keep copies all over the world.

**Read more:** the documentation of [NGINX](https://nginx.org/en/docs/http/load_balancing.html) explains its methods in a few paragraphs each.
