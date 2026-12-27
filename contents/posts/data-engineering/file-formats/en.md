---
title: "File Formats: CSV, JSON and Parquet"
description: "The same million rows in three formats: what is lost in CSV, why Parquet is so much smaller, and which one to use for what."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [data-engineering, parquet, csv, json]
draft: true
---

Somebody sends you a file with customers. All telephone numbers have lost their first zero. Another file is so large that your computer runs out of memory, although you need only one column. And in a third one, a comment contains a line break, and everything after it has moved.

These are not accidents. They come from the **format** of the file. In this post you see the three formats that you will meet most, with the same data in each.

You need [Python Basics](/en/programming/python-basics/). The examples use pandas and [DuckDB](https://duckdb.org/docs/current/):

```bash
python -m pip install pandas pyarrow duckdb
```

## CSV: text with commas

```text
order_id,day,city,amount
1,2026-01-01,Dhaka,0
2,2026-01-02,Lima,37
```

**Good:** everybody can open it, with a text editor or a spreadsheet. Every program can write it.

**Bad:** it is only text. The file does not say what is a number, a date, or a telephone number. Whoever reads it has to **guess**:

```python title="loses_types.py"
import io

import pandas as pd

table = pd.DataFrame({"phone": ["0171", "0452"], "note": ["said \"yes\", then left", "two\nlines"]})
text = table.to_csv(index=False)
print(text)
print(pd.read_csv(io.StringIO(text)))
print(pd.read_csv(io.StringIO(text), dtype={"phone": str})["phone"].tolist())
```

```text
phone,note
0171,"said ""yes"", then left"
0452,"two
lines"

   phone                   note
0    171  said "yes", then left
1    452             two\nlines
['0171', '0452']
```

We had the texts `0171` and `0452`, and got back the numbers 171 and 452. Only when we say `dtype={"phone": str}` do they stay as they were.

You also see how CSV deals with difficult texts: it puts them into quotes, and a quote inside is doubled. A text can even contain a line break. So **one line is not always one row**, and `line.split(",")` is not a way to read CSV. Use a library.

Also to clarify with whoever sends you a file: is it a comma or a semicolon? Which [encoding](/en/programming/text-and-unicode/)? Is it `1.5` or `1,5`? Is `03/04` in March or in April? For dates, ask for `2026-04-03`.

## JSON: things inside things

```json
{ "order_id": 1, "customer": { "name": "Amina" }, "items": ["rice", "tea"] }
```

**Good:** it has some types (text, number, true or false, null), and things can contain other things. That is why almost every API answers in JSON.

**Bad:** the names are repeated in every row, so files get large. And there is no type for a date.

A normal JSON file is **one** value. To read it, the program needs all of it. For data that is long or grows, there is **JSON Lines** (`.jsonl`): one object on each line. You can read it line by line, and add something at the end.

## Parquet: made for questions

**Parquet** is a format for tables that no person reads, only programs. It does two things differently.

**It stores the columns together, not the rows:**

```mermaid title="Row by row, or column by column"
flowchart TD
  subgraph R["CSV: row by row"]
    direction LR
    R1["1, Dhaka, 0"] --> R2["2, Lima, 37"] --> R3["3, Lagos, 74"]
  end
  subgraph C["Parquet: column by column"]
    direction LR
    C1["1, 2, 3"] --> C2["Dhaka, Lima, Lagos"] --> C3["0, 37, 74"]
  end
```

If you want the sum of all amounts, the program reads only the amounts and skips the rest. And similar values lie next to each other, so they can be packed together very well.

**It knows the types.** They are in the file, and nobody has to guess.

## The same data three times

We write a table with one million orders in all three formats:

```python title="formats.py"
import duckdb
import pandas as pd
from datetime import date, timedelta
from pathlib import Path

rows = 1_000_000
cities = ["Dhaka", "Lima", "Lagos", "Madrid"]
table = pd.DataFrame({
    "order_id": range(1, rows + 1),
    "day": [date(2026, 1, 1) + timedelta(days=i % 365) for i in range(rows)],
    "city": [cities[i % 4] for i in range(rows)],
    "amount": [(i * 37) % 1000 for i in range(rows)],
})
table.to_csv("orders_big.csv", index=False)
table.to_json("orders_big.jsonl", orient="records", lines=True, date_format="iso")
table.to_parquet("orders_big.parquet", index=False)

for name in ["orders_big.csv", "orders_big.jsonl", "orders_big.parquet"]:
    print(f"{name:<20} {Path(name).stat().st_size / 1_000_000:6.1f} MB")
```

```text
orders_big.csv         27.8 MB
orders_big.jsonl       79.8 MB
orders_big.parquet      4.8 MB
```

Our data is very regular, so it can be packed especially well. With real data, the difference is usually smaller, but it is still clear.

And now a question, directly to the file, with SQL:

```python title="formats.py (add this)"
print(duckdb.sql("SELECT city, sum(amount) AS total FROM 'orders_big.parquet' GROUP BY city ORDER BY city"))
```

```text
┌─────────┬───────────┐
│  city   │   total   │
│ varchar │  int128   │
├─────────┼───────────┤
│ Dhaka   │ 124500000 │
│ Lagos   │ 125000000 │
│ Lima    │ 124750000 │
│ Madrid  │ 125250000 │
└─────────┴───────────┘
```

There is no database that you have to set up. DuckDB reads the file. In our test, the sum of all amounts took about ten times as long from the CSV file as from the Parquet file. With more columns, the difference grows.

## What Parquet cannot do well

- You cannot open it in a text editor. To look inside, use `duckdb`, pandas, or an extension for your editor.
- You cannot simply add a row or change one. You write a new file. So data that grows every day is stored as many files, for example one for each day.
- For ten rows, it is not worth it.

If many programs should change such tables at the same time, there are formats that build on Parquet files, such as Apache Iceberg and Delta Lake. [Data Warehouse, Data Lake and Lakehouse](/en/data-engineering/warehouse-lake-lakehouse/) explains them.

## Which one?

| Situation | Format |
|---|---|
| Send something to a person with a spreadsheet | CSV |
| Answers of an API, settings, things inside things | JSON |
| Logs, events, raw answers that grow | JSON Lines |
| Tables between steps of a pipeline, large data, questions | Parquet |
| Data that many people change | None of them: a database |

A usual way in a pipeline: keep the raw data in the format in which you got it. After cleaning, save it as Parquet. For the person who wants a list, make a CSV at the very end.

## Common mistakes

- **Reading CSV with `split(",")`.**
- **Opening a CSV in a spreadsheet and saving it again.** The program can change numbers, dates and zeros, without asking.
- **Not saying the types when reading.** For numbers that are really names (telephone, postcode, article number), always demand text.
- **One huge file.** Files for each day are easier to repeat and to delete.
- **Thousands of tiny files.** That is the other extreme, and slow as well.

## Summary

- CSV is understood by everybody, but it loses the types.
- JSON can hold things inside things, but it is large.
- Parquet stores columns together, knows the types, and is small and fast.
- Keep raw data as it came, and use Parquet for the steps after that.
- Always use a library, and never `split`.

## Check yourself

> [!QUESTION] Postcodes such as `01067` become `1067` when you read a CSV. What is the solution?
>
> - [ ] Add a zero in front of each one afterwards
> - [x] Say when reading that this column is text
> - [ ] Save the file as JSON Lines
>
> CSV has no types, so the program guesses "number". If you name the type, nothing is lost. Adding zeros later is guessing again.

> [!QUESTION] Why can Parquet answer "sum of all amounts" so quickly?
>
> - [ ] The sum is already in the file
> - [ ] It leaves out some rows
> - [x] It reads only the column that is needed
>
> The values of a column lie together. In a CSV, the program has to read every row completely to find the amount in it.

> [!QUESTION] You collect answers from an API all day, one after the other, in one file. Which format fits?
>
> - [x] JSON Lines
> - [ ] A single JSON list
> - [ ] Parquet, written again after each answer
>
> You can add a line at the end without touching the rest. For a single list, you would have to read and write the whole file each time.

> [!QUESTION] A colleague without programming knowledge wants the 200 customers of this month. What do you send?
>
> - [ ] A Parquet file, because it is smaller
> - [x] A CSV file
> - [ ] A JSON file
>
> They can open it with a spreadsheet. Size and speed do not matter with 200 rows. Send only the columns that they really need.

**Next:** put everything together: [Your First Data Pipeline](/en/data-engineering/first-data-pipeline/).

**Read more:** the documentation of [Apache Parquet](https://parquet.apache.org/docs/).
