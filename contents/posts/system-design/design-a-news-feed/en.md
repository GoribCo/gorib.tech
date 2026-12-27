---
title: "Design a News Feed"
description: "The newest posts of everybody you follow, in one list. Measure when the simple way is enough, when to prepare the lists, and what to do with people who have 20 million followers."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, feed, caching, interview]
draft: true
---

Ten people follow each other, and the start page shows the newest posts. That is one SQL query. Fifty million people follow each other, some of them have 20 million followers, and the page should still be there at once. That is one of the best-known design questions.

[Design an Image-Sharing App](/en/system-design/design-an-image-sharing-app/) has already named the two ways: collect when **reading**, or prepare when **writing**. Here we go deeper: with measurements, a mixture of both, and everything that follows from it.

We use the [method in seven steps](/en/system-design/system-design-method/).

## 1. What must it do?

- Somebody publishes a post (text, perhaps a picture).
- Everybody sees the newest posts of those whom they follow.
- Scrolling down brings older ones.

**Not included:** comments, advertising, suggestions from strangers. And an important question at the beginning: **by time or by "relevance"?** We begin with time. At the end, we look at the other.

## 2. How well?

1. **Quick to open:** under 200 ms on the server.
2. **Always there.** An old feed is better than an error page.
3. Some seconds of delay are all right. But one's **own** post must be there [at once](/en/system-design/consistency-models/).

So: availability and speed before freshness. Exactly the opposite of a bank.

## 3. How much?

- 50 million people a day, and each opens the feed 10 times: 500 million a day, about 6,000 per second, at the peak 25,000.
- One in ten writes one post: 5 million a day, about 60 per second.
- On average, somebody follows 200 people, and so on average has 200 followers.

Reading is **100 times** as much as writing. This asks for preparing. But: 60 posts × 200 followers = **12,000 entries per second**. The preparing is not free either.

## 4. Interface and data

```text
POST /posts          { text, pictureKey }
GET  /feed?before=918273&limit=20
```

Scrolling with `before` and not with page numbers, because new ones are added at the top all the time. See [Pagination](/en/backend/pagination-filtering-sorting/).

```sql title="feed.sql"
CREATE TABLE follow (follower int, author int, PRIMARY KEY (follower, author));
CREATE TABLE post (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, author int, at timestamptz);
CREATE INDEX ON post (author, id DESC);
CREATE INDEX ON follow (author);
```

## 5. The simplest version: collect when reading

```sql title="pull.sql"
SELECT p.id
FROM follow f
CROSS JOIN LATERAL (
  SELECT id FROM post WHERE author = f.author ORDER BY id DESC LIMIT 20
) p
WHERE f.follower = $1
ORDER BY p.id DESC LIMIT 20;
```

`LATERAL` means: for **each** person followed, take the newest 20 through the index, and then from these the newest 20 altogether. So the database never looks at old posts.

Is that slow? Measured with a million posts on a normal laptop:

| Follows | Time |
|---|---|
| 201 people | 1.2 ms |
| 5,155 people | 20 ms |

**One millisecond.** Many articles claim that this way does not work. It does, for a long time. With a replica or two and a [cache](/en/system-design/cache-problems/) of 30 seconds, you can serve hundreds of thousands of people a day like this. The first version is finished, and it is always right: whoever follows somebody new sees their posts at once.

## 6. Where does it break?

At 25,000 per second, and with data that no longer fit on one machine. If the posts are [divided by author](/en/system-design/sharding/), one feed has to ask many shards, and the slowest one decides.

### Prepare when writing

Each person has a finished list. When somebody posts, a [worker](/en/backend/background-jobs-and-queues/) writes the number of the post into the lists of all followers:

```sql
INSERT INTO feed (owner, post_id, author)
SELECT follower, $1, $2 FROM follow WHERE author = $2;
```

Reading is now **one** range from **one** list, on **one** shard. Measured: 0.5 ms, no matter how many people one follows.

But the writing:

| Followers | Time to distribute one post |
|---|---|
| 20,000 | 21 ms |
| 1,000,000 | 1.4 s |

(On an idle laptop, directly in the database.) With 20 million followers, it takes half a minute, and as many rows are written for **one** post. If ten such people post at the same time, everybody else's posts wait.

### The mixture

```mermaid title="Prepared for most, fetched for the famous"
flowchart TD
  P["New post"] --> Q{"More than<br/>50,000 followers?"}
  Q -->|No| W["Worker writes it into<br/>the lists of the followers"]
  Q -->|Yes| N["Only saved"]
  R["Amina opens<br/>the feed"] --> L["Her prepared list"]
  R --> C["Newest posts of the famous<br/>people she follows (cached)"]
  L --> M["Merge, newest 20"]
  C --> M
```

The posts of famous people are not distributed. They are fetched when reading, and since everybody asks for the same ones, they are always in the cache. Somebody follows perhaps 10 of them, and not 200. In the test, both together took 0.5 ms.

The border (50,000 here) is not a law. You set it where distributing begins to hurt.

### Not for those who are away

Half of all accounts have not opened the app for a month. Preparing lists for them is wasted. So: prepare only for people who were there in the last 30 days. If somebody comes back, the first feed is collected with the simple way. The query from step 5 therefore **remains** in the system, also for repairs.

### Where do the lists live?

Only the number of the post and of the author, and only the newest 500 or so. With 16 bytes each plus some administration, one list is about 10 to 20 kB. For 50 million people, that is up to 1 TB, distributed over several Valkey servers, or in a database that is good at writing. If a list is lost, it is calculated anew. It is a **cache**, and the truth is in `post` and `follow`.

The contents of the posts do not belong in there. They are fetched by number, from a cache as well. So a correction works at once and everywhere.

## 7. The details that count

**Deleting.** Somebody deletes a post. It is in 10,000 lists. Do not search for it there. When showing, the contents are fetched, and what no longer exists is left out. The same goes for **blocking** and for private accounts: check **when showing**, not only when distributing.

**Unfollowing.** The same: leave it out when reading, and clear up later.

**One's own post.** The distributing takes a moment. So the app shows it at once by itself.

**Double entries.** The worker crashes in the middle and begins again. The primary key `(owner, post_id)` prevents doubles.

**If something fails.** If the prepared lists are gone: the simple way, with fewer people followed. If that also fails: the last feed from the cache, with "as of 14:05".

## By relevance?

Most large apps do not sort by time. Then a further step comes in: some hundred **candidates** (as above), a model that estimates for each one how interesting it will be, and then rules such as "not five from the same person in a row".

It makes the design more complicated, and it raises a question that is not technical: **what do we optimise for?** If the only goal is "stays longer", then what makes people angry often wins. In some regions, the law demands a choice without personalised sorting, for example in the EU for very large platforms. A switch "newest first" is a good idea in any case.

## The order of building

| People per day | Do this |
|---|---|
| Up to some 100,000 | Simple query, index, cache for 30 seconds |
| Up to some millions | Replicas, prepared lists for active people |
| More | Shards, mixture with famous people, several regions |

These borders are rough. Your own [load test](/en/backend/load-testing/) decides.

## Common mistakes

- **Preparing at once**, because it was in an article.
- **Forgetting the person with 20 million followers.**
- **Whole posts in every list.**
- **Checking blocks only when distributing.**
- **No way to build a list anew.**

## Summary

- Collecting when reading is simple, always right, and enough for longer than one thinks.
- Preparing when writing makes reading cheap, and costs one entry per follower.
- The mixture: distribute normally, but fetch the posts of famous people when reading.
- The lists are a cache with numbers. Check blocks and deletions when showing.
- Say from which number on you would change.

## Check yourself

> [!QUESTION] Your app has 5,000 users. Which way do you take?
>
> - [x] Collect when reading, with a good index
> - [ ] Prepare for each follower
> - [ ] The mixture of both
>
> One query of about a millisecond, no second copy of the data, no worker. You can change it when measurements ask for it.

> [!QUESTION] Somebody has 20 million followers and posts something. What does the mixture do?
>
> - [ ] It writes 20 million entries, but at night
> - [ ] It shows the post only to some
> - [x] It only saves the post, and it is added when the followers read
>
> The newest posts of a famous person are the same for everybody and come from the cache. So 20 million writes are saved.

> [!QUESTION] A post is deleted. It is in 10,000 prepared lists. What do you do?
>
> - [ ] Search all the lists and wait until it is finished
> - [x] Leave it out when showing, because the contents are no longer there
> - [ ] Nothing, it stays visible
>
> The lists contain only numbers. When fetching the contents, it is noticed that the post is gone. It works at once and everywhere.

> [!QUESTION] What does it mean that the prepared lists are "only a cache"?
>
> - [ ] They are always in memory
> - [ ] They expire after 30 seconds
> - [x] If they are lost, they can be calculated again from the posts and the follows
>
> The truth is in two tables. So you may lose lists, change their form or leave them out for people who are away.

**Next:** the app is closed, and something important happens: [Design a Notification System](/en/system-design/design-a-notification-system/).

**Read more:** in [Cache Problems](/en/system-design/cache-problems/), you will find what to do when everybody looks at the same post.
