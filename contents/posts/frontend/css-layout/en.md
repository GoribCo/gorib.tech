---
title: "CSS Layout: Flexbox and Grid"
description: "Put things side by side, centre them, and build a grid of cards that fits any screen. Learn Flexbox and Grid on a real page, and when to use which."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [css, layout, web, beginners]
draft: true
---

You can style text, colours and boxes. But everything on your page still stands in one long column, even on a wide screen with plenty of empty space. How do you put a photo beside a text, or three projects in a row?

CSS has two tools for this: **Flexbox** for things in a line, and **Grid** for rows and columns. In this post you use both on one page, and at the end the projects arrange themselves to fit a phone or a wide screen.

We continue with the profile page from [HTML Fundamentals](/en/frontend/html-fundamentals/) and the stylesheet from [CSS Fundamentals](/en/frontend/css-fundamentals/). If you do not have them, copy the complete code from those two posts into `index.html` and `style.css`. You can also follow along with any page of your own.

## What the browser does by itself

Without any layout rules, the browser places elements in two ways:

- **Blocks**, such as `<p>`, `<h2>` and `<article>`, go one below the other. Each takes the full width.
- **Inline** elements, such as `<a>` and `<strong>`, sit inside a line of text.

This is called **normal flow**, and it is right for most of a page. You change it only where you want something else, with the `display` property. The most important idea of this post is where you write it:

> [!IMPORTANT]
> You write `display: flex` or `display: grid` on the **parent**. It changes how its direct **children** are placed.

So the things you want side by side need one parent of their own. If they do not have one, you add it.

## Prepare the HTML

Two places need a new parent. A `<div>` is right here, because the group has no meaning of its own: it exists only for the layout. Its class says what it is for.

First, the photo and the text in "About me":

```html title="index.html (the About section)"
<section id="about">
  <h2>About me</h2>
  <div class="intro">
    <img src="photo.jpg" alt="Your Name smiling, in front of a bookshelf" width="160" height="160">
    <p>I live in Dhaka and I build small websites. Right now I am learning <strong>HTML</strong> and <strong>CSS</strong>.</p>
  </div>
</section>
```

Then the projects. One project makes no grid, so add two more:

```html title="index.html (the Projects section)"
<section id="projects">
  <h2>Projects</h2>
  <div class="cards">
    <article>
      <h3>Recipe page</h3>
      <p>A page with my mother's lentil soup recipe, built with HTML only.</p>
      <a href="https://example.com/recipe">See the recipe page</a>
    </article>
    <article>
      <h3>Tea timer</h3>
      <p>A small page that tells me when my tea is ready.</p>
      <a href="https://example.com/tea">See the tea timer</a>
    </article>
    <article>
      <h3>Book list</h3>
      <p>The books I read this year, with one sentence about each.</p>
      <a href="https://example.com/books">See the book list</a>
    </article>
  </div>
</section>
```

The menu needs no change. Its links already have one parent, the `<ul>`.

## Flexbox: things in a line

Add `display: flex` to a parent, and its children stand in a row:

```css
nav ul {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
}
```

- `gap` is the space **between** the children: here 0.5rem between lines and 1.5rem between links. There is no extra space after the last one, as there is with a margin on each item.
- `flex-wrap: wrap` lets the children continue on a new line when they do not fit. Without it, Flexbox keeps them all on one line and squeezes them.

### The two axes

Flexbox places things along two directions. The **main axis** is the direction of the line. The **cross axis** goes across it.

```text
main axis: justify-content
────────────────────────────▶
┌────────────────────────────┐ │
│ [About] [Projects] [Books] │ │
└────────────────────────────┘ ▼
       cross axis: align-items
```

| Property | Direction | Common values |
|---|---|---|
| `justify-content` | Along the main axis | `flex-start`, `center`, `space-between` |
| `align-items` | Across it | `stretch` (the default), `center`, `flex-start` |

With both together you can centre something in the middle of a box, which used to be famously hard:

```css
.box {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 12rem;
}
```

The `min-height` matters. Without it, the box is only as high as its content, so there is no space to centre anything in from top to bottom.

With `flex-direction: column`, the children go one below the other, and **the axes turn with them**: `justify-content` now works from top to bottom, and `align-items` from side to side.

### A photo beside a text

```css
.intro {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.5rem;
}

.intro p {
  flex: 1 1 15rem;
  margin: 0;
}
```

`flex` goes on the child and says how it shares the space. Read the three values like this:

- `1`: **grow** to fill the space that is left.
- `1`: **shrink** if there is too little.
- `15rem`: start from this width.

On a wide screen, the text starts at 15rem and grows to fill the space beside the photo. On a phone, the photo and a 15rem text do not fit on one line, so the text wraps and goes below the photo. You did not write a rule for phones. The layout follows from the space there is.

## Grid: rows and columns

Flexbox thinks in one line at a time. **Grid** thinks in rows and columns together, so things line up in both directions:

```css
.cards {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 1rem;
}
```

`fr` means a **fraction** of the space that is left. `1fr 1fr 1fr` makes three equal columns, and `2fr 1fr` would make the first twice as wide as the second. The children fill the columns from left to right, then start a new row.

Cards in the same row also get the same height, even if one has less text. That is `align-items: stretch` again, the default in Grid too.

Now try it on a phone, or make the browser window narrow. Three columns are far too thin there. You could count columns for each screen size, but Grid can do it for you:

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 1rem;
}
```

Read it from the inside out:

- `minmax(15rem, 1fr)`: a column is at least 15rem wide, and can grow to an equal share of the space.
- `repeat(auto-fit, ...)`: make as many of these columns as fit.

On our page, this gives one column on a phone that is 390 pixels wide, two in a window of 600 pixels, and three at 1024 pixels.

## Flexbox or Grid?

| You want | Use |
|---|---|
| A menu, a row of buttons, an icon beside a text | Flexbox |
| One thing centred in a box | Either one |
| Cards or pictures that line up in rows **and** columns | Grid |
| The main areas of a page, such as a side column and the content | Grid |
| Headings and paragraphs, one below the other | Neither: normal flow does it |

A simple question helps: **does the content decide the widths, or do the columns?** In the menu, each link is as wide as its word, so that is Flexbox. In the project list, every card follows the same columns, so that is Grid.

You do not have to choose one for the whole page. A card in a grid can use Flexbox inside.

## All of it together

Add this at the **end** of `style.css`. The order matters: some rules here change earlier ones, and between equal selectors, the later rule wins.

```css title="style.css (add at the end)"
/* 8. Layout: a wider page, but text and form stay easy to read */
body {
  max-width: 56rem;
}

p,
form {
  max-width: 40rem;
}

/* 9. The menu: a flex row */
nav ul {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
}

nav li {
  margin-right: 0;
}

/* 10. Photo and text side by side, if there is room */
.intro {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.5rem;
}

.intro p {
  flex: 1 1 15rem;
  margin: 0;
}

/* 11. Projects: as many columns as fit */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 1rem;
}

.cards article {
  margin-bottom: 0;
}
```

Three rules have not been explained yet:

- The page was 40rem wide, which is good for text but too narrow for three cards. Now the page may be 56rem wide, while paragraphs and the form keep the old limit. Very long lines are hard to read.
- `nav li { margin-right: 0; }` removes the margin from the old menu, because `gap` does that job now.
- `.cards article { margin-bottom: 0; }` does the same for the cards.

Before and after, in a window that is 960 pixels wide:

![Before: everything in one narrow column, with the text below the photo and the projects one below the other](before.png)

![After: the text stands beside the photo, and three project cards of the same height stand in a row](after.png)

On a phone, the page looks almost the same as before: one column, because there is no space for more.

## See the layout in DevTools

When a layout surprises you, let the browser draw it. Right-click the page and choose **Inspect**. In Chrome, Edge and Firefox, elements with a layout have a small **flex** or **grid** label beside them in the HTML. Click the label, and the browser shows the lines, columns and gaps on the page. Chrome's documentation shows more for [Flexbox](https://developer.chrome.com/docs/devtools/css/flexbox) and [Grid](https://developer.chrome.com/docs/devtools/css/grid).

## Common mistakes

- **`display: flex` on the child.** Nothing moves, because the rule must be on the parent of the things you want to place. Only **direct** children are affected, not the elements inside them.
- **The wrong axis.** If `justify-content` seems to do nothing, check `flex-direction`, and check that there is free space in that direction.
- **A stretched photo.** Without `align-items`, a photo with `height: auto` in a flex row becomes as high as the text beside it, and looks pulled out of shape. Set `align-items: center` or `flex-start`.
- **A long word or address that makes the page too wide.** A flex or grid child does not get narrower than its longest word. Give that child `min-width: 0` and `overflow-wrap: break-word`, and the word can break.
- **A minimum that is wider than a phone.** `minmax(30rem, 1fr)` makes a column of 480 pixels, also on a screen of 390, so the page scrolls sideways. Use a smaller minimum, or write `minmax(min(30rem, 100%), 1fr)`: never wider than the parent.
- **Changing the order only with CSS.** The `order` property moves a thing on the screen, but the keyboard and screen readers still follow the HTML. The focus then jumps around the page. [Put the HTML in the right order](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/order) instead.

## Summary

- Normal flow puts blocks one below the other. Change it only where you need to.
- `display: flex` and `display: grid` go on the parent and place its direct children.
- Flexbox is for one line of things. `justify-content` works along the line, and `align-items` across it.
- Grid is for rows and columns. `repeat(auto-fit, minmax(15rem, 1fr))` makes as many columns as fit.
- Use `gap` for the space between things, and `flex-wrap: wrap` so that they can move to a new line.

## Check yourself

> [!QUESTION] You want three buttons side by side. They are inside a `<div class="actions">`. Where do you write `display: flex`?
>
> - [ ] On each button
> - [x] On `.actions`
> - [ ] On the `<body>`, so that it works everywhere
>
> The parent decides how its direct children are placed. On `<body>` it would put the main parts of the page side by side, and not reach the buttons.

> [!QUESTION] A box has `display: flex` and `flex-direction: column`. Which property moves its children up and down?
>
> - [x] `justify-content`
> - [ ] `align-items`
> - [ ] `gap`
>
> `justify-content` works along the main axis. With `column`, the main axis goes from top to bottom. The box also needs to be higher than its content, or there is no space to move in.

> [!QUESTION] You have twelve photos that should line up in rows and columns. What fits best?
>
> - [ ] Normal flow, with a margin on each photo
> - [ ] Flexbox, because photos stand in a line
> - [x] Grid, because rows and columns must line up
>
> Flexbox with `flex-wrap` handles each line separately, so the last line may not line up with the others. Grid uses the same columns for every row.

> [!QUESTION] A grid is 600px wide, with `gap: 20px` and `repeat(auto-fit, minmax(200px, 1fr))`. It has six children. How many columns do you get?
>
> - [ ] Three, because 600 divided by 200 is 3
> - [x] Two, because the gaps need space too
> - [ ] Six, one for each child
>
> Three columns need 3 × 200 pixels and two gaps of 20, which is 640. That does not fit, so you get two columns, and they grow to 290 pixels each.

**Next:** the layout now follows the space it has. The next part, [Responsive Design](/en/frontend/responsive-design/), adds bigger changes between phone and desktop, and pictures that suit every screen.

**Read more:** MDN's guides to [Flexbox](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Flexbox) and [Grid](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Grids). When you are comfortable with both, look at [named grid areas](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Grid_template_areas).
