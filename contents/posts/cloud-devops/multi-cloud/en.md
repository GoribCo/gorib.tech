---
title: "Multi-Cloud: Reasons For and Against"
description: "'We must not depend on one provider.' That sounds sensible, and often doubles the work. What kinds of multi-cloud there are, which reasons hold, and how to stay movable without running everything twice."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud-devops, cloud, architecture, strategy]
draft: true
---

After a large failure at a cloud provider, the question comes in every company: "Why are we only with one? If we had two, that wouldn't have happened." A year later, there are two. Now half of the team knows one and half the other. There are two kinds of rights, two networks, two bills. And at the next failure, the shop is down again, because the login ran only in one of them.

Multi-cloud can be right. But the word means at least four different things, and only one of them helps against a failure.

## Four kinds

```mermaid title="From common and harmless to rare and expensive"
flowchart LR
  A["1. Different<br/>things in<br/>different places"] --> B["2. Every product<br/>in one cloud,<br/>but not all the same"] --> C["3. Reserve in<br/>the second<br/>cloud"] --> D["4. One product,<br/>running in both<br/>at once"]
```

1. **Different things:** the app runs at A, the analysis at B, email from C. Almost every company does this already, without calling it that.
2. **By product:** the purchased company is at B, and stays there. Two worlds, that hardly touch.
3. **Reserve:** normally at A. At B, there are copies of the data and a way to start there.
4. **Both at once:** the same service in two clouds, all the time.

From left to right, the costs rise steeply. Whoever says "We are doing multi-cloud" should say which one.

## Reasons that hold

- **Customers or laws demand it.** Some countries have only one large provider, some authorities want a certain one, and some customers pay you to run in **their** cloud. Banks in the EU must have an exit plan for important providers.
- **One is really better** at something that is important to you. A certain AI chip, an analysis service, a region.
- **You took over a company.** Then you have it already.
- **Negotiating power** with very large bills. It has to be credible, though: whoever never could leave has no pressure.
- **The provider itself is a risk**, for political or legal reasons, or since it could block your account.

## Reasons that often do not hold

**"For reliability."** Within one cloud, there are several zones and regions, with separate power, network and control. Few services use even these properly. Two regions in one cloud give you most of the reliability, for a fraction of the effort. And most failures come from **your own** changes. With a second cloud, there are twice as many of them.

An exception that is really important: the **backup**. A copy at another provider protects against a blocked account and a deletion from above. This costs little, and is the most sensible piece of multi-cloud for many companies.

**"Against lock-in."** Sensible as a thought, but calculate. What would moving cost, and how likely is it? If it costs 6 months and has a probability of 5 % in ten years, then you may spend very little each year in order to prevent it. Many pay more for independence than the dependence would ever have cost.

**"To always take the cheapest."** Moving data out costs money, and discounts exist for large quantities at **one** provider. By dividing it up, you often lose more than you gain.

## What it really costs

- **Knowledge twice.** Rights, networks, limits and faults are different, even if it is called the same. This is the largest item.
- **The smallest common denominator.** Whoever wants everything to be the same in both only uses what both have, and builds the rest themselves. You pay for a sports car and drive in first gear.
- **Data transfer.** Between clouds, every gigabyte leaving costs money, and time as well.
- **Security doubled.** Two sets of rules, two places in which somebody can make a mistake.
- **Tools in between**, that hide both. They are one more dependency, and rarely hide everything.

## Look at the data

Programs are easy to move: a container runs everywhere. **Data** is heavy. A database of 20 TB does not move in an hour, and if it is written to in two clouds at the same time, you have all the problems of [distributed data](/en/system-design/consistency-models/) with 20 to 50 milliseconds in between.

So with every plan, ask first: **where is the truth, and what happens to it if the connection breaks?** Many beautiful drawings end at this question.

## Movable, without running twice

This is the useful middle way for most. You run in **one** cloud, but build so that a move would be a project, and not a disaster:

| Layer | Movable | Bound |
|---|---|---|
| Program | Container | Functions with special triggers |
| Database | PostgreSQL as a managed service | A database that only this provider has |
| Files | S3-compatible interface | – |
| Infrastructure | Terraform or OpenTofu. (Not the same files, but the same way of working) | Clicked together |
| Login of services | OIDC | Keys of the provider |
| Observation | OpenTelemetry | An agent of the provider |
| Queue | Kafka protocol, or a thin layer of your own | Special functions deep in the code |

And then **decide deliberately**: "Here we take the special service, because it saves us four months. Moving away would cost about two." In a [decision record](/en/system-design/architecture-decision-records/). Being tied down is not bad. Being tied down **without knowing it** is.

What does not help: wrapping everything in layers of your own, "so that we can change". This wrapper is written for a move that usually never comes, has mistakes, and is learned by nobody outside. Only put a thin one where it is cheap.

> [!TIP]
> Once a year, spend a day on the question "What would we do if we had to leave in 6 months?" Write down the order, the difficult parts and the estimated effort. This exit plan costs one day. A second cloud costs you every day.

## If you do it

If there is a real reason:

1. **One** product, and not everything.
2. A clear **boundary**: what does each do? Few connections between the two, best only by an API or events.
3. **One** login, **one** place for logs, **one** pipeline, **one** way of naming, across both.
4. People for both. At least three per cloud who can really do it, because of on-call duty.
5. For a reserve: **try it out**. A reserve that has never carried any traffic is a hope with a bill. ([Disaster Recovery](/en/cloud-devops/disaster-recovery/))
6. And for active in both: only what has **no state**, or where the data may differ for a while.

Look out for hidden common points: DNS, login, the pipeline, a certificate provider, the registry. If one of them only exists once, then the whole thing only exists once.

## What do you say to management?

After the big failure in the news:

> "We were down for 3 hours. A second region would cover almost all such cases, costs about 20 % more, and would be ready in a quarter. A second cloud would cover the rest, that is, a failure of the whole provider, costs roughly double in people and takes over a year. My suggestion: the region now, plus a copy of the backups at another provider next month."

Numbers for your company belong there, and not these. But the form is right: cases, costs, time, suggestion.

## Common mistakes

- **Multi-cloud against failures**, without having used two regions.
- **Both clouds with half the knowledge.**
- **Writing layers of your own over everything.**
- **Forgetting the data**, and what it costs to move it.
- **A reserve that has never been tested.**
- **Using special services without noticing it.**

## Summary

- Multi-cloud means four things. Say which one you mean.
- Good reasons are customers, laws, a really better service, or an acquisition. Reliability is usually solved by regions.
- The largest cost is knowledge, and the largest obstacle is data.
- Stay movable with open interfaces, and accept ties deliberately, with an estimate.
- A copy of the backups elsewhere and an exit plan are cheap and make sense for almost everybody.

## Check yourself

> [!QUESTION] Your shop runs in one zone of one region. After a failure, somebody demands a second cloud. What do you suggest?
>
> - [ ] Yes, immediately
> - [x] First several zones, then perhaps a second region
> - [ ] Change the provider
>
> This covers almost all failures at a fraction of the effort. A second cloud is the last step and not the first.

> [!QUESTION] What is the cheapest sensible part of multi-cloud for most companies?
>
> - [ ] The same service in two clouds
> - [ ] A layer over all the services
> - [x] A protected copy of the backups at another provider
>
> It protects against a blocked account and against deletion from above, and causes hardly any work.

> [!QUESTION] What makes a move between clouds the most difficult?
>
> - [x] Large and constantly changing data
> - [ ] The containers
> - [ ] The names of the services
>
> Programs can be started elsewhere in minutes. Terabytes have to be transferred, kept in step and switched over at one moment.

> [!QUESTION] When is it fine to use a service that only one provider has?
>
> - [ ] Never
> - [x] If you know the benefit and the estimated effort for a move, and decide it deliberately
> - [ ] Always, moving never happens
>
> Being tied down is a price, like others. It is only bad if nobody has ever looked at it.

**Next:** from the very large to a single machine. It is slow, and nobody knows why. [Linux Performance: CPU, Memory, Disk and Network](/en/operating-systems/linux-performance/).

**Read more:** [Multi-Region](/en/system-design/multi-region/), on what already becomes difficult within one cloud.
