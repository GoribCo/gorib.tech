---
title: "Golden Paths: Make the Safe Way the Easy Way"
description: "A rule in the wiki says: scan every image, set limits, no passwords in the code. Hardly anybody follows it. A template that already does all this is used by everybody. How to build one, and how to keep 60 copies of it up to date."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud-devops, platform-engineering, templates, developer-experience]
draft: true
---

In the wiki, there are 34 rules for new services. Limits, health checks, scanned images, no root, logs as JSON, an alarm. Good rules, all of them. Of the last ten services, none keeps all of them, and nobody did it with bad intentions. Whoever has to deliver on Thursday copies the pipeline of the neighbours, gaps included.

You can write a 35th rule. Or you can make sure that the copied thing is **right**.

A *golden path* is a prepared way for a frequent task, in which everything that is right is already built in. Whoever takes it is faster **and** safer. This is the trick: not "please be careful", but "here it is easier".

## Path, not cage

Spotify, where the name comes from, understands by it: the way that is supported and that is recommended. Not the only one.

| Golden path | Rule |
|---|---|
| "Go this way, and we will help you" | "You must" |
| Voluntary, because it is better | Compulsory |
| Covers the usual case | Applies to all |
| You may leave it, and then carry the responsibility | There are no exceptions |

Whoever leaves the path does more themselves: updates, on-call duty, evidence. That is fair, and it is written down beforehand. The few things that are really compulsory belong in [Policy as Code](/en/cloud-devops/policy-as-code/), as a check, independent of the path.

## What belongs in it?

Take **one** task from beginning to end. "A web service that other services call" is a good first one. In the path, everything is included that a good service needs, and that is always forgotten:

```mermaid title="Everything that would otherwise be a rule is already in it"
flowchart LR
  A["Template<br/>'web service'"] --> B["Code with<br/>health check,<br/>logs, metrics"]
  A --> C["Pipeline with<br/>tests, scan,<br/>signature"]
  A --> D["Operation with<br/>limits, 2 instances,<br/>no root"]
  A --> E["Dashboard,<br/>2 alarms,<br/>owner entered"]
  A --> F["Short guide:<br/>start, release,<br/>roll back"]
```

At the end there is **something running**, not an empty folder: `GET /hello` answers, in the test environment, with a dashboard. The team then exchanges `hello` for its own thing. Whoever sees something work after ten minutes stays with it.

And leave out what not **everybody** needs. An example with a database, queue, cache and login in the template means that everybody first deletes for an hour.

## The real problem: day 100

Creating it is simple. After a year, there are 60 services from the template. Then you find a mistake in the pipeline. Now there are 60 copies with the same mistake, and the template is already different.

So decide for **every** part whether it is copied or referred to:

| Part | How | Reason |
|---|---|---|
| Example code | **Copy** | Belongs to the team from now on, and may change |
| Pipeline | **Refer to it** (reusable workflow) | You repair it in one place |
| Settings for operation | **Refer to it** (chart or module with a version) | The same |
| Base image | **Refer to it** | Security updates for everybody |
| Logging, metrics | **Library** | An update by a normal bot |

The pipeline in the service is then only a few lines:

```yaml title=".github/workflows/deliver.yml"
name: Deliver
on:
  push:
    branches: [main]
  pull_request:

jobs:
  deliver:
    uses: example-org/platform/.github/workflows/web-service.yml@v3
    with:
      service: price-calculator
    permissions:
      contents: read
      id-token: write
```

The 200 lines behind it lie with you. A new check goes into `v3`, and all 60 have it with their next push.

### Which version?

- **`@v3`, a tag that moves along:** repairs arrive by themselves. But if you break something, it breaks for 60 teams at once. So try it out beforehand with a few services of your own, and then release it in stages.
- **A fixed version, and a bot suggests updates:** safer, but some stay behind. Then you need a list: who is still using `v1`?

For breaking changes, there is always a new main version, and the old one gets an end date. ([Breaking Changes](/en/programming/breaking-changes/)) And for what has been copied, small automatic pull requests to all repositories help. ([Large-Scale Refactoring](/en/programming/large-scale-refactoring/))

## Good error messages are part of the path

If a check fails, that is the moment when people decide whether they like the platform:

```text
Bad:   Error: policy violation CKV_K8S_13

Good:  The container has no memory limit. If it needs too much, it can
       take others on the same machine down with it.
       Repair: in service.yml set  size: small   (512 MB) or  size: medium  (1 GB)
       Why and how much: https://platform.example.com/size
```

What, why, how, where. If the same question appears in the chat three times, a message is missing.

## How many paths?

Few. Each one has to be maintained. Usually, three or four cover almost everything:

1. Web service or API
2. Worker that reads from a queue
3. Job that runs regularly
4. Website

In **one or two** languages, namely those in which most of your services are written. If you have five languages, that is not a problem of the templates, but a conversation about [who looks after what](/en/system-design/architecture-reviews/).

When does a new one come? When the third team builds the same thing on its own. And if nobody has used one for half a year, remove it.

## Do not only think of the beginning

The start of a service happens once. These things happen every week, and are often a better first path:

- Add a database
- Create a new secret and exchange an old one
- Bring a change into production and back again
- Look for a mistake in production
- Give a new colleague access
- **Switch off a service**, with everything that belongs to it. Hardly anybody builds this path, and everybody needs it.

## How do you know that it is good?

- **Share** of new services that take the path. Under two thirds? Ask the others why not.
- **Time** until the first deployment. Measure it with somebody new.
- **How many** still use the current version of the pipeline?
- **Fewer findings** in security scans for services on the path. That convinces management.
- Which parts do teams **change** immediately after creating it? They are wrong in the template.

And the best sign: teams make pull requests **to the template**. Then it no longer belongs only to you.

## Existing services

The path is not only for new ones. For the 80 old ones, do not demand a move. Offer **parts**: the pipeline alone can often be exchanged in half an hour. Show each team on a small overview what it would gain: "3 of 6. What is missing: scan, alarm, limits. The pipeline gives you two of them."

But be careful with public rankings. They make people fulfil the points, and not make the service better. Show it to the team, and not to all the bosses.

## Common mistakes

- **Copying everything**, and never being able to update it.
- **A template with everything that is possible.**
- **Making it compulsory before it is good.**
- **Only the beginning**, and nothing for everyday life.
- **Ten paths**, none of them maintained.
- **Error messages with a code** and without a repair.

## Summary

- A golden path makes the right way the simplest one. That works better than a rule.
- It leads from nothing to something running, with everything that is usually forgotten.
- Copy only what belongs to the team. Refer to the rest, so that you can repair it once for all.
- Few paths, well maintained, and also for everyday tasks and for switching off.
- Whoever leaves it may do so, and carries the responsibility.

## Check yourself

> [!QUESTION] What is the difference between a golden path and a rule?
>
> - [ ] The path is stricter
> - [x] The path is chosen because it is easier, and may be left
> - [ ] There is none
>
> Rules need control. A better way needs none. The few really compulsory points are checked separately.

> [!QUESTION] The pipeline in 60 services was copied from the template. It has a security hole. What would have been better?
>
> - [ ] A longer template
> - [x] The services refer to one common pipeline with a version
> - [ ] Informing all the teams by email
>
> Then you repair one place. With 60 copies, you need 60 changes, and some always get forgotten.

> [!QUESTION] What should exist at the end of the path "new web service"?
>
> - [x] A small service that is already running and answers, with a dashboard and alarms
> - [ ] An empty repository with a guide
> - [ ] A ticket to the platform team
>
> The team begins with something that works, and changes it step by step. From the first minute, everything important is there.

> [!QUESTION] A team wants to use a completely different language. What is a reasonable answer?
>
> - [ ] It is forbidden
> - [ ] We will build a path for it immediately
> - [x] You may, and then you look after operation, updates and evidence yourselves
>
> The path is an offer with support. Whoever leaves it knows the price beforehand. If three teams come with it, a new path is worth it.

**Next:** a few things are not voluntary. How do you check them without annoying anybody? [Policy as Code](/en/cloud-devops/policy-as-code/).

**Read more:** [What is Backstage?](https://backstage.io/docs/overview/what-is-backstage), the framework in whose surroundings the idea of the golden path became known.
