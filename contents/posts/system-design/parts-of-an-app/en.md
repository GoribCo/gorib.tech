---
title: "Clients, Servers and Databases: The Parts of an App"
description: "Follow one tap on a button through the parts of an app, learn what each part is responsible for, and see how a small app grows into a large one."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [system-design, web, architecture, beginners]
draft: true
---

You tap a heart under a picture, and it turns red. It feels like one thing that happens in your phone. In reality, several computers have worked together, perhaps in two countries, and all of that took a fraction of a second.

Every large app, from a shop to a social network, is made of a few kinds of parts. When you know them, a drawing of a big system no longer looks like magic. This post introduces them with that one tap.

You need [How the Web Works](/en/networking/how-the-web-works/), which explains requests and responses.

## Three parts

| Part | Its job | Example |
|---|---|---|
| **Client** | Shows things to a person, and takes their input | A web page, a mobile app |
| **Server** | Decides what is allowed, and does the work | A program in Node.js, Python, Java or Go |
| **Database** | Remembers | PostgreSQL, MySQL |

```mermaid title="One tap on the heart"
sequenceDiagram
  participant C as Client (phone)
  participant S as Server
  participant D as Database
  C->>S: Amina likes picture 7
  S->>S: Is she signed in? May she see it?
  S->>D: Save the like
  D-->>S: Saved, there are 12 now
  S-->>C: OK, 12 likes
  C->>C: Show a red heart and "12"
```

People often call the first part the [frontend](/glossary/#frontend) and the other two the [backend](/glossary/#backend).

## Why not connect the phone to the database?

It would be simpler: the app writes the like directly into the database, and we save a whole part. There are good reasons why almost nobody does that without a guard in between:

- **You do not control the client.** It runs on somebody else's device. People can change the app or send their own requests. If the client could write to the database, anybody could give a picture a million likes.
- **The rules must be in one place.** "Only friends may see this picture" must be true for the web page, the Android app and the iPhone app.
- **The database is a secret.** Its password cannot be hidden in an app that everybody can download.

So the server is the **doorkeeper**. It trusts nobody, checks every request, and only then talks to the database. (Some services let an app talk to a database "directly". They have a doorkeeper too: it is built in, and you write its rules.)

## What belongs where?

When you build something new, ask for each task who should do it:

| Task | Where | Why |
|---|---|---|
| Show a red heart at once | Client | It must feel quick |
| Check that the comment is not empty | Client **and** server | On the client to help, on the server to be safe |
| Decide whether Amina may delete the picture | Server | Safety is never decided on the client |
| Make sure that nobody likes a picture twice | Database, with a rule | Only it sees all requests, even two at the same moment |
| Remember the like | Database | Clients and servers can disappear at any time |

The last line has an important consequence. A server should keep **nothing that matters** in its own memory. Then you can stop it, replace it, or start a second one, and nothing is lost. Such a server is called **stateless**, and it is the key to growing.

## How a small app grows

Nobody starts with a large system. Parts are added when a problem appears:

1. **One computer.** Server and database run on the same machine. For a small project, this is completely fine.
2. **The two compete for memory.** The database moves to its own machine.
3. **One server is too slow for all visitors.** You start a second and a third. A **load balancer** in front shares the requests among them. This works only if the servers are stateless.
4. **The database answers the same questions again and again.** A [cache](/en/system-design/caching/) remembers the answers.
5. **Pictures travel around the world.** A **CDN** keeps copies near the visitors, and an **object storage** keeps the originals.
6. **Some work takes long**, such as making small versions of a picture. The server puts it into a **queue**, and a **worker** does it later.

```mermaid title="The same app, some years later"
flowchart TD
  C["Clients"] --> CDN["CDN<br/>pictures, scripts"]
  C --> LB["Load balancer"]
  LB --> S1["Server"]
  LB --> S2["Server"]
  S1 --> K[("Cache")]
  S2 --> K
  S1 --> D[("Database")]
  S2 --> D
  S1 --> Q["Queue"]
  Q --> W["Worker"]
  CDN --> O[("Object storage")]
  W --> O
```

It looks complicated, but each box answers one question, and you meet every one of them in this series. The heart of it is still client, server, database.

## One program or many?

All the server code can be one program. It is called a **monolith**, and it is a good way to begin. Large companies often split it into many small programs, the **microservices**, so that many teams can work at the same time. That brings new problems, because the programs must now talk over a network. If you are a small team, one well-organised program is usually the better choice.

## Look at a real app

Open a website that you use every day, press `F12` and choose **Network**. Then click on something, and look at the requests:

- Which ones bring pictures and scripts? They often come from another domain. That is a CDN.
- Which ones bring data, often as JSON? That is the server.
- Where is the database? You cannot see it. That is how it should be.

## Common misunderstandings

- **"The server is a special, large computer."** It is a program that waits for requests. It can run on your laptop.
- **"The cloud is something else."** It is other people's computers, which you rent.
- **"A big app needs a big design from the first day."** Every part that you add can break and has to be looked after. Add it when you need it.
- **"What is hidden in the app is safe."** Everything that you send to a client can be read there.

## Summary

- The client shows, the server decides, the database remembers.
- The server stands between the two because clients cannot be trusted.
- Servers that keep nothing important in memory can be multiplied and replaced.
- Large systems grow from this core. Each new part solves one problem and costs some effort.

## Check yourself

> [!QUESTION] Where must the app decide whether Amina may delete a picture?
>
> - [ ] In the client, because it knows who is signed in
> - [x] On the server
> - [ ] In the CDN
>
> A person can change the client or send a request without it. Hiding the button is friendly, but only the server can really refuse.

> [!QUESTION] What does "stateless" mean for a server?
>
> - [x] It keeps nothing important in its own memory between requests
> - [ ] It has no connection to a database
> - [ ] It never changes any data
>
> It can write to a database. But because it remembers nothing by itself, every request can go to any copy of the server, and each copy can be replaced.

> [!QUESTION] A project has 50 visitors a day and runs on one machine without problems. What should it add?
>
> - [ ] A load balancer and three servers
> - [ ] A queue and a cache
> - [x] Nothing for now, except backups
>
> Each new part costs money and time and can break. Add one when it solves a problem that you really have. A backup is different, because you need it before the problem comes.

> [!QUESTION] Why does the database get a rule "one like per person and picture", if the server already checks it?
>
> - [ ] Because servers cannot count
> - [ ] Because the client can then skip its own check
> - [x] Because two requests at the same moment could both pass the check on the server
>
> Two servers may look at the same time and both see "no like yet". The database puts the two in order and refuses the second.

**Next:** there are many ways to combine these parts. How do you decide? [What System Design Is](/en/system-design/what-is-system-design/).

**Read more:** MDN's [introduction to the server side](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/First_steps/Introduction).
