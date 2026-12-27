---
title: "FDE, Solutions Engineer or Consultant: The Differences"
description: "Four adverts, four titles, almost the same text. By which five questions you recognise what is really meant, and which role suits you."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, roles, job-search]
draft: true
---

Four job adverts are open in your browser. *Forward Deployed Engineer*: "work with customers, build solutions". *Solutions Engineer*: "work with customers, show solutions". *Solutions Architect*: "work with customers, design solutions". *Technical Consultant*: "work with customers, deliver solutions".

The titles do not help you. Some companies have simply renamed their Solutions Engineers to FDE, because it sounds more modern. What helps is a different question: **what are you measured by?**

## Who is measured by what?

| Role | Mostly active | Builds for real operation? | Measured by |
|---|---|---|---|
| **Solutions / Sales Engineer** | **Before** the signature | Seldom: demos, trials | Contracts won |
| **Solutions Architect** | Before and after | Designs, gives advice, examples | Customers who build it well |
| **Forward Deployed Engineer** | Mostly after, sometimes before | **Yes** | Whether it is used and has an effect |
| **Consultant / service provider** | During a project | Yes, according to the order | Hours or delivered work |
| **Customer Success Manager** | After, permanently | No | Customers stay and use more |
| **Product engineer** | In the company | Yes, for **all** customers | Product |

These are the pure forms. In reality, everything gets mixed, above all in small companies, where one person does three of them.

```mermaid title="Where in the life of a customer?"
flowchart LR
  A["Interest"] --> B["Trial"] --> C["Contract"] --> D["Installation"] --> E["Daily use"] --> F["Expansion"]
  S["Solutions Engineer"] -.-> A
  S -.-> B
  F1["FDE"] -.-> B
  F1 -.-> D
  F1 -.-> E
  K["Customer Success"] -.-> E
  K -.-> F
```

## The same request, five answers

A customer says: "We'd like to answer complaints more quickly with AI."

- The **Solutions Engineer** builds a demo with example complaints in two days, and shows how the product does it. If the customer signs, the next one is waiting.
- The **Solutions Architect** draws how it could fit into the customer's systems, points out traps, and shows good examples. The customer's team builds it.
- The **FDE** sits beside the complaints team, notices that 40 % are about one faulty delivery service, connects the systems, builds it, measures, and stays until it runs.
- The **consultant** writes an offer: "complaints assistant, scope as in the appendix, 60 days." Delivers exactly that.
- The **product engineer** asks: "Do all our customers need this? Then we'll put it in for all."

None of these is better. They have different jobs. The difficulties begin if a company needs one of them, and advertises for another.

## FDE and consultant: the subtle difference

Both build for one customer. What differs is who **bears the risk that it brings nothing**.

A consultant is usually paid for work: hours, or a defined delivery. If the customer orders the wrong thing, then the wrong thing is delivered, and that is all right.

An FDE should prevent this. They are part of a **product company**: the solution is to be built on the product, and be of use to others too. If every customer gets something completely different, the company has become a consulting firm without noticing it.

A good sign for the FDE model is therefore the question: **does it get easier with each customer?** If the tenth takes as long as the first, nothing is flowing back.

## Five questions for an advert

Ask them in the first interview. The answers tell you more than the title:

1. **"What does somebody in this role do in a normal week, in percent?"** Code, conversations, demos, travel, documents.
2. **"What were the last two people in this role praised for?"** Contracts? A system that runs? A function in the product?
3. **"Do I have access to the main code, and may I change it?"** Read, write, or "submit a request".
4. **"Who looks after it when I have left the customer?"** If the answer is "you", then after five customers, you have five on-call duties.
5. **"How many customers at the same time?"** One or two is typical for FDE. Eight is a different job.

And look at **whom you report to**. If it is the head of sales, the end of the quarter will matter. If it is the head of development, the code will. Both can be right for you. You should just know it.

| In the advert | Often means |
|---|---|
| "Quota", "OTE", "commission" | Close to sales. Part of the pay depends on contracts |
| "Pre-sales", "proof of concept" | Before the signature |
| "Production", "on-call", "own outcomes" | Building and responsibility |
| "Billable hours", "utilisation" | Consulting |
| "Up to 50 % travel" | Take the number seriously |
| "Contribute to core product" | Ask how often it happened last quarter |

## And with AI in the title?

*AI Deployment Engineer*, *Applied AI Engineer*, *Agent Engineer* and similar titles are new, and are used inconsistently. Often, they mean the same: somebody who makes a model work with the data and processes of a customer. The five questions work here too. In addition: "How do you measure at the customer whether the answers are good?" If nobody has an answer to this, that will be your first task.

## What suits you?

Decide by what gives you energy, and not by what sounds best:

| Gives you energy | Look at |
|---|---|
| New people every week, winning, presenting | Solutions Engineer |
| Drawing connections, explaining, many customers a little | Solutions Architect |
| Finishing one thing, in the middle of somebody's daily work | FDE |
| Clear tasks, varied industries, methods | Consulting |
| One product, better every month | Product engineer |

The ways between them are open. Many go from product engineer to FDE, because they want to see the users. Or from FDE to product, because they know what is missing. Two years in one of the roles close to customers makes you better in every other one.

On pay: a part that depends on contracts can make the total higher **and** less certain. Compare the fixed part, and ask what share people really reached last year.

## Exercise: read two adverts

Take two real adverts with the title FDE from different companies. Fill in for each:

```text
Company / title
Before or after the signature?
Builds for real operation?   yes / no / unclear
Measured by?
Travel, number
Access to the main code?
Which of the five questions remains open?
```

You will notice: at least two lines remain "unclear". These are your questions for the interview, and they already make a good impression.

## Common mistakes

- **Comparing titles** instead of measures of success.
- **Taking an FDE role for a rest from programming**, or for pure programming.
- **Overlooking that the pay partly depends on contracts.**
- **Not asking who takes over the operation.**
- **Looking down on sales.** Without a contract, there is no customer to help.

## Summary

- Titles are used inconsistently. What the role is measured by tells you what it is.
- Solutions Engineers mostly help before the contract, and FDEs build and are responsible afterwards.
- Consultants deliver what was ordered. FDEs should find out what is needed, and build on a product.
- Five questions reveal the reality: week, praise, code access, operation, number of customers.
- Choose by what gives you energy. Changing between the roles is possible and common.

## Check yourself

> [!QUESTION] An advert for an "FDE" mentions quota, commission and proof of concept. What is probably meant?
>
> - [ ] A product engineer
> - [x] A role close to sales, mostly before the signature
> - [ ] A pure operations role
>
> These words describe what you are measured by: contracts. This can be a good job, but not the one that the title suggests.

> [!QUESTION] What distinguishes the FDE most clearly from a classical consultant?
>
> - [ ] The FDE writes code, and the consultant doesn't
> - [ ] The FDE is always at the customer
> - [x] The FDE should be responsible for the effect, and builds on a product that others use too
>
> Consultants also write code and are on site. The difference lies in what counts as success, and in whether something flows back.

> [!QUESTION] The tenth customer takes as much work as the first. What does this tell you about the company?
>
> - [x] What is learned at customers does not flow back into the product
> - [ ] The FDEs work too slowly
> - [ ] The customers are especially difficult
>
> With a working model, each customer is a little easier, because the repeated parts are now in the product.

> [!QUESTION] Which question helps you to find out whether you will look after five old projects forever?
>
> - [ ] "How large is the team?"
> - [x] "Who operates it when I have left the customer?"
> - [ ] "Which programming language do you use?"
>
> If there is no answer, then it is you. A good company has a handover, to the customer or to a team.

**Next:** the role is clear. In the second stage of the series, you will find the technical basics, beginning with [Python Basics](/en/programming/python-basics/). If you know these already, continue with [Customer Discovery: Ask Before You Build](/en/career/customer-discovery/).

**Read more:** The Pragmatic Engineer's article on [forward deployed engineers](https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers) also compares the role with Solutions Engineers. Its update from 2026 says that the difference has become smaller in many adverts.
