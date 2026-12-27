---
title: "The Junior DevOps Interview: What to Expect"
description: "The typical rounds, a failure that you solve aloud, questions with short answers, and what you should ask them."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [career, interview, devops, linux]
draft: true
---

"A page is not reachable. What do you do?" This is probably the most frequent question in interviews for this job. There is no single right answer. They want to see **how** you search.

In this post, you learn what usually comes, how to think aloud, and which topics you should be able to explain.

## The usual rounds

| Round | What it is about |
|---|---|
| First call | Who you are, why this job, salary, working at night or not |
| Technology | Linux, networks, containers, Git |
| A failure | "Something does not work", on paper or on a real machine |
| A design | "How would you release this app?" |
| The team | Mistakes, stress, working with others |

If the invitation does not say what comes, ask.

## The failure, solved aloud

> The shop does not open. You have access to the server.

**First: understand.** "Since when? For everybody, or only for some? What do they see, an error or nothing at all? Was something changed?" The last question solves many cases. Most failures come after a change.

**Then from outside to inside**, and say what you expect:

```mermaid title="One step after the other"
flowchart LR
  A["Name<br/>dig"] --> B["Port<br/>nc, curl -v"] --> C["Web server<br/>its log"] --> D["App<br/>running? log?"] --> E["Database,<br/>disk, memory"]
```

1. "Does the name lead to the right address? `dig shop.example`."
2. "Does something answer? `curl -v https://shop.example`. If it is refused at once, nobody is listening. If it takes forever, I think of a firewall. If I get a `502`, the web server is alive, and the app behind it is not."
3. "On the server: `docker compose ps` or `systemctl status`. Is it running? Then the logs."
4. "`df -h`, because a full disk causes the strangest things. `free -h`."
5. "Does the app reach its database?"

**And do not forget the people.** "If the last release was half an hour ago, I go back to the old version first and search afterwards. And I tell the others that I am working on it." Many candidates forget this sentence, and it is worth a lot.

If they say "No, that is all fine", good. They are giving you the next hint. If you run out of ideas, say what you would like to **know**, and not only what you do not know.

## Typical questions

Answer aloud first, and then read.

**What happens when you type an address into the browser?**
DNS finds the address, the browser opens a connection to port 443, TLS agrees on a key and checks the certificate, the request is sent, a server answers, and the browser draws the page. You may go deeper wherever you know more.

**What is the difference between an image and a container?**
The image is the package that does not change. The container is a running copy of it.

**What is the difference between a container and a virtual machine?**
A virtual machine has a whole operating system of its own. Containers share the kernel of the computer, and so they are smaller and start faster. A virtual machine separates more strongly.

**A script says "Permission denied". What do you check?**
Who am I, what rights does the file have, does it have the `x`, and may I enter the folders above it?

**What does `chmod 640` mean?**
The owner may read and write, the group may read, and others may do nothing.

**How do you get a password into a container?**
From outside when it starts, from a store for secrets. Not in the image and not in Git.

**What is the difference between continuous delivery and continuous deployment?**
In delivery, each good version can be released with one click. In deployment, it happens by itself.

**Why infrastructure as code?**
One can repeat it, check it before, and see who changed what. The state must be stored safely, because it can contain secrets.

**What would you measure first?**
How long answers take, how many come, how many fail, and how full everything is. And a check from outside.

**Refused or timed out: what is the difference?**
Refused: the computer answers, but nobody is listening. Timed out: no answer, often a firewall.

## A design

> We have a web app and a database. At the moment, one colleague releases by hand. How would you change it?

Do not begin with tools. Begin with questions: How often do you release? What hurts most today? How many people? May it be down for a minute?

Then a way in small steps:

1. Write down what the colleague does.
2. Tests with each change.
3. Build one image and give it a unique name.
4. A script that releases it and goes back.
5. The pipeline calls the script.
6. Alarms and a tested backup.

And say what you leave out: "For one app, I would not begin with Kubernetes."

## When you do not know something

"I have not worked with that. I would guess that … I would look it up in the documentation." That is a good answer. In this job, you constantly meet things that you do not know. What is dangerous is somebody who tries things on a real server and does not say that they are guessing.

## Questions about you

Prepare **two true stories**:

- **Something that you broke.** What happened, how did you notice, what did you do, and what did you change afterwards? In your [project](/en/cloud-devops/devops-portfolio-project/), something surely went wrong.
- **Something that you automated,** and what it was good for.

## Your questions

- How does a change get to the users here today, and how long does it take?
- What happens after a failure? Is there a report?
- Is there on-call work? How often does it really ring at night, and how is it paid?
- Who will help me at the beginning? When may I touch the real system?
- What should be better in half a year because I am here?

Listen carefully to the answer to the second one. If the first word is a name, people there look for the guilty.

## The last week

- **Break something every day** on your own test server, or let a friend do it, and find it. Fill the disk, change the rights, stop the database, write a mistake into a setting.
- Explain aloud what happens when a page is opened.
- Draw your project from memory.
- Go through the tools in the advert: one sentence each about what it is for.

## Common mistakes

- **Trying things at random.** Say what you expect before you look.
- **Restarting first.** Sometimes it helps, but the traces are gone. Save the logs before that.
- **Changing several things at once.**
- **Only tools, no reasons.**
- **Talking badly about developers.** You are supposed to remove the wall.

## Summary

- For failures: ask, then go step by step, and say what you expect.
- "What has changed?" is the best first question.
- Go back first, and search later. And tell people.
- For designs, begin with questions and small steps.
- Practise by breaking something and finding it.

## Check yourself

> [!QUESTION] The page has been down for ten minutes, and there was a release twelve minutes ago. What do you do first?
>
> - [ ] Read the code of the release line by line
> - [x] Go back to the version before
> - [ ] Start the server again
>
> It is very likely the release, and people are waiting. When the old one is running, you have time to search.

> [!QUESTION] You see a `502 Bad Gateway`. What do you know?
>
> - [ ] The DNS name is wrong
> - [ ] The visitor has no internet
> - [x] The web server answers, but the app behind it does not
>
> The name, the network and the web server therefore work. Go straight to the app: is it running, and what does its log say?

> [!QUESTION] You are asked about a tool that you do not know. What is a good answer?
>
> - [x] "I have not used it. This is how I would find out what I need."
> - [ ] "Yes, of course", and then talk about something similar
> - [ ] "That is not important"
>
> In this job, there is always something new. They want to see how you deal with it, and whether one can rely on your word.

> [!QUESTION] How do you best practise for the question about a failure?
>
> - [ ] Learn a list of commands by heart
> - [x] Break your own test server, and find the cause
> - [ ] Read about large failures of others
>
> The order and the calm come from doing it. Lists help little when the case is a bit different.

**Next:** the first day: [Your First Weeks at Work](/en/career/first-weeks-at-work/).

**Read more:** go through the [series](/series/junior-devops-engineer/) again and answer only the questions at the end of each part. Where you hesitate, read again.
