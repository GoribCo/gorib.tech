---
title: "The Semantic Layer: One Meaning for Every Metric"
description: "Three people calculate the average order: 260, 300 and 500. All three made no mistake. How to define a metric in exactly one place, and why this has become twice as important since machines ask the questions."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, metrics, semantic-layer, analytics]
draft: true
---

In the meeting, sales says: "The average order is 260." Finance says 300. The slide from marketing says 500. All three used the same table. The meeting is now about the numbers, and no longer about the shop.

```text
┌────────────┬───────────┬──────────────────────┐
│ all orders │ paid only │ average of countries │
│   double   │  double   │        double        │
├────────────┼───────────┼──────────────────────┤
│      260.0 │     300.0 │                500.0 │
└────────────┴───────────┴──────────────────────┘
```

Nobody miscalculated. Sales took all orders, including the refunded ones. Finance only the paid ones. And marketing calculated the average for each country first and then the average **of the averages**, in which one order from Germany counts as much as three from Bangladesh.

The tables were right. What was missing was the **meaning** on top of them.

## What is a semantic layer?

A place between the tables and those who ask, in which it says **once** what the words mean:

- **Things:** order, customer, product, and how they are connected.
- **Dimensions:** by what may one divide? Country, month, category.
- **Metrics:** how is it calculated, from what, and with which filter?

```mermaid title="Everybody asks for 'average order', and nobody writes the formula"
flowchart LR
  T["Tables<br/>(star)"] --> S["Semantic layer<br/><b>average_order =<br/>paid cents / paid orders</b>"]
  S --> A["Dashboard"]
  S --> B["Spreadsheet"]
  S --> C["App"]
  S --> D["AI assistant"]
```

Whoever wants to know something no longer asks "SELECT avg …", but: *average order, by country, for November*. The layer writes the SQL for it.

## A definition

This is the format of dbt from version 1.12 on (older versions write it differently). Other tools use other words for the same things:

```yaml title="fact_orders.yml"
models:
  - name: fact_orders
    semantic_model:
      enabled: true
    agg_time_dimension: ordered_at
    columns:
      - name: order_id
        entity: { type: primary, name: order }
      - name: customer_key
        entity: { type: foreign, name: customer }
      - name: ordered_at
        granularity: day
        dimension: { type: time }
      - name: status
        dimension: { type: categorical }
    metrics:
      - name: revenue_cents
        type: simple
        label: Revenue
        agg: sum
        expr: cents
      - name: order_count
        type: simple
        label: Orders
        agg: count_distinct
        expr: order_id
      - name: average_order
        type: ratio
        label: Average order
        description: >
          Paid orders without refunded ones, including tax, without shipping.
          Owner: finance.
        numerator: { name: revenue_cents, filter: "{{ Dimension('order__status') }} = 'paid'" }
        denominator: { name: order_count, filter: "{{ Dimension('order__status') }} = 'paid'" }
```

Look at `type: ratio`. The layer now knows that this is a **fraction**. If somebody asks by country, it calculates sum divided by sum for each country. If somebody asks for the total, it does **not** take the average of the countries, but again sum divided by sum. So the mistake from marketing is no longer possible.

This is the technical core: some numbers may be added up (turnover), others may not (averages, shares, **distinct customers**). 300 customers in January and 300 in February are not 600 customers. A finished table with monthly numbers invites this mistake. A definition prevents it.

## Why not simply a view?

You could put a table `kpi_monthly` there. For five numbers, that is enough. But then somebody asks by week, by country **and** category, only for new customers. For each combination you need another table, or somebody calculates again themselves.

The layer stores the **recipe** and not the meal. The combination is chosen when asking.

In between, there are practical steps, in this order:

1. The definition as **text**, in one place, with an owner. This is already half of the benefit.
2. A clean [finished table](/en/data-engineering/data-model-styles/), in which the filter is a column: `is_revenue = true`.
3. A real semantic layer, if several **tools** need the same metrics.

If you have only one reporting tool, it already contains such a layer. Use it. A separate one is worth it when the second tool is there.

## The difficult part is not the tool

Writing YAML takes an afternoon. Agreeing on "active customer" takes three weeks. This is not a delay but **the actual work**.

What helps:

- **One** person decides for each metric. Not a committee.
- Begin with the **ten** numbers that appear in the management meeting.
- If two definitions both have good reasons, they are **two metrics** with two names: "orders (placed)" and "orders (paid)". Do not force them into one.
- Write down **examples:** "An order for 100, of which 30 were refunded, counts as …?" In the examples, you find out that you did not mean the same thing.
- Write down what is **not** included. That is where the arguments arise.

### If a definition changes

It will. Finance decides that shipping now belongs to it. Then:

- The change is a pull request, with the owner as the reviewer.
- Calculate the **past** again too, or say clearly from when it applies. A curve with a jump in the middle that nobody explains costs a day in every meeting.
- Show the old and the new one next to each other for a month.
- A test with a known result: "For November 2026, the number is 1,204,300. If it changes, somebody has to approve it."

## And now machines are asking too

"What was our average order in November?", types somebody to an AI assistant. Without a layer, the model has to guess: which of the four tables, which column, does refunded count? It writes fluent SQL and delivers one of the three numbers from above. **Convincingly.**

With a layer, it only has to choose: metric `average_order`, by nothing, period November. That is a much smaller task with far fewer ways to go wrong, and the answer is the same as on the dashboard.

What else is needed for this:

- **Descriptions** that are written for somebody who has never been in the company. Including: "Not to be confused with …"
- **Other names:** people say "basket value", "AOV", "average purchase".
- The answer shows **which metric** with which filter was used.
- If there is no metric for the question, the assistant should say so, instead of inventing one.
- The **rights** of the person asking apply, not those of the assistant. ([Access Control for Data](/en/data-engineering/access-control-for-data/))
- A list of 50 real questions with the right answer, tested at every change.

## Do you tie yourself down?

Until now, each tool had its own language for it. In 2025, several providers began a common format, the *Open Semantic Interchange*, whose first version appeared in January 2026. It is now developed further as Apache Ossie. Whether everybody really supports it has to be shown. Until then: keep the definitions as text in Git, and with a tool that can export them. The definitions themselves, thought about and agreed on, are worth more than any format.

## Speed

The layer writes SQL each time, so it is as fast as the warehouse. If the same question comes a thousand times a day, let it be calculated in advance: many layers can do this themselves and choose the finished table if it fits. Only begin with this once it is too slow.

## Common mistakes

- **Buying the tool, and not agreeing on the words.**
- **Defining 300 metrics.** Ten that are right are worth more.
- **Averages of averages.**
- **Adding up distinct customers.**
- **Allowing the reports to continue calculating themselves.** The old way has to go.
- **Changing a definition silently.**

## Summary

- Different numbers often come from different meanings, and not from mistakes.
- A semantic layer defines things, dimensions and metrics once, and writes the SQL itself.
- It knows what may be added up and what may not.
- The work is in agreeing: one owner, examples, and two names for two meanings.
- It gives AI assistants a choice instead of a guessing game.

## Check yourself

> [!QUESTION] Average order: BD 100 with three orders, DE 900 with one. What is the average of all orders?
>
> - [ ] 500
> - [x] 300
> - [ ] 1,000
>
> (3 × 100 + 900) / 4 = 300. The average of the two countries is 500, but this answers a different question.

> [!QUESTION] Sales and finance count orders differently, both with good reasons. What do you do?
>
> - [ ] The management decides on one, and the other is forbidden
> - [ ] Take the average of both
> - [x] Two metrics with two clear names
>
> Both numbers are needed. Harmful is only that they have the same name.

> [!QUESTION] What does an AI assistant gain from a semantic layer?
>
> - [x] It chooses a defined metric, instead of guessing tables and filters
> - [ ] It needs no rights any more
> - [ ] It gets faster because of the YAML
>
> Free SQL looks right even if it is not. A choice from few, described metrics is easier and can be checked.

> [!QUESTION] What is the best first step for a company without any definitions?
>
> - [ ] Compare the tools for a semantic layer
> - [x] Write down ten important metrics as text with an owner and examples
> - [ ] Enter all the columns of the warehouse in a list
>
> Without agreement, the tool only stores the confusion. With it, even a simple page helps.

**Next:** "customers" are counted. But is Maria Gonzales from the shop the same person as M. Gonzalez from the invoices? [Master Data](/en/data-engineering/master-data/).

**Read more:** [About MetricFlow](https://docs.getdbt.com/docs/build/about-metricflow) in the dbt documentation, with all types of metrics.
