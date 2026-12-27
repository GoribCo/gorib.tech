---
title: "Consistent Hashing: Add Servers Without Moving Everything"
description: "With 'hash modulo number of servers', four fifths of all keys move when a server joins. A ring brings it down to one fifth, in thirty lines of code."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, algorithms, caching, distributed-systems]
draft: true
---

You have four cache servers. For each key, everybody must know on which one it is, without asking. The simplest rule is:

```js
const server = servers[hash(key) % servers.length]
```

It works wonderfully. Until Friday, when you add a fifth server. From one second to the next, almost every key is looked for in the wrong place. The caches are full, but nobody finds anything, and all requests hit the database.

This post shows the way out. It is used in caches, in databases such as Cassandra and in load balancers.

You need [Caching](/en/system-design/caching/).

## How bad is it?

100,000 keys, first with 4 servers and then with 5:

| | Keys that have to move |
|---|---|
| `hash % n` | **79.7 %** |
| The least possible | 20 % (what the new one should get) |

Why so many? A key stays only if its remainder with 4 and with 5 is the same. With 0, 1, 2, 3 this is the case, and then not again until 20. So 4 of 20 stay, and 80 % move.

## The ring

The idea: do not count the servers, but give each one a **place**.

Imagine all possible hash values as a clock face. At the top it begins with 0, and after the largest number, it begins again. Now you calculate the hash of the **server name** and put the server at this place. For a key, you also calculate the hash, and go **clockwise to the next server**. That one is responsible.

```mermaid title="Clockwise to the next server"
flowchart LR
  K1(["key 1"]) --> A["Server A"]
  A --> K2(["key 2"])
  K2 --> B["Server B"]
  B --> K3(["key 3"])
  K3 --> C["Server C"]
  C -->|"and round again"| K1
```

If a server D is put between B and C, it takes over only the keys that lie between B and D. Until now, they belonged to C. **Nobody else notices anything.** And if D fails, its keys go to C, and all the others stay.

## The problem with luck

With only one place for each server, chance decides how large its piece of the cake is. With our four servers, it looked like this:

| Places per server | Share of A, B, C, D | Moved with a 5th |
|---|---|---|
| 1 | 3.1 % · 1.3 % · 40.2 % · 55.4 % | 17.3 % |
| 10 | 12.0 % · 39.9 % · 21.8 % · 26.3 % | 24.9 % |
| 100 | 25.7 % · 24.8 % · 25.2 % · 24.3 % | 19.6 % |
| 1,000 | 26.2 % · 24.5 % · 24.0 % · 25.3 % | 19.7 % |

With one place, D has 40 times as much work as B. So one gives each server **many** places, under names such as `A#0`, `A#1`, `A#2`. They are called **virtual nodes**. From about a hundred on, it evens out.

They have a second advantage: if a server fails, its many small pieces go to **all** the others, and not all of them to one neighbour, who would then be the next to fall over.

And a third: a server that is twice as strong simply gets twice as many places.

## In code

```js title="ring.mjs"
import { createHash } from 'node:crypto'

const hash = text => createHash('md5').update(text).digest().readUInt32BE(0)

export class Ring {
  constructor(servers, points = 100) {
    this.points = servers.flatMap(server =>
      Array.from({ length: points }, (_, i) => ({ at: hash(`${server}#${i}`), server })))
    this.points.sort((a, b) => a.at - b.at)
  }

  find(key) {
    const at = hash(key)
    let low = 0, high = this.points.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (this.points[middle].at < at) low = middle + 1
      else high = middle
    }
    return this.points[low % this.points.length].server
  }
}
```

`points` is a sorted list. `find` looks for the first place that is not before the key, with a binary search. For 4 servers with 100 places, that is about 9 steps. The `%` at the end is the "round again".

Two details are important:

- **The same hash function everywhere.** If one service calculates in Node.js and another in Python, both must come to the same result. Otherwise they look in different places.
- **The hash must scatter well.** MD5 is all right here, because it is not about security. Faster ones such as xxHash or MurmurHash are common.

In our test, not a single key moved between the **old** servers. Only those that belong to the new one moved.

## Copies on the ring

If data must not be lost, they lie on several servers. The rule is simple: on the responsible one **and the next two different ones** clockwise. "Different" is important, because two neighbouring places can belong to the same server. And better still in different data centres.

This is how it is described in the [paper on Amazon's Dynamo](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf), from which many databases learned.

## An even simpler way

It works without a ring as well. **Rendezvous hashing**: for each key, calculate a number with **every** server, and the highest wins:

```js title="rendezvous.mjs"
const best = (key, servers) =>
  servers.reduce((a, b) => (hash(a + key) >= hash(b + key) ? a : b))
```

In the test, 20.2 % moved, and it divides evenly without virtual nodes. The price: one calculation for each server. With 5 or 50 servers, that does not matter. With 5,000, the ring is better.

## Or a table

The third way is the [table with fixed buckets](/en/system-design/sharding/): key → bucket → server.

| | Ring | Rendezvous | Table with buckets |
|---|---|---|---|
| Everybody needs to know | The list of servers | The list of servers | The whole table |
| Who decides where something is? | The hash | The hash | **You** |
| Move a single hot part | Hardly possible | Hardly possible | Easy |
| Suits | Caches, many changing servers | Few servers | Databases |

For caches, the ring is ideal: if a key is in the wrong place, it is only loaded once more. For a database, one wants more control, and takes the table.

## Hot keys remain

Consistent hashing distributes **keys**, and not **work**. If half of the country looks at one product, this one key is on one server, no matter how clever the ring is. What helps against it is in [Cache Problems](/en/system-design/cache-problems/).

There is also a version "with bounded loads": if the responsible server already has clearly more than the average, the key goes to the next one. Some load balancers offer that.

## Do you have to build it yourself?

Rarely. Clients for Memcached can do it, Cassandra does it inside, Envoy and HAProxy have it as a setting, and Valkey Cluster uses the table. But you should know which way your tool uses. Otherwise you will be surprised when you add a server.

> [!WARNING]
> With a cache, look at your client's setting **before** you add a server. In some, the simple modulo is the default.

## And the list of servers?

A small question that decides much in practice: how does everybody learn that server 5 exists? If one program already knows it and another does not, they look in different places for some seconds. For a cache, that is all right. For data, you need a place on which everybody agrees, such as etcd or the control of the database itself. Do not solve this yourself.

## Common mistakes

- **`hash % n`** for something that will grow.
- **One place for each server.**
- **Counting on it against hot keys.**
- **A random number or `Math.random()` instead of a hash.** Then nobody finds anything again.
- **Including the address of the server in the hash, if it changes** with every restart. Take a fixed name.

## Summary

- With `hash % n`, almost all keys move when `n` changes.
- On the ring, each key belongs to the next server clockwise. Only the neighbour's part moves.
- Many virtual places per server make it even.
- Rendezvous hashing is simpler with few servers, and a table gives more control.
- Hot keys are a different problem.

## Check yourself

> [!QUESTION] You have 9 servers with a ring and many virtual places, and add a tenth. How many keys move, roughly?
>
> - [ ] 90 %
> - [x] 10 %
> - [ ] None
>
> The new one should have a tenth of the keys, and exactly these move to it. With `hash % n`, it would be about 90 %.

> [!QUESTION] What are virtual nodes good for?
>
> - [ ] They save memory
> - [ ] They encrypt the connection
> - [x] The pieces become even, and the work of a failed server is divided among all
>
> With only one place, chance makes some pieces very large. Many small pieces balance each other out.

> [!QUESTION] One single product gets half of all requests. Does consistent hashing help?
>
> - [x] No, one key is always on one server
> - [ ] Yes, it divides the requests evenly
> - [ ] Yes, with enough virtual nodes
>
> It divides keys, and not requests. For a hot key, you need copies on several servers or a small cache in the app itself.

> [!QUESTION] Two services calculate the server with different hash functions. What happens?
>
> - [ ] Nothing, the ring balances it out
> - [x] They look for the same key on different servers
> - [ ] The keys are encrypted twice
>
> Everybody must agree on the function and on the names of the servers. Otherwise one writes in one place and the other reads in another.

**Next:** if data are on several servers, they can contradict each other: [The CAP Theorem and PACELC](/en/system-design/cap-and-pacelc/).

**Read more:** the [Dynamo paper](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf), chapter 4, readable even without previous knowledge.
