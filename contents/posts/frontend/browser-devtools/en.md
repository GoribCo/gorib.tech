---
title: "Browser DevTools: Find Out Why Your Page Is Broken"
description: "Repair a small page with four bugs, and learn the parts of DevTools that you use every day: Elements, Styles, Console, Network and the phone view."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [devtools, debugging, web, beginners]
draft: true
---

You changed a colour and nothing happened. A picture does not show. A button does nothing at all. The code looks right, so you change things at random and reload, again and again.

Your browser knows what is wrong, and it can tell you. Every desktop browser contains **DevTools** (developer tools): a set of windows that show what the browser has really made of your code. In this post you repair a page with four bugs, and use a different part of DevTools for each.

The names here are from Chrome and Edge. Firefox has the same tools, sometimes with slightly different names. Safari has them too, after you turn on the features for web developers in its settings.

## Open DevTools

Right-click anything on a page and choose **Inspect**. Or use the keyboard: `F12` on Windows and Linux, or `Cmd + Option + I` on a Mac.

Try it on this page. You cannot break anything: your changes exist only in your browser, and a reload removes them.

## The broken page

Save this as `broken.html`, with the picture below beside it as `tea.png`, and open the file in your browser:

```html title="broken.html"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Tea shop</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; }
    .price { colour: green; }
    .note { color: gray; }
    #offer .note { color: crimson; }
    .banner { width: 900px; background-color: #f3dfb8; padding: 1rem; }
  </style>
</head>
<body>
  <h1>Tea shop</h1>
  <p class="banner">Free delivery this week!</p>
  <img src="tee.png" alt="A cup of tea" width="200" height="125">
  <p class="price">Green tea: 3 euros</p>
  <section id="offer">
    <p class="note">Only today: two for one.</p>
  </section>
  <button id="buy">Buy</button>
  <p id="message"></p>

  <script>
    const button = document.querySelector('#buy')
    button.addEventListener('click', () => {
      document.querySelector('#mesage').textContent = 'Thank you!'
    })
  </script>
</body>
</html>
```

![A cup of tea beside a clock](tea.png)

At the bottom is a little JavaScript, the language that makes a page react. You do not need to know it yet. It should show "Thank you!" when somebody clicks the button.

This is what you see on a phone screen:

![The broken page: the yellow box runs off the right side of the screen, the picture is missing, and the price is black](broken.png)

What should be different: the price should be green, the picture should show, the button should say thank you, and the yellow box should fit the screen. Try to find the reasons in the code before you read on. Then let us ask the browser.

## Bug 1: the price is not green (Styles)

Right-click the price and choose **Inspect**. The **Elements** panel opens with that line of HTML selected, and beside it the **Styles** panel lists every CSS rule that reaches the element.

You find `.price`, so the selector is right. But the line `colour: green` is crossed out, with a small warning sign. The browser does not know a property called `colour`. CSS uses the American spelling, `color`.

Click the word, correct it, and the price turns green at once. You just tested your repair without touching the file.

Now inspect "Only today: two for one." Here, `color: gray` is crossed out too, but **without** a warning sign. That is not a mistake: another rule with a stronger selector won. So there are two kinds of crossed-out lines:

| What you see | What it means |
|---|---|
| Crossed out, with a warning sign | The browser does not understand the line. Look for a typing mistake. |
| Crossed out, no sign | The line is fine, but another rule beat it. [The cascade](/en/frontend/css-fundamentals/) decides which. |
| The rule is not there at all | The selector does not match, or the CSS file did not load. |

The **Computed** tab beside Styles shows the final value of every property, after all rules have been applied.

> [!IMPORTANT]
> Changes in DevTools disappear when you reload. When a repair works, write it into your file.

## Bug 2: the picture is missing (Network)

Open the **Network** panel and reload the page. It lists every file that the page asks for, and what came back. It records only while DevTools is open, which is why you need the reload.

One line is red: `tee.png`. The file is called `tea.png`. From a web server, the **Status** column says `404`, which means "there is no such file here". If you opened the page directly from your disk, there is no server to send a number, and you see `ERR_FILE_NOT_FOUND` instead.

Correct the name in `broken.html`, reload, and the picture is there.

The Network panel answers many questions later on:

- **Did my file load at all?** Look at the status: `200` is good, `404` is a wrong address, and numbers from `500` mean a problem on the server.
- **Why is the page slow?** Look at **Size** and **Time**, and sort by a click on the column.
- **How does it feel on a bad connection?** Choose a slow network in the menu that says "No throttling".
- **Am I seeing an old version?** Tick **Disable cache**. Then the browser downloads every file again while DevTools is open.

## Bug 3: the button does nothing (Console)

Click the button, then open the **Console**. This is where JavaScript reports its problems:

```text
Uncaught TypeError: Cannot set properties of null (setting 'textContent')
    at HTMLButtonElement.<anonymous> (broken.html:29:53)
```

It looks unfriendly, but it has three useful parts:

1. **What happened:** the code tried to change something that is `null`, which means "nothing".
2. **What it wanted to do:** set `textContent`, the text of an element.
3. **Where:** `broken.html`, line 29. Click it, and DevTools shows you the line.

Line 29 looks for `#mesage`, with one `s`. The page has no such element, so the browser found nothing. Correct it to `#message`, reload and click again.

> [!TIP]
> If there are many errors, start with the **first** one. The others are often caused by it.

You can also type into the Console. Write this and press Enter:

```js
document.querySelectorAll('p').length
```

It answers `4`, the number of paragraphs on the page. The Console is a good place to try a line of JavaScript before you put it into your file.

Websites sometimes write warnings here that tell you not to paste anything. Take them seriously. Code that you paste into the Console of a site where you are signed in can do everything that you can do there.

## Bug 4: the page is too wide (the phone view)

Click the icon with a phone and a tablet at the top of DevTools. Your page now shows in a frame of the size that you choose. Pick a phone.

The yellow box runs off the screen. Select the arrow icon in the corner of DevTools, then move over the page: the browser colours each element and shows its size. The box is more than 900 pixels wide, on a screen of about 400.

In the Styles panel, click to remove the tick before `width: 900px`. The box now fits. Without a fixed width, a paragraph takes the space it has, so you can delete that part from the file.

Below the styles (or in the Computed tab), you also find a drawing of the **box model**: the content, padding, border and margin of the selected element, with their real sizes. When a gap is too big, this drawing shows you where it comes from.

That was the last bug.

## Three more things worth knowing

- **Accessibility.** In the Elements panel, the **Accessibility** tab shows what a screen reader gets: the role and the name of an element. If you click the small square beside a text colour in Styles, you see its contrast.
- **Application.** It shows what a site keeps in your browser, such as cookies and local storage. In Firefox, this panel is called Storage.
- **Lighthouse.** It tests a page and reports problems with speed, accessibility and more. Treat the result as a list of things to look at, not as a school grade.

## A way to work

With any bug, the same steps help more than quick guesses:

1. **Say exactly what is wrong.** "The button does nothing" is better than "the page is broken".
2. **Look before you change.** Is there an error in the Console? Something red in Network? A crossed-out line in Styles?
3. **Change one thing,** and see what happens.
4. **Write the repair into your file,** reload, and test again.

## Common mistakes

- **Forgetting that changes are temporary.** Half an hour of good work in the Styles panel is gone after a reload. Copy it to your file as you go.
- **Reading the Console too late.** Keep it open while you work with JavaScript. The browser often told you about the problem minutes ago.
- **Editing the wrong file.** If your change does not appear, check in Network that the page really loads the file that you are editing.
- **Trusting the phone view completely.** It changes the size, not the device. Test on a real phone too.

## Summary

- Right-click and **Inspect** shows you what the browser made of your code.
- **Styles** shows which rules reach an element, and which lines lost or were not understood.
- **Console** shows JavaScript errors, with the file and the line.
- **Network** shows which files were loaded, and which were not.
- Changes in DevTools are for trying things out. The repair belongs in your file.

## Check yourself

> [!QUESTION] In Styles, a line is crossed out and has no warning sign. What does that mean?
>
> - [x] Another rule for the same property won
> - [ ] The line has a typing mistake
> - [ ] The CSS file did not load
>
> The browser understood the line, but a stronger or later rule decides. A typing mistake has a warning sign, and rules from a missing file would not appear at all.

> [!QUESTION] A picture does not show. Which panel tells you most directly whether the browser got the file?
>
> - [ ] Elements
> - [ ] Application
> - [x] Network
>
> Network lists every file and the answer that came back. Elements shows you the address in the HTML, but not whether something was there.

> [!QUESTION] The Console shows eight red errors after a reload. Where do you start?
>
> - [ ] With the last one, because it is the newest
> - [x] With the first one, because it may cause the others
> - [ ] With the longest one, because it has the most details
>
> When one part of the code fails, everything that needs it fails too. Repair the first error and reload. Often, several others disappear with it.

> [!QUESTION] You found the right padding by trying values in Styles, and the page looks perfect. What now?
>
> - [ ] Reload the page to save it
> - [x] Write the value into your CSS file
> - [ ] Nothing, because DevTools changed the file
>
> DevTools normally changes only the page in your browser. A reload brings back the old version from your file, so copy the value first.

**Next:** you met your first lines of JavaScript here. The next step is to write your own: [JavaScript Basics](/en/programming/javascript-basics/).

**Read more:** Chrome's guides to [CSS](https://developer.chrome.com/docs/devtools/css), the [Console](https://developer.chrome.com/docs/devtools/console) and the [Network panel](https://developer.chrome.com/docs/devtools/network), and the [Firefox DevTools documentation](https://source.firefox.dev/docs/devtools-user/).
