---
title: "What a Data Engineer Does"
description: "Who makes sure that the numbers in a report are there every morning, and right? The work, the tools, a normal day, and how it differs from data science."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [data-engineering, career, beginners]
draft: true
---

The owner of three shops asks a simple question: "What did we sell last month?" One shop writes its sales into a database, the second sends a spreadsheet by email, and the online shop has an [API](/glossary/#api). The prices are in two currencies. One file has the date 03/04, and nobody knows whether it means March or April.

Somebody has to bring all that together, every day, without mistakes. That is a **data engineer**.

## The job in one sentence

A data engineer makes sure that data arrives **where** it is needed, **when** it is needed, and that people can **trust** it.

```mermaid title="The way of the data"
flowchart LR
  A["Sources<br/>apps, files, APIs"] --> B["Collect"]
  B --> C["Clean<br/>and check"]
  C --> D["Store it<br/>for questions"]
  D --> E["Reports"]
  D --> F["Analysis"]
  D --> G["AI models"]
```

The steps in the middle are called a **pipeline**. You build it once, and it runs every hour or every night without you.

If it works, nobody notices. If it does not, the boss sees an empty report at nine in the morning.

## Who does what?

The names of the jobs overlap, and small companies often have one person for all of them. This is the usual division:

| Role | Main question | Typical result |
|---|---|---|
| **Data engineer** | How does the data get here, complete and correct? | A pipeline, clean tables |
| **Data analyst** | What do the data tell us? | A report, an answer |
| **Data scientist** | What will probably happen? | A model, an experiment |
| **Analytics engineer** | How do we shape the tables so that everybody calculates the same way? | Well-named tables for reports |
| **Backend developer** | How does the app work? | An app that creates the data |

Think of a restaurant: the engineer runs the supply and the kitchen, and the analyst cooks the meal that the guest ordered.

## A normal day

It is less about huge amounts of data than many expect, and more about details:

- **Look at last night.** Did all pipelines run? One failed, because a supplier has renamed a column.
- **Repair it,** and add a check so that it is noticed earlier next time.
- **Talk to people.** What does "active customer" mean? Marketing and sales give two different answers.
- **Build something new,** for example the connection to a new payment service.
- **Make something cheaper or faster.** A query reads two years, although it needs one day.
- **Read a colleague's code** and give feedback.

Asking what a word means is a large part of the work. A number can be calculated without a mistake and still answer the wrong question.

## What you need to learn

In this order:

1. **SQL.** By far the most important one. You will use it every day.
2. **Python.** To get data from files and APIs, and to connect things.
3. **The command line and Git,** as every developer.
4. **How data is modelled:** which tables, which columns, which keys.
5. **How pipelines work:** a schedule, checks, and safe repetition.
6. **Where data is kept:** databases, data warehouses, files.

Tools come after that. You will read many names in job adverts: Airflow, dbt, Spark, Kafka, Snowflake, BigQuery, Databricks. Nobody knows all of them. They change, and the ideas behind them stay. If you understand what a safe repetition is, you learn a new tool in a few weeks.

You do **not** need advanced mathematics. That is more important for data science.

## Do I need "big data"?

Most companies have less data than one thinks. A normal laptop can handle many millions of rows today, with the right file format. Tools that spread the work over many machines, such as Spark, are for what does not fit on one. Begin small. You will notice when you need more.

## What makes good data?

Six questions that you will ask again and again:

- Is it **complete**, or are rows missing?
- Is it **correct**: does it fit reality?
- Is it **unique**, or is something counted twice?
- Is it **up to date**?
- Is it **consistent**: does the same thing have the same name everywhere?
- **May we** have it? Names, addresses and health data are protected by law in many countries. The best protection for data that you do not need is not to collect it.

## Is it for you?

You will probably like it if you enjoy making things tidy, are patient with details, and are happy when something runs reliably. You will like it less if you want to see your work on the screen at once. Pages and apps are more visible.

There are several ways into the job. Some people come from working with spreadsheets, others from programming or from testing. If you often make reports by hand and wonder how that could happen by itself, you are already thinking like a data engineer.

## Try it on paper

Take the three shops from the beginning. Before you know any tool, answer these:

1. What must a row contain so that sales from all three can stand in one table?
2. How do you notice that the spreadsheet did not come today?
3. What do you do if the same file is sent twice?
4. Who decides which currency is used in the report?

Keep your answers. At the end of this series, look at them again.

## Common mistakes

- **Collecting tools instead of basics.** Ten tutorials about tools do not replace good SQL.
- **Believing that data is correct because it comes from a computer.**
- **Building without asking who needs it.** A pipeline that nobody uses still has to be repaired.
- **Waiting until you know everything.** A small pipeline that really runs shows more than a certificate.

## Summary

- A data engineer brings data to where it is needed, on time and correct.
- Analysts and scientists work with the data afterwards.
- SQL and Python come first. Tools come later, and change.
- Much of the work is details and asking what words mean.
- Good data are complete, correct, unique, up to date, consistent and allowed.

## Check yourself

> [!QUESTION] A report shows each sale twice. Who usually looks for the cause?
>
> - [x] The data engineer
> - [ ] The data scientist
> - [ ] The customer
>
> Something was loaded twice on its way into the tables. That way, the pipeline, is the work of the data engineer.

> [!QUESTION] What should you learn first?
>
> - [ ] A tool for many machines, such as Spark
> - [ ] The mathematics behind machine learning
> - [x] SQL
>
> You need it in nearly every task and in nearly every interview. Big tools make sense when you already know which problem they solve.

> [!QUESTION] Marketing counts 900 active customers and sales counts 1,200. What is the most likely reason?
>
> - [ ] The database calculates wrongly
> - [x] They mean different things by "active"
> - [ ] One of them has old software
>
> One may count purchases in the last month, the other in the last year. Agree on the meaning first, and only then write a query.

> [!QUESTION] You work for a shop with 50,000 orders a year. What do you need?
>
> - [x] A normal database and a small pipeline
> - [ ] A group of many machines
> - [ ] A system that handles every order within a millisecond
>
> That is little data for a modern computer. Additional machines would only bring additional work.

**Next:** many of the tools are used by typing: [The Command Line for Beginners](/en/operating-systems/command-line-basics/). If you know it already, go on with [SQL Basics](/en/databases/sql-basics/).

**Read more:** if you want to see a pipeline first, look at [Your First Data Pipeline](/en/data-engineering/first-data-pipeline/). It is a later part of this series.
