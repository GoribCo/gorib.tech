---
title: "Caching: Make Slow Things Fast by Remembering Answers"
description: "What a cache is, where caches live from the browser to Redis, how to keep cached data fresh, and when caching causes more trouble than it solves."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [caching, performance, redis, http]
draft: true
---

Your product page reads the same product from the [database](/glossary/#database) every time someone opens it. A thousand visitors means a thousand identical [queries](/glossary/#query) with a thousand identical answers. The database gets busy, pages get slow, and nothing useful was gained by asking again.

A **cache** fixes this by remembering answers. This post explains how a cache works, where caches live, how to stop them from showing old data, and when you should not use one.

## The idea

A cache is a place that keeps a **copy** of data close to where it is needed, so that the next request does not have to fetch or calculate it again.

The original data stays where it is, for example in the database. The cache only holds copies, and a copy can be thrown away at any time. If the cache is empty, things are slower, but nothing is lost.

Two words you will see everywhere:

- A **cache hit**: the answer was in the cache. Fast.
- A **cache miss**: the answer was not in the cache, so it had to be fetched from the original place. Slow, but the result is usually saved in the cache for next time.

## Where caches live

A single web request can pass several caches on its way:

```mermaid title="Caches between a user and the database"
flowchart TD
  U[Browser cache] --> C[CDN]
  C --> A[App server<br/>memory cache]
  A --> R[(Shared cache<br/>such as Redis)]
  R --> D[(Database)]
```

- **The browser cache** keeps files such as images, styles and scripts on the user's device, so they are not downloaded again.
- **A CDN** (Content Delivery Network) is a network of [servers](/glossary/#server) in many cities. It keeps copies of your files close to users, so a reader in Dhaka does not wait for a server in another continent.
- **The application's memory** can hold results that are expensive to compute. It is the fastest place, but each server has its own copy, and it is lost when the app restarts.
- **A shared cache** such as Redis or Memcached runs as a separate service. All your app servers use the same one, so a value cached by one server helps the others too.

The closer the cache is to the user, the faster the answer. The further away it is, the more users share it.

## The most common pattern: cache-aside

In application code, the most common way to use a cache is called **cache-aside**: the application looks in the cache first, and only on a miss it reads the database and puts the result in the cache.

```mermaid title="Cache-aside"
flowchart TD
  Q[Request for product 1] --> H{In the cache<br/>and not expired?}
  H -->|Yes: hit| F[Return the cached copy]
  H -->|No: miss| DB[(Read from the database)]
  DB --> S[Save a copy in the cache<br/>with an expiry time]
  S --> R[Return the result]
```

Here it is in JavaScript. A pretend database takes 200 milliseconds per read, and the cache keeps each answer for one second:

```js title="cache.mjs"
// A slow "database": every read takes 200 ms
const products = { 1: 'Rice, 5 kg', 2: 'Lentils, 1 kg' }
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function readFromDatabase(id) {
  await sleep(200)
  return products[id]
}

// A cache in memory: key -> { value, expires }
const cache = new Map()
const TTL_MS = 1000 // keep each entry for 1 second

async function getProduct(id) {
  const entry = cache.get(id)
  if (entry && entry.expires > Date.now()) {
    return { value: entry.value, from: 'cache' }
  }
  const value = await readFromDatabase(id)
  cache.set(id, { value, expires: Date.now() + TTL_MS })
  return { value, from: 'database' }
}

async function timed(label, id) {
  const start = Date.now()
  const { value, from } = await getProduct(id)
  console.log(`${label}: ${value} (from ${from}, ${Date.now() - start} ms)`)
}

await timed('First read ', 1)
await timed('Second read', 1)
await sleep(1100) // wait until the entry expires
await timed('After TTL  ', 1)
```

Run it with `node cache.mjs`:

```text
First read : Rice, 5 kg (from database, 201 ms)
Second read: Rice, 5 kg (from cache, 0 ms)
After TTL  : Rice, 5 kg (from database, 201 ms)
```

The second read is instant. After the entry expires, the next read goes to the database again and fills the cache with a fresh copy.

## Keeping data fresh

The hard part of caching is not storing copies. It is knowing when a copy is **out of date**, because the original changed. A cache that shows yesterday's price is worse than no cache.

There are two main tools, and most systems use both:

- **An expiry time**, also called **TTL** (time to live). Each copy is used only for a set time, like the one second above. After that, it is fetched again. A short TTL means fresher data and more database reads. A long TTL means fewer reads and older data. Choose it per kind of data: a product description can stay for an hour, a stock count maybe for seconds.
- **Removing the copy when the data changes**, often called **invalidation**. When your code updates a product in the database, it also deletes that product from the cache, so the next read fetches the new version.

The TTL is the safety net: even if your code forgets to remove a copy somewhere, the old data disappears after a while. That is why every cache entry should have one.

In Redis, for example, you give a key a TTL with the [`EXPIRE`](https://redis.io/docs/latest/commands/expire/) command, or when you save it (`SET product:1 "Rice, 5 kg" EX 60`). Redis then deletes the key by itself when the time is up.

## When the cache is full

Memory is limited. When the cache is full and a new value comes in, something old has to go. The rule that decides what goes is called the **eviction policy**.

The most common one is **LRU**, for "least recently used": remove the entry that nobody has asked for in the longest time. The idea is that what was used recently is likely to be used again soon.

A small LRU cache fits in a few lines of JavaScript, because a `Map` remembers the order in which keys were added:

```js title="lru.js"
// LRU: when the cache is full, remove the entry that was used least recently.
// A Map remembers insertion order, so the first key is the oldest one.
class LruCache {
  constructor(limit) {
    this.limit = limit
    this.map = new Map()
  }
  get(key) {
    if (!this.map.has(key)) return undefined
    const value = this.map.get(key)
    this.map.delete(key) // move the key to the end: most recently used
    this.map.set(key, value)
    return value
  }
  set(key, value) {
    this.map.delete(key)
    this.map.set(key, value)
    if (this.map.size > this.limit) {
      const oldest = this.map.keys().next().value
      this.map.delete(oldest)
      console.log(`Removed ${oldest}`)
    }
  }
}

const cache = new LruCache(2)
cache.set('a', 1)
cache.set('b', 2)
cache.get('a')    // "a" is now the most recently used
cache.set('c', 3) // the cache is full: "b" goes
console.log([...cache.map.keys()])
```

```text
Removed b
[ 'a', 'c' ]
```

You rarely write this yourself. Redis, for example, lets you choose the policy with the `maxmemory-policy` setting, and `allkeys-lru` gives this behaviour. Redis uses a fast approximation of LRU rather than an exact list, which is fine for a cache.

## HTTP caching: let browsers and CDNs do the work

The browser and CDN caches are controlled by **HTTP headers** that your server sends with each response. The two you will use most are `Cache-Control` and `ETag`.

This small Node.js server sends both:

```js title="http-cache.mjs"
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'

const body = JSON.stringify({ products: ['Rice, 5 kg', 'Lentils, 1 kg'] })
// The ETag is a fingerprint of the content: it changes when the content changes
const etag = '"' + createHash('sha256').update(body).digest('hex').slice(0, 16) + '"'

createServer((req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60')
  res.setHeader('ETag', etag)
  if (req.headers['if-none-match'] === etag) {
    res.statusCode = 304 // Not Modified: "the copy you have is still good"
    return res.end()
  }
  res.setHeader('Content-Type', 'application/json')
  res.end(body)
}).listen(8080, () => console.log('Listening on http://localhost:8080'))
```

Start it with `node http-cache.mjs` and ask for the page with `curl -i http://localhost:8080/` (the `Date` and connection headers are left out here):

```text
HTTP/1.1 200 OK
Cache-Control: public, max-age=60
ETag: "69413a55b01a0fb1"
Content-Type: application/json
Content-Length: 43

{"products":["Rice, 5 kg","Lentils, 1 kg"]}
```

- `max-age=60` tells every cache on the way that this response can be reused for 60 seconds without asking the server.
- `public` allows shared caches such as a CDN to store it.
- The `ETag` is a fingerprint of the content.

After the 60 seconds, the browser does not need to download everything again. It asks "has it changed?" by sending the ETag back in an `If-None-Match` header:

```text
$ curl -i -H 'If-None-Match: "69413a55b01a0fb1"' http://localhost:8080/
HTTP/1.1 304 Not Modified
Cache-Control: public, max-age=60
ETag: "69413a55b01a0fb1"
```

`304 Not Modified` has no body. The browser keeps using its copy, and only a few bytes crossed the network.

Three other `Cache-Control` values are worth knowing:

- `private`: only the user's own browser may store it, not a shared cache. Use it for pages with personal data.
- `no-cache`: may be stored, but must be checked with the server before every use. (The name is confusing: it does not mean "do not cache".)
- `no-store`: must not be stored anywhere. Use it for sensitive data such as banking pages.

## When not to cache

- **Data that must always be exact and current,** such as an account balance or the last seat on a flight. Showing an old value here is a real error, not just a slow page.
- **Data that is rarely asked for twice.** If almost every request is a miss, the cache only adds work and memory.
- **To hide a slow query you could fix.** If a query is slow because a table has no [index](/glossary/#index), add the index first. A cache in front of a broken query still has to run that query on every miss. (See [Database Indexing](/en/databases/database-indexing/).)
- **Before you have a problem.** Every cache is another place where data can be wrong. Add one when you have measured that something is slow or overloaded.

## Common mistakes

- **No expiry time.** A copy without a TTL can stay wrong forever if one update path forgets to remove it.
- **Caching errors.** If the database fails once and your code caches the empty or error result, every user sees the error until it expires. Cache only successful results, or errors for a much shorter time.
- **Sharing private data.** A page with one user's details, cached in a shared cache or a CDN, can be shown to the next user. Use `Cache-Control: private` or `no-store` for personal pages, and include the user in the cache key in your own caches.
- **Everything expiring at once.** When a popular entry expires, hundreds of requests can miss at the same moment and all hit the database together. This is often called a **cache stampede**. Common fixes: let only one request rebuild the entry while the others wait or use the old copy, or add a small random amount to each TTL so entries do not all expire together.

## Summary

- A cache keeps copies of answers close to where they are needed, so repeated requests are fast and the database does less work.
- Caches live in the browser, in CDNs, in the application's memory and in shared services such as Redis.
- Cache-aside is the usual pattern: look in the cache, on a miss read the original and save a copy.
- Give every entry an expiry time, and remove copies when the data changes.
- Do not cache data that must always be current, and do not use a cache to hide a problem you can fix.

## Check yourself

> [!QUESTION] The cache is emptied by accident. What happens?
>
> - [ ] The data is lost
> - [x] Pages are slower for a while, and the cache fills up again
> - [ ] The application shows old data
>
> A cache holds only copies. The originals are in the database. But be careful with very busy systems: the database suddenly gets all the work.

> [!QUESTION] The price of a product was changed, and the shop still shows the old one. What should have happened?
>
> - [ ] The cache should have been larger
> - [ ] The database should have been faster
> - [x] The copy should have been removed when the price changed
>
> Remove the copy whenever the original changes. An expiry time is the safety net for the places where somebody forgets that.

> [!QUESTION] Which header fits a page with a customer's personal data?
>
> - [x] `Cache-Control: private`
> - [ ] `Cache-Control: public, max-age=3600`
> - [ ] None, because browsers know this by themselves
>
> `private` keeps it out of shared caches such as a CDN. With `public`, the next visitor might see somebody else's data. For very sensitive pages, use `no-store`.

> [!QUESTION] A query takes three seconds because an index is missing. What do you do first?
>
> - [ ] Cache the result for a day
> - [x] Add the index
> - [ ] Put a CDN in front of the database
>
> With a cache, every miss still takes three seconds, and the data gets older. Repair the cause first. Maybe you then need no cache at all.

**Next:** a cache protects your database from repeated work. [Rate limiting](/en/backend/rate-limiting/) protects your whole service from too many requests.

**Read more:** MDN on [HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching), [`Cache-Control`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control) and [`ETag`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/ETag). The HTTP caching standard, [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html). Redis on [key expiry](https://redis.io/docs/latest/commands/expire/) and [eviction policies](https://redis.io/docs/latest/develop/reference/eviction/).
