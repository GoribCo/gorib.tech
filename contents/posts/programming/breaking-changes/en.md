---
title: "Manage Dependencies and Breaking Changes"
description: "On one side, you depend on 900 foreign packages. On the other, people depend on you. How to stay up to date without fear, what the three numbers of a version really promise, and how to break something politely."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, dependencies, versioning, maintenance]
draft: true
---

On Monday morning, the build is red. Nobody has changed anything. A package that you have never heard of has published version 4.2.1, and a package that you use has fetched it.

In the afternoon, you tidy up your own library, rename a function that "surely nobody uses", and publish it. On Tuesday, 14 projects are red.

These are the two sides of the same thing. Whoever knows the pain of the one behaves better on the other. (The security side is in [Dependencies](/en/security/dependencies/).)

## What a version promises

With *semantic versioning* (SemVer), the three numbers have a meaning: `4.2.1` is **major.minor.patch**.

| Part | Goes up when | Promise |
|---|---|---|
| Patch `4.2.1 → 4.2.2` | A mistake was repaired | You need to change nothing |
| Minor `4.2 → 4.3` | Something was added | You need to change nothing |
| Major `4 → 5` | Something was removed or changed | Look, before you update |

And below `1.0.0`, anything may change at any time.

That is a **promise by people**, and not a law of nature. A repair can break somebody who relied on the mistake. That is why the numbers tell you how carefully you have to look, but do not replace your tests.

What counts as breaking? More than one would think:

- Function, field or option removed or renamed
- A new **required** parameter
- A different default value
- An error where there was none before, or another kind of error
- A higher minimum version of the language
- Stricter types, if they make existing code red
- **Slower by a factor of ten**, or another order, even if it was never promised ([Hyrum's law](/en/programming/design-a-library-api/))

## The side of the user

### Fix it, and update deliberately

In `package.json`, there is usually `^4.2.1`: "4.2.1 or newer, but below 5". What is really installed is in the **lock file**. So:

- For an **app**: the lock file belongs in Git, and the CI installs exactly this (`npm ci`). Then nothing changes by itself.
- For a **library**: keep the permitted range **wide**. If yours demands exactly `4.2.1`, and another one `4.2.3`, the user gets both.

### Small and often

Whoever updates once every two years faces 60 changes at the same time, and does not know which one broke it. Whoever does it every week has three.

Let a bot do it (Renovate or Dependabot):

- Bundle patch and minor updates **once a week** in one pull request.
- Merge it by itself, if the tests are green and the version is a few days old. The waiting period protects against packages that were taken over by attackers. They are usually discovered within days.
- Major updates individually, by a person who reads the notes.
- Security updates at once.

For this to work, your tests must be good enough. If you do not dare to merge a green update, the bot is not the problem.

### A thin wall around the important ones

If a library is used in 200 places, then replacing it means 200 changes. For the two or three that are most likely to be replaced (payment, email, AI, maps), put your own small module in between. Then it is one place. But not for all of them: a wrapper around every small thing is only work. ([Hexagonal Architecture](/en/system-design/hexagonal-architecture/))

### Choose carefully

Before a new package comes in, five minutes:

- Could I write it myself in 20 lines?
- When was the last version? Are questions answered?
- How many further packages does it bring?
- Which licence?
- What do we do if it is abandoned tomorrow?

Every dependency is a small employee whom you have never met.

## The side of the maker

### First add, then remove

Almost every change can be made without a break, if you do it in steps:

```mermaid title="Nobody has to be surprised"
flowchart LR
  A["4.3: new function<br/>is there, the old<br/>one still works"] --> B["4.4: the old one<br/>warns and names<br/>the new one"] --> C["Wait:<br/>months"] --> D["5.0: the old one<br/>is gone"]
```

```ts
let warned = false;

/** @deprecated since 4.4, use `resize({ width })`. Will be removed in 5.0. */
export function resizeTo(width: number) {
  if (!warned) {
    warned = true;
    console.warn('resizeTo() will be removed in version 5. Use resize({ width }): https://example.com/v5');
  }
  return resize({ width });
}
```

`@deprecated` crosses it out in the editor. The message appears **once**, and says what to do instead. A warning that fills the log 10,000 times is only switched off.

### If it has to break

Sometimes a clean cut is right. Then:

- **Collect breaks.** One major version a year with five changes is better than five with one.
- **Write a guide:** for every change, before and after, as code that can be copied.
- **Do the work for them.** A *codemod*, a small program that changes the code of the users by itself, makes a day into a minute. See [Large-Scale Refactoring](/en/programming/large-scale-refactoring/).
- **Support the old one for longer**, at least with security repairs, and say **until when**.
- **Publish a preview** and try it out yourself on two or three large users.

The question before every break: **what do the users get from it?** "The code inside is nicer" is a reason for you, and not for them. If 14 teams each have to work for a day so that you save two hours, that is a bad deal.

### Notes that help

```markdown title="CHANGELOG.md"
## 4.4.0 (2027-03-02)

### New
- `resize()` accepts `fit: 'crop'`.

### Changed
- The warning for `resizeTo()` now names the line in which it was called.

### Will be removed in 5.0
- `resizeTo()`. Use `resize({ width })`.

### Repaired
- Pictures with a height of 1 pixel no longer crash.
```

For people, and not a copy of the commit messages. "Refactor internal helper" does not belong here.

## Inside a company

There is an advantage here: you can **find** all the users. In a common repository, whoever changes something changes all the callers along with it, in the same step. ([Monorepo or Many](/en/programming/monorepo-or-many-repositories/))

If the code is spread out, agree on two rules:

1. **Whoever breaks something helps with the move.** Then breaks become rare all by themselves.
2. **There is a deadline**, after which the old version ends. Otherwise you look after four versions for ever.

And know who uses what: which project uses which version? A list from all the lock files, created every night, answers this question, also in the night when the next great security hole is announced.

## Diamonds

A particularly nasty case: your app uses A and B. Both use C, but A needs version 1, and B version 2.

- **JavaScript** can install both. That works, until an object of version 1 gets into the hands of version 2.
- **Python, Java and others** can usually only have one. Then something breaks.

This is why a major version is especially expensive for a package that is **deep down** and used by many. Some therefore give the new major version a **new name** (`lib2`), so that both can live next to each other. In Go, this is even part of the language: from version 2 on, the number is in the path.

## Common mistakes

- **Updating once a year.**
- **No lock file**, or not using it in the CI.
- **A break in a patch version**, "because it is only small".
- **Removing without a warning.**
- **Warnings that do not say what to do.**
- **Taking in a package for four lines.**

## Summary

- Versions are a promise. They tell you how carefully to look, and tests tell you whether it holds.
- Update little and often, with a bot, a short waiting time and good tests.
- As a maker: first add, then warn, wait, and only then remove.
- If it breaks: collect, explain, and take over the work for the users if possible.
- Ask with every break what those who have the work get from it.

## Check yourself

> [!QUESTION] You repair a mistake, and in doing so change the default value of an option. Which number goes up?
>
> - [ ] Patch, it is a repair
> - [ ] None
> - [x] Major, because existing programs now behave differently
>
> What counts is not what you intended, but what it does to those who change nothing.

> [!QUESTION] Why should automatic updates wait for a few days?
>
> - [x] Packages that have been taken over by attackers are usually discovered in this time
> - [ ] So that the numbers become rounder
> - [ ] Because npm is slow
>
> The first hours after a publication are the most dangerous. Real security updates are an exception, and go through at once.

> [!QUESTION] You want to rename a function that others use. What is the first step?
>
> - [ ] Remove the old one and increase the major version
> - [x] Offer the new one, and let the old one keep working
> - [ ] Write an email to everybody
>
> Nobody has to do anything at first. Then comes a warning, then time, and only then does the old one disappear.

> [!QUESTION] What is the lock file for?
>
> - [ ] It prevents others from changing the code
> - [ ] It contains the passwords
> - [x] It records exactly which versions are installed, so that everybody gets the same
>
> Without it, tomorrow's build can contain something different from today's, although nobody changed anything.

**Next:** some changes are put off again and again. When does this become expensive? [Technical Debt](/en/programming/technical-debt/).

**Read more:** the [semantic versioning specification](https://semver.org/), one page.
