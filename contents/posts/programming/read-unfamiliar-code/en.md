---
title: "Read Code You Did Not Write"
description: "Two hundred thousand lines and a bug on your desk. How to find the right twenty, let the program explain itself, and ask questions that people like to answer."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [programming, codebase, debugging, career]
draft: true
---

First week in a new job. The project has 200,000 lines, and your task says: "The discount is wrong for business customers." You open the main folder. 47 subfolders. Where do you begin to read?

Not at the beginning. A codebase is a **city**, and not a novel. Nobody gets to know a city by walking down every street in alphabetical order. You have a destination, look for the way there, and with every trip you know more of it.

As a developer, you read far more code than you write. Even so, hardly anybody practises it. Here is a way to do it.

You need [Errors and Debugging](/en/programming/errors-and-debugging/) and [Git and GitHub](/en/cloud-devops/git-and-github/).

## First the map: 30 minutes

1. **README**, and folders such as `docs`. Does it start? What is the project for?
2. **Get it running.** That is the most important thing on the first day. Write down each step that was missing in the README. Your first contribution is improving it.
3. **The list of dependencies** (`package.json`, `pyproject.toml`). It tells you what it is built from.
4. **The names of the uppermost folders.** By technology (`controllers`, `models`) or by subject (`orders`, `customers`)?
5. **The entrance.** Where does the program begin? `main`, `server`, `index`.
6. **The database schema.** Often the best description of what the system is really about.

What is changed most often is usually the heart, and where the bugs live:

```bash
git log --since=1.year --format= --name-only | sort | uniq -c | sort -rn | head -20
```

## Then with one question

Never read "in general". Take one concrete question: **"Where does the discount for business customers come from?"** Then there are two directions.

```mermaid title="From both sides towards the place"
flowchart LR
  A["What one sees:<br/>'Your discount: 5 %'"] --> B["Search for<br/>the text"]
  B --> C["The place"]
  D["What is stored:<br/>column 'discount'"] --> E["Who writes it?"]
  E --> C
```

**From the outside:** search for a text that is on the screen, in the error message or in the address. `Your discount` leads to the template, that to the variable, and that to the function.

```bash
git grep -n "Your discount"
```

**From the data:** what is the column called? Who writes to it? There are usually only two or three places.

From there, jump with your editor: "Go to definition" and "Find all references". These two keys are the most important tools for reading. Learn their shortcuts today.

## Let the program tell you

Reading is guessing. Running is knowing. Ways to find out what **really** happens:

- **Set a breakpoint** in the place you suspect, and click. In the debugger, you see the values and, above all, the **call stack**: who called whom. That is the map which you would have needed an hour to draw.
- **Break it on purpose.** `throw new Error('Do I get here?')`. If nothing happens, you are in the wrong file. This saves more time than any theory.
- **Read the tests.** They show how something is meant to be used, with examples. And run a single one with the debugger.
- **Change something small** and look at what turns red.

## Why is it like this?

You find a strange line:

```js
if (country === 'BR' && total > 0) total += 1
```

Nonsense? Perhaps. But somebody wrote it, and probably for a reason. Ask the history:

```bash
git blame -L 40,45 src/price.js                 # who changed these lines last, and in which commit?
git log -L 40,45:src/price.js                   # the whole history of these lines
git log -S "country === 'BR'" -- src            # when did this text appear or disappear?
```

The commit leads to the pull request, and there you will often find the whole discussion. If the last change is only "formatted", go one further back.

> [!IMPORTANT]
> Do not remove what you do not understand. This idea is known as **Chesterton's fence**: whoever finds a fence across a road and sees no use in it should first find out why it was put there. Then you may take it down.

## Draw

Your head can hold about four to seven things at once. A call through nine files does not fit in. So write along:

```text
POST /orders
 → orders/route.js: createOrder()
   → customers/load.js: loads customer, type = "business"
   → price/total.js: total()        ← the discount is here
       → price/rules.js: 5 % if type === "company"   ← !!!
```

There it is: in one place it is called `business`, and in another `company`. You found the mistake while writing. Keep such notes. After three months, you will have a map, and the next new person will be grateful for it.

A small dictionary is worth it too: what does "settlement" mean here? What is the difference between "client" and "customer"? In many projects, the words are harder than the code.

## Do not read everything

- **Trust names at first.** If it says `formatDate`, believe it, and go on. Only look inside if the result is wrong.
- **From above:** first the names of the functions in a file, then the one that matters.
- **Skip** what is generated, checks and logging, at the first reading.
- **Set yourself a limit.** After 30 to 45 minutes without progress, ask.

## Ask well

Good questions show what you have already done:

> I am looking for where the discount for business customers is calculated. I have found `price/rules.js`, line 40, but there it says `company`, while the customer has the type `business`. Are these two different things, or is that the bug?

Such a question gets an answer in two minutes. "How does the discount work?" gets a sigh. And write down what you learn where others can find it.

As a newcomer, you have a superpower: you still see what the others no longer notice. If something is confusing, it probably **is** confusing. Write it down in the first weeks.

## And an AI assistant?

It is very useful here, because it can read a lot quickly: "Where in this project is the discount calculated? Name files and lines." or "Explain what this function does, and which cases it does not deal with."

But treat the answer as a **hint**, and not as knowledge. It sounds just as certain when it is wrong. Ask for places in the code, open them, and check with the debugger. And do draw the map yourself: understanding cannot be delegated. (Also ask whether your company allows sending code to such a service.)

## If the code is terrible

You will think: "Who wrote this?" Often there was a deadline, a rule by law, or knowledge that did not exist at that time. Sometimes it was you, two years ago.

Do not rewrite it in the first week. Understand it, put a [test](/en/programming/refactoring/) around the place, make your change small, and leave the place a little clearer than you found it.

## Common mistakes

- **Beginning at line 1.**
- **Only reading, never running.**
- **Correcting everything along the way.** Your pull request with the discount should contain the discount.
- **Asking after five minutes, or only after two days.**
- **Trusting comments blindly.** They get old. The code is what counts.

## Summary

- Get it running, get an overview, and then follow **one** question.
- Search from the text on the screen or from the data.
- Breakpoints, broken lines and tests show what really happens.
- Ask the history before you remove something strange.
- Write along, and ask questions with what you already know.

## Check yourself

> [!QUESTION] You should repair a wrong text on a page. What is the first step?
>
> - [ ] Read the main file from the top
> - [x] Search the project for the text
> - [ ] Ask who wrote the page
>
> The text leads directly to the template or the translation file. From there, you follow the way to the logic.

> [!QUESTION] A line looks senseless. What do you do before deleting it?
>
> - [x] Look with `git blame` and `git log` at why it was added
> - [ ] Delete it and see whether somebody complains
> - [ ] Write a comment "senseless?"
>
> The commit or the pull request often names the reason, for example a rule in one country. Only then can you judge whether it still applies.

> [!QUESTION] You are not sure whether a function is called at all when you click. What is quickest?
>
> - [ ] Read all the places that could call it
> - [ ] Draw a diagram
> - [x] Put a breakpoint or an error in it, and click
>
> One attempt answers the question for certain. Reading only shows what could happen.

> [!QUESTION] Which question will your colleagues like to answer?
>
> - [ ] "How does the billing work?"
> - [x] "I expected X in `invoice.js`, but found Y. Is that intended?"
> - [ ] "It doesn't work, can you have a look?"
>
> It shows what you have found out and where exactly you are stuck. So the answer can be short and useful.

**Next:** before you change something: which test belongs where? [Unit, Integration and End-to-End Tests](/en/programming/unit-integration-e2e-tests/).

**Read more:** the options of [git log](https://git-scm.com/docs/git-log), above all `-S`, `-G` and `-L`.
