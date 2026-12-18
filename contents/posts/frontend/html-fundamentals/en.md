---
title: "HTML Fundamentals: Build Your First Web Page"
description: "Learn HTML by building a real profile page: elements and attributes, the page skeleton, headings, links, images, semantic sections and an accessible form."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [html, web, accessibility, beginners]
draft: true
---

Every page on the web, from a personal blog to a large online shop, starts as an HTML file. **HTML** (HyperText Markup Language) describes what is on a page and what each part is: this is a heading, this is a paragraph, this is a link, this is a form.

HTML does not decide how things look. That is the job of another language, CSS. HTML gives the page its **structure and meaning**, which browsers, search engines and screen readers (programs that read pages aloud for blind users) all depend on.

In this post you build a small profile page, one piece at a time. All you need is a text editor, such as the free [Visual Studio Code](https://code.visualstudio.com/), and a browser.

## Elements, tags and attributes

HTML is made of **elements**. Most elements have an opening tag, content, and a closing tag:

```html
<p>I am learning frontend development.</p>
```

- `<p>` is the **opening tag**. `p` means paragraph.
- `</p>` is the **closing tag**, with a slash.
- Everything between them is the **content**.

Opening tags can have **attributes**, extra information written as `name="value"`:

```html
<a href="https://developer.mozilla.org/">Read MDN</a>
```

Here `a` is a link (an "anchor"), and the `href` attribute says where it goes.

A few elements have no content and no closing tag, such as `<img>` for an image and `<input>` for a form field. They are called **void elements**.

Elements can be put inside other elements. This is called **nesting**, and the inner element must close before the outer one:

```html
<p>Right now I am learning <strong>HTML</strong>.</p>
```

## The page skeleton

Create a folder called `profile`, and inside it a file called `index.html`. Every HTML page starts with the same skeleton:

```html title="index.html"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Your Name, frontend developer</title>
</head>
<body>
  <!-- Everything visible goes here -->
</body>
</html>
```

Each line has a job:

- `<!DOCTYPE html>` tells the browser this is modern HTML.
- `<html lang="en">` wraps the whole page. `lang` says the page is in English, so screen readers pronounce it correctly and browsers can offer translation. Use `bn` for Bangla, `hi` for Hindi, and so on.
- `<head>` holds information **about** the page, which is not shown in the page itself.
- `<meta charset="utf-8">` makes the browser read the file as UTF-8, so letters from every language display correctly.
- `<meta name="viewport" ...>` makes the page fit phone screens instead of showing a tiny desktop page.
- `<title>` is the text in the browser tab, and usually the title in search results.
- `<body>` holds everything visible.
- `<!-- ... -->` is a **comment**: notes for people, ignored by the browser.

Save the file and open it in your browser (double-click it, or drag it into a browser window). The page is empty, but the tab shows your title. If you see the code instead of an empty page, check the file name: some editors, such as Notepad, can save it as `index.html.txt`.

## Headings and paragraphs

HTML has six levels of heading, `<h1>` to `<h6>`. Use them like the headings of a document, not for their size:

- One `<h1>` per page: the main title.
- `<h2>` for each main section, `<h3>` for parts of a section, and so on, without skipping levels.

Screen reader users often jump from heading to heading to find their way around a page, the way you scan a page with your eyes. A clear heading structure is how they do it.

## Links and images

A link to another site uses a full address. A link to a place on the same page uses `#` and the `id` of an element:

```html
<a href="https://example.com/recipe">See the recipe page</a>
<a href="#contact">Contact</a>
```

Write link text that makes sense on its own. "See the recipe page" is better than "click here", because screen reader users can list all links on a page, and a list of "click here" is useless.

An image needs `src` (the file) and `alt` (a text description):

```html
<img src="photo.jpg" alt="Your Name smiling, in front of a bookshelf" width="160" height="160">
```

The `alt` text is read aloud to people who cannot see the image, and shown if the image fails to load. Describe what matters in the image. If an image is only decoration, write `alt=""` (empty), so screen readers skip it. Setting `width` and `height` lets the browser keep space for the image before it loads, so the text does not jump. Use the same proportions as the photo, because the browser stretches it to exactly this size.

## Lists

`<ul>` is a list where order does not matter (shown with bullets), `<ol>` is a numbered list, and each item is an `<li>`:

```html
<ul>
  <li><a href="#about">About</a></li>
  <li><a href="#projects">Projects</a></li>
  <li><a href="#contact">Contact</a></li>
</ul>
```

## Semantic elements: say what each part is

You could build the whole page from `<div>` elements, which mean nothing in particular. **Semantic** elements say what a part of the page is:

| Element | Use it for |
|---|---|
| `<header>` | The introduction of the page or of a section: title, logo, menu. |
| `<nav>` | A block of main navigation links. |
| `<main>` | The main content. One per page. |
| `<section>` | A group of related content, usually with a heading. |
| `<article>` | A piece that makes sense on its own: a blog post, a product, a project. |
| `<footer>` | The end of the page or of a section: copyright, contact links. |

Screen readers let users jump straight to areas such as `<nav>` and `<main>`, and search engines can use these elements to understand the page. They cost nothing: they are just better names.

## Forms

A form lets visitors send information. Every field needs a `<label>`, connected to it by matching `for` and `id`:

```html
<form action="https://example.com/contact" method="post">
  <label for="email">Your email</label>
  <input id="email" name="email" type="email" required>

  <label for="message">Message</label>
  <textarea id="message" name="message" rows="4" required></textarea>

  <button type="submit">Send message</button>
</form>
```

- The `label` is read aloud when the field gets focus, and clicking the label puts the cursor in the field.
- `type="email"` makes phones show a keyboard with `@`, and the browser checks that the value looks like an email address.
- `required` stops the form from being sent while the field is empty. It needs no value: an attribute like this is on when it is there, and off when it is not.
- `name` is the name the value is sent under. `action` is where the form is sent, and `method="post"` sends it in the request body (see [How the Web Works](/en/networking/how-the-web-works/)).

The `action` here is only an example address, so pressing the button leads to an error or an empty page. To receive messages for real, you need a [server](/glossary/#server) or a form service.

## The whole page

Put everything together. This is the complete `index.html`:

```html title="index.html"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Your Name, frontend developer</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header>
    <h1>Your Name</h1>
    <p>I am learning frontend development.</p>
    <nav>
      <ul>
        <li><a href="#about">About</a></li>
        <li><a href="#projects">Projects</a></li>
        <li><a href="#contact">Contact</a></li>
      </ul>
    </nav>
  </header>

  <main>
    <section id="about">
      <h2>About me</h2>
      <img src="photo.jpg" alt="Your Name smiling, in front of a bookshelf" width="160" height="160">
      <p>I live in Dhaka and I build small websites. Right now I am learning <strong>HTML</strong> and <strong>CSS</strong>.</p>
    </section>

    <section id="projects">
      <h2>Projects</h2>
      <article>
        <h3>Recipe page</h3>
        <p>A page with my mother's lentil soup recipe, built with HTML only.</p>
        <a href="https://example.com/recipe">See the recipe page</a>
      </article>
    </section>

    <section id="contact">
      <h2>Contact</h2>
      <form action="https://example.com/contact" method="post">
        <label for="email">Your email</label>
        <input id="email" name="email" type="email" required>

        <label for="message">Message</label>
        <textarea id="message" name="message" rows="4" required></textarea>

        <button type="submit">Send message</button>
      </form>
    </section>
  </main>

  <footer>
    <p>Made by Your Name, 2026.</p>
  </footer>
</body>
</html>
```

Put a square photo next to it, named `photo.jpg`, and change the text to your own. For a photo of another shape, change `width` and `height` to fit, or it will look squashed. The recipe link is only an example too: put the address of one of your own pages there.

The `<link rel="stylesheet" href="style.css">` line points to a CSS file that does not exist yet. The browser shows the page without it.

Open the page. It looks plain, with black text, blue links and a bulleted menu. That is expected: the structure is done, and CSS comes next.

![The profile page with HTML only: black text on white, a bulleted list of links, and the form labels and fields running into each other](page.png)

## Check your page

Browsers are forgiving: they show broken HTML anyway, which hides mistakes. The [W3C Markup Validation Service](https://validator.w3.org/#validate_by_input) finds them. Paste in your page and press Check.

The page above passes with no errors or warnings. Remove the `alt` attribute from the image and check again, and the validator reports:

```text
Error: An “img” element must have an “alt” attribute, except under certain conditions.
For details, consult guidance on providing text alternatives for images.
```

## Common mistakes

- **Building everything from `div`s.** It looks the same, but screen readers and search engines lose the structure. Use semantic elements where they fit, and `div` only for grouping that has no meaning.
- **Choosing headings by size.** An `<h4>` because it "looks right" breaks the outline of the page. Choose the level by structure; change the size with CSS.
- **Missing or useless `alt` text.** `alt="image"` or `alt="photo.jpg"` tells the listener nothing.
- **Fields without labels.** A placeholder inside the field is not a label: it disappears when you start typing, so people can no longer check what the field was for.
- **A link that acts as a button, or a button that acts as a link.** A link (`<a>`) goes somewhere. A button (`<button>`) does something, such as sending a form or opening a menu. Using the right one gives keyboard and screen reader support for free.
- **Forgetting the `viewport` line.** Without it, phones show the page zoomed out and tiny.

## Summary

- HTML describes the structure and meaning of a page with elements, tags and attributes.
- Every page needs the skeleton: doctype, `html` with `lang`, `head` with `charset`, `viewport` and `title`, and `body`.
- Use headings in order, descriptive link text and `alt` text for images.
- Use semantic elements such as `header`, `nav`, `main`, `section`, `article` and `footer`.
- Give every form field a `label`, and check your page with the validator.

## Check yourself

> [!QUESTION] The title of a small section looks too big with `<h2>`. What should you do?
>
> - [ ] Use `<h4>`, because it is smaller
> - [ ] Use a `<p>` with `<strong>` inside
> - [x] Keep the `<h2>` and change its size with CSS
>
> The level says where the section belongs in the page, and screen reader users move around by it. The size is only looks, and that is the job of CSS.

> [!QUESTION] An image on your page is only decoration. What should its `alt` be?
>
> - [x] `alt=""`, so that screen readers skip it
> - [ ] `alt="decoration"`, so that people know what it is
> - [ ] No `alt` at all, because it says nothing important
>
> An empty `alt` says clearly that there is nothing to miss. Without any `alt`, a screen reader may read the file name aloud instead.

> [!QUESTION] What connects a `<label>` to its `<input>`?
>
> - [ ] They are next to each other in the file
> - [x] The `for` of the label is the same as the `id` of the input
> - [ ] The `for` of the label is the same as the `name` of the input
>
> The `name` is for sending the form. The connection is made by `for` and `id`, and then clicking the label also puts the cursor in the field.

> [!QUESTION] You want something that opens a menu on the same page. Which element fits best?
>
> - [ ] `<a>`
> - [ ] `<div>`
> - [x] `<button>`
>
> A link goes somewhere, and a button does something. A `<div>` has no meaning, and it cannot be reached with the keyboard by itself.

**Next:** your page has structure but no style. The next step is to turn this same page into something you would be happy to show: [CSS Fundamentals](/en/frontend/css-fundamentals/).

**Read more:** MDN's [Structuring content with HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content), the [HTML elements reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements), and the W3C's [image alt decision tree](https://www.w3.org/WAI/tutorials/images/decision-tree/).
