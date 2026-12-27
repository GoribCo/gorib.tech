---
title: "CDNs: Keep Files Close to Your Users"
description: "Why a page is slow on the other side of the world, how a content delivery network helps, and how to use the right headers so that nobody gets old files."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [cdn, caching, performance, system-design]
draft: true
---

Your server is in Frankfurt. In Berlin, your page opens at once. In Dhaka and São Paulo it takes much longer, although it is the same page from the same server. You make the server stronger. Nothing changes.

The problem is not the server but the **distance**. Every file has to travel around half the world, and a page needs many files. A **CDN** (content delivery network) solves this by keeping copies in many cities.

You need [Caching](/en/system-design/caching/) and [Latency and Throughput](/en/system-design/latency-and-throughput/).

## How it works

A CDN is a company or service with servers in many places, called **points of presence** or **edge locations**. Visitors are led to one near them, by [DNS](/en/networking/dns/) or because many places share one IP address.

```mermaid title="The first visitor pays, the others profit"
sequenceDiagram
  participant A as Amina in Dhaka
  participant R as Rafiq, also in Dhaka
  participant E as CDN near Dhaka
  participant O as Your server in Frankfurt
  A->>E: logo.svg, please
  E->>O: I do not have it (miss)
  O-->>E: Here it is, keep it for a year
  E-->>A: logo.svg
  R->>E: logo.svg, please
  E-->>R: I have it (hit)
```

Your own server is now called the **origin**. For most files, it is asked once per place and not once per visitor.

You can see this in the headers. Here is a file from the public CDN jsDelivr:

```text
$ curl -I https://cdn.jsdelivr.net/npm/react@19.3.1/package.json
HTTP/2 200
cache-control: public, max-age=31536000, s-maxage=31536000, immutable
x-cache: HIT, HIT
age: 3397847
cf-cache-status: HIT
```

(Shortened.) `HIT` means that it came from a copy. `age` says how old this copy is, in seconds: more than 39 days. In all that time, this place did not have to ask the origin for it.

## What else it does for you

- **Less work for your server.** If the CDN answers most requests for files, your server has time for the rest.
- **Protection.** Large attacks that send huge numbers of requests have to get past the CDN first.
- **HTTPS near the user.** Setting up an encrypted connection needs several trips. They are short if the other end is in the same city. This helps even for pages that cannot be cached.
- **A buffer.** Some CDNs can go on showing an old copy when your server is down.

## Which files?

| Content | On the CDN? | For how long? |
|---|---|---|
| Scripts, styles and fonts with a version in the name | Yes | A year |
| Pictures and videos | Yes | Long |
| Public pages, such as articles | Yes | Minutes, or until you change them |
| Search results | Sometimes | Seconds |
| A person's cart, messages, account | **No** | Never |

The last line is the most important one. If a CDN stores Amina's account page and shows it to Rafael, you have a data leak. It has happened to well-known companies.

You decide it with the header `Cache-Control`:

```text
Cache-Control: public, max-age=31536000, immutable     files with a version in the name
Cache-Control: public, max-age=0, s-maxage=300         a public page
Cache-Control: private, no-store                       everything that belongs to one person
```

- `max-age` counts for everybody, in seconds.
- `s-maxage` counts only for shared caches such as a CDN. Here, browsers ask again each time, but the CDN may keep the page for five minutes.
- `private` forbids shared caches to store it. `no-store` forbids it for all.

Set `private, no-store` for everything as the default, and allow caching where it makes sense. If you forget something then, it is only slow, and not a leak.

## How do people get the new version?

You change `style.css`. The CDN has a copy that is valid for a year, and so have the browsers. There are two ways.

**A new name for each version.** Build tools such as [Vite](/en/frontend/build-tools-vite/) put a fingerprint of the content into the name: `style-B7x2kQ.css`. If the content changes, so does the name, and nobody has a copy of the new one. The HTML page, which names the file, must be cached only for a short time. This is the best way for everything that your page loads.

**Deleting at the CDN** (*purge*). You tell the CDN to forget a file. It is right for things whose address cannot change, such as an article. But you cannot reach copies in the **browsers** with it. That is why such pages get a short `max-age` and a longer `s-maxage`.

## A question of keys

The CDN recognises a file by its address. If your page is different for each language, but the address is the same, the first visitor decides what all others see. Better give each version its own address, such as `/en/…` and `/pt/…`.

The other way round, `?utm_source=mail` at the end of an address makes a "different" page for the CDN, although the content is the same. Most CDNs let you ignore such parts.

## Do you need one?

You may have one already. Many hosting services for websites, among them those for static pages, include a CDN. Look at the headers, as above.

If all your users live near your server, you gain less, but the smaller load and the protection remain. For an app in a company with fifty people in one building, a CDN makes no sense.

Many providers have a free plan. Read what it includes, and in particular what happens if you suddenly have many visitors. With providers that charge for traffic, set a spending alert.

## Common mistakes

- **Caching personal pages.** Check with two accounts.
- **Fixed names with a long time.** Then nobody gets the new version.
- **`Set-Cookie` in a cached answer.** In the worst case, everybody gets the same session.
- **An open back door.** If the address of your origin is known and it accepts everybody, attackers simply go around the CDN. Let it accept only requests from the CDN.
- **Expecting wonders for slow pages that cannot be cached.** The CDN has to ask your server for them. Repair the slow query first.

## Summary

- Distance costs time. A CDN keeps copies near the users.
- `Cache-Control` decides what may be stored, where and for how long.
- Give files with a version in their name a long time, and pages a short one.
- Never let a shared cache store personal answers.
- Your server gets less work, and some protection.

## Check yourself

> [!QUESTION] Your server is fast, but far from many users. What helps them most?
>
> - [ ] A stronger processor
> - [x] Copies of the files near them
> - [ ] A larger database
>
> The time is lost on the way, not on the server. If the files come from a place nearby, the long trip is not needed.

> [!QUESTION] Which header fits for a page with a person's bank account?
>
> - [ ] `Cache-Control: public, max-age=60`
> - [ ] `Cache-Control: public, max-age=0, s-maxage=300`
> - [x] `Cache-Control: private, no-store`
>
> `s-maxage=300` would let the CDN show this page to other people for five minutes. A page that belongs to one person must not be in a shared cache at all.

> [!QUESTION] Why do build tools put a fingerprint into the name of a file?
>
> - [x] So that a new version has a new address, and old copies do no harm
> - [ ] So that nobody can guess the name
> - [ ] So that the file becomes smaller
>
> The old copy may live for a year, because nobody asks for the old name any more. The new name is not in any cache, so everybody loads it.

> [!QUESTION] You delete a file at the CDN. Some visitors still see the old one. Why?
>
> - [ ] The CDN ignores the command
> - [x] Their browser has its own copy
> - [ ] The origin has not been restarted
>
> You can only delete what the CDN has. The copy in the browser is valid until its `max-age` is over, so keep that short for addresses that do not change.

**Next:** the CDN has the copies. But where do the original pictures and videos live? [Object Storage](/en/system-design/object-storage/).

**Read more:** MDN on [`Cache-Control`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).
