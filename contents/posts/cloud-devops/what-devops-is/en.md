---
title: "What DevOps Is, and What It Is Not"
description: "Why two teams with good people can make bad software together, what DevOps changes about it, and what the job looks like day to day."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [devops, career, beginners]
draft: true
---

The developers have finished a new version. They hand it over to the people who run the servers. On Friday evening it goes online, and something breaks. The developers say: "It works on our side." The others say: "The servers are fine." Both are right, and the shop is still down.

The problem is not the people. It is the wall between them. **DevOps** is the idea of removing it: those who build software also share the responsibility for running it, and everything that can be automated is automated.

## Where the word comes from

It joins **dev**elopment and **op**eration**s**. The two groups used to have opposite goals:

| | Development | Operations |
|---|---|---|
| Is praised for | New things, quickly | Nothing breaks |
| Sees a change as | Progress | A danger |

If each side does its own job well, they work against each other. DevOps gives both the **same** goal: changes that reach the users quickly **and** safely.

## Why small steps are safer

It sounds wrong at first: releasing more often should cause more trouble. In practice, it is the other way round.

If you release once every three months, hundreds of changes go online at the same moment. When something breaks, you search in all of them. If you release every day, it was one of five, and you wrote it yesterday. You find it quickly, and going back is easy.

```mermaid title="The circle: small steps, again and again"
flowchart LR
  A["Plan"] --> B["Write code"]
  B --> C["Test<br/>automatically"]
  C --> D["Release<br/>automatically"]
  D --> E["Watch"]
  E --> A
```

The step that is often forgotten is **watching**. Only when you see how the software behaves with real users do you learn what to do next.

## What belongs to it

- **Everything is in Git:** code, settings (without secrets), the description of the servers. So one can see who changed what, and why.
- **Tests run by themselves** with each change. This is [CI](/en/cloud-devops/ci-basics/).
- **Releases run by themselves,** always in the same way.
- **Servers are described in files,** and not clicked together by hand.
- **Measurements and alarms** tell you when something is wrong, before users do.
- **After a failure, one looks for causes, not for the guilty.** Whoever is afraid of punishment hides mistakes, and then nobody can learn from them.

The last point is not about technology at all, and it is the hardest one.

## How do you know that it works?

The research programme [DORA](https://dora.dev/guides/dora-metrics/) has studied teams for many years. It measures things such as these:

- How long does it take from a finished change until users have it?
- How often do you release?
- How many releases cause a problem?
- How long does it take until such a problem is repaired?

The first two are about speed, the others about stability. The interesting result: good teams are often good at **both**. One does not have to choose.

Use such numbers to learn, and not to compare people. As soon as they decide about a bonus, they will look good, and nothing else will be better.

## What it is not

- **Not a tool.** You can use Docker, Kubernetes and Terraform, and still have the wall.
- **Not simply a new name for administrators.** If the developers still throw everything over the wall, and there is only a new sign on the door, nothing has changed.
- **Not "developers do everything".** Nobody can know everything. It means shared responsibility.
- **Not only for large companies.** Alone with a small project, you do DevOps when a push tests and releases your page.

## And the job?

There are many adverts for a "DevOps engineer", although it is meant as a way of working. Usually, they mean somebody who builds the way from the code to the user and keeps it running:

| Part of the work | For example |
|---|---|
| Pipelines | Tests and releases for ten projects |
| Servers and cloud | Describe them in files, update them, keep an eye on the costs |
| Watching | Measurements, alarms, logs |
| Security | Who may do what, where the keys are, updates |
| Helping | A colleague's build is red, and they do not see why |
| Failures | Find the cause, repair it, and make sure that it does not happen again |

You will see related names. **SRE** (site reliability engineer) puts the weight on reliability and comes from Google. **Platform engineer** builds the tools with which other developers release by themselves. The borders are not sharp, so read what is written **below** the title.

In some jobs, you have to be reachable at night in turn, "on call". Ask about it in the interview: how often, how is it paid, and how often does it really ring?

## Is it for you?

You will probably like it if you enjoy finding out **why** something does not work, are lazy in the good sense (you never want to do the same thing by hand three times), and stay calm when others are nervous. You need some programming, but more curiosity about how things work together.

## In what order to learn

1. The command line and Linux
2. Git
3. Networks: addresses, ports, DNS, HTTPS
4. Containers
5. Tests and releases that run by themselves
6. One cloud, and servers described in files
7. Watching, and backups

That is the order of [this series](/series/junior-devops-engineer/). Many beginners start with Kubernetes, because it is in every advert. Without the first four points, it is a book in a foreign language.

## Common mistakes

- **Buying tools and changing nothing else.**
- **Automating something that nobody understands.** First do it by hand once, write down the steps, and then automate them.
- **A "DevOps team" between the two others.** Then there are two walls.
- **Wanting to learn everything at once.** The list of tools has no end. The ideas do.

## Summary

- DevOps gives builders and operators a common goal: quick and safe changes.
- Small, frequent releases are easier to repair.
- Everything in Git, tests, releases and alarms by themselves.
- After a failure, look for causes and not for the guilty.
- It is a way of working. Tools help, but do not replace it.

## Check yourself

> [!QUESTION] A company buys a tool for releases, but the two teams still work separately. Is that DevOps?
>
> - [ ] Yes, because the releases are now automatic
> - [ ] Yes, if the tool is expensive enough
> - [x] Not yet, because nobody shares the responsibility
>
> The tool can help. But if one side builds, the other runs, and each blames the other, the wall is still there.

> [!QUESTION] Why are many small releases usually safer than a large one?
>
> - [x] If something breaks, only a few changes can be the cause
> - [ ] Small releases contain no mistakes
> - [ ] The servers get used to it
>
> Mistakes happen either way. But the cause is found faster, and going back affects little.

> [!QUESTION] A release has caused a failure. What is the most useful question afterwards?
>
> - [ ] Who did it?
> - [x] What made this mistake possible, and how do we prevent it?
> - [ ] Can we release less often from now on?
>
> If one looks for the guilty, people hide mistakes next time. Causes such as a missing test can be repaired.

> [!QUESTION] You are beginning and want to work in this field. What should come first?
>
> - [ ] Kubernetes, because it is in every advert
> - [ ] Three cloud certificates
> - [x] The command line, Linux and networks
>
> All the other tools build on them. When something does not work in Kubernetes, it is often a network, a permission or a process.

**Next:** the most important tool is typing: [The Command Line for Beginners](/en/operating-systems/command-line-basics/). If you know it, go on with [Linux Basics](/en/operating-systems/linux-basics/).

**Read more:** the free guides of [DORA](https://dora.dev/).
