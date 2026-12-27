---
title: "Back-of-the-Envelope Estimates"
description: "Find out in five minutes whether an idea needs one server or a hundred: a few numbers to remember, simple rounding, and a complete example."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [estimates, capacity, system-design, beginners]
draft: true
---

"We expect a million users a day. Do we need Kubernetes?" You could argue about it for an hour. Or you could calculate for five minutes, on the back of an envelope.

An estimate does not have to be exact. It should tell you the **size** of the problem: is it 10, 1,000 or 100,000 requests per second? One gigabyte or a thousand terabytes? Each of these leads to a different design. A factor of two rarely changes anything.

It helps to know [Latency and Throughput](/en/system-design/latency-and-throughput/).

## Round without shame

You want to calculate in your head. So make the numbers friendly:

- A day has 86,400 seconds. Say **100,000**.
- A year has 365 days. Say **400**, or 350.
- 37 million becomes 40 million.

You make an error of 10 or 20 percent. Your guess about the number of users is much further off anyway.

The most useful shortcut is this one:

> **One million requests per day are about 12 per second.**

So 10 million a day are about 120 per second, and 100 million about 1,200. Many ideas that sound huge are suddenly quite small.

## Numbers worth remembering

| Thing | Rough size |
|---|---|
| A short text, such as a comment | Some hundred bytes |
| A row in a table | Up to 1 kB |
| A picture for the web | 100 to 500 kB |
| A photo from a phone | 2 to 5 MB |
| One minute of video in good quality | Some ten MB |
| One thousand of … | kB → MB → GB → TB → PB |

And two rules for traffic:

- **Peak:** people do not come evenly over the day. Take the average times 3 to 5 for the busy hour. For something that starts at a fixed time, such as ticket sales, take much more.
- **Reading and writing:** most apps read far more than they write. Estimate them separately, because they lead to different solutions.

These are starting points. If you have real numbers from your own system, use those.

## A complete example

An app for sharing pictures. The assumptions, spoken aloud:

- 1 million people use it each day.
- Each looks at 20 pictures.
- One in ten uploads one picture.
- A picture has 500 kB.

You could do this by hand. Here it is as a program, so that you can change the assumptions:

```js title="estimate.mjs"
const DAY = 86_400 // seconds

const users = 1_000_000 // per day
const readsPerUser = 20
const picturesPerDay = users * 0.1
const pictureSize = 500_000 // bytes

const reads = (users * readsPerUser) / DAY
console.log('reads per second, average:', Math.round(reads))
console.log('reads per second, busy hour (×5):', Math.round(reads * 5))
console.log('uploads per second:', (picturesPerDay / DAY).toFixed(1))
console.log('storage per day:', picturesPerDay * pictureSize / 1e9, 'GB')
console.log('storage per year:', (picturesPerDay * pictureSize * 365 / 1e12).toFixed(1), 'TB')
console.log('traffic, average:', Math.round(reads * pictureSize * 8 / 1e6), 'Mbit/s')
```

```text
reads per second, average: 231
reads per second, busy hour (×5): 1157
uploads per second: 1.2
storage per day: 50 GB
storage per year: 18.3 TB
traffic, average: 926 Mbit/s
```

Now comes the important part: **what do the numbers say?**

- **Uploads: about one per second.** That is little. One database can write this down without any effort.
- **Reads: about a thousand per second in the evening.** Possible for a few servers. But they are pictures, and the same popular ones again and again. That is a perfect job for a [CDN](/en/system-design/cdn/).
- **Storage: 18 TB a year.** Too much for the disk of a server, no problem for an [object storage](/en/system-design/object-storage/). Several sizes of each picture and copies make it more.
- **Traffic: almost 1 Gbit/s on average**, and five times as much in the evening. This is the number that hurts. It costs money, and it says that a smaller format would be worth more than any clever server.

Without calculating, we might have worried about the database. The numbers point to the pictures.

```mermaid title="From an idea to a decision"
flowchart LR
  A["Users per day"] --> B["Requests<br/>per second"]
  B --> C["× 3 to 5<br/>for the peak"]
  A --> D["New data<br/>per day"]
  D --> E["Per year,<br/>with copies"]
  C --> F["Which part<br/>is the problem?"]
  E --> F
```

## How many servers?

You need to know how much **one** server can do. This depends so much on the work that you should not take a number from an article. Measure it: send your own app more and more requests, until the answers become too slow.

Suppose you find 400 requests per second for one server, and you need 1,200 at the peak:

1. 1,200 ÷ 400 = 3 servers.
2. They should not be more than about 60 or 70 percent busy, so 5.
3. If one fails, the others must still be enough. That is now the case.

You can also turn it around. If a request needs 50 ms of a processor's time, one core can do 20 per second at most.

## How many things at the same time?

There is a small formula that helps surprisingly often. It is called Little's law:

> **things at the same time = arrivals per second × time that each one takes**

If 200 requests per second arrive, and each takes 0.1 seconds, about 20 are in progress at any moment. If the database becomes slow and each takes 2 seconds, it is 400. Your pool has 20 connections. Now you know why everything stands still, although no more people came than usual.

## Check your result

- **Can it be?** If your app needs more storage than a large video platform, a zero is wrong.
- **Bits or bytes?** Networks are measured in bits, files in bytes. The factor is 8, and it is the most common mistake.
- **What if I am wrong by a factor of 10?** Would the design still work? If yes, stop calculating. If not, find out this number more exactly.

## Common mistakes

- **Too exact.** "231.48 requests per second" pretends a certainty that you do not have. Say "some hundred".
- **Hidden assumptions.** Write them down, so that others can say: "Only one in a hundred uploads something."
- **Only the average.** Systems break at the peak.
- **Forgetting copies.** Replicas, backups and several sizes easily multiply the storage by three.
- **Calculating and then ignoring it.** If the result says "one server", then it is one server.

## Summary

- Estimate the size, not the exact value.
- One million a day are about 12 per second.
- Separate reading from writing, and the average from the peak.
- Let the numbers show you which part needs your attention.
- Write down the assumptions, and check bits and bytes.

## Check yourself

> [!QUESTION] An app gets 5 million requests a day. How many is that per second, on average?
>
> - [ ] About 6
> - [x] About 60
> - [ ] About 6,000
>
> One million a day are about 12 per second, so five million are about 60. In the busy hour, plan for 200 to 300.

> [!QUESTION] Your estimate says 1,000 requests per second, but it could also be 1,500. What do you do?
>
> - [x] Go on, because the design is probably the same
> - [ ] Calculate again with more digits
> - [ ] Plan for 100,000, to be safe
>
> An estimate shows the size. Between 1,000 and 1,500, you need perhaps one more server, but not another design. A factor of 10 would be a different matter.

> [!QUESTION] A server has a connection with 1 Gbit/s. How many files of 1 MB can it send per second at most?
>
> - [ ] About 1,000
> - [ ] About 8,000
> - [x] About 125
>
> 1 MB is 8 Mbit. 1,000 Mbit per second divided by 8 are 125. Whoever forgets the factor of 8 plans with far too much.

> [!QUESTION] 100 requests per second arrive, and each takes half a second. How many are in progress at the same time?
>
> - [ ] 200
> - [x] 50
> - [ ] 100
>
> Arrivals per second times duration: 100 × 0.5 = 50. This tells you, for example, how many connections you need.

**Next:** now you have everything for a first complete design: [Design a URL Shortener](/en/system-design/design-a-url-shortener/).

**Read more:** the chapter on [designing large systems](https://sre.google/workbook/non-abstract-design/) in Google's *Site Reliability Workbook* calculates a large system from beginning to end.
