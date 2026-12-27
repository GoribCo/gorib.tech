---
title: "Cache Problems: Stampedes, Hot Keys and Old Data"
description: "An entry expires, and 500 requests hit the database in the same instant. The four classic accidents with caches, and how a few lines prevent them."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, caching, performance, reliability]
draft: true
---

Your start page is cached for 60 seconds. It takes the database 200 ms to put it together. For months, everything is fine. Then an article goes round the world, 2,500 people per second come, and once a minute your database collapses for a moment. Always at the same second.

The cache is not broken. It does exactly what you told it. This post shows the four accidents that caches cause themselves, with code that prevents them.

You need [Caching](/en/system-design/caching/), above all the pattern **cache-aside**.

## Accident 1: the stampede

The entry expires. In the next 200 ms, while the first request is still asking the database, 500 more come. None of them finds anything. **All** ask the database.

Tried with Valkey and a query that takes 200 ms, with 500 requests at the same moment:

| Way | Queries to the database | All finished after |
|---|---|---|
| Simple cache-aside | **500** | 254 ms |
| Only once in each process | 1 | 218 ms |
| With a lock in the cache | 1 | 289 ms |
| Show the old one, renew behind the scenes | 1 | **34 ms** |

### Only once in each process

The simplest remedy, without a further tool. Whoever comes while the query is already running waits for the **same** result:

```js title="once.mjs"
const running = new Map()

export async function cached(key, load, seconds = 60) {
  const hit = await cache.get(key)
  if (hit) return JSON.parse(hit)

  if (!running.has(key)) {
    const work = load()
      .then(async value => {
        await cache.set(key, JSON.stringify(value), 'EX', seconds)
        return value
      })
      .finally(() => running.delete(key))
    running.set(key, work)
  }
  return running.get(key)
}
```

With 10 instances of your app, there are now 10 queries instead of 500. That is usually enough. Begin with this one.

### Show the old one, renew behind the scenes

The most pleasant for visitors: nobody waits. Each entry has **two** times: until when it is fresh, and until when it may still be used in an emergency.

```js title="stale.mjs"
export async function cachedStale(key, load, fresh = 60, old = 600) {
  const refresh = async () => {
    const value = await load()
    const entry = { value, until: Date.now() + fresh * 1000 }
    await cache.set(key, JSON.stringify(entry), 'EX', fresh + old)
    return value
  }

  const hit = JSON.parse(await cache.get(key))
  if (!hit) return refresh()
  if (hit.until < Date.now()) {
    const first = await cache.set(`lock:${key}`, '1', 'PX', 5000, 'NX')
    if (first) refresh().catch(error => console.error('refresh failed', error))
  }
  return hit.value
}
```

`NX` means "only if it does not exist yet". So exactly one gets the lock and does the work. All the others take the old value. The lock disappears by itself after 5 seconds, even if its owner crashes.

It has a second advantage: if the database is down, your page goes on showing the old state for ten more minutes. HTTP can do the same with [`stale-while-revalidate`](https://www.rfc-editor.org/rfc/rfc5861.html), and many [CDNs](/en/system-design/cdn/) support it.

What remains: if there is **nothing** in the cache at all, everybody still loads. So combine both ways.

## Accident 2: everything expires together

After a restart, you fill the cache with 10,000 products, each for 300 seconds. After exactly 300 seconds, all 10,000 expire **in the same second**.

The remedy is one line, a little chance:

```js
const spread = seconds => Math.round(seconds * (0.9 + Math.random() * 0.2))
```

| | Expired in the worst second |
|---|---|
| All 300 s | 10,000 |
| 270 to 330 s | about 200 |

It is the same idea as with the [pauses between repetitions](/en/backend/timeouts-retries-backoff/). Chance prevents everybody from marching in step.

## Accident 3: the hot key

A cache with 10 servers. The keys are [evenly distributed](/en/system-design/consistent-hashing/). But today, half of all people look at **one** product. This one key is on **one** server, and that one has as much work as all the others together.

More servers do not help. This does:

- **A small cache in the app itself**, for one or two seconds. With 20 instances, at most 20 requests per second for this key reach the cache server, whether 100 people come or 100,000.
- **Several copies:** save it as `product:7#0` to `product:7#9`, and read a random one. When changing, you must change all ten.
- **Go further out:** if it is the same for everybody, it belongs into the CDN.

How do you find hot keys? Count in the app, by random sample, or use the tools of the cache (`valkey-cli --hotkeys` needs an LFU setting for this).

A relative is the **large** key: one entry with 20 MB. Each time, it blocks the line for everybody else. Divide it.

## Accident 4: old data

The price in the database is 12, and in the cache 10. For how long?

The usual rule: **change the database, then delete the key** (do not write it anew). The next one loads the fresh value. This leaves two gaps:

**The deleting fails.** The database is changed, the cache server did not answer for a moment, and the old price stays. Remedies: always a time limit, so that every mistake ends by itself. And for important things, do the deleting through the [outbox](/en/backend/outbox-pattern/).

**A race:**

```mermaid title="The old value comes back"
sequenceDiagram
  participant R as Reader
  participant D as Database
  participant C as Cache
  participant W as Writer
  R->>C: Price? Nothing there
  R->>D: Price? 10
  W->>D: The price is now 12
  W->>C: Delete the key
  R->>C: Save 10
  Note over C: The old price stays until it expires
```

It is rare, but it happens. Remedies: a short lifetime, deleting a second time after a second, or saving a **version** as well and never replacing a newer one by an older one.

And with several copies: if you delete the key and the next reader asks a [replica that is behind](/en/system-design/consistency-models/), the old value lands in the cache again. So load from the primary directly after a change.

> [!IMPORTANT]
> Never base a decision on a cache. Show the price from it, but calculate at the checkout with the one from the database.

## And two smaller ones

**What does not exist.** Somebody asks for product 999999999, a thousand times. It is never in the cache, so each time the database is asked. Save the "does not exist" too, but only briefly (30 seconds), and check beforehand whether the number can be right at all.

**The cache is gone.** It restarts and is empty. Now **everything** hits the database, which has not been used to that for months. Ask yourself today: can your database do it for five minutes without a cache? If not, the cache is not a convenience, but a [part that must not fail](/en/system-design/single-points-of-failure/). Then you need a limit for simultaneous queries, a copy of the cache, and a way to fill it slowly.

And very important: if the cache does not answer, wait 50 ms and not 30 seconds.

## Whose data are these?

The worst accident with a cache is not about speed. Somebody caches `/account` under this address, and the next visitor sees the account of the previous one. So:

- For personal data, the id of the person belongs into the key: `basket:user:42`.
- In HTTP: `Cache-Control: private` or `no-store`.
- The language, the currency and the permissions belong into the key too, if they change the answer.

## What do you watch?

- **Hit rate** for each kind of key. If it drops suddenly, somebody has changed a key.
- **Queries to the database**: small peaks at regular intervals are stampedes.
- **Evicted entries**: if many are thrown out before their time, the cache is too small.
- **The age** of what you deliver.

## Common mistakes

- **The same lifetime for everything.**
- **A lock without an end.** If its owner dies, everybody waits for ever.
- **Entries without a time limit.** Mistakes then live for ever as well.
- **Building all the remedies at once.** Begin with "once per process" and a little chance.
- **Personal data under a common key.**

## Summary

- A stampede arises when an entry that is used a lot expires. Let only one load.
- Show the old one and renew behind the scenes: nobody waits, and failures are bridged.
- Spread the lifetimes with chance.
- For hot keys, a very short cache in the app helps.
- Change the database, delete the key, and always set a time limit.

## Check yourself

> [!QUESTION] Every 60 seconds, your database has a short peak. What is the probable reason?
>
> - [ ] The disk is full
> - [ ] An attack
> - [x] A much-used entry expires, and many load it at the same time
>
> The regular interval that matches the lifetime gives it away. Let only one request load, and the others wait or take the old value.

> [!QUESTION] One key gets half of all requests. You double the number of cache servers. What happens?
>
> - [ ] The load is halved
> - [x] Almost nothing, the key is still on one server
> - [ ] The key is divided
>
> More servers distribute more keys, but not one single one. A short cache in the app or several copies help.

> [!QUESTION] What do you do with the cache after changing a price in the database?
>
> - [x] Delete the key, and the next one loads it freshly
> - [ ] Nothing, it notices this by itself
> - [ ] Empty the whole cache
>
> Emptying everything would cause a rush on the database. Deleting one key is small and safe, and the time limit catches the remaining cases.

> [!QUESTION] Why does the lock in the example have a time limit of 5 seconds?
>
> - [ ] Because Valkey needs one
> - [ ] So that the value stays fresh
> - [x] So that it disappears if its owner crashes
>
> Without a limit, nobody would ever renew the entry again after a crash.

**Next:** parts that do not ask each other, but tell each other what has happened: [Event-Driven Architecture](/en/system-design/event-driven-architecture/).

**Read more:** a paper with a clever idea, in which entries are [renewed at random a little before they expire](https://cseweb.ucsd.edu/~avattani/papers/cache_stampede.pdf).
