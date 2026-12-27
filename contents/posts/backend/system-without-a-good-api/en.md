---
title: "Connect to a System with No Good API"
description: "The most important system of the customer is from 2009, and its interface is a CSV file every night at 2. Six ways in, sorted by how long they last, and an import that survives half-written files."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [backend, integration, fde, python]
draft: true
---

"Does your warehouse system have an API?" – "It has an export." – "Good, in what format?" – "It makes a file. At night. Usually."

In courses, systems speak clean JSON with documentation. At customers, there is a program from 2009, whose manufacturer no longer exists, and on which the whole company depends. You will not replace it. You have to be able to talk to it, without it noticing.

## First ask, then look

Before you look for a detour, ask three people: the administrator, the person who built the last connection, and the support of the manufacturer. Surprisingly often, the answer is: "Yes, there is an interface, we just never switched it on." Or there is already an import for another partner that you can use.

And always ask: **is it allowed?** In the licence of some systems, access past the official ways is forbidden, or it ends the support. Have the owner of the system confirm the way in writing.

## Six ways, from durable to fragile

| | Way | Good | Bad |
|---|---|---|---|
| 1 | **Official API**, even if it is old (SOAP, XML) | Supported, stable | Tedious |
| 2 | **Built-in export / import** (files) | Works for decades | Late, one direction |
| 3 | **Read the database** (a copy!) | Everything is there | You depend on its inner structure |
| 4 | **Changes from the database log** (CDC) | Quick, without load | Needs rights and operation |
| 5 | **Emails or printed output** that it creates | Always possible | Fragile, unstructured |
| 6 | **Operate the interface** like a person (RPA, browser) | Always possible | Breaks with every change |

Take the **uppermost** one that fulfils the need. And ask about the need: "Real-time" is often demanded, and "every 15 minutes" is almost always enough.

### On 3: only read

Reading a foreign database is tempting. Three rules:

- **A copy** (replica) or a nightly backup, not the live one. A heavy query of yours can bring the warehouse to a standstill.
- **A login that can only read**, and only the tables needed.
- **Never write** directly to it. The program has rules that are not in the database: counters, checks, second tables. You would create something that it no longer understands.

Best, the customer's administrator creates a *view* for you. Then there is an agreement: whatever they change behind it, the view stays the same.

### On 6: the last way

If nothing else works, a program can operate the interface, with Playwright, for example. This is legitimate if the owner agrees, and terrible in operation. If you have to:

- An account of its own for the robot, never that of a person.
- Search for elements by their **label**, and not by position or an automatically created name.
- Check **every** step: is the right page open, is the right customer in it? Better to stop than to type into the wrong record.
- A screenshot on every error.
- Slowly. The system was built for people.
- An alarm if it has not run. And a person who knows how to do it by hand.

An AI agent that operates a screen is a variant of it: more flexible when something moves, and less predictable. For writing in important systems, it needs even more checks. ([Security for AI Agents](/en/security/ai-agent-security/))

And treat it from the beginning as **temporary**, with a date on which you look for something better.

## Files, but properly

In practice, the second way is the most frequent: a file in a folder. It looks harmless, and has five traps:

1. The file is **still being written** while you read it.
2. It comes **twice**.
3. It is **incomplete**.
4. It does not come **at all**.
5. Character set, separators and numbers are **different** from what you think.

An import that deals with this:

```python title="inbox.py"
import csv, hashlib, pathlib, shutil, sqlite3, time

db = sqlite3.connect("orders.db")
db.executescript("""create table if not exists files(hash text primary key, name text, rows int);
                    create table if not exists orders(id text primary key, customer text, cents int);""")

def finished(path, wait=1):
    """The other system may still be writing. Only take files that no longer grow."""
    size = path.stat().st_size; time.sleep(wait)
    return size > 0 and path.stat().st_size == size

def cents(text): return round(float(text.replace(".", "").replace(",", ".")) * 100)      # 1.234,50 → 123450

def take(path):
    data = path.read_bytes(); digest = hashlib.sha256(data).hexdigest()
    if db.execute("select 1 from files where hash = ?", (digest,)).fetchone(): return "already known"
    lines = data.decode("cp1252").splitlines()                      # an old Windows program
    rows = list(csv.DictReader(lines[:-1], delimiter=";"))
    count = int(lines[-1].split(";")[1])                            # last line: "END;3"
    if count != len(rows): raise ValueError(f"file says {count} orders, contains {len(rows)}")
    with db:                                                        # all or nothing
        db.executemany("insert into orders values (:Nr, :Kunde, :c) on conflict(id) do update set cents = excluded.cents",
                       [r | {"c": cents(r["Betrag"])} for r in rows])
        db.execute("insert into files values (?, ?, ?)", (digest, path.name, len(rows)))
    return f"{len(rows)} orders"

for folder in ("inbox", "done", "problem"): pathlib.Path(folder).mkdir(exist_ok=True)
for path in sorted(pathlib.Path("inbox").glob("*.csv")):
    if not finished(path): continue
    try: result, target = take(path), "done"
    except Exception as e: result, target = f"PROBLEM: {e}", "problem"
    print(f"{path.name:14} {result}"); shutil.move(path, f"{target}/{path.name}")
```

Three files are in the inbox: a normal one, the same again under another name, and one that says it contains two orders but only has one.

```text
0601.csv       2 orders
0601_copy.csv  already known
0602.csv       PROBLEM: file says 2 orders, contains 1
```

What the program does:

- **`finished`** waits until the file no longer grows. Better still, if you can agree on it: the other side writes to `0601.tmp` and renames it at the end. Renaming happens all at once.
- **The fingerprint** (`sha256`) recognises the same content, no matter what it is called.
- **The last line** says how many orders there should be. If this does not match, **nothing** is imported. Agree on such a line. It costs the other side five minutes.
- **All or nothing** (`with db`). A crash in the middle leaves nothing half behind.
- **`on conflict … do update`**: if an order comes again, it is updated and not duplicated.
- **Moved instead of deleted**: `done` or `problem`. In half a year, somebody will ask: "What was in the file on 3 June?"

What is missing here is trap 4. A program that is not called reports nothing. So a second check: "By 3:00, there must have been a file today, otherwise a message." This is the check that everybody forgets, and which catches most failures. ([Good Alerts](/en/cloud-devops/good-alerts/))

## A protective layer

Do not let the peculiarities of the old system into your code. A small translator in between, and only it knows that `KDNR_ALT2` is the customer number:

```mermaid title="Only one place knows the old system"
flowchart LR
  A["Old system<br/><i>KDNR_ALT2, status 7,<br/>1.234,50</i>"] --> B["<b>Translator</b><br/>reads, checks,<br/>translates"] --> C["Your application<br/><i>customer_id, blocked,<br/>123450 cents</i>"]
```

When the old system is replaced (it will be), you write a new translator, and nothing else. This is known as an *anti-corruption layer*. ([Replace a Legacy System](/en/system-design/replace-a-legacy-system/))

## Writing back

Reading is easy. Writing is dangerous. If something has to go back:

1. Prefer the **official import**, even if it is a file. It goes through the checks of the program.
2. Every entry with a **reference number of yours**. Then after a crash, you can look up: is it already in there?
3. First **suggest**, and a person confirms. After four weeks without mistakes, automatically.
4. Compare at night: what is in yours, and what is in theirs? List the differences.

And clarify in **one** sentence which system is right if both say something different. "The warehouse system is right about quantities, ours is right about promised times." If nobody can say this sentence, you have not found a technical problem but an organisational one.

## Test without harm

- Is there a test system? With what data? How old?
- If not: record real files (without personal data), and play them back.
- Write a small **pretend system** that answers as the real one does, including its errors. In particular: slow, empty, twice.
- The first run on the real one: reading, few rows, in the evening, with the administrator beside you.

## Write down what you have learned

You have just become the second person in the world who understands this connection. A page for the next one:

```markdown title="connection-warehouse.md"
**What:** orders from the warehouse system, every night around 2:00, file in \\srv04\export
**Contact:** Mr Sato (IT). The manufacturer no longer exists.
**Peculiarities:** character set cp1252. Status 7 = blocked. On the last day of the month,
the file only comes at 5:00. Amounts with a comma.
**If it is missing:** do NOT start the export by hand, call Mr Sato. (It creates numbers.)
**Login:** account svc_export, only reads, expires on 1 March
```

The line "do NOT start by hand" is worth more than all the code.

## Common mistakes

- **Not asking** whether there is an interface.
- **Writing directly into the database.**
- **Reading files that are not finished yet.**
- **No alarm if nothing comes.**
- **Operating the screen, although there is an export.**
- **Old names and codes throughout your own code.**

## Summary

- First ask whether there is an official way, and have your way permitted.
- Take the most durable way that fulfils the need: API, file, reading a copy, and only at the end the interface.
- An import must be able to cope with files that are half finished, double, incomplete or missing.
- A translator keeps the peculiarities of the old system out of your code.
- When writing back: official ways, reference number, first with confirmation, and a clear rule on which system is right.

## Check yourself

> [!QUESTION] You get access to the database of the old system. How do you use it?
>
> - [ ] Read and write, it is the quickest way
> - [x] Read only, with an account of its own and best on a copy
> - [ ] Only at night, but with administrator rights
>
> The program has rules that are not in the database. Whoever writes past it creates inconsistent data, and a heavy query can block it.

> [!QUESTION] The nightly file does not come. Your import reports no error. Why?
>
> - [ ] The import is defective
> - [ ] The file was empty
> - [x] It only reacts to files that exist. You need a check of whether something came
>
> No file is no error for the program. A separate check, "by 3:00, there must have been one", notices the silence.

> [!QUESTION] What is the last line `END;2` in the file for?
>
> - [x] To recognise that the file has arrived completely
> - [ ] To make it faster to read
> - [ ] For the character set
>
> If the transfer breaks off in the middle, the rest looks like a normal, shorter file. Only the number shows that something is missing.

> [!QUESTION] The old system will be replaced in two years. What saves you the most work then?
>
> - [ ] Using the old field names everywhere, so that everything is consistent
> - [x] A translator as the only place that knows the old system
> - [ ] Copying the old system
>
> Then you exchange one part. If `KDNR_ALT2` is in 60 files, you exchange 60.

**Next:** more modern systems of the customer want a proper login on behalf of a user. [OAuth 2.0 and OpenID Connect](/en/security/oauth-and-openid-connect/).

**Read more:** if it really has to be the interface: Playwright's guide to [finding elements reliably](https://playwright.dev/python/docs/locators).
