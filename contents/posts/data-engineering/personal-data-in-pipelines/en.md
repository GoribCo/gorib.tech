---
title: "Personal Data in Pipelines: Mask, Limit, Delete"
description: "A customer asks to be deleted, and the address is in eleven tables, two backups and an Excel file. How to build pipelines that need less personal data, protect it, and can forget."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, privacy, security, gdpr]
draft: true
---

"Please delete all my data." The message is short, and you have a month. In the shop, it is one click. And then? The address is also in the raw data, in the warehouse, in a table for an attempt last summer, in the logs, in a backup, and in an Excel file on somebody's laptop.

A pipeline **copies**. That is its task. With personal data, that means: every copy is one more place from which something can leak, and one more place where you have to delete.

This is about the technology. Which law applies to you, and what is allowed, is something you clarify with somebody who knows the law. In the EU it is the GDPR, and many countries have something similar: LGPD in Brazil, the DPDP Act in India, and others.

## What is personal data?

Everything that belongs to a person that can be identified. That is more than a name:

- **Direct:** name, email, phone, number of an identity card
- **Indirect:** customer number, IP address, device ID, place over time
- **Combined:** date of birth + postcode + gender are together often enough to find exactly one person
- **Especially sensitive:** health, religion, sexual orientation, biometrics. Much stricter rules apply here

If you have replaced the name with a number, and somewhere there is a table that translates back, then these are **still** personal data (*pseudonymous*). Only when nobody can get back to the person any more are they *anonymous*. That is much more difficult than it sounds.

## 1. Do not take it in the first place

The strongest protection is the shortest: what you do not have cannot leak. Ask for each column: **what do we need this for?**

| Wanted | Really needed |
|---|---|
| Date of birth | Age group, or year |
| Exact address | Region |
| Email in the sales table | A number that is the same for the same customer |
| The whole message to support | The category and the time |

So choose columns **by name** when copying. With `SELECT *`, the new column `passport_number` is in the warehouse one morning, and nobody decided that.

## 2. Mask at the entrance

What the analysis needs is usually "the same person", and not "Amina". For that, a **pseudonym** is enough:

```python title="mask.py"
import hashlib, hmac, os

KEY = os.environ['PSEUDONYM_KEY'].encode()       # not in the warehouse, not in Git

def pseudonym(value: str) -> str:
    normal = value.strip().lower()
    return hmac.new(KEY, normal.encode(), hashlib.sha256).hexdigest()[:32]

def protect(customer: dict) -> dict:
    return {
        'customer': pseudonym(customer['email']),
        'birth_year': customer['born'][:4],
        'area': customer['postcode'][:2],
        'level': customer['level'],
    }
```

`" Amina@Example.com "` and `amina@example.com` give the same pseudonym. So you can still count and join, but the address is not in the warehouse.

### Why not simply SHA-256?

Because you can guess. There are only so many phone numbers. Whoever has the hashes calculates **all** the numbers and compares. In our test, plain Python on one processor core managed about 2 million per second. For all numbers with 8 unknown digits, that is less than a minute.

**HMAC** mixes in a secret key. Without the key, guessing does not help. So the key does not belong in the warehouse and not in Git, but in a [secret store](/en/cloud-devops/settings-and-secrets/), and only the masking job may read it.

```mermaid title="Two areas, and a narrow door between them"
flowchart LR
  A["Shop"] --> B["Protected area:<br/>raw data, few people,<br/>deleted after 30 days"]
  B -- "mask" --> C["Warehouse:<br/>pseudonym, year, area"]
  C --> D["Analysts, dashboards"]
```

Other ways: leave the column **out**, **shorten** it (`+880 17•• ••• 412`), **coarsen** it, or replace it with a random number and keep the translation in a separate, protected table (*tokenisation*).

> [!WARNING]
> Free text is the hardest. In "Notes" and support messages, there are names, addresses, and sometimes card numbers. Programs that look for them find a lot, but not everything. Leave the text out if you can.

## 3. Limit who sees it

- **Rights by role**, and not by person: `analyst` sees masked data, `support` sees the contact.
- **By column and row:** most warehouses can hide a column depending on the role (a *masking policy*), or show only the rows of one's own country.
- **Mark** the columns (`pii: email`) when you create them, and let the rule depend on the mark. So a new table is protected at once. It belongs in the [data contract](/en/data-engineering/data-contracts/) too.
- **Write down** who read what.
- **No real data in test environments.** Generate made-up data.

And take care with small groups: "Average salary in the department: …" reveals it exactly if one person works there. Show groups only from a minimum size.

## 4. Delete, and really

Two reasons for deleting:

**A period has ended.** Decide for each table how long. Then let the database do it by itself: partitions that expire after 30 days need no job and no memory.

**A person asks for it.** For this, you must know **where** the data are. So keep a list: which tables contain persons, by which key. The masks and the lineage help. And the fewer copies, the shorter the list: put personal data into **one** table, and in all the others only the pseudonym.

```sql title="Only one place contains the person"
-- everywhere: customer (pseudonym), cents, day
-- only here:
DELETE FROM customer_private WHERE customer = 'b431b64e…';
```

The sales numbers stay correct, and who it was is gone. Is what remains then anonymous? Only if it cannot be traced back to the person in another way (for example, by an unusual chain of purchases, or because somebody with the key can calculate the pseudonym again). Have that checked.

Some things you may **not** delete, such as invoices, which must be kept for years in many countries. Then lock them for everything else, and write down why.

### Where data hide

1. **Old versions.** [Iceberg and Delta](/en/data-engineering/iceberg-and-delta-lake/) keep them for time travel. After a `DELETE`, the person is still in the old files, until these are removed (`expire_snapshots`, `VACUUM`).
2. **Raw files.** One person in 400 Parquet files means rewriting 400 files. Another way is a key of its own for each person: throw away the key, and the data are unreadable everywhere (*crypto-shredding*). It is effective, but it takes effort.
3. **Kafka topics** with a long retention.
4. **Backups.** Usually they are allowed to expire. Write down how long that takes, and delete again after a restore.
5. **Logs and error messages.** `print(customer)` is quickly written.
6. **Exports.** The Excel file. The best remedy is that nobody needs one.

Then **test** it: create a made-up person, let them flow through everything, delete them, and search everywhere for them. This one test shows more than any document.

## When something has leaked

Report it at once, internally, and do not first try to repair it quietly. Under the GDPR, a company usually has 72 hours from the moment it knows of it to inform the authority. What helps then: knowing what was in that table, and since when.

## Common mistakes

- **`SELECT *` from the shop.**
- **Calling hashed data anonymous.**
- **The key beside the data.**
- **"We'll keep it, perhaps we will need it."** Without a purpose, that is not allowed under many laws, and only a risk.
- **Deleting in the shop and forgetting the warehouse.**
- **Production data in a test, or in the prompt of an AI service.**

## Summary

- The best protection is not to have the data. Choose columns by name.
- Mask at the entrance, with HMAC and a secret key. A plain hash can be guessed.
- Rights by role, with marks on the columns.
- One place for the person, a pseudonym everywhere else. Then deleting is one line.
- Think of old versions, raw files, backups, logs. And test the deletion.

## Check yourself

> [!QUESTION] The phone numbers were replaced by their SHA-256. Are they now safe?
>
> - [ ] Yes, a hash cannot be reversed
> - [x] No, one can calculate all possible numbers and compare
> - [ ] Yes, if the hash is long enough
>
> Nobody has to reverse anything. With few possibilities, trying them out is enough. A secret key prevents that.

> [!QUESTION] The analysts want to know how many customers buy a second time. What do they need?
>
> - [x] A pseudonym that is always the same for the same person
> - [ ] The email address
> - [ ] Name and date of birth
>
> For counting and joining, it is enough to recognise "the same one". Who it is plays no role in this question.

> [!QUESTION] You have deleted a person from an Iceberg table with `DELETE`. Are the data gone?
>
> - [ ] Yes, at once
> - [ ] Yes, after restarting the database
> - [x] Not yet, old versions still contain them until they are removed
>
> Time travel keeps the old files. Only when the snapshots expire and the files are deleted is the person really gone.

> [!QUESTION] What makes a request for deletion simple?
>
> - [ ] A copy of the customer table in every area
> - [x] One single table with the person, and pseudonyms everywhere else
> - [ ] A longer retention period
>
> The fewer places know the person, the shorter the list, and the more certain that none is forgotten.

**Next:** you have come to the end of the roadmap. Now show it: [The Mid-Level Data Engineer Interview](/en/career/mid-level-data-engineer-interview/).

**Read more:** the GDPR on the [right to erasure](https://gdpr-info.eu/art-17-gdpr/).
