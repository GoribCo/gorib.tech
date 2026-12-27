---
title: "Single Points of Failure and How to Find Them"
description: "Look at a system and ask of every part: what if it is gone? A simple method that also finds the parts that are missing from every drawing."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [reliability, availability, system-design, beginners]
draft: true
---

A shop has three servers, a load balancer and a copy of the database. "Nothing can happen to us", says the owner. Then the credit card with which the domain is paid expires. The domain is switched off, and the shop is gone, with all its healthy servers.

A **single point of failure** is a part of which there is only one, and whose failure stops the whole system. Some are easy to see. The most dangerous ones are in no drawing. This post gives you a method to find both.

You need [Load Balancing](/en/system-design/load-balancing/), [Replication](/en/databases/replication/) and [Availability](/en/system-design/availability/).

## The method

1. **Draw the system**, with everything that a request passes.
2. **Cross out one part.** Can people still do the most important thing?
3. **If not**, you have found one. Write down how likely it is, how bad it would be, and how long the repair takes.
4. **Do it for every part**, and for the arrows too. Connections can break as well.
5. **Decide**: double it, do without it, or accept it.

Here is the shop:

```mermaid title="Which parts exist only once?"
flowchart TD
  U["Visitors"] --> N["DNS and domain"]
  N --> LB["Load balancer"]
  LB --> S1["Server 1"]
  LB --> S2["Server 2"]
  LB --> S3["Server 3"]
  S1 --> P[("Primary database")]
  S2 --> P
  S3 --> P
  P --> R[("Replica")]
  S1 --> Z["Payment service"]
  S2 --> Z
  S3 --> Z
```

| Cross out | What happens? | What to do |
|---|---|---|
| One server | Nothing, the others go on | Check that two can carry the load |
| Load balancer | Everything is down | A second one, or a service that has it built in |
| Primary database | Everything is down, until the replica takes over | Practise the failover. How long does it take? |
| Replica | Nothing at first | Get an alarm, because now you are unprotected |
| Payment service | People can look, but not buy | Accept orders and charge later, or have a second provider |
| DNS and domain | Everything is down | See below |

Doing this for a real system takes an hour, and almost always brings a surprise.

## What is missing in the drawing

Now the more interesting part. Go through this list:

- **Accounts.** Who can sign in to the hosting service, the domain, the email? If it is one person, that person is a single point of failure.
- **People and knowledge.** Only Tom knows how the invoices are made. Tom goes on holiday. Write it down, and let somebody else do it once.
- **Dates.** Certificates, domains, credit cards and API keys expire, always at a bad moment. Automate renewal, **and** get a warning if it did not work.
- **The place.** Three servers in one building share its power and its network.
- **The provider.** If your whole cloud region is down, all your copies in it are too.
- **The code.** All servers run the same version. A bug in it hits all of them.
- **The way to a release.** If GitHub is down, can you still repair something urgent?
- **The way to notice.** If your monitoring runs on the same server as the app, it dies with it, and nobody gets a message.
- **The backup.** Is it in the same account as the database? Then one stolen password deletes both.

Many real failures come from this list, and not from a broken machine.

## Three ways to deal with it

### Double it

The usual way, but having two is not enough. **Something has to switch over**, and this must work:

- **Active-active:** both work all the time. If one fails, the other takes everything. You know that both work, because they are in use.
- **Active-passive:** the second one waits. It is simpler for databases. The danger is that it has been broken for months and nobody has noticed.

### Do without it

The best part is one that you do not have. Does the start page really need the statistics service? If its failure may not stop you, set a short time limit, and go on without its answer. A [circuit breaker](/en/system-design/circuit-breaker/) helps with that.

### Accept it

That is allowed. A project with one server and one good backup can be exactly right. The important thing is that it is a **decision** and not a surprise:

> We have one database server. If it fails, we restore the backup from last night. That takes about two hours, and we lose up to a day. For our club, that is acceptable.

Now everybody knows it. And you should have tried it once, to know whether two hours is true.

## In which order?

You cannot repair everything. Ask three questions about each one: How **likely** is it? How **bad** would it be? How **much work** is the solution?

Often the best things are cheap and quick:

1. A backup in another account, restored once as a test.
2. A second person with access to all important accounts, and a second factor for each.
3. Automatic renewal, and a warning before every date.
4. A check from outside that tells you when the site is down.

All of this costs a day or two, and protects you better than a third server.

## Try it

A drawing tells you what **should** happen. Only an attempt tells you what does. Choose a quiet hour, tell everybody, and switch off one server. Does anybody notice? Does the alarm come? How long does it take?

Begin in a test environment, and never start with the most dangerous part. Large companies do this regularly, even automatically. It is called **chaos engineering**. For the beginning, one planned attempt every few months is already more than most do.

## New parts bring new points

Sometimes the cure is another illness. You add a load balancer so that a server may fail, and now the load balancer is alone. You add a system that decides which database is the primary, and one day it is this system that fails.

So after each change, do the method again. And remember that every part that you add must be understood by somebody. A simple system that is down once a year for an hour can be better than a complicated one that nobody can repair.

## Common mistakes

- **Counting machines.** Two servers in one building with one power line are one.
- **A second one that was never used.** Without practice, it is a hope.
- **Looking only at the technology**, and not at accounts, dates and people.
- **Doubling everything.** It costs money and attention, and makes the system harder to understand.
- **No room to spare.** If two out of three servers cannot carry the load, all three are a single point of failure together.

## Summary

- Cross out each part and ask whether people can still do the most important thing.
- Look at accounts, dates, places, people and backups too.
- Double it, do without it, or accept it on purpose.
- Begin with what is cheap and likely.
- Practise the failure, because only then do you know.

## Check yourself

> [!QUESTION] Your three servers run in the same building. Is there a single point of failure?
>
> - [ ] No, because there are three
> - [x] Yes, the building with its power and network
> - [ ] Only if they have the same operating system
>
> Copies help only against failures that do not hit all of them. A power cut in this building stops all three.

> [!QUESTION] Only one colleague has access to the domain. Why does this belong on the list?
>
> - [x] If they cannot be reached, nobody can repair a problem with the domain
> - [ ] Because the domain then becomes more expensive
> - [ ] Because DNS allows only two people
>
> People and accounts are parts of the system too. A second person with access costs nothing and removes the risk.

> [!QUESTION] You have a second database that has been waiting for a year. What do you know about it?
>
> - [ ] It will take over when it is needed
> - [ ] It is faster, because it has had nothing to do
> - [x] Not much, until you have tried the switch
>
> Settings change, disks fill up, and access expires. Only a practised failover shows whether it works and how long it takes.

> [!QUESTION] A small club has one server and a daily backup that has been tested. Is that a bad design?
>
> - [ ] Yes, every system needs two servers
> - [x] No, if the club knows and accepts what a failure means
> - [ ] No, because one server never fails
>
> It is a decision that fits the requirements. More machines would cost money and work, for a break that the club can live with.

**Next:** you know the parts and their weak points. To design something, you still need numbers: [Back-of-the-Envelope Estimates](/en/system-design/back-of-the-envelope/).

**Read more:** Google's free books on [site reliability](https://sre.google/sre-book/table-of-contents/) tell many stories of real failures.
