---
title: "Data Mesh: What It Solves and What It Costs"
description: "The central data team is a bottleneck, so every team should offer its data itself. When that works, which four things belong together, and why most companies only need half of it."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, data-mesh, organisation, architecture]
draft: true
---

The data team has six people. Twelve teams want something from them. The queue is four months long. If something in the shop changes, the pipeline breaks, and the six have to find out what "status 7" means, although the people who invented it are sitting two floors below.

That is not a problem of diligence, and not one of tools either. It is how the work is divided: those who **know** what the data means are not responsible for it, and those who are responsible do not know it.

*Data mesh*, described by Zhamak Dehghani in 2019, turns this around. It is an answer to the question **who**, not to the question with what. That is why nobody can buy it.

## Four ideas that belong together

**1. The department owns its data.** The team that builds the orders also offers the data about orders. Not as a favour, but as part of its work.

**2. Data is a product.** With users, a description, a promise, and somebody who answers questions. A table that merely happens to lie there is not a product.

**3. A platform makes it easy.** The order team does not have to know how a cluster is run. It gets a ready way: a template, storage, checks, rights, monitoring.

**4. Common rules, automatically enforced.** Everybody decides for themselves, except where it only works together: what a customer id looks like, how personal data is marked, what a description has to contain.

```mermaid title="Teams offer, the platform carries, rules connect"
flowchart TB
  subgraph D["Departments"]
    A["Orders<br/><i>data product</i>"]
    B["Customers<br/><i>data product</i>"]
    C["Delivery<br/><i>data product</i>"]
  end
  A --> X["Turnover per<br/>customer group<br/><i>data product</i>"]
  B --> X
  P["Self-service platform: templates, storage, checks, rights"] --> D
  R["Common rules, checked automatically"] -.-> D
```

They only work **together**. Without the platform, twelve teams invent twelve pipelines. Without the rules, there are twelve kinds of "customer". Without the product idea, the department has only been handed more work.

## What does a data product look like?

Not much more than a very well-kept table:

```yaml title="orders.product.yml"
name: orders
owner: team-checkout
contact: "#team-checkout"
description: >
  One row per paid order. Cancelled ones stay in, with cancelled_at.
output: warehouse.orders.orders_v2
fresh: within 30 minutes
quality:
  - order_id is unique and never empty
  - the sum per day differs from the payment provider by less than 0.1 %
personal data: customer_id (pseudonymous)
changes: new columns at any time, anything else announced 90 days before
```

A good test: could somebody from another team use it **without asking anybody**? And would the owner notice that it is broken **before** the users do?

It is close to [data contracts](/en/data-engineering/data-contracts/), and that is no coincidence: a contract is the edge of a data product.

## What it costs

- **Every team needs data skills.** An analytics engineer in each department, or time for the developers to learn it. This is the largest cost, and it is rarely in the plan.
- **The platform has to be good.** If publishing takes three weeks, nobody does it. You need a few strong people who build this for the others, and do not build pipelines.
- **Teams get more work** without any benefit of their own at first. If their bosses do not count it as work, it does not happen.
- **Questions across everything get harder.** Who owns "turnover per customer over their whole life", which comes from five departments?
- **Duplication.** The same calculations in several places.

And time: this is a change of the organisation. Count in years, not in quarters.

## Do you need it?

It is an answer to **size**. Honest signs:

| Yes, probably | Rather not |
|---|---|
| Many departments with very different data | Fewer than about 5 teams |
| The central team is the bottleneck, permanently | The central team is too small by one or two people |
| Mistakes arise because nobody understands the source | Mistakes arise because there are no tests |
| Departments already have developers of their own | Only one person in the company can do SQL |
| Management wants to change responsibility | "We want to introduce the technology" |

With one product and a data team of four, a mesh would be like a parliament for a family. There, a good central team that works closely with the departments is better.

## The half that almost everybody can use

You do not have to take all of it. These parts help even in small companies, starting tomorrow:

1. **An owner for each important table.** By name, visible.
2. **Whoever produces it is told what depends on it.** And has to announce changes.
3. **Description and promise** for the ten most used tables.
4. **People from the department** work in the data team for a while, or the other way round.
5. **Common keys:** what is a customer, what is a product? ([Master Data](/en/data-engineering/master-data/))

Many companies end up in the middle: a central team for the platform and for the common core tables, and departments that build the rest themselves. This is often called *hub and spoke*. It is less spectacular, and for many it is the permanent answer.

## If you really want it

1. **Begin with one** department that has a problem and wants to. Not with a rollout.
2. Take one product with **real users**. "Orders" is almost always good.
3. Build only **that part** of the platform that this product needs.
4. Then the second one, from a **different** department. Now it shows what is really common.
5. Only after the third, write down the rules. You now know which ones are needed.
6. Move responsibility **with** people and time. A responsibility without hours is only a blame.

And measure it by the people waiting: how long does it take from "I need this data" to "I have it, and I understand it"? If this time does not get shorter, the mesh is only a new drawing of the organisation.

### Common rules that are worth it

Few, and as a check in the pipeline, not as a PDF:

- Every product has an owner, a description and a promise. Otherwise, it is not published.
- Personal data is marked, or publishing fails.
- Keys for customer, product and location come from **one** place.
- Times in UTC, money in the smallest unit with a currency.
- Names follow a pattern.

Everything else is decided by the teams. Whoever has 40 rules has a central team again, only with more meetings.

## What often goes wrong

"We now have a mesh" often means: the central team was dissolved, everybody builds something, nobody can join anything. Or the opposite: everything is as it was, but the folders are now called "domains".

Another trap is having **only a source view**. Every department offers its own raw tables, and the interesting questions lie in between. So somebody has to build products that **combine** things, with an owner like the others.

And a good question for each data product: when was one last **switched off**? Products without users should go. If nothing ever ends, it is not a product, but a deposit.

## Common mistakes

- **Buying it as a tool.**
- **Dissolving the central team before the platform is there.**
- **Giving departments responsibility without time.**
- **Too many rules, or none at all.**
- **Calling every table a product.**
- **Doing it with five teams because large companies do it.**

## Summary

- Data mesh moves responsibility to where the knowledge is.
- Ownership, products, a platform and common rules only work together.
- It is worth it with many departments and a permanent bottleneck, not with small teams.
- Owners, descriptions and common keys help everybody, even without a mesh.
- Begin with one product, and measure how long people wait for data.

## Check yourself

> [!QUESTION] Which problem does data mesh solve above all?
>
> - [ ] Queries are too slow
> - [x] Those who understand the data are not responsible for it, and a central team is the bottleneck
> - [ ] Storage is too expensive
>
> It is a division of the work. Slow queries stay slow afterwards.

> [!QUESTION] A company with 30 people and two data engineers wants a data mesh. What do you advise?
>
> - [ ] Introduce it completely, so that it is ready for growth
> - [ ] Buy a mesh platform
> - [x] Stay central, but name owners and describe the most important tables
>
> The benefit arises only with many departments. Owners and descriptions, on the other hand, help at once and cost little.

> [!QUESTION] What happens if every team offers its data, but there are no common rules?
>
> - [x] Everybody has their own "customer", and nothing can be joined
> - [ ] It becomes faster
> - [ ] Nothing, teams agree by themselves
>
> The value often lies in combining. For this, at least keys, times and marks have to be the same.

> [!QUESTION] Who should run the infrastructure for the data products?
>
> - [ ] Each department on its own
> - [x] A platform team that offers it as a ready way
> - [ ] Nobody, that is what the cloud is for
>
> The departments should be concerned with the meaning of the data. If they first have to learn to run clusters, they will not take part.

**Next:** whoever offers the data also has to decide in what shape. [Kimball, Data Vault and One Big Table Compared](/en/data-engineering/data-model-styles/).

**Read more:** the original [Data Mesh Principles](https://martinfowler.com/articles/data-mesh-principles.html) by Zhamak Dehghani.
