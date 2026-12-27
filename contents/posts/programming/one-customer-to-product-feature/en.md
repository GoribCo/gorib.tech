---
title: "Turn One Customer's Solution into a Product Feature"
description: "Customer 1 wanted a small special case, customer 2 a different one, and today there are eleven copies of the program. When to generalise, how to separate the common from the special, and how to convince your product team."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [programming, fde, architecture, product]
draft: true
---

```python
if customer == "northwind":
    price = price * 0.97
elif customer == "delta_logistics" and order.country != "NO":
    price = round(price, 1)
elif customer in ("acme", "acme_new"):   # ask Lena before changing!!
    ...
```

Every one of these lines made a customer happy. Together, they make the program impossible to change. Nobody knows what happens if one takes the third out, and Lena no longer works here.

This is the central tension of an FDE's work: the customer needs it **now** and exactly like this. The product needs it **right**, for many. This post is about how one becomes the other, without either suffering.

## Not too early, not too late

A solution for one customer teaches you what **they** need. If you generalise it immediately, you guess what the others need. Usually wrongly.

The rule of three helps:

| Customer | What you do |
|---|---|
| **1st** | Build it directly, clearly separated, without general ideas |
| **2nd** | Copy and adapt. Yes, really. Write down **what was different** |
| **3rd** | Now you see the pattern. Generalise |

Copying the second time feels wrong. But a wrong abstraction is more expensive than a copy: it is used by everybody, and hard to get rid of. A copy you can delete.

It is too late when the eleventh copy exists and a security hole has to be repaired eleven times.

## Find what is common

Put the three solutions next to each other in a table:

| | Customer A | Customer B | Customer C |
|---|---|---|---|
| Read orders from | CSV, nightly | API | CSV, hourly |
| Check the number | 6 digits | 8, letters too | 6 digits |
| If unknown | To a person | To a person | Reject |
| Notify | Email | Teams | Email |
| Result | Order in the system | Order in the system | Order in the system |

Now it becomes visible: the **process** is the same (read, check, decide, notify, enter). Different are the **sources**, **rules** and **destinations**. The process becomes the product. The rest becomes an option.

```mermaid title="The core is the same for all, the edges differ"
flowchart LR
  subgraph E["Connections"]
    A["CSV"]
    B["API"]
  end
  subgraph K["Core, the same for everybody"]
    C["Read"] --> D["Check"] --> F["Decide"] --> G["Enter"]
  end
  subgraph S["Settings per customer"]
    H["Pattern of the number<br/>What if unknown?"]
  end
  A --> C
  B --> C
  H -.-> D
  H -.-> F
```

## Four ways to allow for differences

From simple to costly. Take the simplest that is enough:

1. **A fixed good default.** Perhaps the difference is not necessary at all. "Why do you reject?" – "It was always like that." Ask, before you build an option.
2. **A setting**, as data and not as code:

```json title="settings/customer-b.json"
{ "number_pattern": "^[A-Z0-9]{8}$", "unknown": "ask_person", "notify": { "type": "teams", "channel": "orders" } }
```

3. **An adapter:** a small, exchangeable part with a fixed interface, for example for sources. Whoever wants a new one writes exactly one file.
4. **An extension point:** the customer (or you) can hook in own code, for example by a webhook. Powerful, and you have to support this interface for years.

What disappears is number 0: `if customer == "…"`. A simple test: can a new customer be set up **without anybody changing the code**?

And be careful with settings. Ten switches are over 1,000 combinations, and nobody tests them all. Each one needs a default that is right for most, a check of its value, and a reason. Remove those that everybody has set in the same way.

## The way there, without standstill

The three customers are running. You cannot switch everything off for two months. So in small steps:

1. **Write down behaviour.** For each of the three: 30 real inputs with today's results. These tests protect you.
2. **Build the core** from the clearest of the three. The others keep running.
3. **Customer A moves.** Both run in parallel, and the results are compared for a week. ([Replace a Legacy System](/en/system-design/replace-a-legacy-system/))
4. **Then B, then C.** Everything that does not fit is a question: setting, or habit?
5. **Delete the old copies.** This step is often forgotten. Without it, you now have four.

After this, a fourth customer should take a day and not a month. **Measure it.** It is the number with which you justify the effort.

## Convince your product team

You come from a customer, excited: "We urgently need this!" The product team has heard this six times this week. What helps is evidence:

```markdown title="proposal-order-import.md"
**Problem:** customers type in orders from emails by hand. 8 to 15 min each.
**Who has it:** 3 of my customers (A, B, C). Colleagues report 4 more. Two prospects asked about it.
**What we have:** 3 separate solutions, running since March. 1,900 orders a week.
**What is the same:** the process. What is different: source, number, notification (table)
**What it brought:** 11 → 4 min per order. New customer today: about 15 days of FDE work
**Suggestion:** core + settings + 2 adapters. About 25 days. A new customer then takes 1 to 2 days
**What we would NOT include:** customer A's discount rule. Only they have it
**I offer:** code, test cases, contact to all three customers
```

(Made up.) It is not "customer X wants", but **a pattern, with numbers and proof that it works**. This is the gift that only you can bring: you have already tried out what the product team can only assume.

The line "What we would NOT include" makes you credible. It shows that you are thinking of the product and not only of your customer.

And accept a no. The product team sees things that you do not see. Then the question is: what happens to the three solutions? Somebody has to own them.

## What should not go into the product

- What only **one** customer needs, even if they are large. Let it run separately, as an adapter or an extension, paid for by them.
- What contradicts the product. If the product is simple, it does not become better through 40 switches.
- Rules that change with every contract. They are data.

If a large customer demands something for themselves alone, let the price be honest: not only building it, but also **looking after it**, for years, at every new version. "10 days, and then 2 days a month" often changes the conversation.

## Who owns what?

The best technical solution fails if this is open:

- **Core:** product team. Tests, on-call duty, documentation.
- **Adapters and settings:** whoever looks after the customer.
- **The knowledge about the customer:** FDE.

And also legally: may you use the code for others? If a customer has paid for the development, it may be in the contract that it belongs to them. Clarify that **before** you copy a line. Ideas and experience you take with you. Code, data and secrets of customer A do not belong in customer B's project.

## A habit for every week

On Fridays, five minutes, three lines in a common list:

```text
2026-06-12 | Customer B | needed: orders from email | workaround: script | seen before? A, C
2026-06-12 | Customer B | annoying: login only with password                | seen before? –
```

Once a month, all FDEs look at it together. What is there three times goes to the product team. This is unspectacular, and perhaps the most effective thing that you can do for your company: it is how a product gets better with every customer.

## Common mistakes

- **Generalising with the first customer.**
- **`if customer ==`**, "just this once".
- **An option for everything**, instead of asking whether the difference is needed.
- **Not deleting the old copies.**
- **Going to the product team with a wish** instead of a pattern.
- **Reusing a customer's code without looking in the contract.**

## Summary

- The first time build, the second time copy and note the differences, and the third time generalise.
- A table of the three solutions shows what the core is and what is only an edge.
- Allow for differences as simply as possible: default, setting, adapter, extension. Never by the customer's name.
- Move the customers one after another, with tests of the old behaviour, and delete the copies.
- Convince with a pattern, numbers and a list of what does not belong in the product.

## Check yourself

> [!QUESTION] The second customer needs something similar to the first. What is usually right?
>
> - [ ] Immediately build a general framework for all future customers
> - [x] Copy, adapt, and note the differences
> - [ ] Refuse, as it already exists
>
> With two examples, you do not yet know which differences are typical. A wrong abstraction is harder to get rid of than a copy.

> [!QUESTION] How do you recognise that the solution is really general?
>
> - [ ] It has many settings
> - [ ] It is written in a modern language
> - [x] A new customer can be set up without anybody changing the code
>
> As long as every customer needs a line of code, they are still special cases in common clothing.

> [!QUESTION] Customer A rejects unknown numbers, everybody else passes them to a person. What do you do first?
>
> - [x] Ask why. Perhaps nobody needs this difference
> - [ ] Build in a switch
> - [ ] Write `if customer == "A"`
>
> Every option costs something for years. Many differences are habits, and disappear when somebody asks.

> [!QUESTION] What convinces a product team most?
>
> - [ ] "Our most important customer wants it"
> - [x] Three customers with the same pattern, a running solution and numbers
> - [ ] A finished design of the interface
>
> Every single wish sounds urgent. A pattern with evidence shows that it is worth it for many, and that the risk is small.

**Next:** you know the whole work now, from the first question to the product. How do you show that without ever having had the job? [Build an FDE Portfolio Project with a Real User](/en/career/fde-portfolio-project/).

**Read more:** [Hexagonal Architecture](/en/system-design/hexagonal-architecture/) describes the idea of a core with exchangeable connections in detail.
