---
title: "Your First Weeks at Work as a Developer"
description: "What happens in the first weeks of a developer job: reading a large code base, your first change, asking good questions, code review, and what to do when you break something."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [career, teamwork, code-review, beginners]
draft: true
---

On the first day you open the project of your new team. There are thousands of files, words that you have never heard, and colleagues who change something somewhere in five minutes. You wonder when they will notice that you know nothing.

They know that you are new. Nobody expects a new colleague to be quick in the first weeks, whether junior or with twenty years of experience. What is expected is that you **learn, ask and tell others where you are**. This post shows what that looks like.

## The first days: get it running

Your first task is usually to start the project on your computer. It often does not work at once, because a step is missing in the description that everybody else knows by heart.

That is your chance for a useful first contribution. **Write down every step that was missing,** and add it to the README. You are the only person who can still see this gap. In two weeks, you will not see it either.

Keep a file with notes from the first hour: commands, names, who is responsible for what, words that you do not know. Ask about the words. Every company has its own.

## Finding your way in a large code base

Do not try to read everything. Nobody has read everything. Follow **one** path through the code instead:

1. Open the app and choose something small, such as a button.
2. Inspect it in [DevTools](/en/frontend/browser-devtools/), and take a text or a class from it.
3. Search for this text in the whole project.
4. Go from there to the function that is called, and on to the request to the server.
5. Write down the path in five lines.

After three or four such paths, you know where things live.

The history helps too. `git log` followed by a file name shows who changed it and why, and the pull request often has the whole discussion. Before you call something strange, find out why it is like that. Often there was a reason.

```text
$ git log --oneline -3 -- soup.txt
6796dd5 Merge spicy soup, keep the lemon
9c6d73d Add lemon to the soup
6462795 Make the soup spicy
```

## Your first change

It will be small: a text, a colour, a little bug. That is good. It is not about the change, but about walking the whole way once:

```mermaid title="The way of a change"
flowchart LR
  A[Understand the task] --> B[Branch]
  B --> C[Change and test]
  C --> D[Pull request]
  D --> E[Review]
  E --> F[Merge and release]
```

Before you begin, say the task **in your own words**: "So the date should look like this everywhere, also in the emails?" Half of all misunderstandings end there.

Before you ask for a review:

- Read your own change once from top to bottom, as if it came from somebody else. You will nearly always find something.
- Keep it small. If you also want to tidy up, make a second pull request.
- Write what you changed and **why**, and how somebody can test it. A picture helps for everything that can be seen.

## Asking questions

Juniors are often afraid to ask too much. Most problems come from the opposite: somebody sits on a problem for two days, and a colleague would have known the answer in two minutes.

A rule that many teams use: **try it yourself for a limited time,** say half an hour. Then ask. And ask so that it is easy to help you:

> "I want to show the list of orders. I expect five, and I get an empty list. The request in the Network panel has five, so I think it gets lost in the filter. I have already checked the date format. Can you give me a hint where to look?"

What you want, what happens, what you have tried, and what you think. Quite often you find the answer while you write it.

Ask in the channel of the team if you can, and not only in private. Others can answer too, and the next person finds it. Write the answer into your notes, so that you do not need the same question twice.

## Code review: it is about the code

Somebody will write comments on your work. The first time, ten comments can feel like ten slaps. They are normal. Experienced people get them too, and it is one of the best ways to learn.

- **Read everything before you answer.** Not while you are angry.
- **Ask if you do not understand something:** "Can you explain why this is better? I want to understand it for next time."
- **You may disagree,** with a reason: "I did it this way because … Do you see a problem with it?"
- **Say what you did** with each comment, so that nobody has to search.

Review the work of others as well, also as a junior. You do not have to find mistakes. "I do not understand this part" is a valuable comment: if you do not understand it, the next person will not either. Write about the code and not about the person, and say when something is good.

## When you break something

It will happen. It has happened to everybody who works there. What counts is what you do in the next five minutes:

1. **Say it at once.** "I think that my change broke the login. I am looking at it now." Waiting makes it worse.
2. **Make it work again first.** Usually that means [taking the change back](/en/cloud-devops/git-and-github/), and not repairing it in a hurry.
3. **Find the reason afterwards,** calmly.
4. **Ask what would have stopped it:** a test, a check, a warning. If one change by a new colleague can break everything, the protection is missing, and that is not your fault alone.

Some things need special care from the first day. Never put passwords into the code or into a chat. Do not copy data of real customers to your computer without permission. Do not put company code into AI tools before you know what is allowed. And before every command, look twice at whether you are working on the test system or the real one.

## Say where you are

Your lead cannot see whether you are making progress or are stuck. A short sentence a day is enough: "The list works. Today I do the empty state. I am not sure about the sorting and will ask Sam."

If something takes longer than you said, say so **as soon as you know it**, and not on the last day. Almost every estimate is wrong, and everybody knows that. Surprises at the end are the problem.

After a few weeks, ask for a talk: "What is going well? What should I do differently?" Do not wait for somebody to think of it.

## Take care of yourself

Many people feel in the first months that they do not really belong there, and that all others know more. This feeling is so common that it has a name: **impostor syndrome**. It says nothing about what you can do.

- Write down on Friday what you learned this week. After two months, read the first page.
- You compare your inside with the outside of others. They search on the web too.
- Learning is part of the work. You do not have to do it all at night.
- End your day. Tired people write bugs.

If you get no help after asking several times, if you are shouted at, or if you are expected to work for free in the evenings, that is not a lesson that you must go through. Talk to somebody whom you trust.

## Common mistakes

- **Staying silent when stuck.** Set yourself a limit, then ask.
- **Saying "yes, understood"** when you have not. Say it back in your own words.
- **Wanting to rebuild everything in the first month.** First understand why it is like this. Then suggest something small.
- **Giant pull requests.** Nobody can review 2,000 lines well.
- **Hiding a mistake.** People forgive mistakes. Being misled, less so.

## Summary

- Nobody expects speed at the beginning. Learn, ask, and say where you are.
- Follow one path through the code instead of reading everything.
- Keep changes small, and explain the why.
- Good questions say what you want, what happens, what you have tried, and what you think.
- If something breaks, say it at once, take it back, and look for the reason afterwards.

## Check yourself

> [!QUESTION] You have been stuck for an hour. What now?
>
> - [x] Ask, and say what you expected, what happens, and what you have tried
> - [ ] Go on until you find it, even if it takes two days
> - [ ] Quietly take another task
>
> A clear question costs a colleague a few minutes and saves you days. And what you tried shows that you have thought about it.

> [!QUESTION] Shortly after your change, customers cannot sign in any more. What is the first step?
>
> - [ ] Find out exactly why, then tell somebody
> - [x] Tell the team, and take the change back
> - [ ] Wait to see whether somebody else notices
>
> First it must work again for the customers. The search for the reason can follow in peace, and the others can help if they know about it.

> [!QUESTION] Your pull request gets twelve comments. What does that mean?
>
> - [ ] You are not good enough for the job
> - [ ] The colleague does not like you
> - [x] Somebody has read your code carefully
>
> Comments are the normal result of a good review, also for experienced people. Go through them one by one, and ask when something is unclear.

> [!QUESTION] You find a piece of code that looks needlessly complicated. What is wise?
>
> - [ ] Rewrite it at once
> - [x] Look at the history and ask why it is like that
> - [ ] Ignore it and tell nobody
>
> Strange code often protects against a case that you do not see yet. If there really is no reason, a small suggestion is welcome.

**That was the last part of the roadmap.** You began with the question of how the web works, and now you know how to build something for it and how to work on it with others. From here on, your own projects and your colleagues are the best teachers. And if you explain something to the next beginner one day, you will notice how far you have come.

**Read more:** Google's public guides on [getting your change reviewed](https://google.github.io/eng-practices/review/developer/) and on [reviewing](https://google.github.io/eng-practices/review/reviewer/).
