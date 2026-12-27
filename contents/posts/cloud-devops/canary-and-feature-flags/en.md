---
title: "Canary Releases and Feature Flags"
description: "First 5 percent of the users, then everybody. Two tools that are often confused, a flag function of ten lines, and how a release stops by itself when errors increase."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, releases, feature-flags, canary]
draft: true
---

All tests are green, the review is done, and the new version goes live. Four minutes later, the phone rings: nobody can pay any more. For **all** customers, for four minutes, plus the time to go back.

No test finds everything. The only environment that is exactly like production is production. So the question is not "how do we prevent every mistake?", but: **"How many people notice it, and for how long?"**

There are two tools for this, and they solve different problems:

| | Canary release | Feature flag |
|---|---|---|
| Decides about | A new **version** of the program | A single **function** in it |
| Divided by | Share of the requests | Person, customer, country |
| Going back | Send traffic to the old version | Switch off, in seconds |
| Who operates it | Operations, or it runs by itself | Often the product team |

You need [Zero-Downtime Deployments](/en/cloud-devops/zero-downtime-deployments/).

## Canary: first a few

The old and the new version run side by side. At first, the new one gets 5 % of the requests. If its numbers are good, 25 %, 50 %, everything. If not, back to 0.

```mermaid title="Look at every step, before the next one"
flowchart LR
  A["5 %"] --> C1{"Errors,<br/>times ok?"}
  C1 -- "yes" --> B["25 %"] --> C2{"ok?"} -- "yes" --> D["100 %"]
  C1 -- "no" --> Z["0 %, investigate"]
  C2 -- "no" --> Z
```

In Kubernetes, with the [Gateway API](/en/cloud-devops/kubernetes-networking/), the division is two lines:

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: shop }
spec:
  parentRefs: [{ name: public }]
  hostnames: [shop.example.com]
  rules:
    - matches: [{ headers: [{ name: x-canary, value: "yes" }] }]
      backendRefs: [{ name: shop-canary, port: 80 }]
    - backendRefs:
        - { name: shop-stable, port: 80, weight: 95 }
        - { name: shop-canary, port: 80, weight: 5 }
```

We sent 600 requests: 570 got the old version, and 30 the new one. With the header `x-canary: yes`, you always reach the new one. So your team can try it out in production, before the first customer sees it.

Note that this divides **requests**, and not people. The same person can get the old and the new version one after the other. Both must therefore get along: the same database, the same cookies, the same API.

### By itself

Nobody wants to look at charts for 40 minutes. **Argo Rollouts** or **Flagger** do it:

```yaml title="The steps of an Argo Rollout (excerpt)"
strategy:
  canary:
    steps:
      - setWeight: 5
      - pause: { duration: 10m }
      - analysis: { templates: [{ templateName: shop-errors }] }
      - setWeight: 25
      - pause: { duration: 10m }
      - setWeight: 50
      - pause: { duration: 10m }
```

```yaml title="What counts as good"
metrics:
  - name: error-ratio
    interval: 1m
    count: 5
    failureLimit: 1
    successCondition: result[0] < 0.01
    provider:
      prometheus:
        address: http://prometheus.monitoring:9090
        query: |
          sum(rate(http_requests_total{app="shop", version="2", status=~"5.."}[5m]))
          / sum(rate(http_requests_total{app="shop", version="2"}[5m]))
```

If more than 1 % of the requests to the new version fail, everything goes back, at night too, without anybody waking up.

### What do you compare?

- Error rate and response time, **the new one with the old one at the same time**, and not with yesterday.
- A number of the **business**: completed payments. A version can answer without an error, and still have a button that cannot be clicked.

And do the calculation: with 200 requests an hour, 5 % are ten. In ten requests, you see nothing. With little traffic, take a larger share, or wait for longer. A canary needs traffic to be useful.

## Feature flags: is it switched on?

The code goes live, but does nothing yet:

```js
if (isOn(flags.newCheckout, user.id)) return newCheckout(cart)
return oldCheckout(cart)
```

With this, **delivering** and **switching on** are two separate things. The code can go to production every day, half finished too. It is switched on when the product team, the support and the advertising are ready.

A simple function, without a service:

```js title="flag.js"
import { createHash } from 'node:crypto'

// Always the same answer for the same person, without storing anything
export function isOn(flag, userId) {
  if (flag.off) return false
  if (flag.people?.includes(userId)) return true
  const hash = createHash('sha256').update(`${flag.name}:${userId}`).digest()
  return hash.readUInt32BE(0) % 100 < flag.percent
}
```

The trick is the hash: the same person always gets the same answer, and nothing has to be stored. We tried it with 10,000 people:

```text
5 %:  494 people      20 %: 1996 people
all of the 5 % are still in it at 20 %: true
```

So whoever has seen the new thing does not lose it when you increase the share. And because the **name** of the flag goes into the hash, it is not the same people every time who have to try everything.

For this, the setting must come from outside (a table, a file that is read again), so that switching needs no release. If you want more (groups, a page to click, a log), there are services, and open ones such as Unleash or Flagsmith. **OpenFeature** is a common interface for them, so that you can change the provider.

### Four kinds, with different lifetimes

| Kind | Example | Lives for |
|---|---|---|
| Release | New checkout | Days to weeks |
| Experiment (A/B) | Red or blue button | Until the result |
| Switch for emergencies | Recommendations off under high load | For ever, and is practised |
| Permission | Function only for paying customers | For ever, but belongs in the [rights](/en/security/authorization-models/) |

### Flags are debts

Every flag doubles the number of ways through the code. With 10 flags, there are 1,024 combinations, and nobody tests them. An old flag that somebody switches on again after three years by mistake can be expensive.

So: every release flag gets an **owner** and an **end date** when it is created. When it is at 100 % and calm, the old way is deleted, the same week. An automatic test may fail if a flag is past its date.

And what if the flag service does not answer? Then the default value applies, which you choose so that the app works (usually "old").

## Which one when?

- A new version of Node, a new library, a rebuilt core: **canary**. This cannot be put behind an `if`.
- A new function for users: **flag**.
- Large and risky: both. First the version by canary, with the flag off. Then the flag, step by step.
- Three customers and one server: neither. A quick way back is enough.

Neither helps against a [change in the database](/en/databases/database-migrations/) that the old version does not understand. Both versions read the same tables.

## Common mistakes

- **A canary that nobody looks at.** Then it is only a slow release.
- **Too little traffic**, and confident conclusions from it.
- **Flags that are never removed.**
- **Testing only the new way.** The old one is still the way back.
- **A flag as protection.** What is only hidden in the browser can be called all the same.

## Summary

- Canary divides the traffic between versions. Flags switch functions for people.
- Compare the new with the old at the same time, also by a number of the business.
- A hash of the name and the person gives a stable group without storage.
- Delivering and switching on are separate.
- Every flag needs an end date.

## Check yourself

> [!QUESTION] You are updating the version of Node. Which tool fits?
>
> - [ ] A feature flag
> - [x] A canary release
> - [ ] An A/B test
>
> The runtime applies to the whole program and cannot be switched with an `if`. So one lets the new version run beside the old one.

> [!QUESTION] Why does the name of the flag go into the hash together with the person?
>
> - [ ] So that nobody can calculate it backwards
> - [ ] So that it is faster
> - [x] So that not always the same people are in the first 5 %
>
> With the person alone, `user-7` would be in the test group for every new function. With the name, each flag draws a group of its own.

> [!QUESTION] A canary has got 12 requests, all without an error. What do you conclude?
>
> - [x] Hardly anything, those are too few
> - [ ] The version is safe
> - [ ] The share should go to 100 % at once
>
> An error that hits one in fifty will probably not have appeared yet. Wait, or choose a larger share.

> [!QUESTION] The new checkout has been at 100 % for a month. What about the flag?
>
> - [ ] Leave it, perhaps we will need it
> - [x] Remove it, together with the old code
> - [ ] Set it to 50 %
>
> It has done its work. What stays is a second way that nobody tests, and a switch that somebody touches by mistake.

**Next:** are you becoming faster and safer with all of this? That can be measured: [DORA Metrics](/en/cloud-devops/dora-metrics/).

**Read more:** [OpenFeature](https://openfeature.dev/docs/reference/intro), the open standard for flags.
