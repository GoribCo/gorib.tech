---
title: "The Mid-Level Data Engineer Interview: What to Expect"
description: "SQL with a trap, a data model on the board, a pipeline that must survive a bad night. The five rounds, real-style questions with good answers, and how to prepare in four weeks."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, interview, data-engineering, sql]
draft: true
---

In a junior interview, the question is: "Can you write a pipeline?" At the mid-level, it is: **"What happens when it breaks at three in the morning, and what did you do so that it hardly matters?"**

Companies ask differently. But the rounds are similar, and so is what the good answers have in common: they name the **price** of a decision. Whoever says "Kafka, because it is modern" is a junior. Whoever says "A run every ten minutes is enough here, so I save us Kafka" is not.

## The rounds

| Round | What is checked | Length |
|---|---|---|
| Conversation | Motivation, projects, how you explain | 30 min |
| SQL | Window functions, traps with joins, speed | 45–60 min |
| Python or a task | Clean, tested, can be repeated | 60 min, or at home |
| Data model and pipeline design | Grain, history, repetition, costs | 60 min |
| Working together | Errors, conflicts, priorities | 45 min |

## SQL: the trap is in the join

> "Two tables: `orders(id, customer_id, cents)` and `payments(order_id, cents)`. An order can have several payments. Give the total of the orders and the payments for each customer."

The quick answer is wrong:

```sql
SELECT o.customer_id, sum(o.cents) AS ordered, sum(p.cents) AS paid
FROM orders o LEFT JOIN payments p ON p.order_id = o.id
GROUP BY o.customer_id;
```

An order with two payments appears twice, and is counted twice. First bring both to the same **grain**, then join:

```sql
WITH paid AS (
  SELECT order_id, sum(cents) AS cents FROM payments GROUP BY order_id
)
SELECT o.customer_id, sum(o.cents) AS ordered, coalesce(sum(p.cents), 0) AS paid
FROM orders o LEFT JOIN paid p ON p.order_id = o.id
GROUP BY o.customer_id;
```

Say out loud: "One order can have several payments, so I add those up first." This sentence is worth more than the query.

Another frequent one: **"Give the newest row for each customer."**

```sql
SELECT * FROM (
  SELECT *, row_number() OVER (PARTITION BY customer_id ORDER BY changed_at DESC, id DESC) AS n
  FROM customer_changes
) t WHERE n = 1;
```

The `id DESC` is the detail: with two changes at the same second, the result would otherwise be random. Practise [window functions](/en/databases/window-functions/) until they come easily: running total, difference from the day before, gaps in a series.

> "The query takes 20 minutes. What do you do?"

Look at the plan, before you change anything. How much is read? Does the filter on the [partition](/en/data-engineering/partitioning-and-clustering/) work? Does the number of rows explode in a join? Is one key much larger than the others?

## The data model

> "Model the sales of a shop. A customer can move to another city. The boss wants revenue by city."

They want to hear your question: **"The city at the time of the purchase, or the one today?"** From it follows whether you need the [history](/en/data-engineering/slowly-changing-dimensions/). Then the order:

1. The grain: "one row per item of an order"
2. The facts: amount, quantity
3. The dimensions: customer, product, day
4. History: for the customer type 2, with `valid_from` and `valid_to`
5. Which questions can I answer with it, and which not?

## Design a pipeline

> "The orders from our shop database should be in the warehouse every morning. Design it."

Do not start with tools. Ask first: How many? How fresh? Who uses it, and what happens if it is wrong? Can rows change afterwards? Are there personal data in it?

```mermaid title="The answer as a picture"
flowchart LR
  A["Shop database<br/>(read replica)"] --> B["Raw files,<br/>one folder per day"]
  B --> C["Warehouse:<br/>replace the last 3 days"]
  C --> D["Checks"] --> E["Finished tables"]
  O["Orchestrator:<br/>repeat, alarm"] -.-> B & C & D
```

Then the part in which the mid-level shows itself. Go through the bad cases **by yourself**:

- **It runs twice.** Every step [replaces](/en/data-engineering/safe-reruns/) its day.
- **Orders come late or change.** I load the last three days again, and once a week I compare the totals.
- **A column is gone.** The check stops, yesterday's data stay, and a message goes out.
- **We have to calculate the last year again.** The [raw data](/en/data-engineering/etl-or-elt/) are there, and the day is an input.
- **The reader gets wrong numbers.** I write beside it, check, and then exchange.

And at the end the price: "When would I change this? If somebody needs the orders within a minute, I would take [CDC](/en/data-engineering/change-data-capture/). For the morning, that is not worth the effort."

## Short questions, and what a good answer contains

| Question | It should contain |
|---|---|
| ETL or ELT? | Raw data first, so that one can calculate again. Exception: personal data are masked before |
| Why is a columnar database fast? | Reads only the necessary columns, compresses well, skips blocks |
| What is a shuffle in Spark? | Data move between computers. Expensive, so join small tables by broadcast |
| How do you guarantee the order in Kafka? | Only within a partition, so choose the key |
| What does "exactly once" mean? | At least once, plus a write that does no harm the second time |
| What is a watermark? | The assumption that everything up to a certain time is there. Waiting against completeness |
| Iceberg: what for? | Transactions, changes and old versions on files in storage |
| How do you delete a person? | Know where they are, one place, and think of old versions and backups |

Do not learn these by heart. If the follow-up question "and why?" comes, only understanding helps.

## The task at home

Often: "Here are three CSV files. Load them, clean them, and answer these questions." What is looked at:

1. **It runs** with one command from the README.
2. **It can run twice.**
3. **Three or four [tests](/en/data-engineering/test-a-data-pipeline/)** for the difficult rules.
4. **Bad rows** are counted and put aside, not silently dropped.
5. **A paragraph "What I would do next"**, and which assumptions you made.

A small, clean solution beats one with Airflow, Spark and Kubernetes for 2 MB. Ask how much time is expected, and keep to it.

## About working together

Have four stories ready, each two minutes long: **situation, what you did, what came out of it, what you learned.**

- A mistake of yours that got into production
- Data that were wrong, and how you found the cause
- A disagreement with a colleague or another team
- Something you did **not** build, although somebody wanted it

With the mistake, do not choose a harmless one ("I work too much"). They want to see whether you talk openly about it, and what has been different since. And tell only what really happened: the follow-up questions go into the details.

## What you ask

- "What was the last incident with data, and what did you change?"
- "Who is responsible when the shop changes a column?"
- "How long does it take from a change to production?"
- "How much of the time goes into new things, and how much into repairs?"
- "What should I have achieved after six months?"

The answers tell you more than the job advertisement.

## Four weeks

| Week | What |
|---|---|
| 1 | SQL every day: joins with different grain, window functions, dates |
| 2 | Modelling: three businesses that you know (library, taxi, clinic) |
| 3 | Out loud: one pipeline design every two days, 40 minutes with a clock |
| 4 | Your stories, a [practice conversation](/en/career/coding-interview/) with somebody, gaps |

Along the way: be able to explain one project of your own in depth. "Why did you do it like that? What would you do differently today?"

## Common mistakes

- **Naming tools instead of reasons.**
- **Saying nothing while thinking.** They want to follow your thoughts.
- **Bluffing.** "I have not used Flink. I know the idea of windows, and would go about it like this …" is a good answer.
- **Designing only the good day.**
- **Not asking about the amount of data.** For 5 GB, one [does not need Spark](/en/data-engineering/spark-basics/).

## Summary

- At the mid-level, the bad day counts: twice, too late, wrong, all over again.
- In SQL, first say the grain, then join.
- In the design, first ask, then draw, and at the end name the price.
- Small, tested and repeatable beats large and modern.
- Prepare true stories, and good questions of your own.

## Check yourself

> [!QUESTION] The totals of the orders are too high after a join with payments. What is the reason?
>
> - [ ] `LEFT JOIN` is wrong here in principle
> - [x] An order with several payments appears several times
> - [ ] `sum` counts empty values
>
> The two tables have a different grain. Add up the payments for each order first, and then join.

> [!QUESTION] "Design a pipeline for our orders." What do you say first?
>
> - [ ] "I would take Kafka and Spark."
> - [ ] "What does your warehouse cost?"
> - [x] "How many are there, how fresh must they be, and who uses them?"
>
> The answers decide everything else. Without them, you design for a problem that they may not have.

> [!QUESTION] You are asked about a tool that you do not know. What is best?
>
> - [x] Say so, and explain how you would approach it with what you know
> - [ ] Pretend, and hope for no follow-up question
> - [ ] Change the subject
>
> Honesty and a sensible approach are exactly what they need at work. Bluffing falls apart at the second question.

> [!QUESTION] The task at home contains files of 2 MB. What makes the best impression?
>
> - [ ] A cluster with Spark and Airflow
> - [x] A small program with tests that can run twice, and a short README
> - [ ] As many charts as possible
>
> It shows judgement: the means suit the problem, and the important things (repeatable, tested, understandable) are there.

**Next:** go back to the [roadmap](/series/mid-level-data-engineer/) and fill the gaps that you noticed here. If you want to know more about operating all of this, the [Mid-Level DevOps Engineer](/series/mid-level-devops-engineer/) follows.

**Read more:** practise [reading other people's pipelines](/en/programming/read-unfamiliar-code/), because that will be the first weeks in the new job.
