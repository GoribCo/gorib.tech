---
title: "Quality Attributes: Turn Goals into Measurable Targets"
description: "'It must be scalable, secure and easy to maintain' says nothing. How to turn wishes into sentences that can be tested, how to find the three that really matter, and what to do if they contradict each other."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, requirements, quality, system-design]
draft: true
---

In the requirements, it says: "The system must be fast, secure, scalable, user-friendly, reliable and easy to maintain." Everybody has agreed. Nobody could say what is meant.

After the release, the customer says: "This is too slow." You say: "It's fast!" Both are right, because nobody ever wrote down what fast is.

What a system **does** (functions) is usually described well. **How well** it does it (*quality attributes*, also called non-functional requirements) decides on the architecture. Almost any architecture can offer the function "pay". But whether 20 or 20,000 people pay per second, whether it may fail for an hour, and whether somebody else can add a payment method in two days: that is what decides on the structure.

## From a word to a sentence that can be tested

A good quality goal is a small story, a **scenario**. It has a trigger, a situation, a reaction and a **measure**:

| Word | Scenario |
|---|---|
| "Fast" | If 500 people are searching at the same time, 95 % of them see results within 400 ms |
| "Reliable" | If one of three database servers fails during the day, orders go on after 30 seconds at most, and no confirmed order is missing |
| "Easy to change" | One developer adds a new payment provider in five working days at most, without changing the module "orders" |
| "Secure" | If somebody has the password of an employee, they still cannot export customer data without a second factor |
| "Easy to operate" | At night, the person on call finds the service responsible within 10 minutes, with the dashboard alone |

Now you can discuss it. "Is 400 ms enough?" is a question with an answer. And above all, you can **test** it: a load test, a server that is switched off on purpose, a stopwatch at the next new payment provider.

The template to fill in:

```text
When  <what happens>
while <in which situation: load, time of day, failure>
then  <what does the system do>
in    <measure: time, number, share, effort>
```

## Where do you find them?

Not by asking "How fast should it be?". The answer is always "As fast as possible". Ask about **events** instead:

- "What was the worst day last year? What happened?"
- "What would be on the front page of the newspaper if it went wrong?"
- "What will be different in two years? More customers, other countries, new laws?"
- "What do you have to change most often, and how long does it take?"
- "When would a customer leave us?"

And go through a list so that nothing is forgotten. A useful one is the standard ISO/IEC 25010, with characteristics such as performance, compatibility, reliability, security, maintainability, flexibility and safety. It is a **memory aid**, and not a form in which every line needs an entry.

What is forgotten most often: costs per customer. Being able to delete data. Use with a screen reader. How long a new employee needs. What happens on the day when the provider closes down.

## Only three of them shape the architecture

If you have 40 goals, you have none. Give each scenario two marks: **how important** is it for the business, and **how difficult** is it technically?

```mermaid title="The attention belongs at the top right"
quadrantChart
  title What shapes the architecture?
  x-axis Easy --> Difficult
  y-axis Less important --> Very important
  quadrant-1 Design for these
  quadrant-2 Simply do them
  quadrant-3 Leave them out
  quadrant-4 Question them
  No lost order: [0.8, 0.9]
  Search under 400 ms: [0.65, 0.75]
  New provider in 5 days: [0.7, 0.65]
  Encrypted connection: [0.2, 0.85]
  Works offline: [0.85, 0.2]
  Export as PDF: [0.25, 0.25]
```

What is important **and** difficult shapes the architecture. Usually it is three to five. Everybody in the team should know these by heart. What is important and easy is simply done. And for what is difficult and unimportant, you have the most valuable question: "Do we need this at all?"

Let the people from the business give the marks for importance, and the engineers those for difficulty. If they do it together, in one room, half of the misunderstandings disappear on the same afternoon.

## They contradict each other

You cannot have everything. Every design buys one quality with another:

- **Security ↔ convenience:** a second factor at each login
- **Speed ↔ correctness:** a cache shows old prices for a while
- **Reliability ↔ costs:** a second region
- **Easy to change ↔ speed:** one more layer in between
- **Quick to finish ↔ almost everything else**

That is normal. The mistake is not to say it. So for each important decision, write down **what it costs you**:

> "Prices come from a cache. The search becomes three times faster. In return, a new price is only visible after up to 60 seconds. In the shopping basket, we always read the exact price."

Notice the last sentence. Often the contradiction can be solved by treating **different parts** differently. Not "the system" must be exact, but the basket.

And when two goals really collide, the ranking decides. "First correct, then available, then fast" for a payment system. For a news site, it is the other way round. Write this order down **before** the first argument.

## Test whether it holds

A goal that nobody checks is forgotten after three months. Turn it into something that runs automatically (*fitness function*):

| Goal | Check |
|---|---|
| 95 % under 400 ms | [Load test](/en/backend/load-testing/) every night, red above it |
| Modules do not reach into each other | Rule in the CI |
| Page under 200 KB of JavaScript | Limit in the build |
| Failure of a server without loss | Switch one off on purpose every month |
| No known serious gaps | [Scanner](/en/security/security-scanning/) for every change |
| New employee productive in 3 days | Ask each new one, and write it down |

Not everything can be automated. But for everything, you can write down **who** looks at it, and **when**.

In operation, the most important ones become [SLOs](/en/cloud-devops/slos-and-error-budgets/): then you see every day how far away you are.

## On one page

This is all that a project needs in the beginning:

```markdown title="docs/quality-goals.md"
# Quality goals of the booking system (as of March 2027)

1. **No double booking.** Even with 100 attempts at the same moment, exactly one wins.
   Checked: test with 100 parallel requests, with every change.
2. **The practice can work, even if we are down.** The list for today is on their device.
   Checked: every month, we switch the test system off for an hour.
3. **Health data stays protected.** Every access can be traced back to a person.
   Checked: review by an outside company once a year.

In case of a conflict, the order 1, 2, 3 does NOT apply to data protection:
rather no list than one with a foreign patient's data.

We do **not** aim for: more than 50 bookings per second, several countries.
```

The last line is worth its weight in gold. It prevents somebody from building for a case that nobody wants.

## Common mistakes

- **Adjectives instead of numbers.**
- **Numbers that somebody made up**, and that nobody has a reason for: "99.999 %, because it sounds professional".
- **All are equally important.**
- **Writing down only what is wanted, and not what it costs.**
- **Never checking.**
- **Forgetting those who are not at the table:** support, operation, people with a disability.

## Summary

- Functions say what, and quality goals say how well. These shape the architecture.
- Write scenarios with a trigger, a situation, a reaction and a measure.
- Ask about bad days and changes, and not about wishes.
- Choose the three to five that are important **and** difficult.
- Goals contradict each other. Name the price, fix an order, and check automatically.

## Check yourself

> [!QUESTION] Which of these is a quality goal that can be tested?
>
> - [ ] "The search must be extremely fast"
> - [x] "With 500 people at the same time, 95 % get results within 400 ms"
> - [ ] "The search uses modern technology"
>
> It names a situation, a reaction and a measure. A load test can say yes or no to it.

> [!QUESTION] You have collected 40 quality goals. What next?
>
> - [ ] Fulfil all of them equally
> - [ ] Take the first five on the list
> - [x] Judge them by importance and difficulty, and design for those that are both
>
> A design cannot serve 40 masters. The important and difficult ones shape it, and the rest follows.

> [!QUESTION] The search should be fast, and the prices always up to date. A cache helps only with the first. What is a good way?
>
> - [x] Fast with a cache in the search, and the exact price in the basket, and write down the price of this
> - [ ] Do without the search
> - [ ] Hide the contradiction from the customer
>
> Different parts of the system may have different priorities. That often resolves the conflict.

> [!QUESTION] What does it bring to write down what you do **not** aim for?
>
> - [ ] It makes the document longer
> - [x] Nobody builds at great expense for a case that nobody wants
> - [ ] It protects against attacks
>
> Without this line, everybody fills the gap with their own ideas. Then a system for 50 countries is built for one.

**Next:** decisions with a price should be written down: [Architecture Decision Records](/en/system-design/architecture-decision-records/).

**Read more:** the [arc42 quality model](https://quality.arc42.org/) with many ready-made examples of such scenarios.
