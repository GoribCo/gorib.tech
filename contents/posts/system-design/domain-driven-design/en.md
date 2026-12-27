---
title: "Domain-Driven Design: Find the Borders of a System"
description: "Most systems are cut in the wrong place. How to find borders by listening to how people speak, what a bounded context is, and how two parts can be connected without one swallowing the other."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, domain-driven-design, backend, system-design]
draft: true
---

Ask three people in a shop what a "product" is. In purchasing, it is something with a supplier and a purchase price. In the warehouse, it is a box with a weight and a shelf. On the website, it is a title, pictures and reviews.

In the code, there is a class `Product` with 94 fields. Everybody uses it, nobody understands it, and every change frightens somebody.

The class is not too large because of bad programmers. It is too large because somebody tried to press **three things with the same name** into one. Finding such borders is the most valuable part of *Domain-Driven Design* (DDD). The post on [domain modelling](/en/backend/domain-modelling/) was about the inside of a part. This one is about the lines between them.

## Listen to the language

In DDD, the language of the experts is the most important tool. Not because it is nice to use the same words, but because **the borders are audible**:

- The **same word** means something different: "customer" in sales is somebody who might buy. In accounting, it is somebody who has to pay.
- **Different words** for the same thing: "order", "job", "picking list".
- Somebody says: "**For us**, that is …"
- A question gets the answer: "You have to ask the warehouse about that."

At each of these points, there probably is a border.

A **bounded context** is an area in which every word has exactly **one** meaning. Inside it, there is one model, one language, and preferably one team. Outside it, the same word may mean something different, and that is fine.

```mermaid title="Three contexts, and in each one a product that fits"
flowchart LR
  subgraph P["Purchasing"]
    A["Product<br/>supplier, purchase price,<br/>delivery time"]
  end
  subgraph W["Warehouse"]
    B["Product<br/>weight, size, shelf"]
  end
  subgraph S["Shop"]
    C["Product<br/>title, pictures, price"]
  end
  P -. "same id: KETTLE-5" .- W
  W -. "same id: KETTLE-5" .- S
```

There is no large `Product` any more, but three small ones that share only the **id**. This looks like repetition. But it is not: three things that change for different reasons are now separate.

## Find the borders together

A proven way is **event storming**: a long wall, sticky notes, and the people who know the business. Two to four hours.

1. Everybody writes down **what happens**, in the past tense: "Order placed", "Payment failed", "Parcel handed over". One event per note.
2. Put them in order of time, from left to right. Discuss. The best moments are when two experts contradict each other.
3. Mark open questions and arguments in red. This is where your risks are.
4. Add who or what **triggers** an event.
5. Look for **turning points**: where does another department take over? Where does the language change? Where do people wait? Draw lines there.

```text
Order placed → Payment confirmed → │ → Picked → Packed → Handed over → │ → Delivered → Rated
           SALES                   │            WAREHOUSE              │      AFTER-SALES
```

You do not need any software for this. But you need the people from the warehouse. If only developers are at the wall, you only draw your existing tables.

## Test a border

You have a suggestion. Play through five real changes from the last months, and five that are planned:

- How many contexts does **one** change touch? Good borders: usually one.
- How many questions does a context have to ask others before it can decide something?
- Is there a rule that must always be true across the border at **every moment**? Then the border may be in the wrong place. (See below.)
- Could **one** team be responsible for it?

A border that every second change crosses is wrong, no matter how nice it looks.

> [!TIP]
> Ask Git: which files were changed together over the past year? What always changes together belongs together. That is a more honest picture of your system than any diagram.

## Not all parts are equally important

| Kind | Question | What to do |
|---|---|---|
| **Core** | Why do customers come to us and not to others? | Your best people, a careful model |
| **Supporting** | Necessary, but nothing special? | Build it simply |
| **Generic** | Is it the same everywhere? | Buy it: login, payment, accounting |

For a delivery service, planning the routes is the core. The invoices are not. Many companies do it the other way round: they build their own login for two years, and calculate the routes in a spreadsheet.

## How contexts are connected

Two contexts have to talk to each other. The question is less technical than you might think: **who adapts to whom?**

- **Partners:** two teams plan together. Works if both want the same and sit close.
- **Customer and supplier:** the supplier takes the wishes of the customer into account.
- **Conformist:** you take the model of the other as it is, because you cannot influence it.
- **Published language:** a documented, stable format for many. See [OpenAPI](/en/backend/openapi/).
- **Separate ways:** you do not connect them at all. Surprisingly often the best solution.
- **Anti-corruption layer:** you translate at the border, so that the foreign model does not get in.

The last one is the most useful in daily work:

```ts title="shipping/carrier-adapter.ts"
// The only place that knows how the parcel company thinks.
type CarrierAnswer = { STS_CD: string; EVT_TS: string; LOC_X?: string };

const STATUS: Record<string, 'on the way' | 'delivered' | 'problem'> = {
  '10': 'on the way', '20': 'on the way', '31': 'delivered', '80': 'problem', '81': 'problem',
};

export function toDelivery(answer: CarrierAnswer) {
  const status = STATUS[answer.STS_CD];
  if (!status) throw new Error(`unknown status of the carrier: ${answer.STS_CD}`);
  return { status, at: new Date(answer.EVT_TS) };
}
```

Your code only knows "on the way", "delivered" and "problem". If you change the parcel company, one file changes. Without this layer, `STS_CD === '31'` is in 60 places after a year.

A map of all contexts with these relations (*context map*) shows politics as well as technology: where everybody adapts to one old system, that is where the next project gets stuck.

## Rules across borders

Inside a context, a rule can **always** be true, because it is protected by a transaction: an order never has a negative total. Such a protected unit is called an *aggregate*.

Between contexts, there is no shared transaction. So ask the experts: **what happens if it is not right for two minutes?**

The answer is often surprising. "We must never sell more than is there!" says the developer. The person from the warehouse laughs: "That happens every day. Things break, or somebody counts wrongly. Then we call the customer." So the company has had a procedure for this for a long time, and you do not need to build a distributed lock. The technique for it: [Sagas](/en/system-design/sagas/).

## Do contexts have to be services?

No. A bounded context is a border in **thinking**. It can be a module in one program or a service. Begin with modules: [Modular Monolith or Microservices](/en/system-design/modular-monolith-or-microservices/). A context may later become a service, or even two. But a service should never contain two halves of different contexts.

## When DDD is not worth it

If your app essentially stores forms and shows them again, you do not need any of this. DDD is for areas with **complicated rules** that change often. For the rest, simple code is better. Even in a large system, the detailed model is only worth it in the core.

And beware of the vocabulary. Teams can spend a year arguing about whether something is an "entity" or a "value object", without ever having talked to the warehouse. The conversation is the useful part. The names of the patterns are not.

## Common mistakes

- **One model for the whole company.** It satisfies nobody.
- **Drawing borders along the tables** or along the technical layers.
- **Only developers at the wall.**
- **Taking over foreign names** without translation.
- **Demanding strict consistency across borders**, without asking the experts.
- **Drawing once and never again.** Borders move, because the business does.

## Summary

- The same word with several meanings shows where a border runs.
- In a bounded context, every word has one meaning. Outside, only ids and agreed messages are shared.
- Event storming with experts finds borders faster than any analysis of code.
- Test a border with real changes: usually only one context should be affected.
- Translate foreign models at the border, and put your energy into the core.

## Check yourself

> [!QUESTION] "Customer" means something different in sales and in accounting. What do you do?
>
> - [ ] A large class with all fields for both
> - [ ] Force both departments to use the same definition
> - [x] Two models in two contexts, connected through the same id
>
> Both meanings are right in their area. A common class would have to serve two masters, and change for both.

> [!QUESTION] How do you check whether a border is in a good place?
>
> - [x] Play through real changes, and see how many contexts each touches
> - [ ] Count whether both sides have the same number of tables
> - [ ] Ask whether the diagram is symmetrical
>
> Borders are there to keep changes local. If every second change crosses it, it is wrong.

> [!QUESTION] What is an anti-corruption layer for?
>
> - [ ] It protects against attacks from the internet
> - [x] It translates a foreign model, so that its terms do not spread through your code
> - [ ] It makes calls faster
>
> The knowledge about the other system stays in one place. If it changes, only this place changes.

> [!QUESTION] An expert says: "If the stock is wrong for two minutes, we just call the customer." What does this mean for the design?
>
> - [ ] You still need a transaction across both contexts
> - [ ] The two contexts must become one
> - [x] A delay is acceptable, and the way to correct it already exists
>
> Ask what a mistake costs before you prevent it at great expense. Often the business has long had an answer.

**Next:** many services need the same things: encryption, retries, measurements. Does this belong into the network? [Service Mesh](/en/cloud-devops/service-mesh/).

**Read more:** [Bounded Context](https://martinfowler.com/bliki/BoundedContext.html), a short explanation by Martin Fowler.
