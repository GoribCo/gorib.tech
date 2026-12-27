---
title: "Data Contracts Between Teams"
description: "The shop renames a column, and three days later the revenue is wrong. How teams agree on data, write it down so that a program can check it, and change it without breaking anything."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, data-contracts, data-quality, teamwork]
draft: true
---

The shop team tidies up. `total` becomes `total_cents`, clean and with a test. Everything in the shop works. That night, the pipeline finds no column `total`, takes `NULL`, and the revenue is 0.

Who is at fault? Nobody. The shop team **did not know** that somebody was reading their table. You had simply connected to it. There was no agreement, so nobody could break one.

A **data contract** is this agreement: written down, and in such a way that a program can check it.

## You have known this for a long time

With an [API](/en/backend/openapi/), it is a matter of course: there is a description, nobody simply removes a field, and breaking changes get a new version. With data, people reach directly into somebody else's database and hope. A contract makes the table a **product** that somebody offers and is responsible for.

## What is in it?

```yaml title="orders.yaml"
name: orders
owner: team-shop
version: 1.2.0
description: One row per confirmed order. Cancelled ones stay, with status.
fields:
  order_id: { type: BIGINT, required: true, unique: true }
  cents:    { type: BIGINT, required: true, description: "Total with tax, smallest unit" }
  status:   { type: VARCHAR, required: true }
promises:
  fresh_within: 1 hour
  history: 3 years
```

| Part | Question that it answers |
|---|---|
| **Fields and types** | What do I get? |
| **Meaning** | Is the tax included? Are cancelled ones there? |
| **Rules** | What is always filled in, what is unique? |
| **Promises** | How fresh, how long is it kept? |
| **Owner** | Whom do I ask? |
| **Version** | What applies today? |

The **meaning** is the most valuable and is most often missing. A program notices a wrong type. It never notices that "revenue" suddenly contains the shipping costs.

If there are [personal data](/en/data-engineering/personal-data-in-pipelines/) in it, that is also noted for each field, and what they may be used for.

## A contract that nobody checks is a wish

This is a small program that compares a file with the contract:

```python title="contract.py"
import sys
import duckdb, yaml

contract = yaml.safe_load(open('orders.yaml'))
db, problems = duckdb.connect(), []
file = sys.argv[1]
found = {name: kind for name, kind, *_ in db.sql(f"DESCRIBE SELECT * FROM '{file}'").fetchall()}

for name, rule in contract['fields'].items():
    if name not in found:
        problems.append(f'{name}: missing')
        continue
    if found[name] != rule['type']:
        problems.append(f"{name}: {found[name]} instead of {rule['type']}")
    if rule.get('required'):
        empty = db.execute(f"SELECT count(*) FROM '{file}' WHERE {name} IS NULL").fetchone()[0]
        if empty: problems.append(f'{name}: {empty} empty')
    if rule.get('unique'):
        double = db.execute(f"SELECT count({name}) - count(DISTINCT {name}) FROM '{file}'").fetchone()[0]
        if double: problems.append(f'{name}: {double} doubles')

print('\n'.join(problems) or 'contract is kept')
sys.exit(bool(problems))
```

(The file name and the field names go directly into the SQL. This is only all right because they come from you. Never do that with [input from strangers](/en/security/sql-injection/).)

With a good file:

```text
contract is kept
```

With one after such a "tidy-up":

```text
order_id: 1 doubles
cents: VARCHAR instead of BIGINT
cents: 1 empty
status: missing
```

And the exit code is 1, so a pipeline stops.

## Where is it checked?

```mermaid title="The earlier, the cheaper"
flowchart LR
  A["In the CI of the shop team<br/>before the change"] --> B["When the data are handed over"]
  B --> C["When coming into the warehouse"]
```

1. **In the CI of the producer.** The change to the database does not get through as long as it breaks the contract. The person who can repair it learns of it in a minute, and before anything has happened. **This is the real gain.**
2. **When handing over.** With [Kafka](/en/data-engineering/kafka-basics/), the schema registry refuses messages that do not fit.
3. **When coming in.** The last net: the bad ones are put aside, and yesterday's data stay.

If you begin with only the third, that is already much better than nothing. But it only finds the damage, and does not prevent it.

## Do not connect to the inner tables

The database of the shop belongs to the shop. The team must be able to rebuild it, without asking you. So between the inside and the outside, there is something that is made for others:

- a **view** or a table `public_orders`, which keeps its form, even if the tables behind it change
- or **events**: "order placed", through an [outbox](/en/backend/outbox-pattern/)

The contract applies to this, and not to the inner tables. If you read by [CDC](/en/data-engineering/change-data-capture/), you see every inner change, so an outbox or a view is especially important there.

## Change without breaking

| Change | Breaks readers? |
|---|---|
| Add an optional field | No |
| Add a new value (`status = 'returned'`) | **Perhaps!** Whoever sorts by known values does not know it |
| Rename or remove a field | Yes |
| Change the type or unit | Yes |
| Change the **meaning** | Yes, and no check notices it |

For a breaking change, take the way that you know from [migrations](/en/databases/database-migrations/):

1. Add `total_cents` **beside** `total`. Both are filled in. Version 1.3.
2. Tell the readers, with a date.
3. Look at who still reads `total` (the log of the warehouse knows it).
4. Then remove it. Version 2.0.

## How to begin

The technology is the easy part. The agreement is the difficult one, because the work arises with the shop team, and the benefit with you. So:

1. **Take one table**, the one that has caused the most trouble.
2. **Show the damage:** "In the last quarter, the revenue was wrong four times for this reason." And who uses the data.
3. **Write the first draft yourself**, from what is there today. Talk through it for half an hour. In doing so, you nearly always find something that both understood differently.
4. **Build the check into their CI**, together, so that it takes seconds and says clearly what to do.
5. **Then the next.** Not 200 contracts at once.

And it applies in both directions: you say what you use the data for, and you report when you no longer need a field. That way, the shop team can also tidy up.

> [!NOTE]
> You do not need contracts for everything. For a table that only your own team writes and reads, a few [dbt tests](/en/data-engineering/dbt-basics/) are enough. A contract is worth it **where one team hands over to another**.

## Standards and tools

There is an open standard for the form, the **Open Data Contract Standard** (ODCS), from the Bitol project of the Linux Foundation. The tool `datacontract` checks such files against real databases. In dbt, `contract: { enforced: true }` on a model ensures that columns and types are as stated. Our small YAML is only for understanding: use the standard if several teams take part, so that tools can read it.

## Common mistakes

- **Writing a contract as a document and forgetting it.** What nobody checks is wrong after three months.
- **Dictating it.** A contract has two sides.
- **Only types, no meaning.**
- **Promising too much.** "Always fresh" cannot be kept. "Within one hour, on 99 % of the days" can.
- **Beginning with the tool** instead of with the conversation.

## Summary

- A data contract is an agreement on form, meaning, freshness and responsibility.
- It has to be checked, best of all in the CI of the producer.
- It applies to an outward view or to events, and not to inner tables.
- Breaking changes: new beside old, announce, observe, remove.
- Begin with one table and a conversation.

## Check yourself

> [!QUESTION] Where does the check bring the most benefit?
>
> - [ ] In the dashboard
> - [x] In the CI of the team that produces the data
> - [ ] In the warehouse, once a month
>
> There, the change is stopped before anything breaks, and the message reaches the person who can repair it.

> [!QUESTION] From now on, `cents` contains the shipping costs. Type and name stay. Who notices it?
>
> - [ ] The schema check
> - [ ] The database
> - [x] No program, only somebody who reads the description or is told
>
> That is why the meaning belongs in the contract, and a change to it is a breaking change.

> [!QUESTION] Why should you not read directly from the inner tables of the shop?
>
> - [x] Then the shop team could no longer rebuild anything without breaking you
> - [ ] Because they are always too large
> - [ ] Because SQL is forbidden there
>
> An outward view separates the two: the inside may change, and the promise stays the same.

> [!QUESTION] A field is to get another name. What is the first step?
>
> - [ ] Rename and send a message
> - [x] Add the new one beside the old one, and fill in both
> - [ ] Wait until nobody uses the data any more
>
> That way, everybody can switch in their own time. Only when nobody reads the old one is it removed.

**Next:** everything that you have built needs a place to run. Describe it as code: [Infrastructure as Code](/en/cloud-devops/infrastructure-as-code/).

**Read more:** the [Open Data Contract Standard](https://bitol-io.github.io/open-data-contract-standard/latest/).
