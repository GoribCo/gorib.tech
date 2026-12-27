---
title: "Object Storage: Where Big Files Live"
description: "Why pictures and videos do not belong on your server or in your database, how object storage works, and how to let users upload directly and safely."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [storage, system-design, cloud, nodejs]
draft: true
---

People can upload a profile picture in your app. You save it in a folder beside the code, and it works. Then you release a new version, and all pictures are gone. Or you start a second server, and every other visitor sees a broken picture.

Files need a home of their own. In most systems, this is an **object storage**: a service that stores any number of files, of any size, and gives them back by name. Amazon S3 made the idea popular, and many others work in the same way.

You need [the parts of an app](/en/system-design/parts-of-an-app/). The code uses Node.js.

## Why not somewhere else?

| Place | The problem |
|---|---|
| **The disk of the server** | Gone when the server is replaced, and not visible to a second server |
| **The database** | Works for a few small files. With many, the database becomes large and expensive, and backups take forever |
| **Object storage** | Made for it, but you cannot ask it questions as you can a database |

So you use both. The **file** goes into the object storage. The **facts about it** go into the database: who uploaded it, when, for which post, and its name in the storage.

## How it works

It has only three ideas:

- A **bucket** is a container for files.
- An **object** is one file, with some information such as its type.
- A **key** is its name, for example `photos/1b9d6bcd.jpg`.

There are no real folders. The `/` is just a part of the name, and tools show it as a folder. You also cannot change a piece in the middle of an object. You replace the whole.

You work with it over HTTP: `PUT` stores, `GET` reads, `DELETE` removes. The service keeps several copies on different machines. Amazon, for example, says that S3 is [designed for 99.999999999% durability](https://docs.aws.amazon.com/AmazonS3/latest/userguide/DataDurability.html) in a year. That means it is very unlikely to **lose** a file. It does not protect you from deleting it yourself.

## Upload without going through your server

The obvious way is: the browser sends the picture to your server, and the server passes it on. For small files, that is fine. With videos, your server is busy for minutes doing nothing but carrying data.

There is a better way. Your server gives the browser a **presigned URL**: an address with a signature that allows exactly one thing for a short time.

```mermaid title="The server gives permission, the storage takes the file"
sequenceDiagram
  participant B as Browser
  participant S as Your server
  participant O as Object storage
  B->>S: I want to upload a picture
  S->>S: Signed in? Allowed?
  S-->>B: Use this address, valid for 5 minutes
  B->>O: PUT the picture
  O-->>B: 200
  B->>S: Done, please add it to my post
```

The keys of your storage never leave the server. This program plays all the roles, so that you can see each step:

```js title="upload.mjs"
import { randomUUID } from 'node:crypto'
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const storage = new S3Client({
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.S3_REGION ?? 'auto',
  forcePathStyle: true,
}) // the keys come from AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY

// 1. The server makes an address that allows one upload, for five minutes
const Key = `photos/${randomUUID()}.jpg`
const uploadUrl = await getSignedUrl(
  storage,
  new PutObjectCommand({ Bucket: 'pictures', Key, ContentType: 'image/jpeg' }),
  { expiresIn: 300 },
)

// 2. The browser sends the file directly to the storage
const picture = new Uint8Array(50_000)
const upload = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: picture })
console.log('upload:', upload.status)

// 3. Without a signature, nobody can read it. With one, it works for a minute
const plain = await fetch(uploadUrl.split('?')[0])
const readUrl = await getSignedUrl(storage, new GetObjectCommand({ Bucket: 'pictures', Key }), { expiresIn: 60 })
const signed = await fetch(readUrl)
console.log('read without signature:', plain.status)
console.log('read with signature:', signed.status, signed.headers.get('content-length'), 'bytes')
```

```text
upload: 200
read without signature: 403
read with signature: 200 50000 bytes
```

The packages are `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner`. They work not only with Amazon: many services understand the same protocol, and are called **S3-compatible**. You change only the `endpoint` and the keys. (The example was tested with a local S3-compatible server.)

If the upload comes from a web page, you must also allow your domain in the **CORS** settings of the bucket. Otherwise the browser refuses it.

## Private or public?

A new bucket should be **private**, as in the example: without a signature, the answer is `403`. Many data leaks happened only because somebody made a bucket public.

- **Private files**, such as invoices: your server checks who is asking, and then gives them a presigned address for reading that is valid for a minute.
- **Public files**, such as pictures in a blog: put a [CDN](/en/system-design/cdn/) in front of the bucket. It is faster for visitors, and often cheaper, because the storage is asked less.

## Do not trust an upload

A stranger can send you anything. A name such as `cat.jpg` proves nothing.

- **Choose the name yourself**, as `randomUUID()` does here. If you used the name from the user, two people could overwrite each other's `photo.jpg`, or somebody could try names like `../../secrets`.
- **Limit the size.** With an upload through your server, you check it there. For direct uploads, look at the real size afterwards, or use a form of signature that includes a limit.
- **Look at the content**, not only at the ending or the type that the browser sends. For pictures, a safe way is to open them and save them again in a new size. What is not a picture fails there. It also removes hidden data, such as the place where the photo was taken.
- **Serve them from another domain** than your app. If somebody manages to upload a web page with a script, it cannot reach your users' cookies.

Do this in the background, and show the file to others only when it has been checked.

## What it costs

Usually you pay for three things: the space, the number of requests, and the **traffic to the internet** (*egress*). The last one surprises many people. A popular video of 100 MB with 10,000 views makes a terabyte. Some providers charge a lot for this, others nothing. Compare it before you decide, and set a spending alert.

Two things help to keep it small:

- Store and send pictures in the size that is needed, in a modern format such as WebP or AVIF.
- Let old files be moved to a cheaper class, or deleted, **automatically**. This is called a lifecycle rule.

## Keep both sides together

The file and the row in the database live in two places, and one of them can fail. A person begins an upload and closes the browser: now there is a file that nobody needs. So write the row first, with the status `waiting`, and change it to `ready` when the file has arrived. A task at night deletes what has been waiting for more than a day.

Delete in the right order too: first the row, then the file. If the second step fails, you have a useless file, and not a page with a broken picture.

## Common mistakes

- **A public bucket "just for testing".**
- **The keys of the storage in the browser or in the app.** Use presigned addresses.
- **Presigned addresses that are valid for a week.** Whoever has the address has the file. Minutes are enough.
- **File names from users.**
- **No backup, because "the storage never loses anything".** It also keeps your mistakes. Turn on versions for important files, so that an overwritten or deleted file can be restored.

## Summary

- Files go into object storage, and the facts about them into the database.
- An object has a key, and is written and read as a whole over HTTP.
- With presigned addresses, browsers upload directly, without knowing your keys.
- Keep buckets private, and put a CDN in front of public files.
- Check uploads, choose the names yourself, and watch the cost of traffic.

## Check yourself

> [!QUESTION] Why does the server give the browser a presigned URL instead of the keys?
>
> - [ ] Because keys are too long for a browser
> - [x] Because it allows one action for a short time, and the keys allow everything
> - [ ] Because browsers cannot send `PUT` requests
>
> With the keys, anybody could read, overwrite and delete all files. The signed address is good for one file and expires.

> [!QUESTION] Where do you store who uploaded a picture and when?
>
> - [x] In the database, with the key of the file
> - [ ] In the name of the file
> - [ ] In a text file beside the picture
>
> You will want to ask questions, such as "all pictures of Amina from May". A database is made for that. An object storage can only find a file by its key.

> [!QUESTION] Somebody uploads `cat.jpg`. What do you know about the file?
>
> - [ ] It is a picture
> - [ ] It is safe, because browsers check files
> - [x] Only that somebody has called it that
>
> The name and the type are sent by the client and can be anything. Look at the content, for example by opening the picture and saving it again.

> [!QUESTION] Your storage promises that it will practically never lose a file. Do you still need protection?
>
> - [ ] No, that is what the promise is for
> - [x] Yes, against files that you delete or overwrite by mistake
> - [ ] Only if the files are larger than 1 GB
>
> The service carefully keeps what you gave it, and carefully deletes what you told it to delete. Versions or a separate copy protect you from your own mistakes.

**Next:** the facts about the files go into a database. Which kind? [SQL or NoSQL: How to Choose](/en/databases/sql-or-nosql/).

**Read more:** Amazon's documentation on [presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html).
