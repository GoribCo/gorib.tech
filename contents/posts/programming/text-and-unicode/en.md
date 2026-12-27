---
title: "Text and Unicode: Why Some Letters Break Programs"
description: "Why one letter can have a length of two, why the same name is not equal to itself, and where strange signs like Ã© come from."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [unicode, text, javascript, beginners]
draft: true
---

Your form allows names with up to 10 letters. It works, until somebody writes their name in Bangla and is told that it is too long, although any reader would count far fewer than ten. Another person cannot find their own account, although they typed exactly what they see on the screen. And in an email, `José` has become `JosÃ©`.

All three have the same cause: for a computer, a letter is not a picture but a number, and sometimes several. In this post you learn just enough about it to write programs that work for everybody.

You can run the examples in the Console of your browser.

## Every sign has a number

**Unicode** is a big table that gives a number to every sign of almost all the writing systems of the world. Such a number is called a **code point**. It is usually written with `U+` and in hexadecimal, a way of writing numbers with 16 digits (0 to 9 and a to f):

| Sign | Code point |
|---|---|
| `a` | U+0061 |
| `é` | U+00E9 |
| `ক` | U+0995 |
| Thumbs up (an emoji) | U+1F44D |

To store these numbers in a file or send them, they are turned into bytes. A byte is a number from 0 to 255, so one is not enough for all signs. The rule that says how it is done is called an **encoding**, and today almost everybody uses **UTF-8**:

```js title="bytes.js"
for (const text of ['a', 'é', 'ক', '\u{1F44D}']) {
  const bytes = new TextEncoder().encode(text)
  console.log(text.codePointAt(0).toString(16), bytes.length, bytes)
}
```

```text
61 1 Uint8Array(1) [ 97 ]
e9 2 Uint8Array(2) [ 195, 169 ]
995 3 Uint8Array(3) [ 224, 166, 149 ]
1f44d 4 Uint8Array(4) [ 240, 159, 145, 141 ]
```

(`'\u{1F44D}'` is a way to write a sign by its number, here the thumbs up.) A simple Latin letter needs one byte, others need two, three or four.

## Where do the strange signs come from?

The word `José` was saved as UTF-8. Then another program read the bytes with an old table in which every byte is one sign:

```js
const bytes = new TextEncoder().encode('José')
console.log(new TextDecoder('windows-1252').decode(bytes)) // JosÃ©
```

The bytes 195 and 169 belong together and mean `é`. Read one by one, they are `Ã` and `©`. The data is not broken. It was only read in the wrong way.

The cure is to say UTF-8 **everywhere**:

- in the head of each page: `<meta charset="utf-8">`,
- when you read a file: `readFile('names.txt', 'utf8')`,
- in the database, when you create it.

If you see `Ã` in your texts, look for the place where one of them is missing. Do not replace the signs by hand.

## How long is a text?

Now to the name that was "too long":

```js title="text.js"
const thumb = '\u{1F44D}'
const letter = 'কি'

console.log('tea'.length)
console.log(thumb.length)
console.log(letter.length)
console.log([...thumb].length, [...letter].length)
```

```text
3
2
2
1 2
```

A thumbs up is one sign, but its `length` is 2. The Bangla `কি` is one letter for a reader, and its length is 2 as well. There are two different reasons.

**The first reason is history.** JavaScript counts in units of 16 bits. Most signs fit into one, but emoji and some rare signs need two. `[...thumb]` counts whole code points instead, and gives 1.

**The second reason is how writing works.** `কি` really consists of two code points: the consonant `ক` and the vowel sign `ি`. Many scripts are built like that. Some emoji also consist of several parts, for example a family, or a hand with a skin colour.

So there are three different answers to "how long?":

```mermaid title="One text, three lengths"
flowchart LR
  A["What a reader sees<br/>1 letter"] --> B["Code points<br/>2"]
  B --> C["Bytes in UTF-8<br/>6"]
```

What people call a letter is a **grapheme**. JavaScript has a tool to count these:

```js title="letters.js"
const segmenter = new Intl.Segmenter('bn', { granularity: 'grapheme' })

function letters(text) {
  return Array.from(segmenter.segment(text), part => part.segment)
}

console.log(letters('কি').length)
console.log(letters('\u{1F44D}').length)
console.log(letters('हिन्दी'))
```

```text
1
1
[ 'हि', 'न्दी' ]
```

`Intl.Segmenter` cuts a text where a reader would cut it. (The first value, `'bn'`, is the language.) It also knows words and sentences, if you ask for `granularity: 'word'` or `'sentence'`.

Which length do you need?

| You want to | Count |
|---|---|
| Limit what a person types | Graphemes, and be generous |
| Know whether it fits into a field of the database | What the database counts: look it up |
| Know the size of a file | Bytes |

And do not cut a text with `slice(0, 20)` if it can contain any language. You could cut a letter in the middle, and a strange sign remains. Cut the list of graphemes, or let CSS shorten it on the page.

## Two names that look the same

```js title="same.js"
const typed = 'Jose\u0301'
const saved = 'Jos\u00e9'

console.log(typed, saved)
console.log(typed.length, saved.length)
console.log(typed === saved)
console.log(typed.normalize() === saved.normalize())
```

```text
José José
5 4
false
true
```

You see no difference, but the computer does. There are two ways to write `é`: as **one** code point, or as an `e` followed by an accent that is placed above it. Both are correct. Which one you get depends on the keyboard and the system.

`normalize()` brings both into the same form. So:

- **Normalise text when it comes in**, before you save or compare it.
- Do it **on both sides**: what is stored, and what is searched for.

## Sorting

```js title="sortnames.js"
const names = ['Zoe', 'Élodie', 'Emil', 'anna']

console.log(names.toSorted())
console.log(names.toSorted((a, b) => a.localeCompare(b, 'fr')))
```

```text
[ 'Emil', 'Zoe', 'anna', 'Élodie' ]
[ 'anna', 'Élodie', 'Emil', 'Zoe' ]
```

Without help, JavaScript sorts by the numbers of the signs. All capital letters come before the small ones, and `É` comes after `z`. `localeCompare` sorts as people expect it, and the rules depend on the language. That is why you can say which one, here French.

## Do not make assumptions about names

Many programs reject real people, because somebody had a simple idea of a name:

- "Only the letters a to z." What about José, Zoë, or আমিনা?
- "At least three letters." There are names with one or two.
- "First name and last name." Many people have only one name, or four.
- "Capital letter at the start." Many scripts have no capital letters at all.

For a name, a good check is: it is not empty, and not absurdly long. If you want to allow only letters somewhere, use `\p{L}` in a regular expression, which means "a letter in any script", and `\p{M}` for the signs that are added to letters:

```js
/^[\p{L}\p{M} '-]+$/u.test('আমিনা') // true
/^[a-z ]+$/i.test('José') // false
```

## Common mistakes

- **Using `length` as the number of letters.**
- **Repairing `Ã©` with search and replace**, and not finding the cause.
- **Comparing without normalising.**
- **Turning text around with `split('').reverse()`.** It tears apart letters that belong together.
- **Testing only with English.** Put a few names from other scripts into your test data. It takes a minute.

## Summary

- Unicode gives every sign a number, and UTF-8 turns the numbers into bytes.
- Strange signs appear when bytes are read with the wrong encoding. Use UTF-8 everywhere.
- What a reader sees as one letter can be several code points. `Intl.Segmenter` counts letters.
- Normalise text before you compare it.
- Do not decide what a "real" name looks like.

## Check yourself

> [!QUESTION] On your page, `café` appears as `cafÃ©`. What happened?
>
> - [ ] The font does not have the letter é
> - [x] UTF-8 bytes were read with another encoding
> - [ ] Somebody typed it wrongly
>
> The two bytes of `é` were read as two signs. Find the place that does not say UTF-8. If the font did not have the letter, you would see an empty box.

> [!QUESTION] A user cannot find `José` by searching, but the name is in the list. What do you check first?
>
> - [x] Whether both texts were normalised
> - [ ] Whether the list is too long
> - [ ] Whether the user typed a capital letter
>
> The two can look the same and consist of different code points. If you use `normalize()` on both sides, they become equal.

> [!QUESTION] A comment may have 100 signs. What should you count so that it is fair in all languages?
>
> - [ ] The bytes
> - [ ] `text.length`
> - [x] The graphemes, with `Intl.Segmenter`
>
> Bytes and `length` count a Bangla or Hindi text as longer than an English one with as many letters. Graphemes are close to what people see.

> [!QUESTION] Which check is sensible for a name?
>
> - [ ] Only a to z, with a capital letter at the start
> - [x] Not empty, and not longer than a generous limit
> - [ ] Exactly two words
>
> Each additional rule shuts out real people. Names have very different forms around the world.

**Next:** keep text for longer than your program runs: [Read and Write Files](/en/programming/read-and-write-files/).

**Read more:** [What is Unicode?](https://www.unicode.org/standard/WhatIsUnicode.html) from the organisation that maintains it, and MDN on [`Intl.Segmenter`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter) and [`normalize`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize).
