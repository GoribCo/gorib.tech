---
title: "API Security: The OWASP API Top 10"
description: "APIs are attacked differently from web pages: not with strange characters, but with perfectly normal requests at the wrong moment. The ten risks, with a practice app and a test that finds them."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, api, owasp, authorization]
draft: true
---

```text
GET /orders/1    as Rafi    → 200, with the address of Amina
```

No strange characters, no trick, no error in the log. A perfectly normal request, only with a number that is not Rafi's. This is what most attacks on APIs look like, and it is why neither a scanner nor a firewall notices them: technically, everything is in order.

OWASP keeps a list of its own for APIs. The current one is from 2023. You need [REST API Design](/en/backend/rest-api-design/) and [Broken Access Control](/en/security/broken-access-control/).

## The ten

| | Risk | In simple words |
|---|---|---|
| API1 | Broken object level authorization | Whose order is that? |
| API2 | Broken authentication | Login and tokens are weak |
| API3 | Broken object property level authorization | Too many fields out, or in |
| API4 | Unrestricted resource consumption | No limit for number, size, costs |
| API5 | Broken function level authorization | A user calls an admin function |
| API6 | Unrestricted access to sensitive business flows | A robot buys all the tickets |
| API7 | Server side request forgery | The server fetches a foreign address |
| API8 | Security misconfiguration | Open, talkative, out of date |
| API9 | Improper inventory management | The old version that everybody forgot |
| API10 | Unsafe consumption of APIs | You trust the answer of others blindly |

**Three of the first five are about rights** (1, 3 and 5). So whoever has little time looks there first.

## A practice app

This small API has three of the mistakes on purpose. Run it only on your own computer:

```js title="shop.js"
// A practice app with mistakes built in on purpose. Only for your own computer.
import http from 'node:http'

const users = { 'token-amina': { id: 1, role: 'user' }, 'token-rafi': { id: 2, role: 'user' }, 'token-sara': { id: 3, role: 'admin' } }
const orders = [{ id: 1, userId: 1, cents: 1200, status: 'open' }, { id: 2, userId: 2, cents: 5000, status: 'open' }]
const body = async req => JSON.parse(Buffer.concat(await req.toArray()).toString() || '{}')

http.createServer(async (req, res) => {
  const send = (code, data) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(data))
  const user = users[req.headers.authorization?.replace('Bearer ', '')]
  if (!user) return send(401, { error: 'log in' })

  const order = orders.find(o => o.id === Number(req.url.match(/^\/orders\/(\d+)$/)?.[1]))
  if (order && req.method === 'GET') return send(200, order)                          // whose order?
  if (order && req.method === 'PATCH') return send(200, Object.assign(order, await body(req)))   // every field?
  if (req.url === '/admin/orders') return send(200, orders)                           // for whom?
  send(404, { error: 'not found' })
}).listen(18310, '127.0.0.1')
```

It checks the login. It does not check whether **this** person may do **this** with **this** object.

### API1 and API5: whose, and who?

Do not test by trying things out, but with a **table**: every way in, every kind of person, the expected answer.

```js title="matrix.js"
const base = 'http://127.0.0.1:18310'
const people = { amina: 'token-amina', rafi: 'token-rafi', admin: 'token-sara', nobody: 'wrong' }
const rules = [
  ['GET', '/orders/1', { amina: 200, rafi: 404, admin: 200, nobody: 401 }],
  ['GET', '/admin/orders', { amina: 403, rafi: 403, admin: 200, nobody: 401 }],
]
let wrong = 0
for (const [method, path, expected] of rules)
  for (const [who, token] of Object.entries(people)) {
    const { status } = await fetch(base + path, { method, headers: { authorization: `Bearer ${token}` } })
    const ok = status === expected[who]
    if (!ok) wrong++
    console.log(ok ? 'ok   ' : 'WRONG', method, path.padEnd(14), who.padEnd(7), status, ok ? '' : `expected ${expected[who]}`)
  }
const paid = await fetch(base + '/orders/1', { method: 'PATCH', headers: { authorization: 'Bearer token-amina' }, body: '{"address":"New Street 5","cents":1,"status":"paid"}' })
console.log('PATCH with too many fields:', await paid.text())
process.exitCode = wrong ? 1 : 0
```

```text
ok    GET /orders/1      amina   200
WRONG GET /orders/1      rafi    200 expected 404
ok    GET /orders/1      admin   200
ok    GET /orders/1      nobody  401
WRONG GET /admin/orders  amina   200 expected 403
WRONG GET /admin/orders  rafi    200 expected 403
ok    GET /admin/orders  admin   200
ok    GET /admin/orders  nobody  401
```

This table is the most useful security test that you can write. It belongs in the CI. If a new way in is added and is not in the table, the test should fail.

The repair is best done in the **query**, and not afterwards: `WHERE id = $1 AND user_id = $2`. Why 404 and not 403? With 403, you confirm that the order exists.

### API3: every field?

`Object.assign(order, body)` takes everything that is sent. Amina wants to change her address, and sends a little more:

```text
PATCH /orders/1  {"address":"New Street 5","cents":1,"status":"paid"}
→ {"id":1,"userId":1,"cents":1,"status":"paid","address":"New Street 5"}
```

Now her order costs 1 cent and is paid. The repair: a list of what is **allowed**.

```js
const Change = z.strictObject({ address: z.string().min(5).max(200) })
```

The same goes for the way out. Do not send the whole object from the database and rely on the page not showing it. `GET /users/7` then contains the password hash, notes of the support, and the date of birth. Decide on the fields for each answer.

## The others, briefly

**API2, authentication.** Tokens without an expiry, no limit when trying out passwords or codes, a JWT whose signature nobody checks. See [Sessions and Tokens](/en/security/login-sessions-tokens/).

**API4, consumption.** `?limit=1000000`, a picture with 20,000 × 20,000 pixels, a GraphQL query with ten levels. Every SMS and every AI request costs money. So limits for number, size, time and **costs**, per person and in total. See [Rate Limiting](/en/backend/rate-limiting/).

**API6, business flows.** Every single request is allowed. The mass is the problem: buying up tickets, 500 accounts for a welcome voucher, copying all the prices. First ask: "What would hurt us if somebody did it automatically?" Then: limits per person and payment method, delays, a check in noticeable cases.

**API7, SSRF.** The API takes an address and fetches it. This has a [post of its own](/en/security/ssrf/).

**API8, configuration.** Error messages with the whole stack, CORS for everybody, a debug page in production, missing updates.

**API9, inventory.** `/v2` is well protected. `/v1` is still running because of one old customer, with the old hole. Or `api-test.example.com` with real data. You can only protect what you know. So keep a list, best created automatically from the gateway and the [OpenAPI description](/en/backend/openapi/), and give every old version an [end date](/en/backend/api-versioning/).

**API10, other people's APIs.** You check the input of users strictly, and store the answer of a partner without looking at it. If they are attacked, it comes through to you. So: check their answers like any input, set time limits, do not follow redirects blindly.

```mermaid title="Four questions for every request"
flowchart LR
  A["Who are you?<br/>API2"] --> B["May you call<br/>this function?<br/>API5"] --> C["Is this object<br/>yours?<br/>API1"] --> D["May you see or<br/>change this field?<br/>API3"] --> E["Answer"]
```

## So that it stays right

1. **Closed by default.** A new way in without a stated rule answers 403. Whoever forgets something notices it at once, and not a stranger a year later.
2. **One place** for the check: a middleware or a function that everybody uses.
3. **The table in the CI.**
4. **Watch:** many 403 and 404 by one person with rising numbers is somebody who is counting. See [Detection](/en/security/security-logging/).

## Common mistakes

- **"The number is a UUID, so nobody can guess it."** It appears in links, logs and messages. It makes it harder, but is no check.
- **Hiding the button** in the interface, and leaving the API open.
- **Checking only when reading.** PATCH, DELETE, export and search are forgotten.
- **An API gateway as the only protection.** It checks who you are, but does not know whose order that is.
- **Internal APIs without any check**, "because nobody gets in there".

## Summary

- APIs are mostly attacked with normal requests to foreign objects.
- Four questions: who, which function, which object, which field?
- A table of people and ways in is the best test. It belongs in the CI.
- Allow fields by a list, on the way in and out.
- Limit number and costs, and know all of your versions.

## Check yourself

> [!QUESTION] A user changes `/orders/1` to `/orders/2` and sees somebody else's order. Which risk is it?
>
> - [x] API1: the object is not checked
> - [ ] API2: the login is broken
> - [ ] API7: SSRF
>
> The login works, and the function is allowed. Only the question "is this order yours?" is missing.

> [!QUESTION] `PATCH /me` accepts `{"name":"Amina","role":"admin"}`, and Amina is an admin. What helps?
>
> - [ ] Hiding the field `role` in the form
> - [x] Accepting only a fixed list of fields
> - [ ] A longer token
>
> The form does not matter, because the request can be written by hand. The server decides which fields may be changed.

> [!QUESTION] Why does a web application firewall usually not find API1?
>
> - [ ] It is too slow
> - [ ] It does not understand JSON
> - [x] The request looks completely normal
>
> Whether order 2 belongs to Rafi is only known to your app. No pattern in the request gives it away.

> [!QUESTION] A robot buys all the tickets in ten seconds. Each request is allowed. What is missing?
>
> - [x] Protection of the business flow: limits and checks against the mass
> - [ ] A better encryption
> - [ ] A check of the owner
>
> This is API6. The protection comes from knowing the business, and not from the technology alone.

**Next:** you know what to look for. How do you go about it in order? [A Method for Testing a Web App](/en/security/web-app-testing-method/).

**Read more:** the [OWASP API Security Top 10](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) with examples for each risk.
