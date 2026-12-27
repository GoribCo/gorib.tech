---
title: "Engineering Standards for a Team That Uses AI"
description: "The code now comes in seconds, and the review takes all afternoon. Which rules a team needs when machines write along with it: who is responsible, what must be checked by whom, and what the assistant may touch."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, ai, teamwork, code-review]
draft: true
---

Since everybody has had an AI assistant, there are twice as many pull requests, and they are longer. The three people who review them cannot keep up. Somebody approves 900 lines with "Looks good". A week later, something breaks, and whoever sent the code says: "I don't know, the AI wrote that."

This sentence is the end of a team that can rely on each other. The tool is not to blame. What is missing are agreements for a new situation: **writing has become cheap, and understanding has not.**

How to work with such a tool on your own is in [AI Coding Agents](/en/programming/ai-coding-agents/). Here, it is about what a team should agree on.

## The one rule from which everything follows

> **Whoever submits it is responsible for it.** They can explain every line, as if they had written it themselves.

"The AI did that" is no answer, just as "I found that on the internet" was none. Whoever cannot explain it is not finished yet.

Everything else serves to make this rule possible.

## The bottleneck has moved

```mermaid title="More at the front does not help if it is narrow at the back"
flowchart LR
  A["Understand<br/>the problem"] --> B["Write<br/><b>now fast</b>"] --> C["Review<br/><b>now narrow</b>"] --> D["Release and<br/>observe"]
```

DORA, a long-running research programme about software teams, describes AI as an **amplifier**: it makes the strengths of good teams stronger, and also the weaknesses of others. Whoever has good tests, small steps and fast releases gets faster. Whoever does not have them produces problems faster.

So do not invest in more generation first, but in what **checks**: tests, types, linters, a fast CI, small pull requests. Everything that a machine can check, no person has to read.

## An agreement that fits on one page

### 1. What the assistant knows

Its rules are in the repository, in a file that everybody maintains (for example `AGENTS.md` or `CLAUDE.md`):

```markdown title="AGENTS.md"
# Project
- Start: `npm run dev`. Before you finish: `npm test && npm run lint`.
- Money is always in whole cents. Never use floating-point numbers.
- Database access only in `src/db/`. No SQL anywhere else.
- No new dependencies without asking.
- Never change files in `migrations/` that already exist.
```

Short, and only what cannot be seen from the code. If the assistant makes the same mistake twice, it belongs in here. Changes to this file go through a review, because they affect everybody. And what is **really** important is not just a sentence here, but a check in the CI. A model can overlook an instruction, but it cannot get past a red test.

### 2. What it may do

| Allowed without asking | Only with a person | Never |
|---|---|---|
| Read, write in a branch, run tests | New package, migration of the database, changes to rights | Production, real customer data, secrets |

Technically enforced, and not only written down: its own access with few rights, no production password on the laptop, an isolated environment. A text that it reads, from a web page or an issue, can contain instructions. ([Prompt Injection](/en/ai/prompt-injection/))

And settle which tools are allowed at all, and what may be sent to them. If you do not decide this, everybody decides it privately.

### 3. How a pull request looks

- **Small.** Under about 400 lines. This is now more important than before, because the limit is no longer writing. Whoever gets 900 lines sends them back, without a bad conscience.
- The description is **from a person**: why, which other way was rejected, what was tried out. A generated list of "what was changed" helps nobody, since that is in the diff.
- **What was not checked?** This one line is worth more than all the others.
- Read it **yourself first**, completely, before you ask somebody else. Handing over unread code to colleagues means making them do your work.

### 4. How it is reviewed

Graded by risk, since not everything deserves the same attention:

| Risk | Example | Review |
|---|---|---|
| Low | Text, internal tool, test | Automatic checks, quick look |
| Medium | Ordinary feature | One person, properly |
| High | Payment, login, rights, personal data, migration | Two people, one of whom knows the area |

An AI can do a **first** review and find oversights. That is useful, and it never gets tired. But it does not replace the person for the medium and high ones: it often has the same blind spots as the one that wrote it, and nobody can call it at night.

What people should look at in particular with generated code:

- Does it solve the **right** problem?
- Does something like this already exist here? Assistants like to build the fourth function for formatting a date.
- Are errors swallowed, so that it "works"?
- Do the functions and options that it uses really exist?
- **Were tests changed so that they become green?** Look at this first.

### 5. Tests

A test that was written by the same assistant right after the code often confirms only what the code does, mistakes included. So:

- **What** has to be tested comes from a person: the list of cases, in words. The assistant may write it out.
- For the important rules, tests **before** the code.
- Break something on purpose from time to time: does a test go red?
- [Properties](/en/programming/property-based-testing/) are worth twice as much here, because it is hard to satisfy them by accident.

## Do not lose the understanding

The quiet danger is not a bad line. It is that after a year, nobody knows any more **why** the system is as it is.

- For larger things, the [design](/en/career/technical-design-document/) is written **before** generating, and discussed by people.
- Decisions go into a [record](/en/system-design/architecture-decision-records/).
- For every area, there are two people who can explain it without help. If there is no longer anybody, that is [debt](/en/programming/technical-debt/).
- Beginners need tasks with which they learn, and not only ones that are done quickly. ([Mentoring](/en/career/mentoring/))

A good question for the whole team, once a month: "Which part of our system could none of us repair at 3 a.m.?"

## Measure what counts

Not lines, not the share of generated code, and not the number of pull requests. All of this goes up by itself, and says nothing. Rather:

- How long from the idea until it is **in use**?
- How often does a release cause a problem? How quickly is it repaired?
- How long do pull requests wait for a review?
- How much is **changed again** within a few weeks?
- And ask people: do you understand the system better or worse than half a year ago?

Be careful with feelings about speed. People are bad at estimating whether they have become faster. Compare it with real tasks from start to finish.

## Introduce it without a war

In every team, there are some who want to do everything with it, and some who do not want it at all. Both see something right.

1. **Begin with one page**, and not with a policy of 20. Write on it: "We will change this in three months."
2. Let **two weeks** pass, then a conversation: what went well, what was annoying?
3. Share examples: once a week, somebody shows how they solved something, **including a failure**.
4. Do not force anybody, and do not make anybody feel ashamed. What counts is the result, and it is the same for everybody: the rule of responsibility at the top.
5. Clarify legal questions once for everybody: licences, customer data, contracts with customers that say something about AI.

And look at the page again regularly. The tools change every few months. The rule at the top does not.

## Common mistakes

- **No agreement**, so everybody has their own.
- **Forbidding it.** Then it is used secretly, with private access.
- **Huge pull requests**, because writing costs nothing.
- **Letting an AI write, test and approve it**, without anybody having read it.
- **Counting lines.**
- **Important rules only as a sentence** in a file, not as a check.

## Summary

- Whoever submits it is responsible and can explain it. Without exception.
- The bottleneck is now the understanding. Invest in tests, types, a fast CI and small steps.
- Put rules for the assistant in the repository, and enforce limits technically.
- Grade the review by risk. AI helps with it, but does not decide on important things.
- Take care that people still understand the system, and measure results instead of quantity.

## Check yourself

> [!QUESTION] In a review, you ask why a line is there. The answer: "The AI wrote it like that." What does that mean?
>
> - [ ] The line is certainly right
> - [x] The pull request is not finished yet, because nobody can answer for it
> - [ ] You have to ask the AI
>
> Responsibility cannot be handed over to a tool. If it cannot be explained today, nobody can repair it tomorrow.

> [!QUESTION] The team generates twice as much code, but the releases do not come any faster. Where do you look first?
>
> - [ ] Whether the assistant could write even faster
> - [ ] Whether there are enough people writing
> - [x] At the review and the checks, because that is where it now gets stuck
>
> If one step gets faster, the next one becomes the bottleneck. More at the front only makes the queue longer.

> [!QUESTION] The rule "never touch production" is only in `AGENTS.md`. Is that enough?
>
> - [x] No, the assistant should have no access to it at all
> - [ ] Yes, it reads the file every time
> - [ ] Yes, if it is written in capital letters
>
> An instruction can be overlooked, or be overridden by a foreign text. A missing right cannot.

> [!QUESTION] The code and its tests come from the same assistant, and everything is green. What do you check in particular?
>
> - [ ] Nothing, green is green
> - [x] Whether the tests check what **should** happen, and not only what the code does
> - [ ] Whether there are enough comments
>
> Whoever misunderstood the task misunderstood it in the test as well. So the list of cases should come from a person.

**Next:** you have seen everything that a senior engineer has to be able to do. How do you show it? [The Senior Engineer Interview](/en/career/senior-engineer-interview/).

**Read more:** the [research by DORA](https://dora.dev/research/), with reports about how teams work with AI.
