---
title: "Design an Image Sharing App"
description: "Put all the parts together: upload pictures, process them in the background, show a feed, and explain every decision with a number."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [system-design, storage, queues, interview]
draft: true
---

People post pictures, follow each other, and see a page with the newest pictures of everybody they follow. You have used such an app. Could you design one?

This is the last part of the series, and it needs almost everything from the others: storage, a CDN, a queue, a database, a cache. The aim is not to copy a famous app. It is to go from a wish to a design, step by step, and to be able to say **why** each part is there.

If you have not read [Design a URL Shortener](/en/system-design/design-a-url-shortener/) yet, begin there. The method is the same, and the task is smaller.

## 1. What must it do?

- Upload a picture with a short text.
- Follow other people.
- See a **feed**: the newest pictures of the people one follows.

**Not now:** comments, likes, messages, videos, search, recommendations. Each would be a task of its own.

## 2. How well?

These are the assumptions from [the post about estimates](/en/system-design/back-of-the-envelope/), with the results:

| | Assumption | Result |
|---|---|---|
| People per day | 1 million | |
| Pictures looked at | 20 per person | About 230 per second, up to 1,200 in the evening |
| Uploads | One in ten people, one picture | About 1 per second |
| Storage | 500 kB per picture | 50 GB a day, 18 TB a year |
| Traffic | | Almost 1 Gbit/s on average |

And the quality goals:

- The feed appears in less than half a second.
- A picture that was shown as "posted" is never lost.
- Followers may see a new picture some seconds later. That is an important sentence, because it gives us freedom.

The numbers say: **writing is easy, and the pictures are the heavy part.**

## 3. The data

What are the things? People, pictures, and who follows whom:

```sql title="schema.sql"
CREATE TABLE users (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE pictures (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    bigint NOT NULL REFERENCES users (id),
  file_key   text NOT NULL,
  caption    text NOT NULL DEFAULT '',
  status     text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'ready', 'refused')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE follows (
  follower_id bigint NOT NULL REFERENCES users (id),
  followed_id bigint NOT NULL REFERENCES users (id),
  PRIMARY KEY (follower_id, followed_id)
);

CREATE INDEX pictures_by_user ON pictures (user_id, id DESC) WHERE status = 'ready';
```

The data are connected and small: 100,000 rows a day. A [relational database](/en/databases/sql-or-nosql/) fits. The pictures themselves are **not** in it. `file_key` says where they are in the [object storage](/en/system-design/object-storage/).

## 4. Uploading

```mermaid title="From the phone to the feed"
sequenceDiagram
  participant P as Phone
  participant S as Server
  participant O as Object storage
  participant Q as Queue and worker
  P->>S: I want to post a picture
  S->>S: Save the row, status "waiting"
  S-->>P: Upload it to this address
  P->>O: The picture (3 MB)
  P->>S: It is there
  S->>Q: Job: prepare picture 7
  S-->>P: Thank you, it will appear soon
  Q->>O: Read it, make small versions
  Q->>Q: Status "ready"
```

Why like this?

- **The phone uploads directly** to the storage, with a presigned address. Our servers do not have to carry the pictures.
- **The rest happens in the [background](/en/backend/background-jobs-and-queues/).** Making versions takes a second or more, and nobody should wait for it.
- **The worker opens the picture and saves it again**, in a few sizes and a modern format. What is not a picture fails here and becomes `refused`. Hidden data, such as the place of the photo, is removed.
- **The status** makes sure that nobody sees a half-finished picture.

The job can run twice without harm, because it always writes the same file names.

## 5. Showing the pictures

The original has 3 MB, and a phone needs perhaps 100 kB. Sending the right size saves more than any other measure in this design.

In front of the storage we put a [CDN](/en/system-design/cdn/). Popular pictures are asked for thousands of times, and the CDN answers most of these requests from a place near the visitor. A finished picture never changes, so it can be kept for a year.

With that, the heaviest part no longer touches our servers at all.

If there are private accounts, the addresses must not be public. Then the server signs each address for a short time, and the CDN checks the signature. That is more work, so ask early whether it is needed.

## 6. The feed

Now the interesting question. How do we find the newest 20 pictures of all the people that Amina follows?

### The simple way: collect when reading

```sql
SELECT p.id, p.file_key, p.caption, p.user_id
FROM pictures AS p
JOIN follows AS f ON f.followed_id = p.user_id
WHERE f.follower_id = $1 AND p.status = 'ready'
ORDER BY p.id DESC
LIMIT 20;
```

One query, always up to date, nothing to store twice. If somebody follows 200 people, the database has to look at the pictures of 200 people and sort them. Several hundred times per second, that can become too much.

### The other way: prepare when writing

When Rafael posts a picture, a worker writes its id into a ready-made list for **each** of his followers. Reading is then very cheap: take Amina's list.

| | Collect when reading | Prepare when writing |
|---|---|---|
| Posting | Cheap | One entry for each follower |
| Reading the feed | Expensive | Very cheap |
| New follower | Works at once | The list must be corrected |
| Someone with 5 million followers | No problem | 5 million entries for one picture |

You find these under the names **fan-out on read** and **fan-out on write**.

### What do we take?

First the simple way, and we **measure** it. To make it cheaper, we keep the finished feed of each person in a [cache](/en/system-design/caching/) for 30 seconds. We may do that, because we said that some seconds of delay are fine.

When this is no longer enough, we prepare when writing. For the few people with very many followers, we still collect when reading, and mix both. Large networks have described solutions of this kind. But it is much more complicated, and today no number asks for it.

This is a good pattern for every design: **say what you would do now, what you would do later, and at which point you would change.**

## 7. The whole picture

```mermaid title="The design"
flowchart TD
  P["Phones and browsers"] -->|pictures| CDN["CDN"]
  CDN --> O[("Object storage")]
  P -->|upload| O
  P -->|feed, posts| LB["Load balancer"]
  LB --> S["Servers<br/>two or more"]
  S --> C[("Cache<br/>feeds")]
  S --> D[("Database<br/>with a replica")]
  S --> Q["Queue"]
  Q --> W["Workers"]
  W --> O
  W --> D
```

Every box has a reason:

| Part | Because |
|---|---|
| Object storage | 18 TB a year |
| CDN | 1 Gbit/s of pictures, visitors everywhere |
| Queue and workers | Preparing a picture takes too long to wait for |
| Two servers | One may fail |
| Replica | The database may fail |
| Cache | The same feeds are read again and again |

If you cannot name a reason for a part, take it out.

## 8. What happens when something fails?

- **The workers stand still.** One can still post and look, but new pictures appear later. We need an alarm on the age of the oldest job.
- **The cache is gone.** The feeds come from the database, and are slower. Can it carry that? Try it.
- **The storage is not available.** The CDN still shows many pictures, but nobody can upload.
- **The database is gone.** The replica takes over. Until then, almost nothing works. This is the most critical part.

And the question that is not technical: people will upload pictures that are forbidden or that hurt others. A real app needs a way to report them, people who decide, and rules for deleting. When somebody deletes a picture, it must also disappear from the CDN.

## Your turn

Take the design and change one requirement. What happens to it?

1. The app is only for one school with 800 pupils.
2. Videos of one minute are allowed.
3. A new picture must be visible to all followers within one second.

For the first, you can remove most boxes: one server, one database, and a storage. That is not a worse design. It is the right one.

## Common mistakes

- **Pictures in the database or on the servers.**
- **The most complicated feed at once**, "because the large ones do it".
- **Sending originals** to phones.
- **Only the good case.** Ask for each part what happens without it.
- **Boxes without a reason.**

## Summary

- The numbers show the heavy part, here the pictures.
- Phones upload directly to the storage, workers prepare the versions, and a CDN delivers them.
- The feed can be collected when reading or prepared when writing. Begin with the simple way.
- Say when you would change the design.
- Every part needs a reason, and an answer to "what if it is gone?".

## Check yourself

> [!QUESTION] Why are the small versions of a picture made by a worker, and not by the server during the upload?
>
> - [x] So that the user does not wait, and a failure can be repeated later
> - [ ] Because servers cannot work with pictures
> - [ ] Because the picture becomes smaller that way
>
> It takes time and can fail. In the queue, the job is safe and is tried again, and the server stays free for other requests.

> [!QUESTION] Somebody has 5 million followers and posts a picture. What is the problem with "prepare when writing"?
>
> - [ ] The picture is too large
> - [ ] The followers see it twice
> - [x] One post causes 5 million entries
>
> For most people it is cheap, but not for a few famous ones. For their pictures, it is better to collect when the feed is read.

> [!QUESTION] Which sentence in the requirements allows us to cache the feed for 30 seconds?
>
> - [ ] "The feed appears in less than half a second"
> - [x] "Followers may see a new picture some seconds later"
> - [ ] "A posted picture is never lost"
>
> A cached feed is a little old. That is allowed only because we agreed on it. The first sentence is the reason why we want the cache.

> [!QUESTION] The app is now only for a school with 800 pupils. What do you do with the design?
>
> - [ ] Keep it, a good design fits every size
> - [ ] Add more servers, to be safe
> - [x] Remove most parts
>
> The numbers have changed, and so has the reason for most boxes. A small system with few parts is easier to run and understand, and is enough here.

**Next:** you have finished [System Design from Zero](/series/system-design-from-zero/). Take an app that you use every day and design it on one page. If you want to build the parts yourself, continue with [Become a Junior Backend Developer](/series/junior-backend-developer/).

**Read more:** the chapter on [designing large systems](https://sre.google/workbook/non-abstract-design/) in Google's *Site Reliability Workbook*.
