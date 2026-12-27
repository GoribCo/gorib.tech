---
title: "The Junior Data Engineer Interview: What to Expect"
description: "The usual rounds, typical questions with good answers, a SQL task step by step, and what to do when you do not know something."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [career, interview, data-engineering, sql]
draft: true
---

You have an invitation. Now you read lists with "150 questions for data engineers" and feel that you know nothing.

Take a breath. For a junior position, nobody expects that you know everything. They want to know: Do you have the basics? How do you think? Can one work with you? This post shows what usually comes, and how to prepare without learning by heart.

## The usual rounds

Every company does it a little differently. If the invitation does not say it, **ask** what will happen. That is normal and makes a good impression.

| Round | What it is about |
|---|---|
| First call | Who are you, what are you looking for, salary, language |
| SQL | Almost always. One or more tasks, live or at home |
| Python | A small task with files, lists or dictionaries |
| Pipelines | "How would you build this?", often with your own project |
| The team | How you work, how you deal with mistakes |

Preparation in the right proportion: **half of your time for SQL**.

## A SQL task, step by step

> There is a table `orders` with `customer_id`, `order_date` and `amount`. Find the latest order of each customer.

The answer is less important than the way. So say what you think:

**1. Ask.** "Can a customer have two orders on the same day? What should I do then? Should customers without an order appear?" Many tasks leave this open on purpose.

**2. Say the plan.** "I number the orders of each customer from new to old, and keep number 1."

**3. Write it.**

```sql
WITH numbered AS (
  SELECT customer_id, order_date, amount,
         row_number() OVER (PARTITION BY customer_id ORDER BY order_date DESC) AS place
  FROM orders
)
SELECT customer_id, order_date, amount
FROM numbered
WHERE place = 1;
```

**4. Check it.** "If two orders have the same date, the database chooses one, and I cannot rely on which. I would also sort by the order number."

This last sentence often decides. If you know the pattern "best of each group" from [Window Functions](/en/databases/window-functions/), you can solve a large part of such tasks.

Practise these until you can write them without looking:

- Join two tables, and find rows **without** a partner.
- Group, and filter groups with `HAVING`.
- The best of each group, removing doubles, a running total.
- Compare with the day or month before.
- `NULL`: why does `WHERE city <> 'Lima'` also leave out the rows without a city?

(The last one: a comparison with `NULL` is neither true nor false, and `WHERE` keeps only what is true.)

## Typical questions

Do not learn these answers by heart. Read the question, answer it aloud, and then compare.

**What is the difference between `WHERE` and `HAVING`?**
`WHERE` filters rows before grouping, `HAVING` filters the groups afterwards.

**When does an index help, and what does it cost?**
It helps to find a few rows quickly. Each change has to update it too, and it needs storage. If you read nearly the whole table, it is of no use.

**Your pipeline failed in the middle. What do you do?**
Look at the error, repair the cause and start it again. That works because each run replaces its day in one transaction. If it did not do that, I would first have to find out what is already there.

**What is ETL, what is ELT?**
In ETL, the data are transformed before loading. In ELT, they are loaded raw, and transformed in the warehouse. The second way keeps the original data and uses the power of the warehouse.

**CSV or Parquet?**
CSV for exchange with people. Parquet between steps, because it knows the types, is smaller, and lets one read single columns.

**What is a fact table?**
A table with what happened, one row for each event, with numbers and keys to the dimensions.

**How do you notice that data are wrong?**
Checks before publishing: number of rows compared with the last days, doubles, missing values, possible ranges. And the comparison with the source.

**A report is suddenly slow. How do you begin?**
What has changed: the data, the query or the load? Then I look at the plan of the query with `EXPLAIN`, instead of guessing.

## "How would you build this?"

> We get a file with 2 million rows from a partner each night. The sales team wants to see it in the morning.

It is a conversation, not a test with one solution. A good order:

1. **Questions:** When does it come? What if it comes late, or twice? How exactly must it be on time? Who uses it, and for what?
2. **The simplest way:** keep the raw file, load it, clean it, check it, publish it.
3. **Then the trouble:** no file, a broken file, a new column, a second run.
4. **Only then tools**, and why. "For one file per night, cron would be enough for me. If more sources come, I would take an orchestrator."

```mermaid title="Draw something like this, and talk"
flowchart LR
  A["File from<br/>the partner"] --> B["Keep it raw"]
  B --> C["Load and<br/>clean"]
  C --> D{"Checks"}
  D -->|good| E["Table for sales"]
  D -->|bad| F["Message,<br/>yesterday stays"]
```

Whoever says "Spark and Kafka" at once has overlooked that 2 million rows fit on a laptop.

## When you do not know something

It will happen, and it is allowed. Do not invent anything. Good answers are:

- "I have not used that. I know that it is an orchestrator. I have worked with cron, and would look at first how it deals with failures."
- "I am not sure. My guess would be … because … I would check it in the documentation."

People who invent things are dangerous in this job: wrong numbers are worse than none. "I do not know, but this is how I would find out" is a **strong** sentence.

## Talk about your project

For your [project](/en/data-engineering/data-engineering-portfolio-project/), prepare three things that you can tell in two minutes each:

1. What it does, and for whom.
2. A decision: what else would have been possible, and why did you choose this?
3. Something that went wrong, and what you changed after it.

The third is the best. Everybody in the room has loaded something twice at some point.

## Your questions

You are also choosing. These show that you understand the work:

- How do you notice today that a pipeline has failed?
- Who helps me in the first weeks, and what would my first task be?
- What annoys you most about your data at the moment?
- Are there times when I have to be reachable at night?

If nobody can answer the first one, you know what your first months will look like.

## The last week

- Each day two SQL tasks, **aloud**, as if somebody were listening.
- Explain your project to a friend who does not program.
- Read the job advert again. For each tool in it: what is it for, in one sentence?
- The evening before: nothing new. Check the camera and the link, and go to bed.

If they say no, ask what was missing. You will not always get an answer, but when you do, it is worth more than ten lists of questions. And a no often has reasons that have nothing to do with you.

## Common mistakes

- **Writing in silence.** Nobody can see that you are thinking.
- **Starting without asking** when the task is unclear.
- **Naming tools instead of reasons.**
- **Tools on the CV that you have only read about.** They will ask.
- **Talking badly about others**, for example the last employer.

## Summary

- SQL is the most important part. Practise it aloud.
- First ask, then plan, then write, then check.
- For designs, begin simply, and think of the bad day.
- "I do not know, but I would look here" is a good answer.
- Prepare three short stories about your project.

## Check yourself

> [!QUESTION] You get a SQL task, and it does not say what should happen with equal values. What do you do?
>
> - [ ] Choose something and say nothing
> - [x] Ask, and say what you would do otherwise
> - [ ] Write two different solutions without a comment
>
> Unclear tasks are often on purpose. The question shows that you think about the data and not only about the syntax.

> [!QUESTION] They ask about a tool that you have never used. Which answer is best?
>
> - [ ] "Yes, I know that well."
> - [ ] "No."
> - [x] "Not used yet. I know what it is for, and have solved the same thing with something else."
>
> It is honest and shows that you understand the problem behind it. Made-up experience usually comes out with the next question.

> [!QUESTION] A file with 2 million rows comes every night. What is a sensible first proposal?
>
> - [x] A small pipeline on one machine, with raw data and checks
> - [ ] A group of ten machines, so that it grows with the company
> - [ ] A system that processes each row in real time
>
> The amount is small, and the result is needed in the morning. Start simply, and say at which point you would change it.

> [!QUESTION] For which story from your project should you prepare well?
>
> - [ ] The one in which everything worked at once
> - [x] The one in which something went wrong, and what you learned
> - [ ] The one with the most tools
>
> In daily work, something always goes wrong. Your story shows how you deal with it.

**Next:** you got the job. [Your First Weeks at Work](/en/career/first-weeks-at-work/) helps you to begin well.

**Read more:** go through the [series](/series/junior-data-engineer/) again, and answer only the questions at the end of each part. That shows you quickly where there are gaps.
