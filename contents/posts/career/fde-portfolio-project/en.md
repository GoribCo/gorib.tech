---
title: "Build an FDE Portfolio Project with a Real User"
description: "The hundredth chat app with your PDFs convinces nobody. A small tool that a bakery uses every morning does. How to find a real user, what to do in six weeks, and how to write about it."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, portfolio, projects]
draft: true
---

In the pile of applications, there are 40 projects: "Chat with your PDF", "AI travel planner", "Task manager with login". All of them work, and none of them has a user. Then comes one with a photo of a pencil list: "A bakery threw away 30 loaves a day. Now it's 12. This is what I did, and this is what went wrong."

Who gets the interview?

For most roles, a portfolio shows that you can build. For this one, it has to show something else: that you can **find, understand and solve somebody's problem, up to daily use**. You do not need a job for that. You need a person.

(If you want a general project, see [Build a Portfolio Project](/en/career/build-a-portfolio-project/).)

## Find your user

Not "small businesses", but **one** person with a name whom you can visit. Look nearby:

- Relatives and acquaintances with a shop, a workshop, a surgery, a farm
- An association, a mosque, a church, a school, a food bank, a sports club
- The small company where a friend works
- Your former job, also if it was in a kitchen

Good signs: something happens **every week**. There is a list, a notebook, a spreadsheet. The person sighs when they talk about it. You may come by.

Bad signs: "Could you make me a website?" "I've got an idea for an app!" It is about health or large sums of money. The person has no time for you.

What you say:

> "I'm learning to build software that people really use. May I watch you at work for an hour, and see whether I can make something easier for you? It costs nothing. In six weeks, you'll have something that helps, or you'll know that it doesn't work. I'd write about it afterwards, without names if you like."

Ask five. One or two will say yes.

## Six weeks

```mermaid title="Two weeks before you write any code"
flowchart LR
  A["<b>Week 1</b><br/>Watch, ask,<br/>measure"] --> B["<b>Week 2</b><br/>One problem,<br/>half a page"] --> C["<b>Week 3</b><br/>First version,<br/>used on day 4"] --> D["<b>Week 4–5</b><br/>Every few days:<br/>watch, improve"] --> E["<b>Week 6</b><br/>Measure, hand<br/>over, write"]
```

**Week 1: watch.** At least twice, at the time when it happens, even if this is at 4 a.m. Take photos (with permission). Count: how often, how long, how much is wrong? This is your "before". Do not skip it, you cannot get it back later. ([Map How People Work Today](/en/career/map-how-people-work/))

**Week 2: decide.** One problem, half a page: goal, what it will be, what not, how you recognise success. Read it aloud to the person. ([Scope of Work](/en/career/scope-of-work/))

**Week 3: something usable.** On the fourth day, the person uses it, for real. It may be a spreadsheet with one clever formula. Really.

**Weeks 4 and 5: the real work.** Come by every few days. They will not use it, or will use it differently. This is where the stories come from that you tell later. If they stop using it, find out why.

**Week 6: finish.** Measure again. Write a page of instructions. Hand it over so that it runs without you. Write the report.

## The example: bakery

(Invented, but built like real projects of this kind.)

**Seen:** at 4:30, the baker decides by feeling how much he bakes. He notes in the evening what is left, in a notebook. For three years. Nobody has ever evaluated the notebook.

**Not built:** an app with AI prediction.

**Built, first version:** typed in the last eight weeks from the notebook. A table: per weekday, the average sold, plus 10 %. Printed, on the wall. One evening of work.

**What happened:** waste fell at once. On the first Friday, bread was sold out at 11, because it was a public holiday on the Thursday. So: a second column, "before and after public holidays".

**Second version:** a page on the phone, two large fields: what was left over, what ran out? In the morning, a message with the suggestion.

**What went wrong:** he did not type it in, in the evening he has dough on his hands. Now his daughter sends a **photo of the notebook**, and a language model reads the numbers. She confirms with a click. Of 40 pages, the numbers were read correctly in 37.

**Result after five weeks:** from about 30 to 12 loaves thrown away a day. Still used.

Look at what is in it: a decision **against** AI, then one **for** it, where it solved a real problem. Technically small. As a story, unbeatable.

## What you should show technically

The project may be small, but the following should be in it, since you will be asked about it:

- **A connection to something that you did not design**: a file, a photo, an old program, an API
- **Data** that are not clean, and what you did about it
- **It runs somewhere**, and not only on your laptop
- **Somebody notices when it breaks**
- If AI is in it: **a set of test cases with a number**, and what happens with mistakes
- **Access protection**, and as little personal data as possible

And the code: readable, with a README. Nobody will read 5,000 lines. But somebody will open **one** file.

## Write about it

This is the part that others see. One page, in this order:

```markdown title="README or a page on your website"
# 30 loaves a day fewer in the bin

**Problem.** A bakery with 2 employees threw away about 30 loaves a day.
[Photo of the notebook]
**What I saw.** Three mornings at 4:30. The quantities were decided by feeling, although …
**What I tried first.** A printed table. One evening. Why this and not an app: …
**What went wrong.** (1) public holidays (2) nobody types in the evening
**How it works today.** [picture with 4 boxes]
**Result.** 30 → 12 per day, measured over 4 weeks. What else could have influenced it: warmer weather
**What it costs.** about 1 a month, 10 minutes a day
**What I would do differently.** Ask on the first day who will type it in
**Voice.** "I sleep half an hour longer." (H., baker)
```

"What went wrong" and "What I would do differently" are the paragraphs that experienced people read first. A project without them seems invented.

A video of two minutes, in which the **user** operates it and not you, is better than any screenshot.

And honest numbers. "About 30, counted on 9 days" is stronger than "60 % savings through AI!"

## Take responsibility

It is a small project, but for real people:

- **Permission** for photos, name, quotes, numbers. In writing, a message is enough. Without it: anonymous.
- **No data of their customers** in your repository, not even in old versions.
- **Who pays** the few cents for the server when you are gone? Transfer it, or build it without a server.
- **An end:** say how long you will look after it. "Until December, I'll repair things. After that, you still have the printed table."
- Never touch the cash register, taxes or anything medical. A mistake there can cost real harm.

If it did not work: write about that. "Why the restaurant stopped using my tool after three weeks" is an excellent portfolio piece, if you understand why.

## And then?

One such project is enough for the application. If you want a second, take one with a **different** kind of difficulty: an old system to be connected, more than one user, or a team in which people disagree.

And keep it alive. "Used every day for seven months" is a line in your [CV](/en/career/cv-and-github-profile/) that hardly anyone else has.

## Common mistakes

- **First the technology, then the user.**
- **Inventing a user.** It comes out at the second question.
- **No "before".**
- **Too large:** "a management system for restaurants".
- **Ending after the first version.** The interesting part begins there.
- **Only writing about success.**

## Summary

- One real user with a name is worth more than ten impressive demos.
- Two weeks of watching and deciding, then something usable on day 4, then improve by watching.
- Take the simplest solution, and AI only where it solves a real problem.
- Measure before and after, and write about what went wrong.
- Handle people's data, costs and expectations responsibly, and hand it over cleanly.

## Check yourself

> [!QUESTION] What convinces most in a portfolio for this role?
>
> - [ ] A technically demanding app with many functions
> - [x] A small tool that a real person has been using for months, with numbers and mistakes
> - [ ] Certificates from five courses
>
> The job is about finding problems and accompanying solutions into daily life. That is what this proves, and it can hardly be faked.

> [!QUESTION] The baker does not type in the numbers in the evening. What was the best reaction?
>
> - [ ] A reminder every ten minutes
> - [ ] Explain to him why it is important
> - [x] Find a way that fits his evening, a photo of the notebook
>
> He had dough on his hands. The tool has to fit into the life of the person, and not the other way round.

> [!QUESTION] Why do you measure in the first week, before you have built anything?
>
> - [x] Without a "before", you can prove no improvement later
> - [ ] To select the right database
> - [ ] Because the user asks for it
>
> After the change, nobody can say any more exactly how it was. Nine days of counting are enough for an honest statement.

> [!QUESTION] After three weeks, the user no longer wants the tool. What do you do with the project?
>
> - [ ] Delete it, and look for a new one
> - [ ] Write that it was a success
> - [x] Find out why, and write honestly about it
>
> Understanding why something is not used is exactly the ability that is wanted. Many successful applications contain a failure that was well understood.

**Next:** the project belongs in your documents. [Your CV and GitHub Profile](/en/career/cv-and-github-profile/). And then to the round that everybody fears: [The Decomposition Interview](/en/career/decomposition-interview/).

**Read more:** [Customer Discovery](/en/career/customer-discovery/), so that you ask the right questions in week 1.
