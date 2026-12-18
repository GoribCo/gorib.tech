---
title: "Web Performance Basics: Make Your Page Fast"
description: "We make a page that needs 36 seconds on a slow phone show its picture in just over one second, and measure every step. Learn what makes pages slow and what to repair first."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [performance, web, beginners]
draft: true
---

You built your page on a good computer with a good connection, and it appears at once. One of your readers opens it on a cheap phone, in a bus, with a weak signal. They look at a white screen. After a few seconds they go somewhere else, and they have paid for the data anyway.

A quick page is not a luxury. In this post we take a slow page, measure it, and repair it in three steps. You will see that a few simple things make most of the difference.

## First measure, then repair

People are bad at guessing why a page is slow. So let a tool tell you. **Lighthouse** is built into Chrome: open DevTools, choose the Lighthouse panel, select "Mobile" and "Performance", and start it. It loads your page as if it were on a slow phone with a weak connection.

Three values describe what people feel. Google calls them the [Core Web Vitals](https://web.dev/articles/vitals):

| Value | The question behind it | Good |
|---|---|---|
| **LCP** (Largest Contentful Paint) | When do I see the main thing? | 2.5 seconds or less |
| **INP** (Interaction to Next Paint) | When I tap, how long until something happens? | 200 milliseconds or less |
| **CLS** (Cumulative Layout Shift) | Does the page jump around while I read? | 0.1 or less |

## The slow page

Our page is small: a title, one picture and two paragraphs. The picture is the [famous photo of the Earth](https://commons.wikimedia.org/wiki/File:The_Earth_seen_from_Apollo_17.jpg) from the Apollo 17 mission, by NASA.

![The Earth from space, with Africa and Antarctica under white clouds](earth.webp)

```html title="The slow page (shortened)"
<head>
  <script src="lodash.js"></script>
</head>
<body>
  <h1>Our planet</h1>
  <img src="earth.jpg" alt="The Earth from space">
  <p>…</p>
</body>
```

`earth.jpg` is the original file: 3,000 pixels wide and 6.5 MB. `lodash.js` is a well-known collection of helper functions, 546 kB here. Somebody added it once, and nobody uses it any more. Both are things that really happen.

These are the results of Lighthouse 13.9 for each step:

| Version | Download | First text | Main picture (LCP) |
|---|---|---|---|
| The slow page | 7,060 kB | 3.5 s | **35.8 s** |
| 1. A smaller picture | 650 kB | 3.5 s | 3.8 s |
| 2. The script with `defer` | 650 kB | 0.6 s | 2.7 s |
| 3. Without the script | 104 kB | 0.6 s | **1.3 s** |

(Middle value of three runs with the mobile settings, with the page on our own computer. Your numbers will be different. The differences between the rows are what counts.)

## Step 1: pictures in the right size

On most pages, pictures are the largest part of the download, so begin there. Two things were wrong.

**Too many pixels.** On a phone, the picture is about 350 pixels wide. Even a very sharp screen needs only about 1,000. The other pixels travel through the network for nothing.

**An old format.** Newer formats need less space for the same picture. **WebP** works in all current browsers, and **AVIF** is often smaller still. This is the same photo:

| File | Size |
|---|---|
| Original, 3,000 pixels, JPEG | 6,511 kB |
| 960 pixels, JPEG | 109 kB |
| 960 pixels, WebP | 102 kB |
| 960 pixels, AVIF | 72 kB |

Look at the first two lines. By far the most important step was to make the picture **smaller**. The format only helped a little on top. You can do both in the browser with [Squoosh](https://squoosh.app/).

```html
<img
  src="earth-960.webp"
  srcset="earth-480.webp 480w, earth-960.webp 960w"
  sizes="(min-width: 30rem) 27rem, 90vw"
  width="960" height="961" alt="The Earth from space">
```

[Responsive Design](/en/frontend/responsive-design/) explains `srcset` and `sizes`.

If a page has many pictures, add `loading="lazy"` to those further down. The browser then loads them only when the reader comes near. Do **not** do this with the large picture at the top: it would appear later, not sooner.

## Step 2: scripts must not block the page

The text was still invisible for 3.5 seconds, although it was there from the beginning. The reason is this line in the `<head>`:

```html
<script src="lodash.js"></script>
```

When the browser meets such a script, it stops building the page, downloads the script, runs it, and only then goes on. Until then, the reader looks at nothing. One word changes that:

```html
<script src="lodash.js" defer></script>
```

Now the browser loads the script beside its other work and runs it when the page has been read. The first text appeared after 0.6 seconds instead of 3.5.

## Step 3: the quickest code is the code you do not send

The script no longer blocked anything, but it still competed with the picture for the same weak connection. Nobody needed it, so we removed it, and the picture came more than a second earlier.

JavaScript costs more than a picture of the same size. The phone must not only download it, but also read and run it, and a cheap phone is much slower at that than your laptop. Before you add a package, ask whether you need all of it.

To see what your page loads, open the Network panel, reload, and sort by size. Is there anything you did not expect?

## Keep the page still

You want to tap a link. A picture loads above it, everything moves down, and you tap an advertisement. That is what CLS measures.

The usual reason is a picture without a size. The browser does not know how much space it needs until the file arrives. So write `width` and `height` into the HTML. We loaded a picture with a delay of one second, once without and once with them:

| | CLS |
|---|---|
| Without `width` and `height` | 0.388 (bad) |
| With them | 0 |

With `height: auto` in your CSS, the picture still adapts to the screen. The browser uses the two numbers only for the proportions.

The same goes for everything that arrives late, such as messages and advertisements: keep space for them, or put them where they push nothing away.

## React quickly to a tap

JavaScript does one thing at a time. While a long calculation runs, the page cannot react: no click, no typing. That makes a bad INP.

For small pages, two habits are enough. Do not do heavy work on every key press, but wait until the person stops typing. And show at once that something is happening, even if the result takes longer.

## Fonts

Every web font is a file that must be downloaded. Use one or two, with only the weights that you need. `font-display: swap` shows the text in a normal font until yours arrives, so nobody waits for words. Or use `system-ui`, the font of the device, which costs nothing.

## Common mistakes

- **Repairing without measuring.** You can spend a day on code that saves 5 kB, beside a picture with 5 MB.
- **Testing only on your own computer.** Use the mobile setting in Lighthouse, or a slow network in DevTools, and try a cheap phone if you can.
- **Chasing 100 points.** The score is a hint. The questions are: does the text come soon, does the page stay still, and does it react?
- **Trusting a single run.** Results change from run to run. Do three and take the middle one.
- **`loading="lazy"` on everything.** The main picture at the top should load at once.

## Summary

- Measure first. Lighthouse shows what a person with a slow phone feels.
- Pictures come first: the right size in pixels, then a modern format.
- Scripts get `defer`, and code that nobody needs goes away.
- `width` and `height` on pictures keep the page still.
- Less is quicker. The best file is the one that you do not send.

## Check yourself

> [!QUESTION] Your page has a photo of 5 MB, 4,000 pixels wide, shown 400 pixels wide. What helps most?
>
> - [x] Make the photo smaller in pixels
> - [ ] Change the format and keep all pixels
> - [ ] Add `loading="lazy"`
>
> Most of the pixels are never seen. In our test, the smaller size brought the file from 6,511 to 109 kB, and the format brought only a little more.

> [!QUESTION] What does `defer` on a script do?
>
> - [ ] It makes the file smaller
> - [ ] It loads the script only after a click
> - [x] The browser goes on building the page while the script loads
>
> Without `defer`, a script in the `<head>` stops everything until it has been downloaded and run. The size of the file stays the same.

> [!QUESTION] Text jumps down when a picture appears above it. What is missing?
>
> - [ ] The `alt` text
> - [x] `width` and `height` on the picture
> - [ ] A quicker server
>
> With both numbers, the browser knows the proportions and keeps the space free. A quicker server makes the jump come earlier, but it is still there.

> [!QUESTION] Which picture should **not** have `loading="lazy"`?
>
> - [x] The large picture at the top of the page
> - [ ] The pictures in the footer
> - [ ] The tenth picture in a gallery
>
> The picture at the top is needed at once, and waiting makes it appear later. Lazy loading is for pictures that the reader may never reach.

**Next:** your page is quick and everybody can use it. How do you make sure that it stays that way when you change the code? [Testing Your Code](/en/programming/testing-your-code/).

**Read more:** Google's guides to [LCP](https://web.dev/articles/optimize-lcp), [INP](https://web.dev/articles/inp) and [CLS](https://web.dev/articles/cls), and MDN's [web performance](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Performance) lessons.
