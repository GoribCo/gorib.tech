---
title: "Landing Zones: Organise Accounts and Networks"
description: "Everything in one cloud account: test, production, the intern's experiment and the bill for all of them. How to divide into accounts, which few rules apply above all of them, and how to plan networks that do not collide in three years."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud-devops, cloud, architecture, security]
draft: true
---

In the only cloud account of the company are 900 resources. Which of them belong to production? Nobody dares to delete anything. The bill is 14,000 a month, and the question "for what?" takes a week. An access key from a test project was published by mistake, and with it, one can get at the customer database.

That is not carelessness. The company simply began with **one** account, and nobody ever decided to change it.

A *landing zone* is the prepared place on which new projects land: an order of accounts, with rights, networks, logs and a few limits that are already there **before** the first machine starts. The name is large, but the beginning can be small.

## The account is the best wall

In AWS it is called account, at Google project, and in Azure subscription. We say *account*. It is the strongest separation that a cloud offers, and costs nothing:

- **Rights** end at the border. Whoever has everything in the test account has nothing in production.
- **Damage** ends there. A stolen key, a wrong script, a limit that is used up.
- **Costs** are separated without a single label.
- **Deleting** is easy: the project is over, close the account.

So the rule is: rather many small ones than one large one.

## A structure to begin with

```mermaid title="Rules come from above, projects are at the bottom"
flowchart TB
  O["Organisation<br/><i>nothing runs here</i>"] --> F["Foundation"]
  O --> W["Workloads"]
  O --> X["Experiments"]
  F --> F1["Logs"]
  F --> F2["Security"]
  F --> F3["Network"]
  F --> F4["Backup"]
  W --> W1["Production<br/>shop-prod, billing-prod"]
  W --> W2["Test<br/>shop-test, billing-test"]
  X --> X1["One per person,<br/>with an upper limit"]
```

- At the very top, in the management account, **nothing** runs. Whoever controls it controls everything. Hardly anybody has access.
- **Logs** in an account of their own, into which everybody writes, and in which nobody can delete. An attacker who takes over production cannot wipe away the traces.
- **Backup** in the same way: separate, unchangeable. ([Backups](/en/cloud-devops/backups/))
- For every product: **one for test, one for production.**
- **Experiments:** everybody may try things out, with a spending limit, without a connection to the rest, and everything is deleted regularly.

Do not organise by departments! They are reorganised every two years. Organise by what needs the **same rules**.

For three people: management, one for test, one for production, and one for logs. That is an afternoon, and saves you a move later, which would take months.

## A few limits from above

There are rules in every cloud that apply to a whole branch, and that **even an administrator in the account** cannot override: *service control policies* at AWS, *Azure Policy*, *organization policies* at Google.

Few, and only those that are true without exception:

- The log cannot be switched off or deleted.
- Only certain regions are allowed. (An attacker likes to start machines in a region that you never look at.)
- The account cannot leave the organisation.
- No permanent keys for people.
- Storage cannot be made public, unless an exception was approved.
- In experiments: no expensive machines.

They do not grant anything. They only say what is impossible at all. Everything finer belongs in [Policy as Code](/en/cloud-devops/policy-as-code/). And test each one in the branch for experiments first. A wrong rule at the top stops the whole company.

## Access

- People sign in **once**, with the company account, and choose account and role. No users inside the individual accounts.
- Rights are **temporary**, for hours.
- Read in production: many. Change: only the pipeline.
- **Emergency access** that works without the company login, for the case that this one is down. Two people, a loud alarm at every use, tried out twice a year.
- Pipelines identify themselves with short-lived tokens (OIDC), not with stored keys.

More on this in [Identity Architecture](/en/security/identity-architecture/).

## Networks: think ahead once

Almost everything in the cloud can be changed later. **IP addresses cannot**, or only with a lot of pain. The classic: every project takes `10.0.0.0/16`, because this is what it says in the example. Three years later, two of them have to be connected, and both have the same addresses.

So right at the beginning, a plan on one page:

| Range | Use |
|---|---|
| `10.0.0.0/12` | Production, region 1 |
| `10.16.0.0/12` | Production, region 2 |
| `10.32.0.0/12` | Test |
| `10.48.0.0/12` | Reserved |
| `172.16.0.0/12` | Office and VPN |

Each project receives a piece of it from **one** place. Large enough: Kubernetes needs surprisingly many addresses, since often every pod gets one. Check beforehand which ranges the office, partners and purchased companies use.

### Connect as little as possible

A common reflex: connect everything with everything, "so that it works". Then the wall between the accounts is gone again.

- **By default, not connected.**
- If service A needs service B, offer **this one service** (private endpoint, API) instead of the whole network.
- If many really have to talk to each other: a central hub (*hub and spoke*), at which rules apply, and not a web of 45 single connections.
- **Test and production: never.**
- A central exit to the internet can be controlled well, but costs money for every gigabyte. Calculate it first. For downloads of images and for storage, there are often private ways that are cheaper.

## As code, from a vending machine

If creating an account means a ticket and three weeks, nobody separates anything. So it must be easy:

```yaml title="accounts/price-calculator.yml"
name: price-calculator
owner: team-checkout
environments: [test, prod]
data: internal           # open, internal, confidential, strict
network: private         # none, private, public
monthly_budget: { test: 200, prod: 1500 }
```

A pull request, and a pipeline creates two accounts, with everything: login, roles, logs, budget alarm, network from the plan, basic rules. People call it an *account vending machine*. The providers have ready tools for it (AWS Control Tower, and modules for Azure and Google). With under ten accounts, a Terraform module of your own is enough. ([Terraform in a Team](/en/cloud-devops/terraform-in-a-team/))

And think of the end: an account with the owner "nobody" gets a notice, is locked after 30 days, and then closed.

## If you already have a mess

You will not move 900 resources. Instead:

1. Set up the new order **beside it**: organisation, logs, access, basic rules.
2. Take the old account in as it is, as "legacy". Now at least the limits apply to it and the logs flow.
3. **Everything new** goes into its own accounts.
4. Move what is the most dangerous: usually customer data out of the shared account, or the test things out of production.
5. The rest moves when it is changed anyway, or it dies there.

After a year, the old account is small. After two, it is perhaps empty.

## Common mistakes

- **One account for everything.**
- **Dividing by the organisation chart.**
- **The same IP range everywhere.**
- **Connecting all the networks**, so that the walls have no effect.
- **50 rules at the top**, with 50 exceptions.
- **Half a year of planning** for a landing zone before anybody lands.
- **Workloads in the management account.**

## Summary

- The account is the strongest and cheapest separation. Use many of them.
- Logs, backups and security lie in accounts of their own that nobody else can change.
- A few hard limits from above, and everything else further down.
- Plan IP addresses once, at the beginning. Connect single services, not whole networks.
- A new account must be a matter of minutes, otherwise everything lands in one again.

## Check yourself

> [!QUESTION] What is the strongest separation between test and production in the cloud?
>
> - [ ] Different names of the resources
> - [ ] Labels
> - [x] Separate accounts (projects, subscriptions)
>
> Rights, limits and costs end at the border. With labels, a single mistake in the rights is enough to get at everything.

> [!QUESTION] Why do logs belong in an account of their own?
>
> - [x] So that somebody who takes over another account cannot delete the traces
> - [ ] Because they are cheaper there
> - [ ] So that developers cannot read them
>
> Whoever is an administrator there is not one here. You need the logs most exactly when something has gone badly wrong.

> [!QUESTION] What should you plan carefully before the first project, as it can hardly be changed later?
>
> - [ ] The names of the machines
> - [x] The IP ranges of the networks
> - [ ] The size of the databases
>
> Two networks with the same addresses cannot simply be connected. Changing it usually means building one of them again.

> [!QUESTION] Service A needs an interface of service B in another account. What is best?
>
> - [ ] Connect both networks completely
> - [ ] Move both into the same account
> - [x] Only make this one interface reachable
>
> Then exactly what is needed is open. If the networks are connected, whoever gets into A can also get at everything in B.

**Next:** the order is there. And if a whole region fails? [Disaster Recovery: RTO, RPO and Practice](/en/cloud-devops/disaster-recovery/).

**Read more:** [Organizing Your AWS Environment](https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/organizing-your-aws-environment.html), and Microsoft's description of the [Azure landing zone](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/).
