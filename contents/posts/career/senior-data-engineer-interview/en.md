---
title: "The Senior Data Engineer Interview"
description: "'Design a data platform for a food delivery service.' The best candidates do not draw anything for the first five minutes. What is different at this level, with a complete example and the questions that go deep."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [career, interview, data-engineering, senior]
draft: true
---

"Design a data platform for a food delivery service." The candidate goes to the board and draws: Kafka, Flink, Iceberg, Spark, a feature store. After three minutes it is full. "Good. And **who** needs this?" Silence.

At this level, nobody doubts that you know the tools. It is about whether you can work out from a vague wish what is needed, what is not, and what it costs. General things about senior interviews are in [The Senior Engineer Interview](/en/career/senior-engineer-interview/). This is about data.

## The usual rounds

| Round | They look at |
|---|---|
| Design of a platform or pipeline | Questions, reasons, operation, cost |
| Data modelling | What is a row? History? Questions from the business |
| SQL and code | Correct and readable, with special cases |
| Going deep into a topic | Something that you have really done |
| Working together | Influence without power, mistakes, priorities |

SQL still comes up, also at this level. Window functions, sessions from clicks, gaps in series, a join that multiplies rows. If you mostly review others, practise for a few evenings. ([Window Functions](/en/databases/window-functions/))

## A design, from start to finish

The food delivery service. 45 minutes. Suggest the division yourself.

### Minutes 1 to 8: ask

- "Who makes which decisions with it?" → *Operations sees delays, finance pays restaurants every week, product looks at usage.*
- "How fast do they act?" → *Operations in minutes, the others in days.*
- "How many orders?" → *300,000 a day, in three countries.*
- "How exact must it be?" → *Payments to the cent. The rest, roughly.*
- "What exists already?" → *An app with PostgreSQL, and four data people.*

Write it at the edge of the board. You will need it for every decision.

### Minutes 8 to 12: calculate

300,000 orders × about 10 status changes = 3 million events a day, around 35 per second, ten times as many in the evening. At 500 bytes: 1.5 GB a day. The positions of the riders are more: 10,000 riders, every 5 seconds, for 8 hours is about 58 million a day, so perhaps 6 GB.

And now the sentence that shows experience: "**This is not much.** One warehouse can do it easily. Only the positions are worth a thought: do we need each one, or is one per minute enough after a week?"

### Minutes 12 to 25: the simplest thing that works

```mermaid title="Two speeds, and one source of truth"
flowchart LR
  A["App database"] -->|"changes"| B["Raw,<br/>unchanged"]
  R["Positions<br/>of the riders"] --> B
  B -->|"every 2 minutes"| C["Live table:<br/>delays"] --> O["Operations"]
  B -->|"every night"| D["Star: orders,<br/>restaurants, riders"] --> F["Payment run<br/>+ checks"]
  D --> P["Product, reports"]
```

Say why:

- "Operations acts in minutes, so a job every two minutes is enough. I am leaving out a stream processor, because four people would have to run it. If we want to **automatically** reassign riders, this changes." ([Batch or Streaming](/en/data-engineering/batch-or-streaming/))
- "The payments come only from the night run, with a comparison against the app: number and sum have to agree to the cent, otherwise nothing is paid out."
- "Raw data stays, so that we can calculate again if a commission was wrong."

### Minutes 25 to 38: go deep

Choose the hard part **yourself**. Here it is the payments, not the positions:

- An order is cancelled three days later. In which week does it count? → Two times: when it happened and when it was booked. Closed weeks are not changed, but corrected in the next one.
- The commission of a restaurant changes on Wednesday. → [Versions](/en/data-engineering/slowly-changing-dimensions/) with validity.
- The run crashes halfway and starts again. → Each payment has a key of restaurant and week, so that nobody is paid twice.
- The app team renames a column. → A [contract](/en/data-engineering/data-contracts/), tested in **their** CI.

### Minutes 38 to 45: operation and limits

What wakes somebody up? Who may see the addresses? What does it cost a month? What did I leave out, and at which sign would I add it? End by yourself with: "The greatest risk in this design is …"

## Questions that go deep

They ask until you no longer know. This is intended, and no bad sign. Typical chains:

**"The job got twice as slow last night. What do you do?"** → First: more data, or the same amount? Then the longest stage, median against maximum, new small files, a changed plan. Not: "a larger cluster".

**"Two dashboards show different turnover."** → Same definition? Same time? Same time zone? Then compare one single day, then one single order. In the end, a common definition, so that it does not happen again.

**"How do you know that your data is right?"** → Not "we have tests", but: which ones, compared with what, who notices, and when did it last find something?

**"Your exactly-once pipeline: what happens if it crashes right after writing?"** → You should be able to say this for **your** system, from the inside. ([Exactly-Once](/en/data-engineering/exactly-once-streams/))

**"How would you cut the costs in half?"** → Look at the ten most expensive queries. What does nobody read? What runs hourly and could run daily?

**"When would you *not* build a lakehouse?"** → Whoever can only list advantages has not yet had to run one.

## Modelling

A frequent task: "Model the orders of this shop." Before you draw tables:

1. "Which questions should be answered?" Have three named.
2. "One row is …" Say this **aloud** for each table.
3. What changes, and do we need the past?
4. What makes it difficult: partial deliveries, refunds, vouchers, several currencies?

Then a star, and check with one of the three questions: write the query. If it needs five joins, look at it again.

## Your own project

They will ask for "the project of which you are proud". Prepare **one** down to the last detail: quantities, costs, how long it ran, what broke, what you would do differently.

At senior level, the most interesting questions are about people: "How did you get the app team to accept the contract?" "Who was against it?" "What did you stop?" If your story only has tables in it, half is missing.

A good story: a pipeline that you **switched off**. It shows that you look at benefit and not at size.

## AI in the interview

You will probably be asked how AI changes your work. Better than an opinion is an example: what do you let it write, how do you check its SQL, and where do you not allow it? And for platforms: how would you prepare your tables so that an assistant answers correctly? (Definitions, recommended tables, rights of the person asking. See [The Semantic Layer](/en/data-engineering/semantic-layer/).)

## What to ask them

- "Which number do people here trust the least?"
- "Who decides what 'active customer' means?"
- "What happens if a source changes its schema? Tell me about the last time."
- "What share of the work is repairing?"
- "What does the platform cost a month, and who looks at it?"
- "Which table would you like to delete, and why does it still exist?"

If the answers are honest, that is a good sign, even if they are not pretty.

## Two weeks

| Days | What |
|---|---|
| 1–2 | Prepare your own project, with numbers |
| 3–5 | Three designs aloud: delivery service, bank, sensors |
| 6–8 | SQL: windows, sessions, duplicates, gaps |
| 9–10 | Modelling: two examples, with the query to check |
| 11–12 | Go deep: Spark or your warehouse, streams, one table format |
| 13 | Run through once with a friend |
| 14 | Rest |

## Common mistakes

- **Drawing tools before the first question.**
- **Planning for a billion** if there are 300,000.
- **Forgetting the money**, the rights and the operation.
- **"We use X"** without a reason why.
- **Not mentioning the people** who use the data.
- **Bluffing in the depth.**

## Summary

- First who decides what, and how fast. Then calculate. Then draw.
- Build the simplest thing that is enough, and say at which sign you would extend it.
- Lead the conversation yourself to the hard part, usually money and late changes.
- Know one project of your own completely, people included.
- Ask about trust, definitions and costs.

## Check yourself

> [!QUESTION] "Design a data platform for X." What do you do first?
>
> - [ ] Draw the usual layers
> - [x] Ask who makes which decisions with it, and how quickly
> - [ ] Suggest a cloud provider
>
> Everything else follows from the answers. Without them, you are designing for an imaginary company.

> [!QUESTION] You calculate 8 GB of new data a day. What do you say?
>
> - [ ] "Then we need a cluster"
> - [ ] Nothing, the number is only for the interviewer
> - [x] "This is little, a warehouse is enough. I would extend it at …"
>
> A number is only useful if a decision follows from it. Recognising that something is small shows experience.

> [!QUESTION] Two dashboards show different turnover. What is a good first step?
>
> - [x] Compare the definition and the period, and then break it down to a single day and a single order
> - [ ] Calculate both again
> - [ ] Take the higher one
>
> Usually, two different things are being measured. A single order that is counted in only one of them shows the difference immediately.

> [!QUESTION] The interviewer keeps asking until you no longer know. What does that mean?
>
> - [ ] You have failed
> - [x] They are looking for the limit of your knowledge, and how you deal with it
> - [ ] You should quickly change the subject
>
> Say where your knowledge ends, and how you would find out. This is exactly what people do who can be relied on during a failure.

**Next:** data platforms have to run too. The next role is about keeping everything running. [Become a Senior SRE or Platform Architect](/series/senior-sre-platform-engineer/).

**Read more:** [Design a Data Platform from Requirements](/en/data-engineering/design-a-data-platform/), as practice for the most important round.
