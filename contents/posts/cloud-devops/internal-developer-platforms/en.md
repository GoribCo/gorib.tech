---
title: "Internal Developer Platforms: What to Build First"
description: "Eleven tickets before a new service is live. Then somebody buys a portal, and it is eleven tickets with a nice start page. How to build a platform that teams use voluntarily, beginning with one page of text."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud-devops, platform-engineering, developer-experience, teamwork]
draft: true
---

A team wants to put a new small service online. It needs a repository, a pipeline, a database, a domain, a certificate, access, monitoring, a place for passwords. That is eleven tickets with four teams. Three weeks later, the service is online. The code took two days.

Next door, there is no such trouble: every team does everything itself. There, there are nine kinds of pipelines, and on Monday morning, nobody knows which of them still uses the old, insecure image.

An *internal developer platform* is the way between these two. Teams get what they need **themselves**, without a ticket, and still it is done well. It is not a product that you buy. It is a **service for colleagues** that you look after.

## Whom does it help?

Think of the effort in the head. A developer who has to know their subject, the code, Kubernetes, network, Terraform, monitoring and security rules at the same time does nothing properly. A platform takes away what does not belong to their task.

The measure is therefore simple: **can a team get from the idea to production without waiting for another team?**

And the other question: do you need one at all? With three teams, an hour of conversation a week is cheaper than a platform. The rough sign: if more than about five teams solve the same problems again and again, or if you are permanently the bottleneck, it is worth it. Before that, a good template is enough.

## Do not begin with the portal

The most frequent mistake: beginning with what can be seen. A portal with a logo, a list of all services, coloured tiles. Behind it, there are still the eleven tickets.

```mermaid title="Build from the bottom up"
flowchart TB
  P["Portal<br/><i>nice, comes last</i>"] --> A["Interface<br/>command, file or API"]
  A --> G["Golden paths<br/>templates for the usual case"]
  G --> C["Capabilities<br/>build, run, database, observe, secrets"]
  C --> I["Infrastructure<br/>cloud, clusters, network"]
```

The value lies in the middle. The portal shows it, and does not replace it.

## The first thing: look

Before you build anything:

1. **Accompany** a team that is putting something new online. Write down every waiting time and every question. One day of watching is worth more than a survey.
2. Ask five teams: "What stopped you last week?"
3. Look in the tickets: what is asked for the most?

From this comes a list. Take the **one** that costs the most time altogether. Often it is not what you expected: not Kubernetes, but the way to a test database with useful data.

## The thinnest platform that helps

This expression comes from the book *Team Topologies*: the *thinnest viable platform*. In the smallest case, it is **a page of text**:

> **A new service, in one hour**
> 1. Copy this template. 2. Change the name in `service.yml`. 3. Push. It will be at `name.test.example.com`. 4. For production: this command. 5. Questions: #platform, we answer within 2 hours.

Behind it, a person may still do half by hand! You see whether anybody uses it before you build it. Then replace one part after another by automation, always the one that is currently the most annoying.

## The interface

What does the team write? As little as possible, and only what **it** knows:

```yaml title="service.yml"
name: price-calculator
team: checkout
type: web              # web, worker or job
port: 8080
size: small
public: false
needs:
  - postgres: small
alerts: "#checkout-alarms"
```

No replicas, no network rules, no labels. From these lines, the platform creates everything else: deployment, database, access, dashboard, alarms, backup. ([Golden Paths](/en/cloud-devops/golden-paths/) shows what is in there.)

Two things are important here:

- **A way out.** 90 % fit into the template. For the rest, there must be a way to add something of your own or to go completely your own way. Otherwise, teams build secret paths around you.
- **It stays visible.** Whoever wants to know what is really created can look. Magic is great until it breaks at 3 a.m.

Whether behind it there are Helm charts, Terraform modules or operators such as Crossplane is your business, and may change. The team does not notice it, and that is the point.

## It is a product

The difference between a platform and "the infrastructure team with a new name" lies in how you work:

- **Users**, whom you know by name, and whom you talk to every week.
- **Voluntary.** This is hard, but healthy: if teams do not choose it, it is not good enough. Mandatory are only a few things (security, costs), and best where they are checked anyway: in the pipeline.
- **A plan** that everybody can see, and a "no" with a reason.
- **Documentation** with an example that works.
- **Support:** where, who, how quickly?
- **A promise** about availability. If the platform is down, everybody stands still. It is the most important service in the company.
- **Announced changes.** Breaking 40 teams is worse than breaking 40 customers, since they sit next door.

And somebody has to decide what is built. A platform without this person becomes a collection of what engineers find interesting.

## Measure

Not the number of features or services. But:

| Question | How |
|---|---|
| How long until something new is live? | From the first commit to production, with a **new** person |
| How often do teams have to wait for others? | Tickets per team per month |
| Who uses it voluntarily? | Share of teams and services |
| Are they satisfied? | Three questions every quarter |
| Is delivery getting better? | How often, how quickly, how often something breaks |

Do the first one yourself regularly: put an empty service online, as if you were new. With a stopwatch. It is humbling.

## Buy or build?

Ready parts exist for almost everything. Backstage, an open framework from Spotify, is the best-known portal. But it is a **framework**, not a finished product: you need people who write and update plugins. For small teams, that is often too much. There are also finished portals to buy, and platforms that bring everything with them.

A rule: buy or use what is the **same for all companies** (run containers, collect logs, store secrets). Build only what connects them for **your** teams. That is often surprisingly little: a template, a command, some glue.

## And AI assistants

They change who uses the platform. If an assistant puts a service online, it needs the same as a new colleague: a clear interface, good descriptions, helpful error messages and limits that it cannot exceed. Whoever has built a clean platform for people is almost finished. Whoever has eleven tickets will not be helped by an assistant either.

## A plan for the first half-year

1. **Month 1:** watch, count, choose one topic. **One** team as a partner.
2. **Month 2:** a page of text and a template, half by hand.
3. **Month 3:** the partner team puts something real online with it. Repair everything that annoyed them.
4. **Month 4:** a second, **different** team. What does not fit?
5. **Months 5 and 6:** automate the most annoying steps. Offer it to others. Let the first team report on it, not you.

## Common mistakes

- **Beginning with the portal.**
- **Building for a year without users**, and then making it mandatory.
- **Hiding everything**, without a way out.
- **Passing on every setting**, so that the YAML file is as long as before.
- **A platform for three teams.**
- **Doing nothing but tickets** and calling it a platform.

## Summary

- A platform lets teams get to production without waiting for others, and still safely.
- Watch first, then solve the one most expensive problem.
- The thinnest version is a page of text and a template. The portal comes last.
- The interface contains only what the team knows. There is a way out, and nothing is hidden.
- Treat it as a product: users, voluntary, support, a promise and measurement.

## Check yourself

> [!QUESTION] What do you begin with?
>
> - [ ] With a portal that lists all the services
> - [x] With watching where teams really lose time
> - [ ] With a new Kubernetes cluster
>
> The most expensive problem is often somewhere other than expected. A portal in front of slow processes only makes them prettier.

> [!QUESTION] What belongs in the file that a team has to write?
>
> - [ ] Everything that Kubernetes knows, to be flexible
> - [ ] Nothing, the platform guesses
> - [x] Only what the team itself knows: name, type, size, what it needs
>
> Everything else is the job of the platform. For special cases, there is a way out.

> [!QUESTION] Teams do not use your platform. What does that say?
>
> - [x] It does not solve their problem well enough, so talk to them
> - [ ] It must be made mandatory
> - [ ] The teams do not understand it
>
> Voluntary use is the most honest measurement. Compulsion makes the number go up, and the problem invisible.

> [!QUESTION] How do you best measure whether the platform is good?
>
> - [ ] By the number of its functions
> - [x] By how long a new person needs until something of theirs is live
> - [ ] By the number of clusters
>
> That contains everything: documentation, access, templates, waiting times. And you can try it yourself at any time.

**Next:** the heart of the platform are the ways that are prepared. [Golden Paths: Make the Safe Way the Easy Way](/en/cloud-devops/golden-paths/).

**Read more:** the [CNCF whitepaper on platforms](https://tag-app-delivery.cncf.io/whitepapers/platforms/).
