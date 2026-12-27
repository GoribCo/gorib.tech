---
title: "Feature Stores and Training Data"
description: "In the test, the model was brilliant. In reality, it was useless. It had seen the future during training. How to build training data that is honest, and when a feature store is worth it."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, machine-learning, feature-store, data-quality]
draft: true
---

A bank trains a model: who will not pay back their loan? In the test, it is right 97 % of the time. Champagne. In use, it is hardly better than guessing.

The reason was a harmless column: "number of late payments". In the training data, it had its value from **today**. For people who had not paid back, there were of course many late payments, **afterwards**. The model had learned to read the future. On the day of the decision, this future does not yet exist.

This is called *data leakage*. It is the most common reason why good models turn out to be bad, and it is not a problem of machine learning but one of **data engineering**.

## Three words

- **Feature:** a property from which the model learns. "Orders in the last 30 days."
- **Label:** what it is to predict. "Loan not paid back."
- **Point in time:** the moment at which the decision is made. **Nothing that became known later** may be in the features.

## Look at the mistake

Two customers get a loan on 10 March. Ben later stops paying. His late payments: 1 in January, 7 in June.

```python title="pit.py"
import duckdb
db = duckdb.connect()
db.sql("""
CREATE TABLE loans AS SELECT * FROM (VALUES
  ('ana', TIMESTAMP '2026-03-10', false), ('ben', TIMESTAMP '2026-03-10', true)) t(customer, decided_at, defaulted);
CREATE TABLE late_payments AS SELECT * FROM (VALUES
  ('ana', TIMESTAMP '2026-01-05', 0), ('ben', TIMESTAMP '2026-01-05', 1),
  ('ben', TIMESTAMP '2026-06-01', 7)) t(customer, valid_from, late_payments);
""")
print("Wrong: the newest value")
db.sql("""
SELECT l.customer, l.defaulted, f.late_payments
FROM loans l JOIN late_payments f USING (customer)
QUALIFY row_number() OVER (PARTITION BY customer ORDER BY f.valid_from DESC) = 1
ORDER BY customer
""").show()
print("Right: the value at the time of the decision")
db.sql("""
SELECT l.customer, l.defaulted, f.late_payments
FROM loans l ASOF LEFT JOIN late_payments f
  ON l.customer = f.customer AND l.decided_at >= f.valid_from
ORDER BY l.customer
""").show()
```

```text
Wrong: the newest value
┌──────────┬───────────┬───────────────┐
│ customer │ defaulted │ late_payments │
│ varchar  │  boolean  │     int32     │
├──────────┼───────────┼───────────────┤
│ ana      │ false     │             0 │
│ ben      │ true      │             7 │
└──────────┴───────────┴───────────────┘

Right: the value at the time of the decision
┌──────────┬───────────┬───────────────┐
│ customer │ defaulted │ late_payments │
│ varchar  │  boolean  │     int32     │
├──────────┼───────────┼───────────────┤
│ ana      │ false     │             0 │
│ ben      │ true      │             1 │
└──────────┴───────────┴───────────────┘
```

In the wrong table, Ben has 7 late payments. In the right one, he has 1, because that is what could be known on 10 March. The model that learns with the 7 gets very good marks for something that it will never have.

`ASOF JOIN` finds, for each row on the left, the **last** value on the right that was already valid at that time. DuckDB, Snowflake and ClickHouse, among others, know it. Elsewhere, you write a join with `valid_from <= decided_at` and take the newest with `row_number()`.

### Two times are better than one

And it gets even finer. The late payment happened on 28 February, but came into the system on **15 March**, because the bank only delivers twice a month. On 10 March, nobody could know about it.

So features need **two** times: when it was true, and when **we knew** it. For the join, the second one counts. If you only have the first, add the usual delay on top.

## The second trap: two calculations

```mermaid title="Two programs for the same number drift apart"
flowchart LR
  subgraph T["Training"]
    A["Warehouse"] --> B["SQL:<br/>average of 30 days"]
  end
  subgraph L["In use"]
    C["App database"] --> D["Java:<br/>average of 30 days"]
  end
  B --> M["Model"]
  D --> M
```

For training, a data scientist calculates the average in SQL. For the app, a developer writes it again in Java. One counts today, and the other does not. One takes 0 for missing, and the other leaves it out. Nobody made a mistake, and still the model sees something different in use from what it learned.

This is called *training-serving skew*. It does not cause an error message, but only slightly worse decisions, for months.

Two ways out:

1. **One definition, two outputs.** The feature is defined once. From it come the history for training and the current value for use.
2. **Write down what the model really saw.** In use, save the features **with** each prediction. Later, train with exactly these. That is the simplest and most honest protection of all, but you need patience until enough has been collected.

Do the second in any case. It costs almost nothing, and without it you will never find out why something was decided.

## What is a feature store?

A tool that brings these ideas together:

- **Definitions** of the features in one place, with an owner and a description
- An **offline** part: the whole history, for training, with a join that is correct in time
- An **online** part: the current value per customer, in milliseconds, usually in a fast key-value store
- The way from one to the other
- A **catalogue:** which features already exist?

Shown with the open Feast, shortened:

```python title="features.py"
from datetime import timedelta
from feast import Entity, FeatureView, Field, FileSource
from feast.types import Int64

customer = Entity(name="customer", join_keys=["customer_id"])

payments = FeatureView(
    name="customer_payments",
    entities=[customer],
    ttl=timedelta(days=90),                      # older values do not count
    schema=[Field(name="late_payments", dtype=Int64)],
    source=FileSource(path="payments.parquet", timestamp_field="known_at"),
)
```

Look at `timestamp_field="known_at"` and `ttl`. These are exactly the two questions from above: when did we know it, and how long is it valid?

## Do you need one?

Often not. Be honest:

| Situation | What is enough |
|---|---|
| A model that runs once a night on tables | Tables in the warehouse, with `known_at`. No feature store |
| An app needs predictions for people who are just clicking | Online values. A table in PostgreSQL or Redis is often enough |
| Three teams calculate the same 50 features | Now it is worth it |
| Features from the last minutes (fraud) | With a [stream](/en/data-engineering/stream-processing/) and an online part |
| You use a language model with documents | Something different: [Pipelines for Embeddings](/en/data-engineering/pipelines-for-embeddings/) |

Many who introduced a feature store with their first model spent half a year on the platform, and none on the model. Many warehouses and lakehouses by now have a simple one built in. Look there first.

What you need **from the beginning** and without any tool: values with a time, a join that is correct in time, and saved features for each prediction.

## Good training data

A model is as good as its examples. Before you train, check:

- **What is a row?** One customer? One decision? One customer per month? Write it down.
- **Which rows are missing?** You only know for approved loans whether they were paid back. For the rejected ones, you know nothing. So the model learns from a filtered world, and confirms the filter.
- **Where does the label come from?** People? How much do they agree with each other? 200 examples that two people have looked at show you more than a statistic.
- **How rare is it?** If 1 % is fraud, a model that always says "no" is right 99 % of the time.
- **Split by time, not by chance.** Train with January to September, test with October to December. Mixed at random, October helps to predict September, and that will never be so in reality.
- **The same person** must not be in both training and test.
- **May you?** Was the data collected for this? ([Privacy Laws](/en/security/privacy-laws/))

### Hold on to the version

"With which data was the model from March trained?" You must be able to answer. With [lakehouse tables](/en/data-engineering/lakehouse-architecture/), the snapshot number is enough, as long as you exclude it from expiring (for example, with a tag). Otherwise: write the training table out, unchanged, with a date. Together with the commit of the code, this is a model that can be repeated.

But personal data in it must be deletable. So put ids in, and the personal fields only by joining.

## Watch in use

The world changes, and the model does not. Each day, compare:

- **Are the features still like in training?** Average, share of empty ones, new categories. If "country" is suddenly empty in 30 % of cases, the model will still answer, only nonsense.
- **Are the predictions different?** Yesterday 5 % rejected, today 12 %?
- **Was it right?** As soon as the truth is known, often only months later.

The first two find most problems, and need no truth. They are normal [quality checks](/en/data-engineering/data-observability/).

## A suspicion worth having

If a model is surprisingly good, **do not celebrate, search**. Which feature is the most important? Take it out. If the result collapses, look at whether this one could really be known at the time.

Typical spies: ids that go up with time, "last contact with customer service" (after the cancellation), a status that is only set at the end, and averages calculated over the whole table, the test included.

## Common mistakes

- **Joining with the current state.**
- **Only one time** per value.
- **Calculating features twice.**
- **Splitting at random** with data that has an order.
- **Buying a feature store before the first model.**
- **Not saving what the model saw.**

## Summary

- Features may only contain what was known at the time of the decision.
- An `ASOF JOIN` with the time at which you **learned** it does this correctly.
- Define features once, for training and for use, and save them with every prediction.
- A feature store is worth it with several teams or online use, and not with the first model.
- Split by time, keep the version of the data, and distrust results that are too good.

## Check yourself

> [!QUESTION] A model is supposed to predict cancellations. The most important feature is "number of calls to the cancellation hotline". What is wrong?
>
> - [ ] Nothing, it is a good feature
> - [x] The calls only happen when the decision has already been made, so it is a look into the future
> - [ ] It must be normalised
>
> At the time when you want to act, the value is still 0. In the test, it looks brilliant, and in use, it helps nobody.

> [!QUESTION] A payment is due on 28 February, and your system learns about it on 15 March. The decision is on 10 March. May the feature contain it?
>
> - [x] No, on 10 March nobody could know it
> - [ ] Yes, it was before the decision
> - [ ] Only half
>
> What counts is when it was known. That is why you store both times.

> [!QUESTION] What is the simplest protection against differences between training and use?
>
> - [ ] A faster database
> - [ ] Calculating the features in both languages and hoping
> - [x] Saving the features seen with every prediction, and training with them later
>
> Then the training data is exactly what the model gets in reality. And you can explain every decision.

> [!QUESTION] How do you divide data with dates into training and test?
>
> - [ ] At random, 80 to 20
> - [x] The older for training, the newer for the test
> - [ ] The even days for training
>
> This is how it will be in use: learn from the past, decide about the future. Random mixing makes the result look too good.

**Next:** language models do not need features but text, and it changes every day. [Pipelines for Embeddings and Vector Search](/en/data-engineering/pipelines-for-embeddings/).

**Read more:** the documentation of [Feast](https://docs.feast.dev/), whose section on joins that are correct in time is worthwhile even without the tool.
