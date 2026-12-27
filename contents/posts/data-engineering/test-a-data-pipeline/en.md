---
title: "Test a Data Pipeline"
description: "Code can be right and the data wrong, or the other way round. Which tests belong before the release, which run every night, and what happens when one of them fails."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, testing, data-quality, python]
draft: true
---

You change one line in the calculation of the revenue. The program runs through, without an error. Three weeks later, somebody in accounting notices that all orders with a comma in the amount are missing since then.

A pipeline rarely fails loudly. It delivers a number, and the number is wrong. That is why testing here consists of **two** questions, and many teams ask only one of them:

| | Question | When |
|---|---|---|
| **Test of the code** | Does my program do the right thing with data that I know? | Before each release |
| **Check of the data** | Are the data that came today as I expect them? | At every run |

You need [Test Your Code](/en/programming/testing-your-code/) and [Data Quality Checks](/en/data-engineering/data-quality-checks/).

```mermaid title="Two questions at two places"
flowchart LR
  G["Change"] --> T["Tests of the code<br/>with small, made-up data"] --> R["Release"]
  R --> N["Every night"]
  N --> E["Check what comes in"] --> C["Calculate"] --> A["Check what goes out"] --> P["Publish"]
```

## Separate calculating from fetching

A function that reads from an API, calculates and writes into a database can hardly be tested. So pull out the middle: data in, data out, nothing else.

```python title="clean.py"
from datetime import date

def clean(rows, day: date):
    """Keep paid orders of one day, with cents as numbers. Returns (good, bad)."""
    good, bad = [], []
    for row in rows:
        try:
            cents = round(float(str(row['amount']).replace(',', '.')) * 100)
            if cents < 0 or not row['id']:
                raise ValueError('negative or without id')
        except (KeyError, ValueError) as error:
            bad.append({**row, 'reason': str(error)})
            continue
        if row.get('day') == day.isoformat() and row.get('status') == 'paid':
            good.append({'id': row['id'], 'cents': cents})
    return good, bad
```

Now the tests need no database and no network:

```python title="test_clean.py"
from datetime import date
from clean import clean

DAY = date(2027, 3, 1)

def order(**changes):
    return {'id': 1, 'amount': '12,50', 'day': '2027-03-01', 'status': 'paid', **changes}

def test_a_comma_is_understood():
    good, bad = clean([order()], DAY)
    assert good == [{'id': 1, 'cents': 1250}] and bad == []

def test_cancelled_orders_and_other_days_do_not_count():
    good, _ = clean([order(status='cancelled'), order(day='2027-02-28')], DAY)
    assert good == []

def test_bad_rows_are_kept_with_a_reason():
    good, bad = clean([order(amount='abc'), order()], DAY)
    assert len(good) == 1
    assert 'abc' in bad[0]['reason']
```

Look at three things:

- `order()` makes a **normal** order, and each test changes only what it is about. So you see at once what matters.
- The data are **made up and small**. Two lines are enough. Real data are large, they change, and they contain [personal data](/en/data-engineering/personal-data-in-pipelines/).
- The day comes in **from outside**. With `date.today()` in it, the test would fail tomorrow.

Take the examples from life: every mistake that you find in production becomes a test, before you repair it.

## Test the SQL

Much of the logic is in SQL. It can be tested too: with a database in memory that is empty for each test.

```python title="test_load.py"
import duckdb

def load(db, day, rows):
    db.execute('BEGIN')
    db.execute('DELETE FROM sales WHERE day = ?', [day])
    db.executemany('INSERT INTO sales VALUES (?, ?, ?)', [(day, r['id'], r['cents']) for r in rows])
    db.execute('COMMIT')

def test_loading_twice_changes_nothing():
    db = duckdb.connect()                          # in memory, empty for each test
    db.execute('CREATE TABLE sales (day DATE, id INT, cents INT)')
    rows = [{'id': 1, 'cents': 1250}, {'id': 2, 'cents': 800}]
    load(db, '2027-03-01', rows)
    load(db, '2027-03-01', rows)
    assert db.execute('SELECT count(*), sum(cents) FROM sales').fetchone() == (2, 2050)
```

This test asks the most important question about every load: **what happens if it runs twice?** With `INSERT` alone, there would be 4 rows. All four tests together take less than a second.

DuckDB understands nearly the same SQL as the large warehouses, but not exactly the same. What is special about yours (date functions, `MERGE`) you test there, in a schema of its own.

In [dbt](/en/data-engineering/dbt-basics/), there are unit tests for a model: you write down a few input rows and the expected output in YAML.

```yaml title="models/marts/_unit_tests.yml"
unit_tests:
  - name: cancelled_orders_do_not_count
    model: daily_sales
    given:
      - input: ref('stg_orders')
        rows:
          - { order_id: 1, day: 2027-03-01, cents: 1250, status: paid }
          - { order_id: 2, day: 2027-03-01, cents: 900, status: cancelled }
    expect:
      rows:
        - { day: 2027-03-01, cents: 1250 }
```

Write these for the **difficult** places: rules for time, rounding, joins, special cases. Not for `SELECT a, b FROM c`.

## Before you publish: compare

You are rebuilding a model, and nothing should change. Or only a little. Run the old and the new version on the same data, and compare:

```sql
SELECT coalesce(a.day, b.day) AS day, a.cents AS old, b.cents AS new
FROM old_sales a FULL JOIN new_sales b USING (day)
WHERE a.cents IS DISTINCT FROM b.cents;
```

An empty result is proof. If there is a difference, you must be able to explain **every** row. `FULL JOIN` and `IS DISTINCT FROM` are important here: otherwise you miss days that exist on only one side, and empty values.

This comparison finds more than any unit test, because the real data contain cases that nobody thinks of. Attach the result to the [pull request](/en/career/code-review/).

## Every night: check the data

Now the second question. The code is right, but today the shop has delivered an empty file. Checks in the run:

1. **When coming in:** are the columns there? Is anything there at all? Are the numbers unique?
2. **When going out:** does the total agree with the source? Is every customer known? Is anything negative?

And then: **what happens if a check fails?**

| Weight | Example | Reaction |
|---|---|---|
| **Stop** | Doubles in the revenue table | Do not publish. Yesterday's numbers stay, and a message goes out |
| **Set aside** | 3 of 10,000 rows without an amount | Continue, put the bad ones into a table of their own with the reason |
| **Notice** | 15 % fewer than usual | Continue, and somebody looks tomorrow |

Without this division, one of two things happens: either every trifle stops everything, or the warnings are ignored.

### Write, check, publish

The order is important. If you first overwrite the table and then check, everybody already sees the wrong numbers. Better:

1. Write into a table beside it (`daily_sales_new`).
2. Check that one.
3. Only if everything is right, exchange them, in one step.

[Iceberg](/en/data-engineering/iceberg-and-delta-lake/) has branches for this, and in other databases you rename in a [transaction](/en/databases/transactions-and-isolation/).

## One run through everything

In addition, a few tests of the whole: with 100 made-up orders, from the file to the finished table, in an environment that is built like the real one. It finds what is between the parts: missing rights, a wrong path, a type that changes on the way. One or two are enough, because they are slow. See [Unit, Integration and End-to-End](/en/programming/unit-integration-e2e-tests/).

## In the CI

```yaml title=".github/workflows/test.yml"
on: pull_request
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with: { python-version: '3.12' }
      - run: pip install -r requirements.txt
      - run: pytest -q
      - run: dbt build --target ci
```

`--target ci` writes into a schema for this change, and not into the real one. How this works is explained in [CI with GitHub Actions](/en/cloud-devops/ci-basics/).

## How much is enough?

Begin with the table that would do the most damage if it were wrong. For it: a test for running twice, a test for each rule, checks for uniqueness and total. This is an afternoon. Then the next one.

## Common mistakes

- **Copying production data for tests.** They contain people, and they change.
- **A test that repeats the calculation of the code.** It makes the same mistake. Write down the expected number, worked out by hand.
- **Testing only the good case.**
- **Checks without a consequence.** A red mark that nobody looks at is not a check.
- **Checking after publishing.**

## Summary

- Test the code before the release, check the data at every run. You need both.
- Separate calculating from fetching and writing, then tests are short.
- Always test what happens if it runs twice.
- When rebuilding, compare old and new on real data.
- Write, check, publish: in this order. And decide beforehand what stops.

## Check yourself

> [!QUESTION] All tests are green, and in the night an empty file comes. Who notices?
>
> - [ ] The unit tests
> - [ ] The CI
> - [x] A check of the data in the run
>
> The code is right. Only today's data are wrong, and those were not there yet at the time of the release.

> [!QUESTION] Why does the test get the day as an input, and not from `date.today()`?
>
> - [x] So that the result is the same every day
> - [ ] So that the test runs faster
> - [ ] Because Python does not know the date
>
> A test that depends on the clock fails one day without a change. In addition, only this way can a past day be calculated again.

> [!QUESTION] You are rebuilding a model without wanting to change the result. What shows most reliably that this has worked?
>
> - [ ] The new code is shorter
> - [x] A comparison of old and new on the real data
> - [ ] The run ended without an error
>
> The real data contain special cases that you would not make up. Every difference must be explained.

> [!QUESTION] When is the check before the exchange of the table?
>
> - [ ] Never, a check after it is enough
> - [ ] Only on weekends
> - [x] Always: write beside it, check, then exchange
>
> Otherwise people see the wrong numbers before the alarm comes. This way, yesterday's right ones stay.

**Next:** you cannot foresee everything. How do you notice something nobody thought of? [Data Observability](/en/data-engineering/data-observability/).

**Read more:** dbt on [unit tests](https://docs.getdbt.com/docs/build/unit-tests).
