---
title: "Accessibility Basics: Pages That Everybody Can Use"
description: "Repair an order form that looks fine and shuts people out. Learn to use real buttons and labels, visible focus, enough contrast and clear errors, and how to test with a keyboard."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [accessibility, html, web, beginners]
draft: true
---

Here is a page where people can order tea. It has a title, a picture, a field and a blue button. It looks fine, and with a mouse it works.

Now put the mouse away. You cannot reach the button at all. Somebody who uses a screen reader does not even learn that there is a button. They cannot order tea, and you will never hear from them.

**Accessibility** means that people can use your page whatever their abilities are. The World Health Organization estimates that [about 16% of all people](https://www.who.int/news-room/fact-sheets/detail/disability-and-health), or one in six, live with a significant disability. And many more are helped by the same work: somebody with a broken arm, a tired parent with a baby on one arm, anyone with a phone in bright sun.

The good news: most of it is simply good HTML. In this post you repair the tea page, step by step.

## How people use the web

- **With a screen reader:** a program that reads the page aloud, or shows it on a device with raised dots. It tells what each thing **is** (a button, a heading), what it is **called**, and what **state** it is in.
- **With a keyboard only:** for example because a mouse is hard to control. `Tab` goes to the next link, button or field, and Enter or the space bar uses it.
- **With large text or strong zoom,** because small text is hard to see.
- **Without sound, or without seeing some colours.**

You do not need a separate page for each of them. One well-built page serves all.

## The page that shuts people out

```html title="before.html"
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Order</title>
  <style>
    * { outline: none; }
    body { font-family: system-ui, sans-serif; max-width: 30rem; margin: 2rem auto; padding: 0 1rem; }
    .title { font-size: 2rem; font-weight: bold; }
    .hint { color: #b0b0b0; }
    .button { display: inline-block; margin-top: 1rem; padding: 0.6rem 1.2rem; color: white; background: #1d4ed8; cursor: pointer; }
    .error { color: red; }
  </style>
</head>
<body>
  <div class="title">Order tea</div>
  <img src="tea.png" width="200" height="125">
  <p class="hint">We deliver within two days.</p>
  <input id="email" placeholder="Your email">
  <div class="error" id="error"></div>
  <div class="button" id="order">Order</div>

  <script>
    document.querySelector('#order').addEventListener('click', () => {
      const ok = document.querySelector('#email').value.includes('@')
      document.querySelector('#email').style.border = ok ? '' : '2px solid red'
    })
  </script>
</body>
</html>
```

## Repair 1: use a real button

The "button" is a `<div>`. It looks like a button, but for the browser it is only a box. It is not reached with `Tab`, Enter does nothing, and a screen reader does not call it a button.

```html
<button type="submit">Order</button>
```

A real `<button>` does all of that by itself. The same is true for a link with `<a href>`, for a field with `<input>` and for a choice with `<select>`. Use the element that was made for the job, and style it as you like.

You may have heard of **ARIA**, a set of attributes such as `role="button"`. They change only what a screen reader **says**, and not what the element can do. A `<div role="button">` promises a button and still does not react to the keyboard. The first rule of ARIA is therefore: [if HTML has an element for it, use that](https://www.w3.org/TR/using-aria/).

## Repair 2: give every field a label

The field has only a `placeholder`, the grey text inside. It disappears as soon as you type. If you are interrupted, you no longer know what belongs there, and it is often too pale to read.

```html
<label for="email">Your email</label>
<input id="email" name="email" type="email" autocomplete="email">
```

`for` and `id` belong together. Now a screen reader says "Your email" at the field, and a click on the text puts the cursor into it. `autocomplete="email"` lets the browser fill in the address, which helps everybody for whom typing is hard work.

## Repair 3: show where the keyboard is

`* { outline: none; }` removes the line around the selected element. People do this because they find it ugly. But for someone with a keyboard, that line is the mouse pointer. Without it, they move through your page blind.

```css
:focus-visible {
  outline: 3px solid #1d4ed8;
  outline-offset: 2px;
}
```

With `:focus-visible`, the line normally appears for the keyboard, and not after a mouse click on a button. Both sides are happy.

## Repair 4: a structure, not only big letters

The title is a `<div>` with large text. It looks like a heading and is none. Many screen reader users jump from heading to heading to get an idea of a page, and here they find nothing.

```html
<main>
  <h1>Order tea</h1>
  …
</main>
```

One `<h1>` for the page, `<h2>` for its sections, and no skipped levels. `<main>` marks the main content, so that people can jump over menus straight to it. And `<html lang="en">` tells the screen reader which language to speak. Without it, English may be read with the sounds of another language.

## Repair 5: describe pictures

The picture has no `alt`. A screen reader may then read the file name, which helps nobody.

```html
<img src="tea.png" alt="A cup of tea beside a clock" width="200" height="125">
```

Say what matters about the picture here. If it is only decoration, write `alt=""`, and it is skipped. If the picture is a link or a button, describe what the click does.

## Repair 6: enough contrast, and not only colour

The hint is light grey on white, with a contrast of about 2.2 to 1. Normal text needs [at least 4.5 to 1](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). With `#595959` we get 7 to 1, and it still looks calm.

The second problem is the error. If the address is wrong, the field only gets a red border. People who do not see red notice nothing, and everybody else has to guess what is wrong. **Never let colour be the only message.** Say it in words, and say how to repair it:

```html
<input id="email" name="email" type="email" autocomplete="email" aria-describedby="error">
<p class="error" id="error"></p>
```

```js
email.setAttribute('aria-invalid', String(!ok))
error.textContent = ok ? '' : 'Please write an email address with an @, such as name@example.com.'
if (!ok) email.focus()
```

Here ARIA is right, because HTML alone has no way to say this. `aria-describedby` connects the message with the field, so it is read together with it. `aria-invalid` says that the value is wrong. And `focus()` brings the person back to the field that needs attention.

![The repaired page: a label above the field, a red border, and below it the message: Please write an email address with an @, such as name@example.com](error.png)

## The repaired page

```html title="after.html"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Order tea</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 30rem; margin: 2rem auto; padding: 0 1rem; }
    .hint { color: #595959; }
    label { display: block; margin-top: 1rem; }
    input, button { font: inherit; padding: 0.6rem; }
    button { display: block; margin-top: 1rem; color: white; background: #1d4ed8; border: none; }
    :focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }
    .error { color: #b00020; }
    [aria-invalid="true"] { border: 2px solid #b00020; }
  </style>
</head>
<body>
  <main>
    <h1>Order tea</h1>
    <img src="tea.png" alt="A cup of tea beside a clock" width="200" height="125">
    <p class="hint">We deliver within two days.</p>

    <form id="form" novalidate>
      <label for="email">Your email</label>
      <input id="email" name="email" type="email" autocomplete="email" aria-describedby="error">
      <p class="error" id="error"></p>
      <button type="submit">Order</button>
    </form>
    <p id="done" role="status"></p>
  </main>

  <script>
    const email = document.querySelector('#email')
    const error = document.querySelector('#error')

    document.querySelector('#form').addEventListener('submit', event => {
      event.preventDefault()
      const ok = email.value.includes('@')

      email.setAttribute('aria-invalid', String(!ok))
      error.textContent = ok ? '' : 'Please write an email address with an @, such as name@example.com.'
      if (ok) document.querySelector('#done').textContent = 'Thank you, your order is on its way.'
      else email.focus()
    })
  </script>
</body>
</html>
```

`novalidate` turns off the messages of the browser, because we show our own. `role="status"` on the last line has the thank-you message read aloud when it appears.

## Test it yourself

1. **Put the mouse away.** Press `Tab` from the top of the page. Can you reach everything, in a sensible order? Do you always see where you are? Does Enter work? This takes a minute and finds the worst problems.
2. **Zoom to 200%.** Is everything still there and readable?
3. **Run a checker.** Lighthouse is in Chrome's DevTools, and [axe DevTools](https://www.deque.com/axe/devtools/) is a free extension for the browser.
4. **Listen to your page.** Macs and iPhones have VoiceOver, Windows has Narrator, and Android has TalkBack. Try to order tea with your eyes closed. It is slow at first, and you learn a lot.

### What a checker does not see

We ran axe 4.14 on both pages. For the first one, it reported six kinds of problems: contrast, language, the missing `alt`, the missing heading and main part, and content outside of such a part. For the repaired page it reported none.

But on the first page it did **not** report the fake button, the missing label, the removed outline or the error that only has a colour. Those are the problems that really stop people from ordering. A checker finds missing pieces. Whether a person can use the page, only a person can find out.

## Common mistakes

- **Leaving it for the end.** Choosing the right element costs nothing when you write it. Rebuilding a finished page costs weeks.
- **ARIA everywhere.** Wrong ARIA is worse than none, because it tells people things that are not true.
- **"Click here" as a link text.** People call up a list of all links. "See the prices" makes sense there, and "click here" does not.
- **`tabindex` with a number above 0.** It pulls elements out of the natural order and confuses everyone. Put the HTML in the right order instead.
- **Trusting the score.** 100 points in a checker do not mean that everybody can use the page.

## Summary

- Use the HTML element that was made for the job. It brings the keyboard and the screen reader with it.
- Every field has a label, every picture has an `alt`, and every page has headings and a language.
- Keep the focus visible, and the contrast at 4.5 to 1 or more for normal text.
- Say errors in words, and not only with a colour.
- Test with the keyboard. Checkers help, but they miss the most important things.

## Check yourself

> [!QUESTION] What does `<div role="button">` do when somebody presses Enter on the keyboard?
>
> - [ ] The same as a real button
> - [x] Nothing, because ARIA does not add behaviour
> - [ ] It shows an error in the Console
>
> `role` changes only what a screen reader announces. The element is not even reached with `Tab`. A real `<button>` brings all of it.

> [!QUESTION] A design has no visible labels, only grey placeholder texts. What is the problem?
>
> - [ ] Placeholders are not allowed in HTML
> - [ ] They make the page slower
> - [x] The text disappears when you type, and is often hard to read
>
> People forget what the field was for, and cannot check what they wrote. A label stays visible. A placeholder can give an example in addition.

> [!QUESTION] A checker finds no problems on your page. What do you know now?
>
> - [x] That the problems it can detect are not there
> - [ ] That everybody can use the page
> - [ ] That you do not need to test with the keyboard
>
> In our test, the checker did not report a button that nobody could reach with the keyboard. Test with the keyboard, and if you can, with real people.

> [!QUESTION] A picture shows only a decorative pattern. What is right?
>
> - [ ] No `alt` attribute
> - [x] `alt=""`
> - [ ] `alt="decorative pattern"`
>
> An empty `alt` says "skip this". Without the attribute, a screen reader may read the file name. And a description of something unimportant only costs the listener time.

**Next:** a page also shuts people out when it takes a minute to appear. [Web Performance Basics](/en/frontend/web-performance-basics/) is about that.

**Read more:** the W3C's [introduction to web accessibility](https://www.w3.org/WAI/fundamentals/accessibility-intro/), its [easy checks](https://www.w3.org/WAI/test-evaluate/easy-checks/) and the [decision tree for `alt` texts](https://www.w3.org/WAI/tutorials/images/decision-tree/), and MDN's [accessibility lessons](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility).
