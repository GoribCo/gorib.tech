---
title: "File Uploads Without Surprises"
description: "A picture that is a script, a name that leaves the folder, a file that fills the disk: accept pictures from strangers without being afraid of them."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [security, file-upload, nodejs, backend]
draft: true
---

"Users can upload a profile picture." It sounds like one afternoon of work. But look at it from the other side: a stranger may put any file they like onto your server, with any name and any size.

With a few decisions, that is not dangerous. In this post you build an upload that accepts only real pictures, and see what it does with nasty ones.

You need [Your First Server](/en/backend/first-nodejs-server/) and the way of thinking from [Think Like an Attacker](/en/security/think-like-an-attacker/).

## What can go wrong?

| The stranger sends | What they want |
|---|---|
| A file with 50 GB, or thousands of them | Your disk is full, everything stands still |
| `photo.php` or `page.html` | Your server or the browsers of others should run it |
| A file named `../../server.mjs` | Overwrite something outside the folder |
| A small file that becomes huge when it is opened | Your memory is full |
| A normal photo | Nothing bad. But it contains the place where the person lives |

Three things about a file come from the stranger, and you may believe **none** of them: the **name**, the **type** that the browser reports (`Content-Type`), and the **ending**.

## The idea: do not keep the file, make a new one

The safest way with pictures: open it with an image library and save the picture **again**, in one fixed format. What is not a picture cannot be opened. What was hidden in it does not come along.

```mermaid title="The original is never shown to anybody"
flowchart LR
  A["Upload"] --> B{"Too large?"}
  B -->|yes| X["413"]
  B -->|no| C{"Can it be opened<br/>as a picture?"}
  C -->|no| Y["422"]
  C -->|yes| D["Make it smaller,<br/>save as WebP"]
  D --> E["New random name"]
  E --> F[("Storage")]
```

```bash
npm install express multer sharp
```

```js title="app.mjs"
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import express from 'express'
import multer from 'multer'
import sharp from 'sharp'

const folder = join(import.meta.dirname, 'uploads')
await mkdir(folder, { recursive: true })

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
})

const app = express()

app.post('/pictures', upload.single('picture'), async (req, res) => {
  if (!req.file) return res.status(422).json({ title: 'Please send a picture' })

  const name = `${randomUUID()}.webp`
  try {
    await sharp(req.file.buffer, { limitInputPixels: 25_000_000 })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp()
      .toFile(join(folder, name))
  } catch {
    return res.status(422).json({ title: 'This is not a picture that we can read' })
  }
  res.status(201).json({ name })
})

app.use('/pictures', express.static(folder, { index: false, setHeaders: res => res.set('X-Content-Type-Options', 'nosniff') }))

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) return res.status(413).json({ title: 'One picture of at most 5 MB, please' })
  next(error)
})

app.listen(4000)
```

Go through the decisions:

- **`limits`** stops at 5 MB. The rest is not even read into memory.
- **`randomUUID()`** makes the name. The name of the user is not used at all, so `../../` has no effect. If you want to show the old name, store it as text in the database.
- **`limitInputPixels`** is against pictures that are small as a file but gigantic when opened.
- **`.rotate()`** turns the picture as the camera meant it. After that, this information is no longer needed.
- **`resize`** gives it a sensible size. Nobody needs a profile picture with 8,000 pixels.
- **`.webp()`** writes it completely new. The hidden data, such as the place, are not taken over.
- **`nosniff`** tells browsers to believe our type, and not to guess themselves.

## What happens with nasty files?

A photo with 3,000 pixels that contains a place, a script called `evil.jpg`, and a file that is too large:

```text
$ curl -F picture=@photo.jpg localhost:4000/pictures
{"name":"a19469c5-b108-41db-b6c6-7074cc36adec.webp"}

$ curl -F picture=@evil.jpg localhost:4000/pictures
{"title":"This is not a picture that we can read"}

$ curl -F picture=@big.jpg localhost:4000/pictures
{"title":"One picture of at most 5 MB, please"}

$ curl -F 'picture=@photo.jpg;filename=../../server.mjs' localhost:4000/pictures
{"name":"0f78b07c-e41e-43d2-ae98-f260d3b8ad03.webp"}
```

The last one had a name that wanted to get out of the folder. It got a harmless one. And the saved picture is now 1,600 pixels wide and no longer contains any hidden data.

> [!WARNING]
> `<img>` cannot run a script. But an **SVG** file is a text with drawing commands, and can contain JavaScript. If somebody opens it directly in the browser, it runs. Do not accept SVG from strangers, or turn it into a normal picture.

## Other kinds of files

For PDF, Word or tables, you cannot simply make a new one. Then:

1. **A short list of what is allowed.** Not "everything except `.exe`".
2. **Check the content, and not only the ending.** Most formats begin with certain bytes. A library such as `file-type` recognises them. This finds mistakes and simple tricks, but not a real PDF with something bad in it.
3. **Never show it in your page. Let it be downloaded:**

```js
res.set({
  'Content-Type': 'application/octet-stream',
  'Content-Disposition': 'attachment; filename="document.pdf"',
  'X-Content-Type-Options': 'nosniff',
})
```

4. **On another address.** If files lie on `files-shop.example` and not on `shop.example`, a script in them cannot get at the cookies of your app. That is why large services use a domain of their own.
5. **Check for viruses** if other people open the files, for example with ClamAV. It does not find everything.

## Where do the files go?

- **Not into the folder of your program**, and never where the server **runs** files.
- Better into an [object storage](/en/system-design/object-storage/). It runs nothing, does not get full, and you can upload there directly with a signed address.
- With a direct upload, your server does not see the file. So check it **afterwards** in the [background](/en/backend/background-jobs-and-queues/), and show it only when it has been approved.

## Who may see it?

An upload often contains more private things than any other field: identity cards, sick notes, contracts. So:

- Is it public or private? If private, check for **each** download [whether this person may](/en/security/broken-access-control/). A random name alone is not enough.
- When the account is deleted, the files must go too, including the small versions.
- Delete the original, if you do not need it.

## Against too much

- A limit for each file, for each request **and for each person**, for example 100 MB in total.
- [Rate limiting](/en/backend/rate-limiting/) for the upload route. Working on pictures costs computing power.
- Accept uploads only from people who are signed in, if possible.
- An alarm when the storage grows faster than usual.

## Keep the image library up to date

It reads files from strangers, and is written in a language in which mistakes are dangerous. Security problems in image libraries have often been serious. So updates for `sharp` should not lie around for months. In larger systems, this work runs in a container of its own, without access to the database.

## Common mistakes

- **Trusting the ending or `Content-Type`.** Both are only what the sender claims.
- **Using the original name** as the name of the file.
- **A list of what is forbidden.** You will not think of everything.
- **Checking only in the browser.** `accept="image/*"` is convenience, not protection.
- **Showing files from strangers on your main address.**

## Summary

- Name, type and ending come from a stranger. Do not believe any of them.
- Open pictures and save them new. That stops scripts and removes hidden data.
- Give your own random names, and set limits.
- Let other files be downloaded, from another address if possible.
- Check for private files who may see them, every time.

## Check yourself

> [!QUESTION] Somebody uploads `photo.jpg`, and the browser reports `image/jpeg`. What do you know?
>
> - [ ] It is a JPEG picture
> - [ ] It is at least some kind of picture
> - [x] Nothing for certain, both come from the sender
>
> A program can send any name and any type. Only when a library can really open the file as a picture do you know more.

> [!QUESTION] Why is the picture saved again, and not just checked?
>
> - [x] So that hidden data and tricks in the original do not come along
> - [ ] So that it gets a nicer name
> - [ ] Because WebP cannot contain mistakes
>
> A file can be a valid picture and contain something else as well, for example the place. The new file contains only the picture itself.

> [!QUESTION] What is wrong with saving the file under the name that the user gave it?
>
> - [ ] Names with spaces are not allowed
> - [x] The name can lead out of the folder, or overwrite another file
> - [ ] The name could be too short
>
> `../../server.mjs` is a name too. And two people have a `photo.jpg`. A random name of your own avoids both.

> [!QUESTION] Your users upload PDF contracts. How do you deliver them?
>
> - [ ] Shown directly in your page
> - [ ] In a public folder with a random name
> - [x] As a download, after checking whether this person may see it
>
> Contracts are private, so each access has to be checked. As a download, the file does not run in your page.

**Next:** give the browser some rules for the case that something still slips through: [Security Headers and Content Security Policy](/en/security/security-headers-and-csp/).

**Read more:** OWASP's [cheat sheet on file uploads](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).
