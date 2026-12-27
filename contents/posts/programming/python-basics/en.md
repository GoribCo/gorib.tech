---
title: "Python Basics: Your First Real Programs"
description: "Learn the part of Python that you use every day: values, decisions, loops, functions, lists and dictionaries, with a small program that adds up your expenses."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [python, programming, beginners]
draft: true
---

You have a list of what you spent this month, and you want to know where the money went. You could add it up by hand. Or you write 20 lines, once, and never do it by hand again.

**Python** is a good language for that. It is easy to read, and it is the most common language for working with data and AI. You need no experience for this post.

(If you know JavaScript, much will be familiar. [Learn a Second Language](/en/programming/learn-a-second-language/) shows the differences.)

## Start it

Install Python from [python.org](https://www.python.org/downloads/). Then open a [command line](/en/operating-systems/command-line-basics/) and type `python3` (on Windows, `py`). You see `>>>`. Python is waiting for you:

```text
>>> 5 + 1
6
>>> print("Hello!")
Hello!
```

This is good for trying something. You leave it with `exit()`. For a real program, write the lines into a file such as `expenses.py`, and start it with:

```bash
python3 expenses.py
```

In this post, the text after `#` shows what is printed. It is a **comment**: a note for people that Python ignores.

## Values and names

```python
name = "Amina"      # text, called a string
total = 12.5        # a number with a point: float
count = 3           # a whole number: int
is_paid = True      # yes or no: bool
nothing = None      # "there is no value"
```

A name for a value is called a **variable**. `=` does not mean "is equal". It means "give this name to that value".

The type decides what happens:

```python
print(5 + 1)         # 6
print("5" + "1")     # 51
print(int("5") + 1)  # 6
print(7 / 2)         # 3.5
print(7 // 2)        # 3, without the rest
print(7 % 2)         # 1, only the rest
```

Python does not mix text and numbers. `"Total: " + 5` gives an error: `TypeError: can only concatenate str (not "int") to str`. That is good, because it tells you early. To put values into a text, use an **f-string**, with an `f` before the quote:

```python
print(f"{name} spent {total:.2f} euros")  # Amina spent 12.50 euros
```

`:.2f` means "two digits after the point".

## Decide

```python
budget = 10

if total > budget:
    print("Over budget")
elif total == budget:
    print("Exactly right")
else:
    print("All good")
```

Look at the four spaces. In Python, the **indentation** says what belongs together. After a colon, the next lines move to the right, and as long as they are there, they belong to it. If you forget it, you see this:

```text
IndentationError: expected an indented block after function definition on line 1
```

You compare with `==`, `!=`, `<`, `>`, `<=` and `>=`, and you combine with `and`, `or` and `not`.

## Lists and dictionaries

A **list** has an order:

```python
drinks = ["tea", "coffee", "water"]
drinks.append("juice")

print(drinks[0])    # tea
print(drinks[-1])   # juice, the last one
print(len(drinks))  # 4
print(drinks[1:3])  # ['coffee', 'water']
```

Counting begins at 0. `[1:3]` means "from place 1 up to, but not including, place 3".

A **dictionary** has names, called keys:

```python
lunch = {"name": "Lunch", "amount": 8.5}

print(lunch["name"])       # Lunch
print(lunch.get("price"))  # None
print("price" in lunch)    # False
```

If you ask with `lunch["price"]` for something that is not there, Python stops with `KeyError: 'price'`. `get` gives `None` instead, or a value of your choice: `lunch.get("price", 0)`.

## Repeat

```python
for number, drink in enumerate(drinks, start=1):
    print(number, drink)
```

```text
1 tea
2 coffee
3 water
4 juice
```

`for` goes through a list, and `enumerate` also counts. If you do not need the number, `for drink in drinks:` is enough.

To make a new list from an old one, there is a short form, the **list comprehension**:

```python
print([drink.upper() for drink in drinks if len(drink) > 3])
# ['COFFEE', 'WATER', 'JUICE']
```

Read it as: "the capital form of each drink in drinks, if it is longer than 3".

## Functions

```python
def format_price(amount, currency="euros"):
    return f"{amount:.2f} {currency}"


print(format_price(3.5))           # 3.50 euros
print(format_price(3.5, "taka"))   # 3.50 taka
```

`def` makes a function, `amount` is what goes in, and `return` hands the result back. `currency` has a default value, so you may leave it out. A function without `return` gives `None`.

## Put it together

```python title="expenses.py"
expenses = [
    {"name": "Rice", "category": "food", "amount": 6},
    {"name": "Bus ticket", "category": "transport", "amount": 29},
    {"name": "Lentils", "category": "food", "amount": 4.5},
    {"name": "Train", "category": "transport", "amount": 18},
    {"name": "Notebook", "category": "study", "amount": 3},
]


def totals_by_category(items):
    totals = {}
    for item in items:
        category = item["category"]
        totals[category] = totals.get(category, 0) + item["amount"]
    return totals


totals = totals_by_category(expenses)

for category, amount in sorted(totals.items(), key=lambda pair: pair[1], reverse=True):
    print(f"{category:<10} {amount:>6.2f} euros")
```

```text
transport   47.00 euros
food        10.50 euros
study        3.00 euros
```

Go through `totals_by_category` slowly:

- `totals` begins as an empty dictionary.
- For each expense, we take the total of its category so far, or 0 if there is none, and add the amount.
- At the end, we hand back the whole dictionary.

The last loop sorts by the amount. `totals.items()` gives pairs such as `("food", 10.5)`, and `lambda pair: pair[1]` is a tiny function without a name that says: sort by the second part. In the print line, `:<10` means "to the left, 10 places wide", and `:>6.2f` means "to the right".

**Now change it:** add an expense. Then show only categories above 10 euros. Then print the most expensive item. (Look up `max` with `key`.)

## When something goes wrong

Python shows a **traceback**. Read it from the **bottom**: the last line says what happened, and the line above says where.

| Error | Usual reason |
|---|---|
| `NameError` | A typing mistake, or the name comes later |
| `KeyError` | This key is not in the dictionary |
| `IndexError` | The list is shorter than you think |
| `TypeError` | The wrong type, often text instead of a number |
| `ValueError` | The right type, but it makes no sense, such as `int("abc")` |

If you expect an error and can do something about it, catch it:

```python
def read_amount(text):
    try:
        return float(text)
    except ValueError:
        return None


print(read_amount("12.5"))    # 12.5
print(read_amount("twelve"))  # None
```

Name the error that you expect. An `except:` alone catches everything, also your own typing mistakes.

## Common mistakes

- **`=` instead of `==`** in an `if`. Python reports it as a `SyntaxError`.
- **Mixing tabs and spaces.** Set your editor to four spaces.
- **Calling your file like a module.** If you name it `csv.py` or `random.py`, `import csv` finds **your** file, and nothing works any more.
- **A list as a default value:** `def add(item, items=[])`. The same list is used for every call. Write `items=None`.
- **Changing a list while going through it.** You skip items. Make a new list.
- **Money with floats.** `0.1 + 0.2` is not exactly `0.3`, [in Python too](/en/programming/why-0-1-plus-0-2-is-not-0-3/). For real money, count in cents or use `decimal`.

## Summary

- The indentation says what belongs together.
- Lists have an order, dictionaries have keys.
- `for` goes through things, and a comprehension makes a new list.
- Functions take values and hand back a result with `return`.
- Read a traceback from the bottom.

## Check yourself

> [!QUESTION] What does `"2" + "3"` give in Python?
>
> - [ ] `5`
> - [ ] An error
> - [x] `"23"`
>
> Both are texts, and `+` joins texts. An error comes only if you mix text and number, such as `"2" + 3`.

> [!QUESTION] `user = {"name": "Tom"}`. What happens with `user["email"]`?
>
> - [x] The program stops with a `KeyError`
> - [ ] You get `None`
> - [ ] You get an empty text
>
> Square brackets demand that the key exists. If it may be missing, use `user.get("email")`, which gives `None`.

> [!QUESTION] In a loop, `print(total)` should run only once, after the loop. What do you do?
>
> - [ ] Write a `}` before it
> - [x] Move it to the left, to the level of `for`
> - [ ] Put it at the beginning of the file
>
> The indentation decides. As long as the line is further to the right than `for`, it belongs to the loop and runs every time.

> [!QUESTION] What is a good way to catch the error of `int("abc")`?
>
> - [ ] `except:`
> - [ ] `except TypeError:`
> - [x] `except ValueError:`
>
> A text is the right type for `int`, but this one makes no sense as a number. `except:` alone would also hide mistakes that you did not expect.

**Next:** Python becomes really useful with packages from others. How to install them without a mess: [Python Environments and Packages](/en/programming/python-environments/).

**Read more:** the official [Python tutorial](https://docs.python.org/3/tutorial/).
