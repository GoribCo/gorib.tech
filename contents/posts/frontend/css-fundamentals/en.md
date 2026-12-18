---
title: "CSS Fundamentals: Style Your First Web Page"
description: "Learn CSS by styling a real page: rules and selectors, the cascade and specificity, the box model, units and colours, and how to find out why a rule does not work."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [css, web, beginners]
draft: true
---

In [HTML Fundamentals](/en/frontend/html-fundamentals/) you built a profile page. It has a good structure, but it looks like a document from 1995: black text, blue underlined links, a bulleted menu, form labels and fields running into each other.

If you do not have that page, copy its complete code from there first.

**CSS** (Cascading Style Sheets) decides how HTML looks: colours, fonts, spacing, sizes and layout. In this post you style that same page, and you learn the three ideas behind most "why does my CSS not work?" questions: **selectors**, the **cascade** and the **box model**.

## Connecting CSS to the page

Create a file called `style.css` in the `profile` folder, next to `index.html`. The page already links to it in its `<head>`:

```html
<link rel="stylesheet" href="style.css">
```

Keeping CSS in its own file means one stylesheet can style every page of a site, and the browser downloads it once and reuses it.

## A rule: selector, property, value

CSS is a list of **rules**. Each rule says which elements to style, and how:

```css
p {
  color: #1f2933;
  line-height: 1.6;
}
```

- `p` is the **selector**: it chooses every `<p>` element.
- Between `{` and `}` are the **declarations**. Each is a **property** (`color`), a colon, a **value** (`#1f2933`) and a semicolon.

## Selectors: choosing elements

The selectors you will use most:

| Selector | Chooses | Example |
|---|---|---|
| Element | Every element of that type | `p`, `h2`, `button` |
| Class | Elements with `class="..."` | `.note` chooses `<p class="note">` |
| ID | The one element with `id="..."` | `#intro` chooses `<p id="intro">` |
| Descendant | Elements inside other elements | `nav li`: every `li` inside a `nav` |
| Group | Several selectors at once | `h1, h2, h3` |
| Pseudo-class | Elements in a certain state | `a:hover`, `input:focus-visible` |

Classes are the workhorse: you can give the same class to many elements, and an element can have several classes (`class="card featured"`). IDs must be unique on a page, so they are rarely the right tool for styling.

## The cascade: which rule wins

Often several rules set the same property on the same element. Take this HTML:

```html
<p class="note" id="intro">Which colour am I?</p>
<p class="note">And me?</p>
<p>And me?</p>
```

And this CSS:

```css
#intro { color: purple; }
.note  { color: orange; }
p      { color: green; }
```

In the browser, the first paragraph is **purple**, the second **orange**, and the third **green**, even though `p { color: green; }` comes last. The browser decides with the **cascade**, in this order:

1. **Importance.** A declaration marked `!important` beats normal ones. (Avoid it; see the mistakes below.)
2. **Specificity.** The more specific selector wins. Roughly: an ID beats any number of classes, and a class beats any number of element names. So `#intro` beats `.note`, and `.note` beats `p`. A `style` attribute written in the HTML itself beats all of these selectors.
3. **Order.** If specificity is equal, the rule that comes **later** in the CSS wins.

So with two rules of equal weight:

```css
.order { color: red; }
.order { color: blue; }
```

the text is blue, because the second rule comes later.

Some properties are also **inherited**: if you set `color` or `font-family` on `body`, every element inside it gets the same value unless a rule changes it. Properties about boxes, such as `padding`, `border` and `width`, are not inherited.

## The box model

Every element on a page is a rectangular box, made of four layers from the inside out:

```mermaid title="The box model, from outside to inside"
flowchart TD
  subgraph M[Margin: space outside the border]
    subgraph B[Border: the line around the box]
      subgraph P[Padding: space inside the border]
        C[Content: text or image]
      end
    end
  end
```

- **Content:** the text or image itself.
- **Padding:** space between the content and the border. It has the element's background colour.
- **Border:** a line around the padding.
- **Margin:** space outside the border, between this box and its neighbours. It is always transparent.

Here is the surprise that trips up every beginner. Give a box a width, some padding and a border:

```css
.box {
  width: 300px;
  padding: 20px;
  border: 5px solid;
}
```

By default, `width` sets only the **content**. The padding and border are added on top, so the box is 300 + 20 + 20 + 5 + 5 = **350 pixels** wide on the screen.

One line fixes this:

```css
.box {
  box-sizing: border-box;
}
```

Now `width` includes the padding and the border, and the box is exactly **300 pixels** wide. This is so much easier to reason about that most projects set it for every element, at the top of the stylesheet. Our page does the same.

## Units and colours

**Sizes** can be given in several units:

- `px`: pixels. Fixed sizes, good for thin borders.
- `rem`: relative to the font size of the page, which is 16 pixels by default. `1.5rem` is 24 pixels. If a user sets a larger font size in their browser, everything in `rem` grows with it. Use it for font sizes and most spacing.
- `%`: a share of the parent element's size. `max-width: 100%` means "never wider than the space I am in".

**Colours** are most often written as hex codes such as `#1d4ed8` (red, green and blue in two hexadecimal digits each), or with `rgb()` and named colours such as `white`.

Whatever colours you choose, make sure text stands out from its background. The accessibility guidelines ([WCAG](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)) ask for a **contrast ratio** of at least **4.5 to 1** for normal text. The colours on our page were checked: the body text is about 14 to 1, the links about 6.5 to 1. Borders of form fields need at least 3 to 1 ([WCAG on non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)). Browser DevTools show the ratio when you inspect a colour.

## Styling the profile page

Here is the whole `style.css`. Each numbered comment is one idea:

```css title="style.css"
/* 1. Make width include padding and border: easier to reason about */
*,
*::before,
*::after {
  box-sizing: border-box;
}

/* 2. The whole page: font, colours, a readable width */
body {
  margin: 0 auto;
  max-width: 40rem;
  padding: 1.5rem;
  font-family: system-ui, sans-serif;
  font-size: 1.125rem;
  line-height: 1.6;
  color: #1f2933;
  background-color: #fdfcf8;
}

h1,
h2,
h3 {
  line-height: 1.2;
}

/* 3. Links: one colour, and a visible outline for keyboard users */
a {
  color: #1d4ed8;
}

a:focus-visible,
button:focus-visible,
input:focus-visible,
textarea:focus-visible {
  outline: 3px solid #1d4ed8;
  outline-offset: 2px;
}

/* 4. The menu: a row of links instead of a bulleted list */
nav ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

nav li {
  display: inline-block;
  margin-right: 1rem;
}

/* 5. Images never wider than their container */
img {
  max-width: 100%;
  height: auto;
  border-radius: 50%;
}

/* 6. Each project: the box model at work */
article {
  padding: 1rem;
  margin-bottom: 1rem;
  border: 1px solid #d5d0c4;
  border-radius: 0.5rem;
}

/* 7. The form: one field under another, full width */
label {
  display: block;
  margin-top: 1rem;
  font-weight: bold;
}

input,
textarea {
  width: 100%;
  padding: 0.5rem;
  font: inherit;
  border: 1px solid #7b8794;
  border-radius: 0.25rem;
}

button {
  margin-top: 1rem;
  padding: 0.6rem 1.2rem;
  font: inherit;
  color: #ffffff;
  background-color: #1d4ed8;
  border: none;
  border-radius: 0.25rem;
  cursor: pointer;
}

footer {
  margin-top: 3rem;
  font-size: 0.9rem;
  color: #52606d;
}
```

A few lines deserve a closer look:

- `margin: 0 auto` with `max-width: 40rem` keeps lines of text at a comfortable length on wide screens and centres the page. On a phone, the page simply uses the full width.
- `system-ui` uses the operating system's own font, so nothing extra is downloaded.
- `:focus-visible` draws a clear outline around the link or field that has keyboard focus. People who use a keyboard instead of a mouse need to see where they are. Never remove the outline without putting something as visible in its place.
- `display: block` on the labels puts each label on its own line above its field. `display: inline-block` on the menu items does the opposite: it puts them next to each other.
- `height: auto` keeps the proportions of a photo, whatever `height` the HTML gives it. `border-radius: 50%` rounds the corners so far that a square photo becomes a circle. A photo of another shape becomes an oval.
- `font: inherit` makes form fields and buttons use the page font. Browsers give them their own small font by default.

Reload the page in the browser. Before and after, on a phone-sized screen:

![Before: the page with HTML only, in the browser's default style](before.png)

![After: the same page with style.css, with a soft background, larger readable text, a row of menu links, a round photo and the project in a bordered box](after.png)

The HTML did not change at all. Only the stylesheet is new.

You can check your CSS for mistakes with the [W3C CSS Validation Service](https://jigsaw.w3.org/css-validator/#validate_by_input). This stylesheet passes with no errors. With its stricter settings, it also reminds you to check the contrast of two text colours, which we did above.

## When a rule does not work

Sooner or later a rule will seem to do nothing. Do not guess; ask the browser:

1. Right-click the element and choose **Inspect**. DevTools opens with that element selected.
2. The **Styles** panel lists every rule that applies to it, the most specific first. A declaration that lost the cascade is shown **crossed out**, and the rule that beat it is above it.
3. A declaration with a warning icon is invalid, often because of a typo in the property name or value.
4. The **Computed** panel shows the final value of each property, and a diagram of the element's box model with its real content size, padding, border and margin.

You can also edit values right there and see the effect at once. The changes are lost when you reload, so copy the ones you want into `style.css`.

## Common mistakes

- **Fighting specificity with `!important`.** It wins today, and tomorrow you need another `!important` to beat it. Use classes, keep selectors short, and let order decide between equal rules.
- **Styling with IDs.** An ID selector is so strong that a normal class rule cannot change what it set. Keep IDs for links (`#contact`) and for JavaScript.
- **Fixed widths.** `width: 800px` overflows a phone screen. Use `max-width` and let boxes shrink.
- **Forgetting `box-sizing: border-box`.** Then a full-width field with padding is wider than its container and sticks out.
- **Giving a width to a link.** `width` has no effect on elements that sit inside a line of text, such as `<a>`, `<span>` and `<strong>`. Give them `display: inline-block` first.
- **Low contrast.** Light grey text on white looks elegant and is hard to read for many people, and for everyone on a phone in the sun.
- **Removing the focus outline.** `outline: none` with nothing in its place makes the page unusable with a keyboard.

## Summary

- CSS rules are made of a selector and declarations, each a property and a value.
- When rules conflict, the cascade decides: importance, then specificity (ID over class over element), then order.
- Every element is a box of content, padding, border and margin. With `box-sizing: border-box`, `width` includes padding and border.
- Use `rem` for text and spacing, `max-width` instead of fixed widths, and colours with enough contrast.
- When a rule does not work, inspect the element and read the Styles panel.

## Check yourself

> [!QUESTION] The HTML is `<p class="note" id="intro">`. The CSS has `#intro { color: purple; }` first and `.note { color: orange; }` after it. What colour is the text?
>
> - [ ] Orange, because that rule comes later
> - [x] Purple, because an ID beats a class
> - [ ] A mix of both, because both rules match
>
> Order decides only between selectors of equal weight. An ID is more specific than a class, so it wins wherever it stands.

> [!QUESTION] A box has `width: 200px`, `padding: 10px` and `border: 2px solid`, and no `box-sizing`. How wide is it on the screen?
>
> - [ ] 200 pixels
> - [ ] 212 pixels
> - [x] 224 pixels
>
> By default, `width` is only the content. Padding and border are added on both sides: 200 + 10 + 10 + 2 + 2 = 224. With `box-sizing: border-box` it would be 200.

> [!QUESTION] A rule seems to do nothing. What is the best first step?
>
> - [x] Inspect the element and read the Styles panel
> - [ ] Add `!important` to the rule
> - [ ] Move the rule to the end of the file
>
> The Styles panel shows whether the rule reaches the element, and which rule beats it if it is crossed out. The other two are guesses, and they can hide the real cause.

> [!QUESTION] Why is `rem` a good unit for text?
>
> - [ ] It always looks the same on every screen
> - [x] It grows when the reader sets a larger font size in the browser
> - [ ] It makes the text fit the width of the screen
>
> `rem` is relative to the font size of the page. Text in `px` ignores the size that the reader has chosen in the browser settings.

**Next:** your page looks good in one column. The next subject is layout: Flexbox and Grid put things side by side and build pages that change with the screen size. MDN's [CSS layout](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout) is a good place to start.

**Read more:** MDN's [CSS styling basics](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics), [Specificity](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Specificity), [The box model](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Box_model) and [`box-sizing`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/box-sizing).
