---
title: "Monorepo or Many Repositories"
description: "One change, five pull requests, in the right order: that is the price of many repositories. A CI of 50 minutes is that of a single one. How to choose, and what each way needs in order to work."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, git, teamwork, tooling]
draft: true
---

You add a field to the API. For this, you need a pull request in `api-types`, a new version of it, then one in `backend`, one in `web`, one in `mobile`, and one in `docs`. In the right order. If something is wrong, all over again.

In the other company, everything is in one repository. One pull request, five folders, done. But the CI builds everything each time, and takes 50 minutes. And whenever somebody breaks something, everybody is stuck.

Both have good reasons, and both can be done well or badly. The question is not "What does Google do?", but "What do **we** have to do more often?"

## What is a monorepo, and what is it not?

**One repository, several projects.** It says nothing about the architecture: in it, there can be 30 independent services, each with its own release. And it is **not** the same as a [monolith](/en/system-design/modular-monolith-or-microservices/).

**Many repositories** (*polyrepo*): each project has its own.

In between, there are mixtures, and most companies have one: everything that belongs to the product in one repository, and separate ones for what is published, for experiments, and for what only a few may see.

## The real difference

```mermaid title="One change that affects three projects"
flowchart TB
  subgraph M["One repository"]
    A["One commit:<br/>library + both users"] --> A1["All tested together"]
  end
  subgraph P["Many repositories"]
    B["Library:<br/>new version 4.3"] --> C["User 1:<br/>update when it suits"]
    B --> D["User 2:<br/>update when it suits"]
  end
```

- **One:** everything always fits together, because there is only **one** version. But whoever changes something common has to take care of everybody at once.
- **Many:** each one decides for themselves when to update. But at any time, there are several versions, and somebody has to bring them together at some point.

It is a decision about **where the effort is**: at the moment of the change, or later, spread over everybody. Later is usually more expensive in total, but it hurts less on the day.

## Compared honestly

| | One repository | Many |
|---|---|---|
| Change across several projects | One commit | Several, in order |
| Finding all the uses of a function | One search | Hard |
| [Large refactorings](/en/programming/large-scale-refactoring/) | Possible | Almost impossible |
| Common code | An ordinary folder | A package with [versions](/en/programming/breaking-changes/) |
| CI | Must know what is affected | Simple by itself |
| Beginning as a new person | One `git clone` | "Which 14 do I need?" |
| Limited access | For everybody or with effort | For each repository |
| Independence of the teams | Rules are needed | Is built in |
| Different languages and tools | Tools have to cope with it | No problem |
| Size | Git becomes slow at some point | No problem |

## What a monorepo needs

The folder is quickly made. Without these four things, it becomes a burden:

**1. Only build what is affected.** This is the most important one. A tool knows who depends on whom, and with a change in `web`, only tests `web`. If something in `shared` changes, everything that uses it.

**2. A cache** for results, common to everybody. What has already been built and tested with the same input is not built again. (Turborepo and Nx for JavaScript, Bazel or Pants for many languages, Gradle for Java. In the beginning, filters by folder in the CI are often enough.)

**3. Owners.** A file (`CODEOWNERS`) says who has to look at which folder. Otherwise, everything belongs to everybody, and thus to nobody.

**4. Borders.** Only because everything is in one place, not everybody may import everything. A rule in the CI: `web` may use `shared/ui`, and not the inside of `billing`. Without it, you have one large ball after two years.

For very large ones, there is a fifth: Git itself. With a partial clone and *sparse checkout*, you only fetch what you need. This only matters from many gigabytes on.

## What many repositories need

This also is not free:

**1. A template,** from which new ones come into being, with CI, checks and rules. And a way of bringing **changes** to the template into the 80 that already exist. Otherwise, each one is a museum of the year in which it was made.

**2. A bot** that distributes new versions of common packages. ([Dependencies](/en/programming/breaking-changes/))

**3. A register:** what is there, who does it belong to, is it still in use?

**4. Contracts between them**, that are tested automatically. If the API and the app are in different repositories, no compiler notices that a field is missing. See [OpenAPI](/en/backend/openapi/).

**5. Compatible changes** as a habit: first add, then move over, then remove. You need this in a monorepo as well, by the way! Even if both changes are in the same commit, the services are **not released in the same second**.

> [!WARNING]
> That is the most common mistake in thinking about monorepos. "One commit" does not mean "one moment in production". For some minutes, the new website talks to the old API. And a mobile app from last year does so for years.

## How to choose

Ask yourself:

- **How often does a change affect several projects?** Look at the last 50 tasks. If it is every third one, they belong together.
- **How much common code is there**, and how often does it change?
- **How many people?** With up to about 50 and one product, a monorepo is almost always simpler, and the tools do not have to be able to do much.
- **Are there strict limits** to who may see what? External companies, secret parts?
- **Do the teams use completely different technology?**
- **Is there somebody who looks after the tools?** A large monorepo without this person gets slow and stays slow.

A usable first answer:

- **One product, a few teams:** one repository.
- **Several products that have nothing to do with each other:** one for each.
- **Open packages for the public:** separate, or automatically copied out of the large one.
- **Infrastructure with strict rights:** often separate.

And if it already works: **do not change.** Moving costs weeks. It is only worth it if you can name what hurts every day.

## If you want to move

**Bring several together:** Git can do this without losing the history. With `git filter-repo --to-subdirectory-filter web`, you move everything into a folder in a copy, and then join it into the new repository. One project after another, with a small one first. Do not unify anything in the same step: first only move, and later tidy up.

**Take one out:** `git filter-repo --path web/`. Before that, untangle it from the rest, **inside** the monorepo. If it can be built and tested alone there, the move is an afternoon.

In both cases: have open pull requests merged or closed beforehand, announce a day, and lock the old repository for writing with a note where it went.

## Common mistakes

- **"Google does it"** as a reason. Google has its own tools for this, and hundreds of people for them.
- **A monorepo without "only what is affected".**
- **Believing that everything is released at the same time.**
- **One repository for every small service**, with four people.
- **Common code by copying**, because the package is too much trouble.
- **Moving because of a fashion.**

## Summary

- One repository makes changes across projects easy, and needs tools for the CI and for borders.
- Many make teams independent, and need templates, bots and contracts.
- The effort does not disappear. It is either at the change or spread out later.
- Look at how often changes really affect several projects.
- Even in one repository, parts are released at different times. So stay compatible.

## Check yourself

> [!QUESTION] What does a large monorepo need first, so that it does not slow everybody down?
>
> - [x] A CI that only builds and tests what is affected by the change
> - [ ] A faster internet connection
> - [ ] A rule that only one person may commit per day
>
> Otherwise, the time grows with every project that is added, although most changes only affect one.

> [!QUESTION] In one commit, you rename a field in the API and in the website. What can still go wrong?
>
> - [ ] Nothing, it is one commit
> - [x] During the release, new and old versions talk to each other for a while
> - [ ] Git loses one of the files
>
> A common commit is not a common moment. So first offer both, then move over, then remove.

> [!QUESTION] Four developers, one product, and a change usually affects the API, the website and the app. What fits?
>
> - [ ] Twelve repositories
> - [ ] One for each developer
> - [x] One repository
>
> They change together, so they belong together. At this size, the tools for it are simple.

> [!QUESTION] What is the hidden cost of many repositories?
>
> - [ ] Git becomes slow
> - [x] Common code exists in many versions, and somebody has to bring them together
> - [ ] They need more memory
>
> The effort of a change is not gone. It is spread over all the users, and comes later.

**Next:** you know what has to be done. And how long will it take? [Estimate Work Honestly](/en/career/estimate-work-honestly/).

**Read more:** [monorepo.tools](https://monorepo.tools/) compares the tools and explains the terms.
