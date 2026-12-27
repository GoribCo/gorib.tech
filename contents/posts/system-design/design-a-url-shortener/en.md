---
title: "Design a URL Shortener"
description: "Your first complete system design: requirements, numbers, a working version in one file, and then only the improvements that the numbers ask for."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [system-design, api, postgresql, interview]
draft: true
---

You want to print a web address on a poster. It has 140 characters, and nobody will type that. So you use a service that turns it into something like `go.example/SrfelWg`. Whoever opens the short address lands on the long one.

It sounds like a task for an afternoon, and in its smallest form it is one. That is why it is a popular first question in interviews. It is small enough to finish, and it has a few points where you have to think. This post goes through it with the method from [What System Design Is](/en/system-design/what-is-system-design/).

## 1. What must it do?

- Create a short address for a long one.
- Forward everybody who opens the short one.

**Not in the first version:** user accounts, own names such as `/summer`, statistics, an end date. In an interview, ask about these. They change the design.

## 2. How well?

| Question | Assumption |
|---|---|
| How many new links? | 300,000 a day |
| How often is each opened? | Around 100 times as often as created, so 30 million a day |
| How fast? | Forwarding takes less than 50 ms on the server |
| How reliable? | Forwarding is more important than creating. Printed posters cannot be changed |
| How long do links live? | Years |

Now the [estimates](/en/system-design/back-of-the-envelope/):

- **Creating:** 300,000 a day are about 4 per second. That is almost nothing.
- **Forwarding:** 30 million a day are about 350 per second, and in the busy hour perhaps 1,500.
- **Storage:** 300,000 × 365 are about 110 million links a year. With 500 bytes each, this makes about 55 GB a year.

So it is a system that **reads much and writes little**, with small data. One database can hold it for years.

## 3. How do we make the code?

This is the heart of the task. How long must the code be? With digits, capital and small letters, there are 62 characters:

| Length | Possible codes |
|---|---|
| 5 | 916 million |
| 6 | 57 billion |
| 7 | 3.5 trillion |

And how do we choose one?

| Way | Good | Not so good |
|---|---|---|
| **Count up**: 1, 2, 3 …, written with 62 characters | Never the same twice, very short | Everybody can guess the next one and look through all links |
| **Hash** of the long address, shortened | The same address gives the same code | Two addresses can get the same code, and you have to deal with it |
| **Random** | Cannot be guessed, simple | Could be taken already, so you must check |

We take **random with 7 characters**. Even with a billion links, a new code is already taken in only about 1 of 3,500 cases. Then we just try again.

People like to store private things behind short links. That codes cannot be guessed is therefore not a detail. But it is not a real protection either: with enough patience, one can try many.

## 4. The simplest version

```sql title="links.sql"
CREATE TABLE links (
  code       text PRIMARY KEY,
  target     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

```js title="shortener.mjs"
import { randomInt } from 'node:crypto'
import express from 'express'
import { pool } from './db.mjs'

const LETTERS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const newCode = () => Array.from({ length: 7 }, () => LETTERS[randomInt(LETTERS.length)]).join('')

const app = express()
app.use(express.json({ limit: '10kb' }))

app.post('/links', async (req, res) => {
  const target = URL.parse(String(req.body?.target))
  if (!['http:', 'https:'].includes(target?.protocol)) {
    return res.status(422).json({ title: 'target must be a web address', status: 422 })
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const { rows } = await pool.query(
      'INSERT INTO links (code, target) VALUES ($1, $2) ON CONFLICT (code) DO NOTHING RETURNING code',
      [newCode(), target.href],
    )
    if (rows.length === 1) return res.status(201).json({ code: rows[0].code, target: target.href })
  }
  res.status(503).json({ title: 'No free code found, please try again', status: 503 })
})

app.get('/:code', async (req, res) => {
  const { rows } = await pool.query('SELECT target FROM links WHERE code = $1', [req.params.code])
  if (rows.length === 0) return res.status(404).json({ title: 'Unknown link', status: 404 })
  res.set('Cache-Control', 'public, max-age=300').redirect(302, rows[0].target)
})

app.listen(process.env.PORT ?? 4000, () => console.log('Ready'))
```

`db.mjs` is the file from [Connect an API to PostgreSQL](/en/backend/connect-api-to-postgresql/).

```text
$ curl -H 'Content-Type: application/json' -d '{"target":"https://example.com/a/very/long/address?with=details"}' http://localhost:4000/links
{"code":"SrfelWg","target":"https://example.com/a/very/long/address?with=details"}

$ curl -i http://localhost:4000/SrfelWg
HTTP/1.1 302 Found
Cache-Control: public, max-age=300
Location: https://example.com/a/very/long/address?with=details

$ curl -H 'Content-Type: application/json' -d '{"target":"javascript:alert(1)"}' http://localhost:4000/links
{"title":"target must be a web address","status":422}
```

(Some headers are left out.) This is a complete, working system. Three decisions in it are worth explaining:

- **The primary key does the check.** `ON CONFLICT DO NOTHING` tries to insert. If the code exists, no row comes back, and we try the next one. If we asked first "is it free?" and then inserted, two requests could get the same answer at the same moment.
- **Only `http` and `https`.** Otherwise somebody could store an address that runs code.
- **`302` and not `301`.** Both forward. `301` means "forever", and browsers may remember it for a very long time. Then you can never correct a wrong link, and you do not see further visits. `302` means "for now". The price is that more requests reach you. With `Cache-Control`, we allow a copy for five minutes.

## 5. Follow a request, and find the weak point

What breaks first? With 1,500 requests per second in the evening, every forwarding asks the database. It is a search by primary key, which is very fast, so a good database can probably do it. But two things are not nice:

1. If the database is down, **no poster in the world works any more**. We said that this is the most important part.
2. A link in the news can suddenly get ten times as many visits as everything else.

## 6. Improve exactly that

**A cache.** Links almost never change, and a few are opened very often. That is the ideal case for [caching](/en/system-design/caching/). If 90 of 100 requests are answered from the cache, the database gets only 150 per second.

**Several servers.** The program keeps nothing in memory, so we can put two or three behind a [load balancer](/en/system-design/load-balancing/).

**A replica of the database.** [It](/en/databases/replication/) can take over if the primary fails, and it can answer the reads for forwarding at any time. A new link may be missing there for a moment. In this case, ask the primary once more before you answer `404`.

```mermaid title="The design after the improvements"
flowchart TD
  V["Visitors"] --> LB["Load balancer"]
  LB --> S1["Server"]
  LB --> S2["Server"]
  S1 --> C[("Cache")]
  S2 --> C
  S1 -->|not in the cache| R[("Replica")]
  S2 -->|not in the cache| R
  S1 -->|new links| P[("Primary")]
  S2 -->|new links| P
  P --> R
```

What did we **not** add? No sharding, because 55 GB a year fit on one machine. No queue, because nothing takes long. If somebody asks, you can say from which numbers on you would change that.

## 7. The part that everybody forgets

A public shortener will be **misused**, usually within days. Criminals love addresses that hide where they lead. So you need:

- [Rate limits](/en/backend/rate-limiting/) for creating.
- A check of the target against lists of dangerous sites, also later, because a site can turn bad.
- A way to report links, and to block one quickly. This is one more reason for `302` and a short time in the cache.
- A page that shows where a link leads, before one goes there.

Say this in an interview. It shows that you think of real people and not only of boxes.

## If statistics are wanted

"How often was my link opened?" changes something. If every forwarding also writes to the database, the system that only reads becomes one that writes 1,500 times per second. So do not count while the visitor waits. Collect the visits, and write the sums every few seconds, or put them into a [queue](/en/backend/background-jobs-and-queues/). And think about privacy: a number per day is often enough, without storing who it was.

## Common mistakes

- **Drawing at once.** Without numbers, you do not know that reading is the problem.
- **Checking first and inserting afterwards.** Let the database decide.
- **Codes that count up**, without thinking about guessing.
- **A design for a billion users**, when the task says a hundred thousand.
- **Forgetting misuse.**

## Summary

- Many reads, few writes, small data: the numbers lead to a cache and replicas.
- Random codes with 7 characters, and the primary key prevents doubles.
- `302` keeps the control with you.
- Begin with one file and one table, and add only what the numbers ask for.
- A public service needs protection against misuse.

## Check yourself

> [!QUESTION] Why does the design try to insert the code at once, instead of asking first whether it is free?
>
> - [ ] Because asking is not possible with a primary key
> - [x] Because two requests could both get the answer "free"
> - [ ] Because the code would be longer otherwise
>
> Between the question and the insert, another request can take the code. The database decides one after the other, so only one of them wins.

> [!QUESTION] What speaks against `301` here?
>
> - [ ] It is slower than `302`
> - [ ] It does not work on phones
> - [x] Browsers may remember it, and you cannot correct or block the link any more
>
> `301` says that the address has moved forever. A browser then no longer asks you. For links that may have to be blocked, you want to keep control.

> [!QUESTION] The estimate says 4 new links and 1,500 forwards per second. Where do you put your effort?
>
> - [x] Into fast and reliable reading
> - [ ] Into fast writing
> - [ ] Into both equally
>
> Four writes per second are no problem for any database. Reading is what people notice, and what must not fail.

> [!QUESTION] You want to show how often each link was opened. What is a good way?
>
> - [ ] Update a counter in the database before each forward
> - [x] Collect the visits and write the sums from time to time
> - [ ] Ask the visitors
>
> A write for each visit would make forwarding slower and burden the database. If a number is a few seconds old, nobody minds.

**Next:** the next design has files that are large, and a feed: [Design an Image Sharing App](/en/system-design/design-an-image-sharing-app/).

**Read more:** the HTTP standard on [redirects](https://www.rfc-editor.org/rfc/rfc9110.html#name-302-found).
