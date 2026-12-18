---
title: "Build a Portfolio Project That You Can Talk About"
description: "Choose a project that is small enough to finish, plan it, build it in slices, and present it so that somebody who hires understands in two minutes what you can do."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [career, portfolio, projects, beginners]
draft: true
---

You have followed lessons, and everything worked. Then you open an empty folder to build something of your own, and you do not know where to begin. Or you begin with something huge, and after three weeks it is half done and no fun any more.

Both are normal. Following a lesson and deciding things yourself are two different skills. A project teaches you the second one. It also gives you something to show when you have no work experience yet, and something real to talk about in an interview.

This post helps you to choose, plan, finish and present one project. One good, **finished** project says more than ten that were started.

## Choose something small and real

The best idea solves a small problem of somebody you know. You, your mother, a shop on your street, a sports club. Then you know what is needed, and somebody will really use it.

Ask these questions about an idea:

1. **Who is it for?** You should be able to name a person.
2. **Can I describe it in one sentence?** "It shows which of my plants need water today."
3. **Could a first version be ready in one or two weeks** with the time that I have?
4. **Does it contain something that I want to show?** A form, data from an API, a list that can be filtered.
5. **Can it live without a server?** Then you can publish it for free, and it will still work next year.

Some ideas of a good size:

- A list of things lent to friends, with a reminder of what is still missing.
- A page with the opening hours of places near you, which says what is open **now**.
- A calculator for recipes: the same dish for two people or for twenty.
- A vocabulary trainer for the language that you are learning.
- A simple site for a real small shop or club. Ask them first.

What about the to-do list, the weather page or a copy of a famous site? They are good **exercises**. But the people who read applications have seen them many times, and it is hard to tell what was your own idea. If you build one, give it a purpose of its own.

## Plan on one page

Say you choose the recipe calculator. Write down three things before you write code.

**The sentence:** "My aunt cooks for a different number of people each week. She picks a recipe, types how many will come, and sees the amounts."

**What version 1 can do:**

- Show a list of three recipes.
- Choose one, and type the number of people.
- See all amounts worked out, rounded so that they make sense in a kitchen.

**What version 1 can not do:** add your own recipes, accounts, photos, a shopping list, dark mode.

The last list is the most important one. Good ideas will come while you work. Put them on that list, and go on. They are for version 2.

Then draw the page on paper, for the phone first. Five minutes are enough. You will find half of the open questions with a pencil.

## Build in thin slices

Do not build all the HTML, then all the CSS, then all the JavaScript. Then nothing works until the end. Build one thin slice that works from top to bottom, then the next:

1. One recipe, fixed in the code, shown as a list.
2. A field for the number of people, and the amounts change.
3. Sensible rounding. (This is a function with decisions, so write [tests](/en/programming/testing-your-code/) for it.)
4. Three recipes, and a way to choose.
5. The look, on a phone and on a wide screen.
6. The edges: 0 people, half a person, an empty field, 500 people.

After each slice you have something that works. Make a Git commit. [Publish it](/en/cloud-devops/publish-your-site-github-pages/) after the first slice and not at the end: then going online is no big event, and you can show it to somebody early.

**Let a real person use it** while you watch. Do not explain anything and do not help. It hurts a little, and you learn more in five minutes than in a week alone.

## When you are stuck

Being stuck is most of the job, also after twenty years.

- Say exactly what you expect and what happens instead. Often you see the answer while you write it down.
- Make the problem smaller. Remove code until the error is gone. The last thing that you removed is involved.
- Read the error message, and search for it.
- After an hour without progress, ask somebody, or take a walk. Both work.

**And AI assistants?** They can explain an error, suggest a name, or check your code. Use them like a patient colleague. But do not put anything into your project that you cannot explain. In an interview, somebody will point at a line and ask "why did you do it this way?". If you do not know, the project works against you. A good habit: try it yourself first, then ask, then write the solution in your own way.

## Finish it properly

A small project that is complete makes a stronger impression than a large one with rough edges. Before you show it to anyone:

- [ ] It works on a real phone.
- [ ] You can use everything [with the keyboard](/en/frontend/accessibility-basics/).
- [ ] There are no errors in the Console.
- [ ] Empty fields and strange values give a helpful message.
- [ ] It has a real title, and no text or pictures left over from a template.
- [ ] The pictures are yours, or you are allowed to use them, and you say where they come from.
- [ ] There are no passwords or keys in the code, also not in the [Git history](/en/cloud-devops/git-and-github/).

## Write a README that sells it

`README.md` is the first thing that people see in your repository. Many look only at it and at the live page. Answer their questions in the order in which they have them:

```md title="README.md"
# Cook for More

Pick a recipe, type how many people are coming, and get the right amounts.
I made it for my aunt, who cooks for a different number of people every week.

**Try it:** https://your-name.github.io/cook-for-more/

![The app on a phone, with lentil soup for 14 people](screenshot.png)

## What I learned

- Rounding is harder than it looks. "0.33 eggs" helps nobody, so eggs are
  rounded up and flour to 10 grams. The rules are in `src/round.js`, with tests.
- My aunt did not see the field for the number of people. I moved it to the top.

## Run it

    npm install
    npm run dev

## Next

- Her own recipes
- A shopping list
```

The part "What I learned" is worth the most. It shows how you think, and it hands the interviewer a good question. Write about real problems that you had, and about a decision that you would make differently today.

In your GitHub repository, also fill in the short description and the link to the live page, on the right side.

## Talk about it

Practise this until it takes two minutes, aloud:

1. **What** it is and for whom.
2. **One problem** that was difficult, and how you solved it.
3. **One decision**: what else was possible, and why you chose this.
4. **What you would do next**, or differently.

Be honest about what is missing. "I know that it does not work offline yet, and I would do it like this" is a strong answer.

## Common mistakes

- **Too big.** If you are not sure, halve it. Then halve it again.
- **New tools everywhere.** One new thing per project is enough. Build the rest with what you know.
- **Perfect before public.** Publish early, and improve it.
- **Many unfinished projects** on your profile. Finish one, and hide the others.
- **Copied code without a source.** Say what you took and from where. Nobody minds. Finding out later is bad.

## Summary

- Choose a small, real problem of a person whom you know.
- Write one sentence, a list for version 1, and a longer list of what it can not do.
- Build in thin slices that work, and publish after the first one.
- Finish it: phone, keyboard, errors, README.
- Be able to explain every line and one interesting decision.

## Check yourself

> [!QUESTION] You have two weeks. Which plan is best?
>
> - [ ] A social network with profiles, messages and photos
> - [x] A recipe calculator with three recipes, finished and published
> - [ ] Five apps, each about half done
>
> A finished small project shows that you can decide, build and complete something. Something unfinished leaves the question open whether you can.

> [!QUESTION] In the middle of version 1 you have a great idea for a new feature. What do you do?
>
> - [x] Write it on the list for version 2 and go on
> - [ ] Build it now, while you are excited
> - [ ] Start again with a better plan
>
> Every good idea that you build at once moves the end further away. On the list it is not lost, and later you can judge better whether it is needed.

> [!QUESTION] An AI assistant wrote a function that works, but you do not understand it. What now?
>
> - [ ] Keep it, because it works
> - [ ] Delete the whole project
> - [x] Work through it until you can explain it, or write it in your own way
>
> You will have to change it one day, and in an interview you will have to explain it. Code that you do not understand is not yet yours.

> [!QUESTION] What helps a reader of your README most?
>
> - [ ] A list of all the packages that you used
> - [x] What it does, for whom, and a link to try it
> - [ ] The full history of the project
>
> People want to know quickly what they are looking at, and to see it working. Details can come below, for those who want to know more.

**Next:** put it online, where everybody can try it: [Publish Your Site for Free](/en/cloud-devops/publish-your-site-github-pages/).

**Read more:** GitHub on [READMEs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes), and MDN's overview of [planning a website](https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website/What_will_your_website_look_like).
