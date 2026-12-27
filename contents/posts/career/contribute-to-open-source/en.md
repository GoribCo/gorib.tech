---
title: "Contribute to Open Source"
description: "Your first pull request to a project that strangers use: how to find one that suits you, what maintainers wish for, and why the first contribution is rarely code."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, open-source, git, community]
draft: true
---

You use it every day: Linux, Git, React, PostgreSQL. All of it was written by people who show their code to everybody. You would like to take part, too. But the projects look huge, everybody there seems to be a genius, and what if your pull request is stupid?

Most contributions are small. A corrected sentence, a missing example, a bug with an odd time zone. And most projects do not lack geniuses, but **help**.

You need [Git and GitHub](/en/cloud-devops/git-and-github/) and it helps to be able to [read foreign code](/en/programming/read-unfamiliar-code/).

## What do you get out of it?

- You read good code, and get reviews from people whom you would otherwise never meet.
- You learn how to work on a large project before anybody hires you for one.
- It is visible to everybody. In an application, "here is my merged change in …" is stronger than any certificate.
- And something that you use yourself becomes better.

What you should not expect: money, quick answers, or a job after three pull requests.

## Find a project

The best is one that **you use yourself**. You know it, and you know what annoys you. Look at your `package.json` or `requirements.txt`. **Small** libraries are often better for the beginning than React.

Check in five minutes:

| Question | Where |
|---|---|
| Is it alive? | Last commits, last merged pull requests by **strangers** |
| Is it allowed? | A `LICENSE` file |
| Do they want help? | `CONTRIBUTING.md`, labels such as `good first issue` or `help wanted` |
| Are they friendly? | Read three discussions |
| Can I start it? | Try it, **before** you promise anything |

There are collections such as [Good First Issue](https://goodfirstissue.dev/). But there, hundreds of people are looking at the same tasks. In a project that you use, you will find your own.

## What can one contribute?

Not only code. This is a good order:

1. **Report a bug properly.** With version, the smallest example that shows it, expected and actual result. A good report is half of the repair.
2. **Improve the documentation.** Where did you get stuck? The next person will, too. As a beginner, you see that better than those who built it.
3. **Reproduce.** Take an old bug report, and write: "Still happens in version 4.2, here is a minimal example." or "No longer happens." Maintainers love that.
4. **Translate.** Many projects are looking for languages, and yours may be missing.
5. **Write a test** that shows a known bug.
6. **Repair a small bug.**
7. **A new function**, only after asking.

## The way of the first pull request

```mermaid title="Your copy in between"
flowchart LR
  O["The project"] -->|fork| F["Your copy<br/>on GitHub"]
  F -->|clone| L["Your computer:<br/>branch, change, tests"]
  L -->|push| F
  F -->|pull request| O
  O -->|review| L
```

```bash
git clone https://github.com/YOUR-NAME/project
cd project
git remote add upstream https://github.com/ORIGINAL/project
git switch -c fix-empty-list          # one branch per change

# read CONTRIBUTING, install, let the tests run BEFORE you change anything
# change, add a test

git commit -am "Fix crash when the list is empty"
git push -u origin fix-empty-list
```

GitHub then offers to open a pull request. Before that:

- **Say that you are doing it.** "I would like to take care of this. My plan: … Does that suit you?" With larger things, wait for the answer. Many hours of work have ended in "We don't want that".
- **Read `CONTRIBUTING.md`** in full. Some require a certain form of the commit message, a signature or the consent to an agreement.
- **Only one thing.** Do not format the file along the way.
- **In their style**, even if you prefer another.

A description that is quickly read:

```markdown
Fixes #482.

`parse([])` threw "Cannot read properties of undefined", because the
first entry was read without checking. Now it returns an empty result.

I added a test that failed before. All tests pass (Node 26, macOS).
```

## Think of the other side

Behind many projects that half of the internet uses, there are one or two people, in the evenings, unpaid. From this follows nearly everything about good behaviour:

- **Be patient.** A week is short. After two, you may ask once, politely.
- **A no is not about you.** Each function that is accepted has to be maintained for years by **them**. You can keep it in your own copy.
- **Do not demand.** "When will this finally be fixed?" is the quickest way to be ignored.
- **Take reviews as a present.** Somebody is giving you their time.
- **Report security holes in private**, and not as a public issue. Look for `SECURITY.md`.

> [!WARNING]
> Do not send anything that an AI has written and that you have not understood and tested. Many projects are flooded with bug reports and pull requests that sound good and are wrong. Some forbid them completely, others require you to say so. Read the rules. Help with writing is one thing, and unchecked mass is another.

## Licences in one minute

Public does not mean free. **Without** a licence, you may look at it, but not simply use it.

| Kind | Examples | Roughly |
|---|---|---|
| Permissive | MIT, Apache 2.0, BSD | Do what you like, but keep the notice |
| Copyleft | GPL, AGPL | If you pass on a changed version, it must be open under the same licence. With the AGPL, offering it over the network counts too |

Your contribution is normally under the licence of the project. And ask your employer whether you may contribute: in many contracts, what you write in working hours belongs to them, and sometimes more than that. [Choose a License](https://choosealicense.com/) explains the differences. (This is no legal advice.)

## Your own project

If you publish something yourself: a README that says in two sentences **what it is for**, how to start it, and an example. A licence. Then, honestly, what state it is in: "I am learning with this" is a perfectly good sentence. And you may set limits: "I look at it once a month."

## If nobody answers

That happens, often. The project has fallen asleep, or somebody has no strength left. It says nothing about your work. Your branch still shows what you can do, and the next project will answer.

## Common mistakes

- **Beginning with the largest project** and the largest function.
- **Sending 2,000 lines without asking.**
- **Collecting trivial pull requests**, such as an added comma in 30 projects. Everybody sees that.
- **Disappearing after the review.** If you no longer have time, say so. Somebody else will take over.
- **Not running the tests.**

## Summary

- Begin with something that you use, and with something small.
- Reports, documentation and reproducing are real contributions.
- Ask before larger changes, and read the rules of the project.
- One thing per pull request, with a test and a short explanation.
- On the other side sits a person with little time. Behave accordingly.

## Check yourself

> [!QUESTION] You have an idea for a large new function in a project. What is the first step?
>
> - [ ] Build it completely and surprise them
> - [x] Open an issue, describe the idea, and ask whether it is wanted
> - [ ] Write to a maintainer privately
>
> Perhaps it does not fit, or somebody is already working on it. One question can save weeks. In public, everybody can take part.

> [!QUESTION] What is a really useful contribution on the first day?
>
> - [x] Improving the instructions at the place where you got stuck
> - [ ] Rewriting the code in your style
> - [ ] Asking when the next version is coming
>
> You have just experienced what was missing. Those who have known the project for years no longer see that.

> [!QUESTION] You find a security hole. Where do you report it?
>
> - [ ] In a public issue, so that it is repaired quickly
> - [ ] On social media
> - [x] In private, in the way that `SECURITY.md` describes
>
> In public, attackers would read it before there is a repair. If there is no file, look for a private contact.

> [!QUESTION] On GitHub, there is code without a licence. May you use it in your product?
>
> - [ ] Yes, it is public
> - [x] No, not without permission
> - [ ] Yes, if you mention the author
>
> Without a licence, the usual copyright applies. Ask the author whether they will add one.

**Next:** the last step of this series, with a clock and a second person: [The Coding Interview](/en/career/coding-interview/).

**Read more:** the [Open Source Guides](https://opensource.guide/how-to-contribute/), in many languages.
