---
title: "Build a DevOps Portfolio Project"
description: "Take a small app and build everything around it: containers, pipeline, server as code, monitoring and a restore. In six steps, with proof for each."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [project, career, devops, docker]
draft: true
---

How do you show that you can run software, if nobody has ever let you do it? A list of tools on your CV does not help. A small app that is really online, is tested and released by itself, and comes back after a failure does.

The app itself is not important. For this project, **everything around it** is the work. In this post you get a plan with six steps. After each one, you have something that works and that you can show.

You need the earlier parts of [this series](/series/junior-devops-engineer/).

## What you will build

```mermaid title="A small app, and everything around it"
flowchart TD
  G["GitHub"] -->|test, build| R["Registry"]
  R -->|new version| S
  subgraph S["Your server, described as code"]
    C["Caddy, HTTPS"] --> A["App"]
    A --> D[("Database")]
    P["Prometheus"] -->|asks| A
  end
  D -->|every night| B[("Backup in<br/>another place")]
  M["Check from outside"] --> C
```

Take a small app: your own from another project, or the notes API from [Docker Basics](/en/cloud-devops/docker-basics/). It should have a database, because without data it is too easy.

## Rules for the project

- **Small and finished** is better than large and half done.
- **Everything is in Git.** If you did something by hand, write it down.
- **Prove each step** with a picture, a log or a link.
- **Costs:** a small server costs a few euros a month. You can also do everything on your own computer in a virtual machine, and say so in the README. First set a [warning](/en/cloud-devops/cloud-accounts/).

## Step 1: a good image

- A [Dockerfile](/en/cloud-devops/good-dockerfile/) with two stages, not as root, with a health check
- A `compose.yaml` that starts the app and the database with one command

**Proof:** a stranger clones your project, types `docker compose up`, and it runs. Ask a friend to try.

## Step 2: tests by themselves

- A [workflow](/en/cloud-devops/ci-basics/) that tests every pull request
- `main` is protected: nothing gets in without green tests

**Proof:** a pull request with a mistake that was stopped. Leave it there and link to it.

## Step 3: the server as code

- Server, firewall and DNS with [OpenTofu or Terraform](/en/cloud-devops/infrastructure-as-code/)
- [SSH](/en/networking/ssh/) only with a key, only ports 22, 80 and 443 open

**Proof:** delete everything and build it again. How long did it take? Write the number in the README. This is one of the best sentences that you can say in an interview: "I deleted my server and had it back after 14 minutes." (Use your own number.)

## Step 4: releases by themselves

- The [pipeline](/en/cloud-devops/deployment-pipeline/) builds an image for each commit and starts it on the server
- If the health check fails, the old version comes back

**Proof:** release a broken version on purpose. Save the log that shows the way back.

## Step 5: watch it

- A check from outside
- [Metrics](/en/cloud-devops/monitoring-basics/): requests, errors, times, disk
- **Two** alarms, and not twenty

**Proof:** a picture of the page with your curves at the moment when you switched something off, and the message that came.

## Step 6: backup and restore

- A [backup](/en/cloud-devops/backups/) every night, in another place
- A check that restores it

**Proof:** delete the database on purpose, bring it back, and write down the time and what was lost.

## Write reports about your failures

Here you can stand out. For each accident that you caused or that simply happened, write half a page:

```text title="docs/2026-12-18-disk-full.md"
# The disk was full

What happened: the app answered with errors for 40 minutes.
How I noticed: the check from outside.
Cause: old Docker images. Each release left one behind.
Repair: docker image prune, by hand.
So that it does not happen again:
- the deploy script removes images older than two weeks
- an alarm when the disk is 80% full
What went well: the alarm came after two minutes.
```

(An example, not a real event. Write your own.) Real teams write such reports, and call them **postmortems**. They look for causes and not for the guilty. A candidate who already does this is remembered.

## The README

Those who look have five minutes. So:

1. **One sentence:** what it is, with a link to the running app.
2. **The drawing** from above.
3. **How to start it** on your own computer.
4. **Decisions**, with reasons: "Compose instead of Kubernetes, because one server is enough for this load. I would change when …"
5. **Proof:** the pictures and logs from the steps.
6. **What is missing**, and what you would do next.

Point 4 is worth the most. Everybody can use a tool. Few can say why they did **not** use one.

## What does not belong in it

- **Kubernetes only for the look.** If you want to learn it, make a second project of it and say so.
- **Secrets**, also not in old commits. Look through the history before you make it public.
- **Real people's data.** Use made-up ones.
- **An app without protection.** If strangers can write something, limit it. Your address will be found.

## A plan for four weeks

| Week | Steps |
|---|---|
| 1 | 1 and 2 |
| 2 | 3 |
| 3 | 4 |
| 4 | 5 and 6, README |

Then let it run. A server that has been running for three months, with updates and two real failures, has more to tell than a perfect one from yesterday.

## Common mistakes

- **Beginning with step 5**, because curves look good.
- **Copying a finished project.** One question about a line in it is enough.
- **Not testing the way back.**
- **Forgetting to update.** A public server with last year's software is not a good reference.
- **Hiding what went wrong.** It is your best material.

## Summary

- The app may be small. What counts is everything around it.
- Six steps, and each one works by itself.
- Collect proof: a stopped mistake, an automatic way back, a restore.
- Write short reports about failures.
- Explain your decisions, also those against a tool.

## Check yourself

> [!QUESTION] What convinces most in a DevOps project?
>
> - [ ] As many tools as possible
> - [ ] An app with many functions
> - [x] Proof that it survives failures
>
> A release that goes back by itself and a tested restore show exactly what the job is about. The app is only the occasion.

> [!QUESTION] Why should you delete the whole server once and build it again?
>
> - [x] Only then do you know whether everything is really in the files
> - [ ] So that it becomes faster
> - [ ] Because servers have to be replaced every month
>
> Often a small step done by hand is missing. You find that out in the exercise, and not on the day when it counts.

> [!QUESTION] Your app has 20 visitors a day, and you use Compose. In the interview, they ask why not Kubernetes. What do you say?
>
> - [ ] "I did not have time for it."
> - [x] "One server is enough for this load. I would change when it may not fail or no longer suffices."
> - [ ] "Kubernetes is bad."
>
> You chose something that fits, and know when you would decide differently. This is what they want to hear.

> [!QUESTION] Something in your project was down for an hour. What do you do with it?
>
> - [ ] Leave it out, it makes a bad impression
> - [ ] Begin again with a new project
> - [x] Write a short report: cause, repair, prevention
>
> Everybody has failures. What matters is how you deal with them, and this is exactly what you can show with it.

**Next:** show it: [Your CV and GitHub Profile](/en/career/cv-and-github-profile/). Then come the [interviews](/en/career/junior-devops-interview/).

**Read more:** the [free books by Google](https://sre.google/sre-book/table-of-contents/) contain a chapter about writing such reports, with an example.
