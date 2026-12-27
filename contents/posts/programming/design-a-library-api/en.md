---
title: "Design a Library API That People Can Use"
description: "Somebody uses your function wrongly. Is it their fault? How to design from the call instead of from the code, what makes misuse impossible, and why every small convenience is a promise for years."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, api-design, libraries, design]
draft: true
---

```ts
resize('photo.jpg', 800, 600, true, false, null, 90);
```

What does `true` mean? What is `null`? Is 800 the width or the height? To understand this line, you have to open the documentation. Whoever wrote it had to as well, and next time, somebody will swap `true` and `false`.

As soon as others use your code, you are designing a user interface. The users are programmers, and the interface is made of names, parameters and error messages. That applies to a public package just as to the common module in your company.

## Write the call first

Before you write a line of the library, write **three programs that use it**: the simplest case, the usual one, and a difficult one. As if it already existed.

```ts
// the simplest
await resize('photo.jpg', { width: 800 });

// the usual one
await resize('photo.jpg', { width: 800, height: 600, fit: 'crop', to: 'small.jpg' });

// the difficult one
const photo = await open(stream);
const small = photo.resize({ width: 800 }).sharpen();
await small.write(response, { format: 'webp', quality: 80 });
```

Read them aloud, and show them to somebody who does not know the project. Can they guess what happens? Only now do you build it.

Almost every awkward interface came into being the other way round: first the inside was finished, and then it was made public as it was.

## Simple things simply, difficult things possible

Most people need the simplest case. It should fit in **one** line, with sensible defaults. But whoever needs more should not have to throw everything away and start again. So build in **layers**: a convenient function on top, and below it the parts of which it consists, also public.

```mermaid title="Each layer uses only the one below, and all of them may be used"
flowchart TB
  A["resize(file, { width })<br/><i>90 % of users</i>"] --> B["open → resize → sharpen → write<br/><i>9 %</i>"] --> C["Access to the single pixels<br/><i>1 %</i>"]
```

## Make misuse difficult

The best interface cannot be used wrongly. The second best says **at once** that something is wrong. The worst carries on and does something else.

- **Names instead of places.** From three parameters on, or with two of the same type: an object with names.
- **No naked `true`.** `{ overwrite: true }` or `'replace' | 'skip' | 'fail'`. With the second, there is room for a fourth.
- **Units in the name or the type:** `timeoutMs`, not `timeout`. Mixing up seconds and milliseconds is a classic.
- **Steps that cannot be forgotten.** If you always have to call `close()`, offer a form that does it itself:

```ts
await withConnection(url, async (db) => { … });   // closes itself, also after an error
```

- **Wrong order impossible:** if `send()` only works after `connect()`, then `connect()` should return the object that has `send()`. Then you cannot have it earlier.
- **Safe defaults.** Checking certificates, limiting the size, setting a timeout. Whoever wants less has to write it down. Nobody reads the note "please switch on in production".

More about this: [Types That Prevent Mistakes](/en/programming/types-that-prevent-mistakes/).

## Errors are part of the interface

Most people get to know your library through an error message. A good one says **what** happened, **with what**, and **what to do**:

```text
Bad:   Error: invalid argument
Good:  ResizeError: width must be between 1 and 16384, got 80000 (file: photo.jpg)
       Did you mean 8000? For larger pictures, use tiles: https://…
```

And:

- Errors need something that a **program** can recognise: a class or a `code: 'TOO_LARGE'`. If it is only in the text, people compare the text, and you can never improve it again.
- Do not swallow the original cause: `new ResizeError('…', { cause: error })`.
- Do not write to the console yourself. A library **reports**, and the program decides whether it is logged.

## Everything public is a promise

There is an observation from Google called *Hyrum's law*. In simple words: if you have enough users, **everything** that can be observed will be relied on by somebody. It does not matter what you promised.

The order of a list that you never guaranteed. The text of an error message. That a function takes 5 ms. If you change it, something breaks somewhere.

So:

- **Make as little public as possible.** You can always add something, and hardly ever take it away. When in doubt, leave it out. In `package.json`, there is `exports` for this, and other languages have `internal` or `pub(crate)`.
- **Do not show foreign types.** If your function returns an object of the HTTP library that you use inside, you can never replace it.
- **Do not let anybody rely on chance.** If the order is not guaranteed, some libraries even mix it on purpose, so that nobody gets used to it. Go does this with the order of a `map`.

And if it has to change after all: [Manage Dependencies and Breaking Changes](/en/programming/breaking-changes/).

## Say no

"Could you add a parameter for …?" Each request is reasonable. After three years, there are 40 parameters, and nobody understands the combinations any more.

Ask with each one:

- Can the person do it **themselves** with the lower layer?
- How many others need it?
- How does it get along with the other options? (Ten switches are 1,024 combinations. You test five of them.)

Often the answer is not a new parameter, but an **opening**: instead of ten formats for dates, a function that the user passes in.

Good libraries can be recognised by what they do **not** do, and by the fact that this is written in the first paragraph of the documentation.

## Behave like the others

People already know a hundred libraries. Everything that is like there, they do not have to learn:

- Names as in the language: in Python `snake_case`, in JavaScript `camelCase`. `get`, `set`, `size` or `length`, as is usual there.
- **Consistent with yourself:** if one function is called `createUser`, then the other one is not called `newOrder`. If the options come last, then everywhere.
- Asynchronous **always or never**. A function that sometimes answers at once and sometimes later causes mistakes that nobody understands.
- Do not change what was passed to you. Give back something new, or put it in the name.

## The documentation

In this order, since people read it like that:

1. **One sentence:** what is it, and for what is it **not**?
2. **An example that runs** when copied. In under a minute.
3. The usual tasks, each with an example.
4. The complete list, created from the comments in the code.
5. What changed with each version.

And run the examples as **tests**. Nothing destroys trust as quickly as a first example that does not work.

## Watch somebody

The most honest test lasts 30 minutes. Give the library to a colleague who does not know it, with a small task. Sit next to them. **Say nothing.** Write down:

- Where do they hesitate?
- What do they type first, although it does not exist? (Often a better name than yours.)
- Where do they look into the source code?

You will want to say, "No, you have to …". Every such sentence is a mistake in the interface, and not in the person.

## Common mistakes

- **Making the inside public** and calling it an interface.
- **`true, false, null`.**
- **Dangerous defaults**, with a warning in the documentation.
- **Error messages without a value and without advice.**
- **Fulfilling every wish.**
- **Too general too early.** Only when the third user is there do you know what is really common.

## Summary

- Begin with the call, and not with the implementation.
- The simplest case in one line, and layers below for the rest.
- Make wrong use impossible, or report it at once. Safe defaults.
- Errors are part of it: what, with what, what to do, and recognisable by a program.
- Everything visible becomes a promise. Show little, and say no more often.

## Check yourself

> [!QUESTION] What do you write first when you design a library?
>
> - [x] Three small programs that use it
> - [ ] The class diagram
> - [ ] The tests for the inner functions
>
> This way, you see it with the eyes of those who will use it. The inside then has to follow, and not the other way round.

> [!QUESTION] What is the problem with `send(message, 30, true)`?
>
> - [ ] It has too few parameters
> - [x] Nobody can see what 30 and `true` mean, and mix-ups are not noticed
> - [ ] Numbers are slow
>
> `send(message, { timeoutSeconds: 30, urgent: true })` explains itself, and the order does not matter.

> [!QUESTION] The order of your list is not guaranteed in the documentation. May you change it?
>
> - [ ] Yes, nobody relies on it
> - [ ] No, that is forbidden
> - [x] Formally yes, but with many users, it will break something somewhere
>
> That is Hyrum's law. What can be observed is used. So change it carefully, or do not let it be observable at all.

> [!QUESTION] A user wants a twelfth option for a rare case. What is often better?
>
> - [ ] Add it, options do no harm
> - [x] Give access to the lower layer, or let them pass in a function
> - [ ] Rewrite the library
>
> Every option multiplies the combinations. An opening solves this wish and a hundred future ones.

**Next:** your library has users. How do you change it without making enemies? [Manage Dependencies and Breaking Changes](/en/programming/breaking-changes/).

**Read more:** [Hyrum's Law](https://www.hyrumslaw.com/), short, and with a cartoon that everybody understands.
