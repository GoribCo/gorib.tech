---
title: "Chaos Engineering: Break Things on Purpose, Safely"
description: "The second database takes over by itself if the first one fails. Has anybody ever seen it? How to find out on a Tuesday morning, with a hypothesis, a limit and an off switch."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud-devops, sre, reliability, testing]
draft: true
---

In the drawing of the architecture, there are two databases, and the text says: "If one fails, the other takes over." It has been there for two years. Then the first one fails, on a Saturday night. The second one takes over, exactly as planned. Only the app keeps the old address for 15 minutes, because somebody once set a cache like that.

Everything that has never been tried out is a **claim**. Chaos engineering means: we check these claims, on purpose, on a weekday, with everybody awake, before reality does it on a Saturday.

It sounds like destruction. It is the opposite: a careful experiment.

## An experiment has five parts

```mermaid title="Without a hypothesis, it is only breaking things"
flowchart LR
  A["1. What is<br/>normal?"] --> B["2. Hypothesis"] --> C["3. Small<br/>disturbance"] --> D["4. Observe,<br/>stop if needed"] --> E["5. Learn<br/>and repair"]
  E --> B
```

Written down, on one page:

```markdown title="experiment-07.md"
# Payment service loses one of three instances

Normal:        99.9 % of payments succeed, 95 % in under 400 ms
Hypothesis:    If one instance dies, customers notice nothing.
               After 60 seconds, there are three again.
Disturbance:   Delete one pod, Tuesday 10:30
Limit:         Only this one. Only one region.
Stop if:       Success under 99 % for 1 minute, or somebody is uneasy
Off switch:    `kubectl scale deployment payment --replicas=6`, done by Amina
Present:       Payment team, on-call person. Support is informed
Result:        …
```

The **hypothesis** is the most important line. It has to be something that customers notice, and not "the pod restarts". And if you already know that it will go wrong, then you do not need an experiment. Repair it first.

"Somebody is uneasy" is meant seriously as a reason to stop. Nobody has to justify it.

## Begin on paper

The first experiment needs no software. Sit down together for an hour, with the drawing, and somebody says: "The queue is gone. What happens?" Everybody writes down **alone** what they expect. Then compare.

Usually there are three different answers. This is already the finding. Often you find the first five gaps without having touched anything:

- "Then the orders wait." – "Where?" – "Hm."
- "I would look at the dashboard." – "It runs on the same cluster."
- "Tomás knows how to do it." – "Tomás is on holiday."

This is called a *game day* or a *tabletop exercise*, and it is the cheapest form with the best return.

## From small to real

| Stage | Where | Example |
|---|---|---|
| 1 | On paper | "What if …?" |
| 2 | Automatic test | The other service answers slowly or with errors |
| 3 | Test environment | Switch off an instance under load |
| 4 | Production, very small | One instance, at quiet times, everybody present |
| 5 | Production, regularly | Automatically, during working hours |

Is production really necessary? The test environment has different data, no real load, and other settings. Some things only show up in production. But stage 4 only comes when stage 3 no longer brings surprises, and if you have a [rollback](/en/cloud-devops/canary-and-feature-flags/) and good [observation](/en/backend/observability/). Many teams get most of the benefit from stages 1 to 3, and that is perfectly fine.

## What to try out?

Not at random. Begin with what has **already happened** once, and with what hurts the most. Good candidates:

- **An instance dies.** The simplest one.
- **A dependency is slow.** Not gone, but slow! That is much nastier, because everything waits. An answer after 30 seconds brings down more systems than no answer at all. ([Timeouts](/en/system-design/circuit-breaker/))
- **A dependency returns errors**, 20 % of the time.
- **The database changes over** to the second one.
- **A whole zone is gone.**
- **The cache is empty.** Does the database survive that?
- **A certificate expires**, in the test environment, by a changed clock.
- **DNS does not answer.**
- **The disk is full.**
- **A person is missing.** The colleague who knows everything is "not reachable" for two hours. Often the most instructive experiment of all.

## A simple tool

For "slow", you need no platform. A small proxy in between is enough. Toxiproxy, for example, is made for this:

```bash
toxiproxy-cli create --listen 0.0.0.0:15432 --upstream postgres:5432 db
toxiproxy-cli toxic add --type latency --attribute latency=2000 db   # 2 seconds slower
# run the tests, observe, and then:
toxiproxy-cli toxic remove --toxicName latency_downstream db
```

The app connects to port 15432 instead of directly. This fits in a test of the CI. In Kubernetes, Chaos Mesh and LitmusChaos do similar things as a resource, with a time limit, and the large clouds have services of their own for it.

If you use a tool: whoever may use it can switch off production. So it needs rights, a log and a fixed limit, like every other powerful tool.

## Safety first

Rules that apply without exception:

1. **Do not begin if something is already broken**, or if the [error budget](/en/cloud-devops/slos-and-error-budgets/) for the month has been used up.
2. **Limit the damage:** one instance, 1 % of the users, one region.
3. **A time limit.** The disturbance ends by itself, even if your laptop crashes.
4. **The off switch is tried out beforehand.**
5. **In working hours**, not on Friday afternoon, and not before a public holiday or a sale.
6. **Announced.** Support and the on-call person know about it. Later, you can leave out part of the announcement, but never at the beginning.
7. **Nothing that cannot be undone.** Do not delete data. Do not send real emails or payments.

In industries such as health or banking, clarify beforehand what is permitted. Some even **demand** such tests by law, with rules about how.

## What do you do with the result?

- **The hypothesis was right:** great. You now know something that you only believed before. Write it down, with a date. In half a year, again, since the system will have changed.
- **It was wrong:** even better! You found it on a Tuesday at 10:30. Treat it like a real failure: what, why, what do we change, who, by when? And then **repeat the same experiment**. Only then is it finished.

An experiment whose finding nobody repairs is only a disturbance. So never plan more experiments than you can repair findings.

When something has been confirmed a few times, automate it. Then it is no longer an experiment, but a [test](/en/programming/testing-your-code/).

## Convincing others

"We want to break production" gets a no. Better:

- Begin with a failure that **really happened**: "Would we survive that today? Let's try it in the test environment."
- Speak of *exercises*, like fire drills. Nobody believes that a fire drill is there to burn down the house.
- Show the first finding: "The failover took 15 minutes instead of one. Now it is 40 seconds."

And praise those who find something. If the team whose service failed is embarrassed afterwards, there will be no second experiment. ([Blameless Postmortems](/en/cloud-devops/blameless-postmortems/))

## Common mistakes

- **Starting without a hypothesis**, "to see what happens".
- **Straight into production**, because Netflix does it.
- **Only switching off instances**, and never making anything slow.
- **No off switch**, or one that nobody has tried.
- **Findings that nobody repairs.**
- **Surprising colleagues.**

## Summary

- What has never been tried is a claim. Check it while everybody is awake.
- An experiment has a normal state, a hypothesis, a small disturbance, a limit and an off switch.
- Begin on paper, then in tests, then in the test environment, and only then perhaps in production.
- Slow is often worse than gone. And also practise without the most important person.
- Repair the finding, and repeat the experiment.

## Check yourself

> [!QUESTION] What makes an experiment different from simply switching something off?
>
> - [ ] It happens at night
> - [x] There is a hypothesis about what customers will notice, and a limit
> - [ ] It needs a special tool
>
> Without an expectation, you cannot be surprised, and without a limit, it is a failure.

> [!QUESTION] You already know that the app does not survive a failure of the cache. What do you do?
>
> - [ ] Carry out the experiment in order to prove it
> - [ ] Hope that it does not happen
> - [x] Repair it first, and then check with an experiment
>
> An experiment is to bring new knowledge. A known gap only costs your customers something.

> [!QUESTION] Which disturbance usually brings systems down more than people expect?
>
> - [x] A dependency that answers very slowly
> - [ ] A dependency that immediately returns an error
> - [ ] A server with an old operating system
>
> With an immediate error, it goes on. While waiting, connections and memory fill up, until your own service also no longer answers.

> [!QUESTION] The error budget for this month is used up. An experiment in production was planned for today. What now?
>
> - [ ] Carry it out, planned is planned
> - [x] Postpone it, or do it in the test environment
> - [ ] Only do half of it
>
> The customers have already had enough trouble this month. An exercise must not add to it.

**Next:** you know how to run systems. How do you make it easy for 20 teams? [Internal Developer Platforms: What to Build First](/en/cloud-devops/internal-developer-platforms/).

**Read more:** the [Principles of Chaos Engineering](https://principlesofchaos.org/), one page.
