---
title: "Messy Customer Data: Explore, Match and Clean"
description: "Three spellings of the same company, amounts with commas, and '99/99/9999' as a date. How to get to know foreign data in an hour, match two lists in 40 lines, and when a person has to decide."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data, fde, python, data-quality]
draft: true
---

"Our data is quite clean", says the customer. Then you see the export: `Müller GmbH & Co. KG`, `MUELLER GMBH`, `Mueller, Gmbh`. Amounts such as `1.234,50` and `1234.5` in the same column. A delivery date of 31 December 9999. And a column called `flag2` that "nobody uses", but which is filled in 80 % of the rows.

The customer did not lie. Their people know what is meant. The data were never made to be read by a stranger. That is you.

This work is seldom in any plan, and often takes up half of the time. If you do it systematically, it takes less.

## First hour: get to know it

Do not write any cleaning code yet. Look. Five questions for each table:

1. **What is one row?** An order? An item in an order? A change of an order? Ask, and then check it: is the number unique?
2. **From when to when**, and is a month missing?
3. **What is empty**, and how is "empty" written? `NULL`, `""`, `-`, `n/a`, `0`, `1900-01-01`
4. **Which values are there?** The 20 most frequent per column, and the 20 rarest. The rare ones are interesting.
5. **What is impossible?** Negative quantities, a delivery before the order, an age of 212

DuckDB does a large part of it with one line, directly on a file:

```sql
SUMMARIZE FROM 'orders.csv';                        -- per column: type, min, max, empty, number of different values

SELECT status, count(*) FROM 'orders.csv' GROUP BY ALL ORDER BY 2 DESC;
SELECT order_id, count(*) FROM 'orders.csv' GROUP BY 1 HAVING count(*) > 1 LIMIT 10;
```

Then with your list to a person who **works** with it. Not to IT. "What does status 7 mean?" – "Ah, that's what we use if the customer is annoyed." You find this in no documentation.

> [!WARNING]
> Real customer data on your laptop are a risk for both sides. Work where the data are, take only what you need, and never paste them into a chat with an AI service that is not approved by the customer. ([Privacy by Design](/en/security/privacy-by-design/))

## The usual suspects

| You see | It is |
|---|---|
| `MÃ¼ller` | Read with the wrong character set. The file is UTF-8, and was opened as something else |
| `00417` has become `417` | Excel. Numbers for customers are **text**, not numbers |
| `03/04/2026` | 3 April or 4 March? Look for a day above 12 |
| `1.234,50` and `1,234.50` | Two countries |
| 31/12/9999, 01/01/1900 | "None", because the field was compulsory |
| Date without a time zone | Whose midnight? |
| Suddenly twice as many rows | A system change, or an import that ran twice |
| `Test Test`, `asdf` | Real test data in the real system |

For each: **do not correct it silently**. Write it down, with the number of rows affected.

## Match two lists

The shop has customers, and accounting has customers. The names are different, and there is no common number. Which belong together?

Three steps: **make it the same, narrow it down, compare.**

```python title="messy.py"
import re
from difflib import SequenceMatcher

shop = [("S1", "Müller GmbH & Co. KG", "Hauptstr. 5", "10115"), ("S2", "Rahman Traders", "12 Lake Road", "1205"),
        ("S3", "Café Sol", "Calle Mayor 3", "28013"), ("S4", "Rahman Trading", "88 Park Road", "1205")]
accounts = [("A1", "MUELLER GMBH", "Hauptstraße 5", "10115"), ("A2", "Rahman Trader's Ltd", "12, Lake Rd", "1205 "),
            ("A3", "Cafe Sol S.L.", "C/ Mayor, 3", "28013"), ("A4", "Rahman Bros", "14 Lake Road", "1205")]

FORMS = r"\b(gmbh|co|kg|ltd|s ?l|inc|pvt)\b"
SPELLING = {"ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss", "é": "e", "str.": "strasse", " rd": " road"}

def clean(text):
    text = text.lower().strip()
    for old, new in SPELLING.items(): text = text.replace(old, new)
    text = re.sub(r"['’]", "", text)
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return " ".join(re.sub(FORMS, " ", text).split())

def similar(a, b): return SequenceMatcher(None, clean(a), clean(b)).ratio()

for sid, sname, sstreet, szip in shop:
    candidates = [(0.6 * similar(sname, n) + 0.4 * similar(sstreet, st), aid, n)
                  for aid, n, st, z in accounts if clean(z) == clean(szip)]     # only within the same postcode
    score, aid, name = max(candidates, default=(0, None, None))
    verdict = "same" if score >= .85 else "ask a person" if score >= .60 else "no match"
    print(f"{sid} {sname:21} {str(name):20} {score:.2f}  {verdict}")
```

```text
S1 Müller GmbH & Co. KG  MUELLER GMBH         1.00  same
S2 Rahman Traders        Rahman Trader's Ltd  1.00  same
S3 Café Sol              Cafe Sol S.L.        0.93  same
S4 Rahman Trading        Rahman Trader's Ltd  0.74  ask a person
```

- **`clean`** removes differences that mean nothing: capitals, umlauts, "Ltd", punctuation. This already does most of the work: S1 and S2 are then exactly the same.
- **Only within the same postcode.** Otherwise, you would have to compare everybody with everybody: with 50,000 × 50,000, that is 2.5 billion pairs.
- **Three results and not two.** Look at S4: "Rahman Trading" and "Rahman Traders" are almost the same name, but a different street. The same company that moved? A competitor? The program cannot know. So: **ask a person.**

The third result is the most important in the whole script. A wrong connection is usually worse than none: suddenly somebody sees the invoices of another company.

### Set the limits

0.85 and 0.60 did not fall from the sky. This is how you find them: take 200 pairs, have somebody who knows the customers decide ("same" / "different"), and look at the values at which it tips. If a mistake is expensive, set the upper limit higher, and leave more to people.

For large lists, there are finished tools that learn from the data which fields weigh how much, for example [Splink](https://moj-analytical-services.github.io/splink/). The three steps stay the same.

And the result of the work of people is **stored**: a table `matched(shop_id, account_id, decided_by, date)`. Otherwise, you ask the same questions again next month.

## Clean: rules for safe work

```mermaid title="The original always stays"
flowchart LR
  A["<b>Raw</b><br/>exactly as<br/>received"] --> B["<b>Cleaned</b><br/>by a script,<br/>repeatable"] --> C["<b>Used</b>"]
  B --> D["<b>Set aside</b><br/>row + reason"] --> E["Person at the<br/>customer decides"]
  E --> B
```

1. **Never change the original.** You will notice in week 3 that a rule was wrong.
2. **Only by script.** Whoever corrects 40 cells by hand in Excel does it again with each new export.
3. **What cannot be cleaned goes aside**, with a reason. Do not throw it away silently, and do not guess.
4. **Count.** In: 12,480. Used: 12,211. Set aside: 269. The sum has to be right.
5. **Compare a total** with a number that the customer knows. "According to this, revenue in March was 1.84 million. Is that right?" If they say "Never!", you have found something **before** it appeared in a report.

The fifth is the best test there is. Do it always, and do it early.

More on rules that run permanently: [Data Quality Checks](/en/data-engineering/data-quality-checks/).

## Can a language model do that?

For some things, very well: "Which of these 300 free-text entries are complaints?", "What could `flag2` mean, here are 50 rows?", or suggesting a rule. For unclear pairs, it can write a suggestion for the person.

But: do not send millions of rows through it if a rule is enough. And do not let it change values without a trace. A model that "corrects" `Rahman Traders` to `Rahman Trading` does it confidently, and nobody notices. So: the model **suggests**, a rule or person decides, and the original stays.

## Talk about it

You will find mistakes that somebody made. How you say this decides whether you get further help:

- Not: "Your data is a mess." But: "In 269 of 12,480 rows, the address is missing. Do you know where that comes from?"
- **Show the effect:** "Because of this, 40 deliveries a week go to the wrong address."
- **Bring a suggestion:** "If the field in the form becomes compulsory, it stops."

The best cleaning is at the **source**. A script that repairs the same mistake every night is a plaster. If the form is changed, you do not need it any more. That this is decided by somebody else is part of the job.

And calculate the time from the beginning: "In the first week, we get to know the data. After that, I can say what is possible." Any estimate before this is guessed.

## Common mistakes

- **Believing "The data is clean".**
- **Cleaning before looking.**
- **Treating customer numbers as numbers.**
- **Deciding every pair automatically.**
- **Throwing away rows without counting.**
- **Overwriting the original.**

## Summary

- First get to know: what is a row, which period, what is empty, what is rare, what is impossible?
- Ask the people who work with the data, not only IT.
- Matching: make it the same, narrow it down, compare, and leave the doubtful cases to a person.
- The original stays, everything runs by script, and what does not fit is set aside with a reason.
- Compare a total with a number that the customer knows, as early as possible.

## Check yourself

> [!QUESTION] "Rahman Trading" and "Rahman Traders" have the same postcode, but different streets. What should your script do?
>
> - [ ] Connect them, the names are almost the same
> - [x] Submit the pair to a person who knows the customers
> - [ ] Ignore both
>
> It could be a move, or two companies. A wrong connection might show one of them the other's invoices. Here, asking is cheaper.

> [!QUESTION] The customer number `00417` arrives as `417`. What went wrong?
>
> - [x] It was treated as a number, and thus lost its zeros. Read it as text
> - [ ] The customer was deleted
> - [ ] The character set is wrong
>
> You do not calculate with customer numbers, so they are text. Spreadsheets like to convert them unasked.

> [!QUESTION] What is the quickest good test of whether you have understood the data?
>
> - [ ] The script runs without an error
> - [ ] All the columns are filled
> - [x] A total that you calculated agrees with a number the customer knows
>
> A program can run wonderfully and count returns twice. A known revenue figure immediately uncovers such misunderstandings.

> [!QUESTION] 269 of 12,480 rows cannot be interpreted. What do you do?
>
> - [ ] Leave them out, this is only 2 %
> - [x] Set them aside with a reason, name the number, and clarify them with the customer
> - [ ] Fill in the most frequent value
>
> Perhaps they are exactly the largest customers. Whether 2 % matters is something that only somebody who knows the business can say.

**Next:** the data are in a system without an interface. How do you get to them? [Connect to a System with No Good API](/en/backend/system-without-a-good-api/).

**Read more:** [Splink](https://moj-analytical-services.github.io/splink/), an open tool for matching large lists, with a very good introduction to the ideas behind it.
