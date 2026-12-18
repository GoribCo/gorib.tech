---
title: "API Gateway: One Front Door for Many Services"
description: "What an API gateway does, why systems with many services use one, a working gateway in Node.js, and the trade-offs to know before adding one."
author: gorib-tech
date: 2026-12-18
level: intermediate
tags: [api, microservices, architecture, backend]
draft: true
---

Your shop started as one application. Now it is several services: one for users, one for orders, one for payments. Each runs on its own address. The mobile app has to know all of these addresses, and every service checks the login token, limits requests and writes logs in its own slightly different way.

An **API gateway** puts one front door in front of all of them. Clients talk only to the gateway, and the gateway sends each request to the right service.

## What it is

An API gateway is a server that sits between clients and your [backend](/glossary/#backend) services. It receives every request from outside, does the work that all requests need, and forwards each one to the service that handles it.

```mermaid title="Clients talk only to the gateway"
flowchart TD
  W[Web app] --> G[API gateway]
  M[Mobile app] --> G
  P[Partner] --> G
  G -->|/users| U[Users<br/>service]
  G -->|/orders| O[Orders<br/>service]
  G -->|/payments| Pay[Payments<br/>service]
```

Without a gateway, each client calls each service directly. With one, the services can move, split or be renamed, and clients do not notice, because the public addresses belong to the gateway.

## What a gateway does

Most of a gateway's jobs are things every service would otherwise do on its own:

- **Routing:** send `/users/...` to the users service, `/orders/...` to the orders service.
- **Authentication:** check the API key or token once, at the door, and tell the service who the user is.
- **Rate limiting:** apply the same limits to every service (see [Rate Limiting](/en/backend/rate-limiting/)).
- **Logging and metrics:** one place that records every request, its status and how long it took.
- **TLS termination:** handle HTTPS, so services inside the private network can use plain [HTTP](/glossary/#http).
- **Changing requests and responses:** add or remove headers, rename paths, or combine the answers of several services into one response.

A gateway should not contain business rules, such as how a discount is calculated. Those belong in the services. The gateway handles the concerns that are the same for every request.

## A small gateway in Node.js

Real systems use a ready-made gateway, but a small one in plain Node.js shows exactly what happens. First, two pretend services. Each answers with its name, the path it received and the user the gateway told it about:

```js title="services.mjs"
import { createServer } from 'node:http'

// Two pretend services. In real life they run on other machines.
const service = (name, port) =>
  createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ service: name, path: req.url, user: req.headers['x-user-id'] ?? null }))
  }).listen(port, () => console.log(`${name} service on port ${port}`))

service('users', 4001)
service('orders', 4002)
```

The gateway checks the API key, finds the route, and forwards the request:

```js title="gateway.mjs"
import { createServer, request } from 'node:http'

// Path prefix -> service address. Clients only ever see the gateway.
const routes = {
  '/users': 'http://localhost:4001',
  '/orders': 'http://localhost:4002',
}

// In real life: a database or an identity service. Here: one known key.
const apiKeys = { 'key-123': 'user-42' }

createServer((req, res) => {
  const started = Date.now()
  const log = status => console.log(`${req.method} ${req.url} -> ${status} (${Date.now() - started} ms)`)

  // 1. Authentication, done once here instead of in every service
  const userId = apiKeys[req.headers['x-api-key']]
  if (!userId) {
    res.writeHead(401, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Missing or unknown API key' }))
    return log(401)
  }

  // 2. Routing by the start of the path
  const { pathname } = new URL(req.url, 'http://gateway') // the path without ?query
  const prefix = Object.keys(routes).find(p => pathname === p || pathname.startsWith(p + '/'))
  if (!prefix) {
    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'No such route' }))
    return log(404)
  }

  // 3. Forward the request, with the user's id instead of the key
  const target = new URL(req.url, routes[prefix])
  const headers = { ...req.headers, 'x-user-id': userId }
  delete headers['x-api-key']
  const upstream = request(target, { method: req.method, headers }, upstreamRes => {
    res.writeHead(upstreamRes.statusCode, upstreamRes.headers)
    upstreamRes.pipe(res)
    log(upstreamRes.statusCode)
  })
  upstream.on('error', () => {
    res.writeHead(502, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Service unavailable' }))
    log(502)
  })
  req.pipe(upstream)
}).listen(8080, () => console.log('Gateway on http://localhost:8080'))
```

Three details matter here:

- The route is matched on the **path without the query string**, so `/orders?status=open` still goes to the orders service. (An early version of this example matched the whole URL and missed it.)
- `pathname.startsWith(p + '/')` makes sure `/users` does not also match a path like `/usersettings`.
- The gateway **removes the API key** and sends `x-user-id` instead. The services never see the client's secret; they only learn who the user is. They must then accept this header only from the gateway, for example by not being reachable from outside the private network.

## Trying it

Start both programs in two terminals with `node services.mjs` and `node gateway.mjs`. A request with a valid key reaches the right service:

```text
$ curl -s -H 'x-api-key: key-123' http://localhost:8080/users/7
{"service":"users","path":"/users/7","user":"user-42"}

$ curl -s -H 'x-api-key: key-123' 'http://localhost:8080/orders?status=open'
{"service":"orders","path":"/orders?status=open","user":"user-42"}
```

Without a key, the gateway refuses the request before any service sees it:

```text
$ curl -si http://localhost:8080/users/7
HTTP/1.1 401 Unauthorized
Content-Type: application/json
Transfer-Encoding: chunked

{"error":"Missing or unknown API key"}
```

An unknown path gets `404`, and when the services are stopped, the gateway answers `502` instead of hanging:

```text
$ curl -s -H 'x-api-key: key-123' http://localhost:8080/payments
{"error":"No such route"}

$ curl -s -H 'x-api-key: key-123' http://localhost:8080/users/7
{"error":"Service unavailable"}
```

Meanwhile the gateway has logged every request in one place:

```text
Gateway on http://localhost:8080
GET /users/7 -> 200 (20 ms)
GET /orders?status=open -> 200 (1 ms)
GET /users/7 -> 401 (1 ms)
GET /payments -> 404 (0 ms)
GET /users/7 -> 502 (2 ms)
```

## Gateways you can use

You would not run the code above in production. It has no timeouts, no TLS and no retries. Common choices:

- **NGINX**, a web server and reverse proxy. Its [`proxy_pass`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass) directive forwards requests, and modules add rate limiting and authentication.
- **[Kong Gateway](https://developer.konghq.com/gateway/)**, built on NGINX, with plugins for authentication, rate limiting and logging.
- **Managed cloud gateways:** [Amazon API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/welcome.html), [Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/api-management-key-concepts) and [Google Cloud API Gateway](https://cloud.google.com/api-gateway/docs/about-api-gateway). The provider runs the servers; you write configuration.

In NGINX, the routing part of our example looks like this:

```nginx title="nginx.conf (part)"
location /users/ {
    proxy_pass http://localhost:4001;
}
location /orders/ {
    proxy_pass http://localhost:4002;
}
```

## The trade-offs

A gateway is not free:

- **One more network hop.** Every request passes one more server, which adds a little [latency](/glossary/#latency).
- **A single point of failure.** If the gateway is down, everything is down. Run more than one copy behind a load balancer.
- **A bottleneck for teams.** If every change needs an edit to one shared gateway configuration, the gateway team becomes a queue. Let teams own their own routes.
- **Logic creeping in.** It is tempting to add "just one small rule" to the gateway. After a few years it holds business logic that nobody can find. Keep it to cross-cutting work.

A related idea is **Backends for Frontends** (BFF): instead of one gateway for every client, a separate small gateway for each kind of client, such as one for the web app and one for the mobile app, each shaped to what that client needs. See Microsoft's [description of the pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/backends-for-frontends).

## When you do not need one

If you have **one application** behind a load balancer, you do not need an API gateway. Your application, or the load balancer and a reverse proxy, already does the routing, and a gateway would only add a hop. A gateway starts to pay off when there are several services, several kinds of clients, or outside partners using your API.

## Summary

- An API gateway is the single entry point in front of many services.
- It does the work every request needs: routing, authentication, rate limiting, logging, TLS.
- It hides your internal services, so they can change without breaking clients.
- It adds a hop and a single point of failure: run several copies, and keep business logic out of it.
- With one application, you probably do not need one yet.

**Next:** the gateway answered `502` when a service was down. But what if a service is not down, only very slow, and every request waits for it? A [circuit breaker](/en/system-design/circuit-breaker/) stops one slow service from dragging the whole system down.

**Read more:** [NGINX proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html), [Kong Gateway](https://developer.konghq.com/gateway/), [What is Amazon API Gateway?](https://docs.aws.amazon.com/apigateway/latest/developerguide/welcome.html), [Azure API Management key concepts](https://learn.microsoft.com/en-us/azure/api-management/api-management-key-concepts), [About Google Cloud API Gateway](https://cloud.google.com/api-gateway/docs/about-api-gateway), and [Backends for Frontends](https://learn.microsoft.com/en-us/azure/architecture/patterns/backends-for-frontends).
