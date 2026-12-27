---
title: "Design a Data Platform from Requirements"
description: "Most data platforms begin with a list of tools. Begin with five decisions that people want to make instead. How to turn them into numbers, a simple first version, and a plan for growth."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, architecture, planning, platform]
draft: true
---

"We need a data platform." Three months later there is a streaming system, a lakehouse, an orchestrator, a catalogue and a bill. And the head of sales still copies numbers out of an export into a spreadsheet every Monday, because the platform does not have the one table they need.

Nobody chose badly. They only began at the wrong end: with the tools. A data platform is not a collection of software. It is the way from **something that happened** to **somebody who decides better**. So start with the second one.

## Which decisions should become better?

Talk to five to ten people who work with numbers. Do not ask "Which data do you need?", since the answer is always "all of it". Ask:

- What did you decide last week, and with which number?
- What would you do differently if you knew it sooner?
- Where do you calculate something by hand today?
- Which number do you **not** trust, and why?

Afterwards, you have a list like this:

| Who | Decision | How fresh? | If it is wrong |
|---|---|---|---|
| Purchasing | What do we order? | Every morning | Full or empty warehouse |
| Finance | Close the month | Once a month | Trouble with the auditor |
| Support | Is this customer affected? | Minutes | Annoying |
| Shop | Which products are shown first? | An hour | A little less turnover |
| Management | Are we growing? | Once a week | Wrong strategy |

This table **is** the design. Almost everything that follows can be read from it.

## Turn it into numbers

For each source and each use, find out:

- **Quantity:** rows and gigabytes a day, and how it grows. Really measure it, do not guess.
- **Freshness:** how old may the data be when somebody looks at it?
- **Correctness:** may it be off by 1 %, or does every cent have to be right?
- **History:** how far back? May the past change?
- **Protection:** is there personal data in it? Who may not see it?
- **How bad is a day without it?**

An example calculation. A shop has 40,000 orders and 6 million clicks a day. An order is about 1 kB, and a click is 300 bytes:

- Orders: 40 MB a day, 15 GB a year.
- Clicks: 1.8 GB a day, about 650 GB a year. In a compressed column format, often a fifth to a tenth of that.

Everything together fits on **one** disk. That is good news, and applies to most companies: they do not have a problem of quantity, but one of order. Whoever does this calculation first saves themselves a cluster.

## The parts, and not yet their names

```mermaid title="Every data platform consists of these parts"
flowchart LR
  S["Sources<br/>apps, partners,<br/>events"] --> I["Take in"] --> R["Raw<br/>unchanged"] --> T["Clean and<br/>shape"] --> M["Tables that<br/>mean something"] --> U["Reports, tools,<br/>models, AI"]
  O["Orchestration · quality · rights · catalogue · costs"] -.-> I
  O -.-> T
  O -.-> M
```

For each part, one question decides:

- **Take in:** does the source push or do you fetch? Files, an API, or [changes from the database](/en/data-engineering/change-data-capture/)?
- **Raw:** kept unchanged, so that you can calculate everything again. This is the most important insurance.
- **Shape:** SQL in the warehouse, as long as that is enough. Mostly it is.
- **Tables with meaning:** here is the [model](/en/data-engineering/data-model-styles/), and here most of the thinking goes.
- **Use:** who reads it with which tool?

The row at the bottom is no luxury for later. Without checks, rights and a person responsible, the best table is only another number that nobody trusts.

## The first version

Boring, and finished in weeks:

1. **One** place for storing and calculating: a warehouse in the cloud or, with small quantities, simply a PostgreSQL that is separate from the app.
2. The **two or three** most important sources, once a day.
3. SQL transformations in Git, with tests ([dbt](/en/data-engineering/dbt-basics/) or something like it).
4. **One** report for **one** decision from the table above.
5. A message if something fails or is missing.

No streaming, no cluster, no catalogue product. And still you have the complete path once, from the source to the decision. It shows you what is really difficult, and it is almost never what you expected. Usually it is the question of what "customer" means.

## When does it grow?

For each part that you leave out, write down **the sign** by which you will notice that you need it:

| Extension | When? |
|---|---|
| Streaming | A decision in the table needs minutes, and somebody really acts within minutes |
| Lakehouse with open tables | Several engines have to read the same data, or the storage in the warehouse becomes too expensive |
| Spark | A step no longer fits on **one** large machine |
| Catalogue | People ask more than once a week "Is there already a table for …?" |
| A platform team of its own | More than three teams build pipelines and all solve the same problems |

A [decision record](/en/system-design/architecture-decision-records/) for each one: chosen, rejected, and when we will look at it again.

## Buy or build?

You will not build most parts. The question is how much you buy at once:

- **Everything from one provider:** quickly started, one bill, one contact. You are tied to it.
- **Best single parts:** more freedom, and you are the one who glues them together and is woken up.
- **Running open source yourself:** no licence fee, but it costs people. Count at least the hours for updates, monitoring and failures.

Whatever you choose, keep two things so that you can carry them away: your **data** in an open format, and your **logic** as SQL or Python in Git, not in a click interface. Then changing is work, but not a disaster.

## Quality is designed too

Put a promise next to each important table, visible to everybody:

```yaml title="orders_daily.yml"
table: orders_daily
owner: team-orders            # a team, not a person who is on holiday
purpose: Purchasing decides at 08:00 what to order
fresh: every day by 07:00
complete: at least 99.5 % of the orders from the shop
if it is late: message in #data-status before 07:15
personal data: none
```

That is a [service level](/en/cloud-devops/slos-and-error-budgets/) for data. It also tells you where **no** effort is needed: the table without an owner and without a purpose may be deleted.

## The people

A platform fails more often because of this than because of technology:

- **Who builds the tables?** A central team knows the technology, and the departments know the meaning. In the beginning: central, with somebody from the department at the table. Later perhaps differently, see [Data Mesh](/en/data-engineering/data-mesh/).
- **Who defines "turnover"?** One person has the last word for each important term.
- **Who repairs the source** if it delivers rubbish? Whoever writes it, and not whoever reads it. ([Data Contracts](/en/data-engineering/data-contracts/))

And move the people away from the old way actively. As long as the export for the spreadsheet exists, it will be used, and there are two truths. The project is finished when it is switched off.

## One page for everybody

At the end there should be one page: the table of decisions, the picture, the first version, the signs for growth, the costs per month (estimated, with the calculation) and the open questions. If this cannot be explained in ten minutes, it is too large for the beginning.

## Common mistakes

- **Beginning with tools.**
- **"All the data first, and then we'll see."** It becomes a store that nobody can find anything in.
- **Planning for quantities that nobody has measured.**
- **Real time for reports that somebody reads on Mondays.**
- **Not keeping the raw data.**
- **Tables without a responsible person.**
- **Never switching off the old way.**

## Summary

- Begin with decisions, and derive freshness, correctness and history from them.
- Calculate the quantities. They are usually smaller than you think.
- Build one complete path for one decision first, boring and in weeks.
- For everything that you leave out, note the sign by which you will know that it is time.
- Keep data and logic portable, and give each important table an owner and a promise.

## Check yourself

> [!QUESTION] What do you ask first when a company wants a data platform?
>
> - [ ] "Which cloud do you use?"
> - [x] "Which decisions do you make with numbers, and what is annoying about it?"
> - [ ] "How much data do you have?"
>
> Freshness, quantity and correctness follow from the decisions. Without them, every tool is right, and none.

> [!QUESTION] 2 GB of new data arrives every day. What does that suggest?
>
> - [x] A warehouse or one good machine is enough for a long time
> - [ ] A Spark cluster is needed
> - [ ] It has to be processed as a stream
>
> That is less than 1 TB a year, and even less when compressed. Today, one machine calculates that without trouble.

> [!QUESTION] Why do you keep the raw data unchanged?
>
> - [ ] Because storage is free
> - [ ] So that users can look at it directly
> - [x] So that you can calculate everything again if the logic was wrong
>
> Mistakes in the transformation are certain to come. With raw data, they are an afternoon of work. Without, they are final. Personal data in it still needs a deadline for deletion.

> [!QUESTION] Somebody wants streaming "because it is modern". What do you check?
>
> - [ ] Which streaming system is the fastest
> - [x] Whether somebody really acts within minutes because of it
> - [ ] Whether the team would like to learn it
>
> Fresh data only have a value if a decision happens equally fast. Otherwise, you pay every day for something that is read on Monday.

**Next:** if several engines are to use the same data, open tables come into play. [Lakehouse Architecture in Depth](/en/data-engineering/lakehouse-architecture/).

**Read more:** [What a Data Engineer Does](/en/data-engineering/what-a-data-engineer-does/) if you want to refresh the basics.
