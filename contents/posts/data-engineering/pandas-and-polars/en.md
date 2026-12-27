---
title: "Work with Tables in Python: pandas and Polars"
description: "Read a file, look at it, repair it, group it and join it, in a few lines. With pandas, the most common tool, and Polars, the faster newcomer."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [python, pandas, polars, data-engineering]
draft: true
---

You have a file with orders. In a spreadsheet, you would add a column, filter, and make a summary. The next day you get a new file, and do it all again.

In Python, you write these steps down once. The most common tool for that is **pandas**. **Polars** is younger and often much faster. In this post you do the same task with both.

You need [Python Basics](/en/programming/python-basics/) and a [virtual environment](/en/programming/python-environments/). The examples were run with pandas 3.1 and Polars 2.2.

```bash
python -m pip install pandas polars
```

```text title="orders.csv"
order_id,day,product,price,quantity
1001,2026-12-01,Rice 5 kg,650,2
1002,2026-12-01,Lentils 1 kg,140,3
1003,2026-12-02,Rice 5 kg,650,1
1004,2026-12-02,Tea 200 g,,1
1005,2026-12-02,Lentils 1 kg,140,5
```

One price is missing. That is on purpose, because it is always so.

## Read it, and look at it

```python title="with_pandas.py"
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["day"])
print(orders)
print(orders.dtypes)
```

```text
   order_id        day       product  price  quantity
0      1001 2026-12-01     Rice 5 kg  650.0         2
1      1002 2026-12-01  Lentils 1 kg  140.0         3
2      1003 2026-12-02     Rice 5 kg  650.0         1
3      1004 2026-12-02     Tea 200 g    NaN         1
4      1005 2026-12-02  Lentils 1 kg  140.0         5
order_id             int64
day         datetime64[us]
product                str
price              float64
quantity             int64
dtype: object
```

A table in pandas is called a **DataFrame**. The numbers on the left are the **index**, a name for each row.

**Always look at the types first.** They show whether pandas understood the file. Two things to notice:

- `day` is a date because we asked for it. Otherwise it would be text.
- `price` is `float64`, a number with a point, although all prices are whole. The reason is the gap: `NaN` ("not a number") stands for "missing", and in a normal whole-number column there is no place for it.

If `price` were `str`, you would know that there is a text such as `abc` somewhere in it.

## Repair and calculate

```python title="with_pandas.py (add this)"
complete = orders.dropna(subset=["price"])
complete = complete.assign(total=complete["price"] * complete["quantity"])
print(complete[complete["total"] > 500])
```

```text
   order_id        day       product  price  quantity   total
0      1001 2026-12-01     Rice 5 kg  650.0         2  1300.0
2      1003 2026-12-02     Rice 5 kg  650.0         1   650.0
4      1005 2026-12-02  Lentils 1 kg  140.0         5   700.0
```

- `dropna` leaves out rows without a price. In a real pipeline, count them and tell somebody. Do not put 0 there: that would be a wrong price, not a missing one.
- `complete["price"] * complete["quantity"]` calculates the **whole column at once**. There is no loop.
- `complete["total"] > 500` gives `True` or `False` for each row, and the square brackets keep the rows with `True`. For two conditions, use `&` and `|`, with brackets: `(a > 5) & (b < 3)`.

## Group

```python title="with_pandas.py (add this)"
by_product = (
    complete.groupby("product", as_index=False)
    .agg(orders=("order_id", "count"), total=("total", "sum"))
    .sort_values("total", ascending=False)
)
print(by_product)
```

```text
        product  orders   total
1     Rice 5 kg       2  1950.0
0  Lentils 1 kg       2  1120.0
```

It is `GROUP BY` from [SQL](/en/databases/sql-joins-and-grouping/), with other words. `agg` says what should be calculated: a new name, the column, and the function.

## Join

```python title="with_pandas.py (add this)"
products = pd.DataFrame({"product": ["Rice 5 kg", "Lentils 1 kg"], "supplier": ["North Mill", "Green Farm"]})
joined = orders.merge(products, on="product", how="left", validate="many_to_one")
print(joined[["order_id", "product", "supplier"]])
```

```text
   order_id       product    supplier
0      1001     Rice 5 kg  North Mill
1      1002  Lentils 1 kg  Green Farm
2      1003     Rice 5 kg  North Mill
3      1004     Tea 200 g         NaN
4      1005  Lentils 1 kg  Green Farm
```

`how="left"` keeps all orders, also those without a supplier. Without it, the tea would disappear without a word.

`validate="many_to_one"` is worth its weight in gold. It says: each product may appear only once in the second table. If it is there twice, pandas gives an error, instead of doubling your orders quietly.

## The same with Polars

```python title="with_polars.py"
import polars as pl

by_product = (
    pl.scan_csv("orders.csv", try_parse_dates=True)
    .drop_nulls("price")
    .with_columns(total=pl.col("price") * pl.col("quantity"))
    .group_by("product")
    .agg(orders=pl.len(), total=pl.col("total").sum())
    .sort("total", descending=True)
    .collect()
)
print(by_product)
```

```text
shape: (2, 3)
┌──────────────┬────────┬───────┐
│ product      ┆ orders ┆ total │
│ ---          ┆ ---    ┆ ---   │
│ str          ┆ u32    ┆ i64   │
╞══════════════╪════════╪═══════╡
│ Rice 5 kg    ┆ 2      ┆ 1950  │
│ Lentils 1 kg ┆ 2      ┆ 1120  │
└──────────────┴────────┴───────┘
```

It reads like a recipe from top to bottom. Two differences matter:

- **`scan_csv` does not read anything yet.** Polars collects all the steps, looks for a clever way, and only does the work at `collect()`. For example, it reads only the columns that you use. This is called **lazy**.
- **Gaps do not change the type.** Prices stay whole numbers (`i64`), and a gap is `null`.

## Which one?

| | pandas | Polars |
|---|---|---|
| Known by | Almost everybody who works with data | More and more people |
| Help and examples | Very many | Fewer, and older ones may no longer fit |
| Speed with large files | Fine for what fits well into memory | Usually much faster, uses all cores |
| Works together with | Nearly every library | Many, and it can be turned into pandas |

Learn pandas first, because you will meet it in most projects and interviews. Take Polars when files become large or the program becomes slow.

And there is a third way: ask the file with **SQL**, using [DuckDB](https://duckdb.org/docs/current/). `SELECT product, sum(price * quantity) FROM 'orders.csv' GROUP BY product` works directly. If your data is already in a database, do the work there and fetch only the result.

## No loops over rows

Whoever comes from normal programming writes this:

```python
total = 0
for _, row in orders.iterrows():
    total += row["price"] * row["quantity"]
```

It works, but it is very slow. In a test with 200,000 rows, the loop took more than two seconds. `(df["price"] * df["quantity"]).sum()` took about two **thousandths** of a second. The exact numbers depend on the computer, but the difference is always large, because a calculation with whole columns does not go through Python for each row.

If you write a loop over rows, stop and look for the way with columns.

## Common mistakes

- **Not looking at `dtypes`.** A column of text that looks like numbers gives strange results.
- **`dropna()` without `subset`.** It removes every row with **any** gap, often far more than you want.
- **Losing zeros at the start.** `0171` becomes `171`. For telephone numbers and postcodes, use `dtype={"phone": str}`.
- **`merge` without checking.** Compare the number of rows before and after.
- **Loading everything.** If you need three columns of fifty, say so: `usecols=[...]`.

## Summary

- A DataFrame is a table. Look at its types first.
- Calculate with whole columns, and not row by row.
- `groupby` and `merge` do what `GROUP BY` and `JOIN` do in SQL.
- Polars plans first and then works. It is faster with large data.
- Count what you leave out, and check joins with `validate`.

## Check yourself

> [!QUESTION] The column `price` has the type `str`. What does that probably mean?
>
> - [ ] pandas stores all numbers as text
> - [x] There is something in it that is not a number
> - [ ] The file is empty
>
> A single `abc` or `12 euros` is enough for the whole column to become text. Find these rows before you calculate.

> [!QUESTION] After a `merge`, the table has more rows than before. What happened?
>
> - [ ] pandas added empty rows
> - [ ] `how="left"` always doubles rows
> - [x] The second table has the same key several times
>
> Each match makes a row. With `validate="many_to_one"`, you get an error immediately instead of wrong sums later.

> [!QUESTION] Your loop over 5 million rows takes minutes. What do you try first?
>
> - [x] Calculate with whole columns
> - [ ] Buy a faster computer
> - [ ] Split the file into five parts
>
> The time goes into the loop, and not into the calculation. With columns, it is often hundreds of times faster.

> [!QUESTION] What does `scan_csv` in Polars do when you call it?
>
> - [ ] It reads the whole file into memory
> - [x] It prepares a plan, and reads only at `collect()`
> - [ ] It checks the file for mistakes
>
> Because Polars knows all steps before it begins, it can leave out what is not needed, for example columns that nobody uses.

**Next:** not everything comes as a file. Often you have to ask for it: [Get Data from an API with Python](/en/data-engineering/get-data-from-an-api/).

**Read more:** [getting started with pandas](https://pandas.pydata.org/docs/getting_started/index.html) and the [Polars user guide](https://docs.pola.rs/).
