---
title: "Transform Data with dbt: Models, Tests and Documentation"
description: "Forty SQL files that must run in the right order, and nobody knows which. dbt finds the order by itself, tests the results and draws the map. With a complete small project."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, dbt, sql, testing]
draft: true
---

You have twelve SQL files. `sales_final.sql` needs `orders_clean.sql`, which needs `customers_v2.sql`. The order is written in a comment that is two years old. Yesterday, somebody renamed a column, and since then, a number in the report for the management has been wrong. Nobody noticed. The query ran, after all.

**dbt** ("data build tool") brings to SQL what programmers have had for a long time: files in Git, dependencies, tests, documentation. You write only `SELECT`. dbt does the rest.

You need good [SQL](/en/databases/sql-joins-and-grouping/) and [ETL or ELT](/en/data-engineering/etl-or-elt/). Everything here runs free of charge on your computer, with DuckDB instead of a warehouse. The example ran with dbt 1.12.

## A model is a `SELECT`

```bash
pip install dbt-core dbt-duckdb
```

```text title="The project"
shop/
  dbt_project.yml          settings
  profiles.yml             connection to the database
  seeds/raw_orders.csv     small example data
  models/staging/stg_orders.sql
  models/marts/sales_per_day.sql
  models/shop.yml          descriptions and tests
```

```yaml title="dbt_project.yml"
name: shop
version: '1.0'
profile: shop
models:
  shop:
    staging: { +materialized: view }
    marts: { +materialized: table }
```

```yaml title="profiles.yml"
shop:
  target: dev
  outputs:
    dev: { type: duckdb, path: shop.duckdb }
```

A little data, with a dirty country code and a cancelled order:

```csv title="seeds/raw_orders.csv"
id,customer,country,cents,status,ordered_at
1,amina,BD,1200,paid,2027-03-01 09:00:00
2,rafael,br,800,paid,2027-03-01 11:30:00
3,amina,BD,300,cancelled,2027-03-02 08:15:00
4,lucia,ES,2500,paid,2027-03-02 19:45:00
```

The first model tidies up:

```sql title="models/staging/stg_orders.sql"
SELECT
  id AS order_id,
  customer,
  upper(country) AS country,
  cents,
  status,
  CAST(ordered_at AS timestamp) AS ordered_at
FROM {{ ref('raw_orders') }}
```

The second one calculates:

```sql title="models/marts/sales_per_day.sql"
SELECT
  CAST(ordered_at AS date) AS day,
  country,
  count(*) AS orders,
  sum(cents) AS cents
FROM {{ ref('stg_orders') }}
WHERE status = 'paid'
GROUP BY day, country
```

There is no `CREATE TABLE`. dbt writes that. The special thing is `{{ ref('stg_orders') }}`: instead of a table name, you say **which model** you need. This gives dbt two things: the **order**, and the right name in each environment (your own schema when testing, the real one in operation).

```mermaid title="The order comes from ref()"
flowchart LR
  A["raw_orders"] --> B["stg_orders<br/>(view)"]
  B --> C["sales_per_day<br/>(table)"]
  B --> D["fct_orders<br/>(incremental)"]
```

## Tests

```yaml title="models/shop.yml"
models:
  - name: stg_orders
    description: One row per order, cleaned
    columns:
      - name: order_id
        data_tests: [unique, not_null]
      - name: status
        data_tests:
          - accepted_values:
              arguments: { values: [paid, cancelled, open] }
  - name: sales_per_day
    description: Paid orders per day and country, in cents
    columns:
      - name: cents
        description: Sum in the smallest unit of the currency
        data_tests: [not_null]
unit_tests:
  - name: cancelled_orders_do_not_count
    model: sales_per_day
    given:
      - input: ref('stg_orders')
        rows:
          - { country: BD, cents: 100, status: paid, ordered_at: 2027-03-01 }
          - { country: BD, cents: 900, status: cancelled, ordered_at: 2027-03-01 }
    expect:
      rows:
        - { day: 2027-03-01, country: BD, orders: 1, cents: 100 }
```

There are two kinds in here.

**Data tests** check the **data**, at each run: is every number unique, is nothing missing, are there only known states? Behind each is a query that looks for bad rows. If it finds any, the test fails. You can write your own as a SQL file.

**Unit tests** check your **logic**, with invented rows: two orders, one of them cancelled, so exactly one must count. They run even if there are no real data.

Now everything together:

```bash
dbt build --profiles-dir .
```

```text
1 of 9 OK loaded seed file main.raw_orders ............ [INSERT 4]
2 of 9 OK created sql view model main.stg_orders ...... [OK]
3 of 9 PASS accepted_values_stg_orders_status ......... [PASS]
4 of 9 PASS not_null_stg_orders_order_id .............. [PASS]
5 of 9 PASS unique_stg_orders_order_id ................ [PASS]
6 of 9 OK created sql incremental model main.fct_orders [OK 4]
7 of 9 PASS sales_per_day::cancelled_orders_do_not_count [PASS]
8 of 9 OK created sql table model main.sales_per_day .. [OK 3]
9 of 9 PASS not_null_sales_per_day_cents .............. [PASS]
Done. PASS=9 WARN=0 ERROR=0 SKIP=0
```

(Shortened a little.) `build` goes through the project in the right order and tests **each** model before the next one uses it. If a test fails, everything after it is skipped. So the wrong number does not reach the report. That is the most important difference from "run everything, then test".

## View, table or incremental?

How a model is saved is one setting, `materialized`:

| Kind | What happens | For |
|---|---|---|
| `view` | Only the query is saved | Light tidying up |
| `table` | Everything is calculated anew each time | Most results |
| `incremental` | Only new rows are added | [Large tables](/en/data-engineering/incremental-loads-and-backfills/) |
| `ephemeral` | Built into the next query | Small helpers |

Begin with `view` and `table`. `incremental` saves money, but brings difficulties of its own.

## Three layers

- **staging** (`stg_`): one model for each source table. Only rename, types, tidy up. No joins.
- **intermediate** (`int_`): intermediate steps that several need.
- **marts** (`fct_`, `dim_`): the finished tables, by subject, often as a [star](/en/data-engineering/star-schemas/).

An important rule: **only staging reads raw data.** If a source renames a column, you correct **one** file. And use `source('shop', 'orders')` for the raw tables instead of writing their names. Then dbt also knows where it begins, and can check with `dbt source freshness` whether the data are up to date.

## Documentation that is right

The descriptions from `shop.yml` become a page with a map of all dependencies:

```bash
dbt docs generate && dbt docs serve
```

It cannot get as old as a wiki, because it is made from the code. Write above all what cannot be seen: "Sum in the smallest unit of the currency", "without cancelled orders".

## In the team

- Everybody works in a schema of their own, and disturbs nobody.
- A pull request builds only what has changed, and everything that depends on it: `dbt build --select state:modified+`. The `+` means "and everything behind it".
- In operation, an [orchestrator](/en/data-engineering/airflow-basics/) runs `dbt build` after the loading.

Useful selections: `-s sales_per_day` (only this one), `-s +sales_per_day` (with everything before it).

## Jinja: sparingly

The `{{ … }}` belong to a template language. You can write loops and functions with it (macros). That is useful for things that really repeat, such as "cents to euros". But SQL that consists half of loops is something that nobody can read any more. If in doubt: write it three times.

## Does it have to be dbt?

dbt is the best known, and appears in many job adverts. dbt Core is open, and besides it there are paid services by the same company. SQLMesh is an open alternative with similar ideas. The principles (only `SELECT`, dependencies by name, a test for each model) are the same.

What dbt does **not** do: fetch data from the source, or run by itself every night. It is only the T.

## Common mistakes

- **Writing a table name instead of `ref()`.** Then the order is missing.
- **One model with 600 lines.** Divide it, and test in between.
- **No tests, because "it runs".** At least `unique` and `not_null` on each key.
- **Business rules in staging.**
- **Tests that always warn.** After two weeks, nobody looks any more.

## Summary

- A dbt model is a `SELECT`. `ref()` creates the order.
- Data tests check the data at each run, and unit tests check the logic.
- `dbt build` stops before a mistake reaches the next model.
- Staging tidies up, marts deliver. Only staging reads raw data.
- The documentation is made from the project itself.

## Check yourself

> [!QUESTION] What do you gain from `ref('stg_orders')` instead of the table name?
>
> - [x] dbt knows the order and uses the right schema
> - [ ] The query runs faster
> - [ ] The table is encrypted
>
> From all the `ref`s, dbt draws the map of the dependencies. And in your development environment, the name leads to your own copy.

> [!QUESTION] The test `unique` on `stg_orders` fails during `dbt build`. What happens to `sales_per_day`?
>
> - [ ] It is built anyway
> - [ ] It is deleted
> - [x] It is skipped and keeps its last state
>
> The model depends on faulty data. An old, right report is better than a new, wrong one.

> [!QUESTION] What is the difference between a data test and a unit test?
>
> - [ ] None
> - [x] One checks real data, and the other your logic with invented rows
> - [ ] One is written in Python
>
> Bad data come although your logic is right. And your logic can be wrong although today's data happen to hide it. You need both.

> [!QUESTION] A source renames the column `cents` to `amount_cents`. How many files do you change with good layers?
>
> - [x] One, the staging model
> - [ ] All that use the amount
> - [ ] None
>
> Staging gives the column its fixed name for everybody after it. That is why nothing else may read raw data directly.

**Next:** a customer moves to another city. Which one is right for last year's report? [Slowly Changing Dimensions](/en/data-engineering/slowly-changing-dimensions/).

**Read more:** the [introduction to dbt](https://docs.getdbt.com/docs/introduction).
