---
title: "Build a Data Engineering Portfolio Project"
description: "A complete pipeline that collects weather data each day, checks it, survives a second run and has tests. Small enough to finish, and good enough to show."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [project, career, data-engineering, python]
draft: true
---

Your CV says "SQL, Python, pipelines". So do two hundred others. A small project that really runs says more, because one can look at it and ask you about it.

It does not have to be large. In this post, you build one with about 80 lines that contains everything that matters: raw data, checks, safe repetition and tests. Then you make something of your own out of it.

You need the earlier parts of [this series](/series/junior-data-engineer/), especially [APIs](/en/data-engineering/get-data-from-an-api/), [checks](/en/data-engineering/data-quality-checks/) and [safe reruns](/en/data-engineering/safe-reruns/).

## What makes a project good?

Whoever looks at it has five minutes. They look for:

- **A question that a person could have.** "Does it get hotter in Dhaka in December?" and not "I used Airflow".
- **Real data** that change every day.
- **What happens when something goes wrong?** This is where you stand out, because most projects show only the good day.
- **A README** that explains it in one minute.
- **It runs** when somebody follows your steps.

A project with ten tools for a file of 2 MB does not impress anybody. It raises the question whether you can choose.

## The example

> Every day, fetch the weather of yesterday for three cities, and show how hot and how rainy it was.

The data come from [Open-Meteo](https://open-meteo.com/en/docs). You need no key, and private, non-commercial use is free. (Read the [terms](https://open-meteo.com/en/terms) before you do more with it.)

```mermaid title="The whole project"
flowchart LR
  A["Weather API"] --> B["raw/<br/>one file per day"]
  B --> C["Transform"]
  C --> D{"Check"}
  D -->|good| E[("DuckDB")]
  D -->|bad| F["Stop with<br/>a message"]
  E --> G["Report"]
```

```bash
mkdir weather
cd weather
python3 -m venv .venv
source .venv/bin/activate
python -m pip install duckdb==2.0.1 requests==2.34.2 pytest
python -m pip freeze > requirements.txt
```

```python title="pipeline.py"
import json
import sys
from datetime import date, timedelta
from pathlib import Path

import duckdb
import requests

CITIES = {"Dhaka": (23.81, 90.41), "Lima": (-12.05, -77.04), "Lagos": (6.52, 3.38)}
URL = "https://api.open-meteo.com/v1/forecast"


def extract(day, raw=Path("raw")):
    file = raw / f"{day}.json"
    if not file.exists():
        answers = {}
        for city, (latitude, longitude) in CITIES.items():
            response = requests.get(URL, timeout=20, params={
                "latitude": latitude, "longitude": longitude, "timezone": "auto",
                "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
                "start_date": day, "end_date": day,
            })
            response.raise_for_status()
            answers[city] = response.json()
        raw.mkdir(exist_ok=True)
        file.write_text(json.dumps(answers))
    return json.loads(file.read_text())


def transform(answers):
    rows = []
    for city, answer in answers.items():
        daily = answer["daily"]
        rows.append((daily["time"][0], city, daily["temperature_2m_max"][0],
                     daily["temperature_2m_min"][0], daily["precipitation_sum"][0]))
    return rows


def check(rows):
    problems = [] if len(rows) == len(CITIES) else [f"{len(rows)} cities instead of {len(CITIES)}"]
    for day, city, highest, lowest, rain in rows:
        if highest is None or lowest is None or rain is None:
            problems.append(f"{city}: a value is missing")
        elif not -60 <= lowest <= highest <= 60 or rain < 0:
            problems.append(f"{city}: impossible values {lowest}, {highest}, {rain}")
    return problems


def load(db, rows):
    db.execute("""CREATE TABLE IF NOT EXISTS weather (
        day DATE, city TEXT, highest DOUBLE, lowest DOUBLE, rain DOUBLE, PRIMARY KEY (day, city))""")
    db.executemany("INSERT OR REPLACE INTO weather VALUES (?, ?, ?, ?, ?)", rows)


def main(day):
    rows = transform(extract(day))
    problems = check(rows)
    if problems:
        sys.exit("not loaded: " + "; ".join(problems))
    with duckdb.connect("weather.duckdb") as db:
        load(db, rows)
        print(db.sql("SELECT city, count(*) AS days, max(highest) AS hottest, sum(rain) AS rain FROM weather GROUP BY city ORDER BY city"))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else str(date.today() - timedelta(days=1)))
```

```text
$ python pipeline.py 2026-12-25
$ python pipeline.py 2026-12-20
┌─────────┬───────┬─────────┬────────┐
│  city   │ days  │ hottest │  rain  │
│ varchar │ int64 │ double  │ double │
├─────────┼───────┼─────────┼────────┤
│ Dhaka   │     2 │    25.1 │    0.0 │
│ Lagos   │     2 │    33.0 │    3.4 │
│ Lima    │     2 │    28.4 │    0.5 │
└─────────┴───────┴─────────┴────────┘
```

(The output of the first run is left out. Your numbers will differ with the days.)

## Be able to explain every decision

This is what you will be asked about. Go through the code and find these places:

- **The day is an input.** Yesterday is only the default. So you can fetch any day again.
- **`extract` saves the raw answer**, and asks the API only if the file does not exist yet. You can repeat the other steps as often as you like, without disturbing anybody.
- **`transform` only calculates.** It takes data and returns rows, without network and without database. That is why it is easy to test.
- **`check` comes before `load`.** Missing cities, missing values or a lowest temperature above the highest one never reach the table.
- **`load` replaces a day** if it is already there, because `(day, city)` is the key. Running it twice changes nothing.

And know the limits too: What if the weather service corrects a value later? Our raw file stays as it was. You could load the last three days again each time. Whoever says this about their own project shows that they have understood it.

## Tests

```python title="tests/test_pipeline.py"
import duckdb

from pipeline import CITIES, check, load, transform


def answer(highest, lowest, rain):
    return {"daily": {"time": ["2026-12-01"], "temperature_2m_max": [highest],
                      "temperature_2m_min": [lowest], "precipitation_sum": [rain]}}


def test_transform_makes_one_row_per_city():
    assert transform({"Lima": answer(24.5, 18.0, 0.0)}) == [("2026-12-01", "Lima", 24.5, 18.0, 0.0)]


def test_check_finds_missing_and_impossible_values():
    good = [("2026-12-01", city, 30, 20, 0) for city in CITIES]
    assert check(good) == []
    assert check(good[:2]) != []
    assert check([*good[:2], ("2026-12-01", "Lagos", None, 20, 0)]) != []
    assert check([*good[:2], ("2026-12-01", "Lagos", 10, 20, 0)]) != []


def test_loading_twice_changes_nothing():
    db = duckdb.connect()
    rows = [("2026-12-01", "Lima", 24.5, 18.0, 0.0)]
    load(db, rows)
    load(db, rows)
    assert db.execute("SELECT count(*) FROM weather").fetchone() == (1,)
```

```text
$ python -m pytest -q
...                                                                      [100%]
3 passed in 0.14s
```

The tests do not need the internet. We give the functions made-up answers, also bad ones. The third test is the one that hardly anybody has: loading twice changes nothing.

Let the tests run on GitHub with each change, as in [CI Basics](/en/cloud-devops/ci-basics/). The steps are the same, only with Python.

## Let it run

A pipeline that ran once is a script. Let it run every day, with [cron](/en/data-engineering/schedule-a-pipeline/) on your computer or on a small server, and write down for two weeks what happens. Something will. **This** is what you tell in the interview: "On the fourth day, a value was missing. I noticed it because …"

## The README

```text title="README.md"
# Weather of three cities

Fetches yesterday's weather every day and shows how hot and
rainy it was.

## Run it
  python3 -m venv .venv && source .venv/bin/activate
  python -m pip install -r requirements.txt
  python pipeline.py 2026-12-25

## How it works
API → raw/ → transform → check → DuckDB → report

## Decisions
- Raw answers are kept, so every step can be repeated.
- One row per city and day. A second run replaces it.
- Checks stop the load. Old data stay visible.

## What I would do next
- Load the last three days again, because values can be corrected.

Weather data: Open-Meteo.com
```

"Decisions" and "What I would do next" are the two parts that are read most carefully. Also put in a picture of the result.

What does **not** go into Git: `.venv`, `weather.duckdb` and keys. One or two raw files as an example are useful.

## Make it your own

If a hundred people show the same weather project, yours will not be remembered. Take the **structure** and another question, best of all one that you really have:

- When is the bus on your way to work late?
- How do the prices of ten products in your town change?
- Which books are borrowed most in your library?

Look for data at your city or country, at the [data portal of the European Union](https://data.europa.eu/en) or at [Our World in Data](https://ourworldindata.org/). Check the licence, and take nothing with personal data.

Then add **one** thing that shows more, and not five:

| You want to show | Add |
|---|---|
| Data modelling | A [star schema](/en/data-engineering/star-schemas/) with two facts |
| Orchestration | The same steps as a plan in Airflow |
| Work with others | A `compose.yaml`, so that it starts everywhere with one command |
| Use for people | A page with one chart that answers the question |

## Common mistakes

- **Too large, and never finished.** Finish the small one, and then grow it.
- **Copied from a course** without changes. Interviewers know them.
- **Keys in Git**, also in an old commit.
- **No result to see.** Show the answer to your question at the very top.
- **Not being able to explain a line.** Leave out what you do not understand.

## Summary

- A small project that runs daily is better than a large one that is not finished.
- Raw data, checks, a key for each row, the day as an input: these four things show that you know the work.
- Test the bad cases, and the second run.
- In the README, explain your decisions and the limits.
- Use a question of your own.

## Check yourself

> [!QUESTION] What impresses an experienced reviewer most?
>
> - [ ] A long list of tools
> - [x] That it is clear what happens when something goes wrong
> - [ ] A very large amount of data
>
> The good case works in every project. Checks, safe repetition and honest limits show that you understand the daily work.

> [!QUESTION] Why does `transform` not ask the API itself?
>
> - [x] So that it can be tested without the internet
> - [ ] Because Python does not allow it
> - [ ] So that it is called only once
>
> It gets data and returns data. A test can give it any answer, even a broken one that the real service would rarely send.

> [!QUESTION] What belongs in the README besides the instructions?
>
> - [ ] The complete code
> - [ ] The story of all your attempts
> - [x] Your decisions, and what you would do next
>
> The code is right beside it. The reasons are not, and it is exactly these that people want to talk about.

> [!QUESTION] You have two weeks. What is the best plan?
>
> - [ ] Plan the perfect system for ten days, and build it in four
> - [x] Build the smallest version that runs, let it run daily, and improve it
> - [ ] Learn three new tools first
>
> After two days, you have something to show. And only when it runs do you see the problems worth telling.

**Next:** show it to others: [Your CV and GitHub Profile](/en/career/cv-and-github-profile/). Then prepare for the [interview](/en/career/junior-data-engineer-interview/).

**Read more:** the documentation of [pytest](https://docs.pytest.org/en/stable/) and [DuckDB](https://duckdb.org/docs/current/).
