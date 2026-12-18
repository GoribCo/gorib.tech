---
title: "Responsive Design: One Page for Every Screen"
description: "Make a page that works on a small phone, a laptop and with large text: the viewport line, media queries, pictures in the right size, dark mode, and how to test it all."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [css, responsive, web, beginners]
draft: true
---

Your page looks good on your laptop. Then a friend opens it on a phone and sees tiny text, has to scroll sideways, and taps the wrong link because the links are too close together.

You cannot know which screen your readers have. **Responsive design** means building one page that adapts to the space it gets. You do not make a second website for phones.

We continue with the profile page from [CSS Layout](/en/frontend/css-layout/). If you do not have it, follow that post first, or try the ideas here on a page of your own.

## You already have half of it

A page with only text and no CSS fits every screen: the text simply wraps. Pages break on phones because of rules that **we** add, above all fixed widths. The rules you used so far avoid that:

- `max-width` instead of `width`, so boxes can shrink.
- `flex-wrap: wrap`, so things move to the next line when there is no room.
- `repeat(auto-fit, minmax(15rem, 1fr))`, so a grid chooses its own number of columns.

Use such rules first. They work at every width, also at those you never tested. What follows is for the things they cannot do.

## The line that makes it work on phones

Your HTML has had this line in the `<head>` since the first post:

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

Many old websites were made only for wide screens. To show them, phone browsers pretend to have a wide screen, usually 980 pixels, and then shrink the result. This line says: do not pretend, use the real width of the device.

Here is our finished page on the same phone, first without the line, then with it:

![Left, without the viewport line: the whole desktop page, shrunk until the text is too small to read. Right, with the line: one column with text in a normal size](viewport.png)

Without it, the phone rules in your CSS do not help, because the browser believes that the screen is wide.

## Start with the phone

Write the styles for a small screen first, without any condition. Then **add** what a wide screen needs. This is called **mobile first**.

It usually means less code. On a phone, most things stand one below the other, and that is what the browser does by itself. If you start with the desktop, you first build columns and then write more rules to remove them again.

## Media queries: rules with a condition

A **media query** is a block of CSS that counts only when a condition is true:

```css
@media (min-width: 40rem) {
  h1 {
    font-size: 2.75rem;
  }
}
```

Read it as "if the window is at least 40rem wide, make the main title larger". 40rem is 640 pixels with the usual settings. The rules inside are normal CSS. They beat earlier rules only because they come later, so put media queries **after** the rules that they change.

Let us use one for the header. On a phone, the menu belongs below the name. On a wide screen, there is room for it on the right. Flexbox needs two children for that, so give the name and the sentence a common parent:

```html title="index.html (the header)"
<header>
  <div>
    <h1>Your Name</h1>
    <p>I am learning frontend development.</p>
  </div>
  <nav>
    <ul>
      <li><a href="#about">About</a></li>
      <li><a href="#projects">Projects</a></li>
      <li><a href="#contact">Contact</a></li>
    </ul>
  </nav>
</header>
```

```css
@media (min-width: 40rem) {
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1.5rem;
  }
}
```

`space-between` puts all the free space between the two children, so the menu moves to the right edge.

### Which width should you choose?

The width where the layout changes is called a **breakpoint**. Do not take it from a list of phone models: next year there are new ones. Take it from your own page:

1. Make the browser window narrow.
2. Make it wider, slowly.
3. Stop when the page starts to look wrong, or when there is clearly room for something better. That is your breakpoint.

Our sentence and menu need a little less than 40rem to stand side by side, so we change at 40rem. Many pages need only one or two breakpoints.

## Pictures that fit, and do not waste data

Each project gets a picture. Use screenshots of your own projects, or save these three drawings:

| | | |
|---|---|---|
| ![A bowl of lentil soup](recipe-800.png) | ![A cup of tea beside a clock](tea-800.png) | ![A row of books](books-800.png) |

The rule `max-width: 100%` from CSS Fundamentals already keeps pictures inside their box. The other question is how much the reader has to download. A photo from a phone can be 4,000 pixels wide, and the box in our page is about 300. The rest is wasted, and many people pay for their data.

So offer the picture in two sizes and let the browser choose. Save each one 800 and 400 pixels wide, with any image editor or in the browser with [Squoosh](https://squoosh.app/). Then write this at the top of the first `<article>`, and the same for the other two with their own names and `alt` texts:

```html title="index.html (in the first project)"
<img
  src="recipe-800.png"
  srcset="recipe-400.png 400w, recipe-800.png 800w"
  sizes="(min-width: 50rem) 15rem, (min-width: 34rem) 42vw, 85vw"
  width="800" height="500" alt="A bowl of lentil soup">
```

- `srcset` lists the files and their **real width**: `400w` means that the file is 400 pixels wide.
- `sizes` says how wide the picture will be **on the page**. The browser needs this because it chooses a file before it knows your layout. `85vw` means 85% of the width of the window. The browser takes the first condition that is true: about 15rem when there are three columns, 42% of the window with two columns, and 85% with one. These values do not need to be exact.
- `src` is for browsers that do not know `srcset`.

You might expect that phones always get the small file. It is not that simple. Most phones have sharp screens, with two or three real dots for each CSS pixel. When we tested our page, this is what the browser chose:

| Screen | Picture on the page | File |
|---|---|---|
| Laptop, 1024 wide, normal screen | 238 pixels | 400 |
| Phone, 390 wide, normal screen | 308 pixels | 400 |
| Phone, 390 wide, sharp screen (2×) | 308 pixels, 616 dots | 800 |

That is the reason to leave the choice to the browser. It knows the screen, and you do not.

## More than width

Media queries can also ask what the reader has chosen on their device.

**Dark mode.** Some people prefer light text on a dark background, for example at night:

```css
@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
  }

  body {
    color: #e8e6df;
    background-color: #16202a;
  }
}
```

`color-scheme: dark` tells the browser to draw its own parts dark too, such as form fields and scrollbars. Check every colour again: our blue links have enough contrast on the light background, but not on the dark one, so they need a lighter blue.

**Less movement.** Large movements on a screen can make some people dizzy or sick, and devices have a setting to reduce them. Add movement only for people who have not turned it off:

```css
@media (prefers-reduced-motion: no-preference) {
  html {
    scroll-behavior: smooth;
  }
}
```

Now a click on "Contact" scrolls smoothly, except for readers who asked for less movement. They jump there directly.

## Fingers and large text

A finger is much less exact than a mouse. The accessibility guidelines ask for targets of [at least 24 by 24 pixels](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), with some exceptions, and larger is more comfortable. Our menu links become 45 pixels high with a little padding:

```css
nav a {
  display: inline-block;
  padding: 0.5rem 0;
}
```

Many people also make the text larger, because they see less well or are simply tired. When you zoom a page to 200%, half as much fits in the window, so the browser uses your rules for narrow screens. A page that works on a phone is therefore most of the way to working with zoom.

## All of it together

Change the HTML of the header and the three projects as shown above. Then add this at the **end** of `style.css`:

```css title="style.css (add at the end)"
/* 12. Phone first: these rules are for every screen */
nav a {
  display: inline-block;
  padding: 0.5rem 0;
}

.cards img {
  display: block;
  width: 100%;
  border-radius: 0.25rem;
}

/* 13. From 40rem wide: the menu beside the name, and a larger name */
@media (min-width: 40rem) {
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1.5rem;
  }

  h1 {
    font-size: 2.75rem;
  }
}

/* 14. For readers who chose dark mode on their device */
@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
  }

  body {
    color: #e8e6df;
    background-color: #16202a;
  }

  a {
    color: #9dbbff;
  }

  a:focus-visible,
  button:focus-visible,
  input:focus-visible,
  textarea:focus-visible {
    outline-color: #9dbbff;
  }

  article {
    border-color: #3d4a57;
  }

  footer {
    color: #a9b4bf;
  }
}

/* 15. Smooth scrolling, only for people who did not turn movement off */
@media (prefers-reduced-motion: no-preference) {
  html {
    scroll-behavior: smooth;
  }
}
```

`.cards img` is there because the earlier rule for the round photo, `border-radius: 50%`, would turn these pictures into ovals too.

The page on a phone, in light and dark:

![The page on a phone, in one column: light on the left, dark on the right, with a picture in each project](phone.png)

And on a wide screen, with the menu on the right and three projects in a row:

![The page on a wide screen: a large name on the left, the menu on the right, and three projects with pictures side by side](wide.png)

## How to test

1. **Drag the window** from wide to narrow. Watch for anything that sticks out, and for a scrollbar at the bottom.
2. **Use the phone view in DevTools.** Open DevTools and click the icon with a phone and a tablet. Try 320 pixels too, about as narrow as phones get. Chrome calls it [device mode](https://developer.chrome.com/docs/devtools/device-mode), and can also switch dark mode on and off.
3. **Zoom to 200%** with `Ctrl` and `+` (on a Mac, `Cmd` and `+`). Can you still read and use everything?
4. **Open it on a real phone.** The phone view changes only the size. It does not show how the page feels under a thumb, how the keyboard covers half of the screen, or how slow a real phone is.

## Common mistakes

- **No viewport line.** Then the phone shows a shrunken desktop page, whatever your CSS says.
- **Blocking zoom** with `user-scalable=no` or `maximum-scale=1` in the viewport line. It takes away the only way some people can read your page.
- **Hiding sideways scrolling** with `overflow-x: hidden`. The thing that is too wide is still there, and now nobody can reach the part that is cut off. Find it in DevTools and fix its width.
- **Hiding content on phones.** If something is important, phone readers need it too. If it is not, maybe nobody needs it.
- **Showing something only on hover.** Most phones have no mouse that can hover. Make it visible, or let people tap it.
- **`srcset` without `sizes`.** The browser then assumes that the picture is as wide as the whole window. On our page at 1024 pixels, it took the 800 file where 400 was enough.

## Summary

- Responsive design is one page that adapts. Flexible widths, wrapping and `auto-fit` do most of the work.
- The viewport line makes phones use their real width.
- Write the phone styles first, and add to them with `@media (min-width: …)`.
- Choose a breakpoint where your own page needs it.
- `srcset` and `sizes` let the browser download a picture in a suitable size.
- Respect what readers have chosen: dark mode, less movement, larger text.

## Check yourself

> [!QUESTION] Your page looks fine in a narrow window on your laptop, but tiny on a phone. What is the most likely reason?
>
> - [ ] The phone needs its own stylesheet
> - [ ] The breakpoints are not made for that phone model
> - [x] The viewport line is missing
>
> Without that line, the phone lays the page out as if its screen were about 980 pixels wide, and then shrinks it. A laptop does not do this, so you see the problem only on a phone or in the phone view.

> [!QUESTION] What does mobile first mean in CSS?
>
> - [x] Write simple styles for small screens, then add rules for wider ones
> - [ ] Finish the phone site, then build a second one for desktop
> - [ ] Write the desktop styles, then remove things with `max-width` queries
>
> The styles without a condition are for the phone, and `min-width` queries add to them. The last option also works, but you often write rules only to undo other rules.

> [!QUESTION] How do you choose a breakpoint?
>
> - [ ] Use the width of the most popular phone
> - [x] Use the width where your own layout needs a change
> - [ ] Use one for every common device
>
> Devices change every year, and windows can have any width. Your content decides: widen the window slowly, and see where the page needs something different.

> [!QUESTION] An image has `srcset="a-400.jpg 400w, a-800.jpg 800w"` and is shown 300 pixels wide on a sharp phone screen (2×). Which file does the browser probably choose?
>
> - [ ] `a-400.jpg`, because 400 is more than 300
> - [ ] Both, and it shows the better one
> - [x] `a-800.jpg`, because the screen needs about 600 dots
>
> Two dots for each pixel means 600 dots for 300 pixels, and 400 is too few for a sharp picture. This assumes that `sizes` gives the right width.

**Next:** your page now has good HTML, a clean layout, and works on every screen. Before you write more code, get to know the tools that developers use every day, starting with [The Command Line for Beginners](/en/operating-systems/command-line-basics/).

**Read more:** MDN's guides to [responsive design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design), [media queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using) and [responsive images](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images). When you want to go further, look at [container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries), which ask about the size of a box instead of the window.
