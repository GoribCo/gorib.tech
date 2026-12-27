---
title: "Data Catalogues and Lineage"
description: "'Is there already a table for that, and may I trust it?' How to answer this without somebody having to write everything down, and how to know before a change what it breaks."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, metadata, lineage, governance]
draft: true
---

There are 2,400 tables. Eleven of them have "customer" in their name: `customers`, `customers_new`, `dim_customer_v2`, `customers_final_ok`. A new colleague needs one. She asks in the chat. Three people answer, with three different tables.

At the same time, somebody in the shop wants to rename a column and asks: "Does anybody use that?" Silence. They do it. The next morning, the report for the management is empty.

Both are questions about data **about** data. What is there and what does it mean? That is what a *catalogue* answers. Where does it come from and where does it go? This is *lineage*.

## What people really ask

Before you look at products, collect the questions from the chat over two weeks. They are almost always these:

1. Is there already something about X?
2. **Which one** of the five is the right one?
3. What does this column mean?
4. Is it up to date, and is it right today?
5. Whom can I ask?
6. May I use it?
7. What breaks if I change it?
8. Why does the number look strange?

The first six are the catalogue, and the last two are lineage. A tool that beautifully displays 2,400 tables but does not answer question 2 makes it worse: now all eleven can be found faster.

## Do not write down what a machine knows

Most catalogue projects die in the same way. An afternoon is planned on which everybody describes "their" tables. 200 get a description, and after a year, half of it is wrong. Nobody trusts it any more.

So distinguish strictly:

| A machine collects | A person writes |
|---|---|
| Columns, types, size | **What is a row?** |
| Last update | What is it for, and what is it not for? |
| Who queries it, how often | Who is the owner? |
| Where it comes from | Special cases: "Before 2024 without tax" |
| Test results | "Recommended" or "out of date" |
| Possibly personal data (as a suggestion) | Confirmation of this |

The right side is short. Five lines for each table, and only for those that are **used**.

And the description lives **next to the code** that builds the table, in the same pull request. Then it is changed along with it:

```yaml title="models/dim_customer.yml"
models:
  - name: dim_customer
    description: >
      One row per customer and version. For the current state: is_current = true.
      Not for: people who only subscribed to the newsletter (see dim_subscriber).
    meta:
      owner: team-crm
      status: recommended
    columns:
      - name: customer_key
        description: Key of this version. Use it for joins with facts.
        data_tests: [unique, not_null]
      - name: segment
        description: Calculated every night. Empty for the first 24 hours.
```

The catalogue fetches it from there. Nobody types anything into a second system.

## The one that is right

The most valuable feature is a small mark: **recommended**. Only a table with an owner, a description, tests and a promise about its freshness gets it. Search shows these first.

And the opposite: **out of date, use X instead, will be deleted on 1 March.** Then really delete it! A catalogue in which nothing ever disappears turns into an attic. Look every quarter for tables that nobody has queried in 90 days. In many warehouses, that is more than half.

An order that is quick:

1. List the 50 most queried tables (the warehouse knows it).
2. Owner and "what is a row?" for each. One week.
3. Mark one per topic as recommended.
4. The rest is allowed to stay undescribed.

## Lineage

```mermaid title="Forwards: what breaks? Backwards: where does the mistake come from?"
flowchart LR
  A["shop.orders<br/><i>status</i>"] --> B["stg_orders"] --> C["fact_orders"]
  C --> D["revenue_by_day"] --> E["Report<br/>for management"]
  C --> F["Training data<br/>for forecast"]
  G["shop.customers"] --> H["dim_customer"] --> D
```

**Forwards** you ask before a change: if I touch `status`, who notices? **Backwards** you ask in the case of a mistake: the number in the report is strange, which way did it come?

There are two degrees of detail:

- **Between tables:** `fact_orders` comes from `stg_orders`. Easy, and enough for most questions.
- **Between columns:** `revenue` comes from `cents` and `status`. Better for changes, because otherwise "everything" always seems to be affected. Harder, because somebody has to understand the SQL completely.

### Where does it come from?

- **From the tool that transforms.** dbt knows the connections from `ref()`. That is the easiest way, but it ends at its own border.
- **From the query log** of the warehouse. It also sees what people do by hand. SQL is taken apart automatically for this.
- **Reported by the jobs themselves.** There is an open standard, [OpenLineage](https://openlineage.io/): when starting and ending, each job sends a message about what it read and wrote. Airflow, Spark, Flink and dbt can do this, among others. So the picture goes across tools.

Do not draw anything by hand. A diagram drawn by hand is wrong from the second week on.

And watch the **edges**. The most important parts are often missing: the app that writes the source, the spreadsheet that somebody downloads every Monday, the API that passes the data on to a partner. Enter these few by hand, since these are the ones that hurt.

## Put it to use where people work

A catalogue that one has to visit gets forgotten. It works if it comes to people:

- **In the pull request:** "This change affects 3 tables and the report for the management. Owner: team finance." An automatic comment. This is probably the best thing about lineage.
- **In the dashboard:** next to the number, "as of 07:12, owner: finance, 2 of 2 tests green".
- **In case of failure:** if `stg_orders` fails, the owners of everything behind it get **one** message, instead of eight teams searching independently.
- **In the SQL editor:** the description while typing.
- **For AI assistants:** they need exactly the same things: which table is recommended, what is a row, what do the values mean? Without this, they take `customers_final_ok`. Give them access only to the recommended ones.

## Governance, but useful

The word sounds like a committee. In practice, the catalogue lets you answer a few questions that the law or an auditor will ask, too:

- Where is there personal data? Tools can suggest it from names and samples, and a person confirms it.
- Who has access, and why? ([Access Control](/en/data-engineering/access-control-for-data/))
- Where did customer 4711 end up everywhere? Lineage shows into which tables the source flows.
- How long do we keep it?

A mark on the source column (`personal: true`) should **travel along** with the lineage. If `email` flows into a new table, this one is marked too, and gets the same protection, without anybody thinking about it.

## Which tool?

- **Up to about 100 tables:** the documentation that your transformation tool generates, plus a page "the 20 most important tables". Free, done in a day.
- **Your warehouse or lakehouse** has a catalogue: use this first.
- **Several systems, many teams:** something of its own, bought or open (for example OpenMetadata or DataHub). Allow for somebody who looks after it.

And before you buy, take your list of questions from the chat, and answer it with the tool, with **your** data. If question 2 is not easy, then not this one.

## Common mistakes

- **Describing everything**, instead of the 50 that are used.
- **Typing descriptions into a separate system.**
- **Not marking which one is right.**
- **Never deleting anything.**
- **Drawing lineage by hand.**
- **Measuring the number of described tables** instead of the questions in the chat.

## Summary

- A catalogue answers what is there and what can be trusted. Lineage answers where from and where to.
- Machines collect what can be collected. People only write meaning, owner and special cases, right by the code.
- "Recommended" and "out of date" are worth more than 2,000 descriptions.
- Get lineage from tools, logs and OpenLineage, and add the edges by hand.
- It has to show up where people work: in the pull request, in the dashboard, in the alarm.

## Check yourself

> [!QUESTION] Eleven tables have "customer" in their name. What helps new people most?
>
> - [ ] A complete description of all eleven
> - [x] One is marked as recommended, and the others as out of date with a date for deletion
> - [ ] A better search
>
> The question is not what there is, but which one is right. Afterwards, the wrong ones can go.

> [!QUESTION] Where does the description of a table best belong?
>
> - [ ] In a wiki
> - [ ] In the head of the owner
> - [x] Next to the code that builds it, in the same pull request
>
> Whoever changes the logic sees the text right beside it. Everywhere else, it gets old without anybody noticing.

> [!QUESTION] You want to rename a column. What do you use?
>
> - [x] Lineage forwards: what depends on it?
> - [ ] Lineage backwards: where does it come from?
> - [ ] The size of the table
>
> Forwards shows who is affected. Backwards helps you when a number is strange and you are looking for the cause.

> [!QUESTION] What is usually missing in automatically collected lineage?
>
> - [ ] The tables in the warehouse
> - [x] The edges: apps that write, downloaded files, passing on to partners
> - [ ] The names of the columns
>
> Tools only see what passes through them. A few entries by hand are worth it here, since these are the places that break unnoticed.

**Next:** now everybody finds everything. Who may see it? [Access Control for Data](/en/data-engineering/access-control-for-data/).

**Read more:** [OpenLineage](https://openlineage.io/), the open standard with a list of the tools that support it.
