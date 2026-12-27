---
title: "Access Control for Data: Rows, Columns and Roles"
description: "'Can I have access to the customer table?' How to say yes without giving everything away: roles instead of people, hidden columns, filtered rows, and the ways around it that almost everybody forgets."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, security, access-control, governance]
draft: true
---

An analyst for Bangladesh needs the turnover of her country. She gets read access to `sales`. In it are all countries, all names, all email addresses, and since last month also the health notes from the pharmacy business, because somebody added a column.

Nobody was careless. There was only one switch: everything or nothing. Good access control for data needs four, and an answer to the question of who operates them.

## Four levels

| Level | Question | Example |
|---|---|---|
| **Table** | May they see it at all? | HR data: only HR |
| **Column** | Which properties? | No email, no date of birth |
| **Row** | Which cases? | Only their own country |
| **Purpose** | What for? | Billing yes, advertising no |

The first three can be enforced by technology. The fourth is mostly an agreement with a log, but the law often asks about exactly this one.

## Try it out

PostgreSQL can do the first three. This runs exactly as it is here:

```sql title="access.sql"
CREATE TABLE sales (country text, customer text, email text, cents int);
INSERT INTO sales VALUES ('BD','Amina','amina@example.com',500), ('BD','Rahim','rahim@example.com',700), ('DE','Lena','lena@example.com',900);

CREATE ROLE analyst_bd LOGIN;
GRANT SELECT (country, customer, cents) ON sales TO analyst_bd;   -- columns: no email

ALTER TABLE sales ENABLE ROW LEVEL SECURITY;                       -- rows: only their own country
CREATE POLICY own_country ON sales FOR SELECT TO analyst_bd USING (country = 'BD');

SET ROLE analyst_bd;
SELECT country, customer, cents FROM sales;
SELECT * FROM sales;
SELECT sum(cents) FROM sales;
```

```text
 country | customer | cents
---------+----------+-------
 BD      | Amina    |   500
 BD      | Rahim    |   700

ERROR:  permission denied for table sales

 sum
------
 1200
```

Three things are worth looking at:

- She writes a completely **normal** query, and sees only her rows. She does not have to remember any filter, and cannot forget one.
- `SELECT *` fails, because it contains `email`. That is annoying for users, but honest.
- The sum is 1,200 and not 2,100. It is right for her country. But if she believes it is the total turnover, she draws wrong conclusions. So write in the report: "Your view: Bangladesh."

The large warehouses have the same under names such as *row access policy*, *row-level security* or *row filter*, and in addition often **masks**: the column is there, but shows `a***@example.com`. Then `SELECT *` works.

> [!WARNING]
> In PostgreSQL, row rules do **not** apply to the owner of the table and to superusers. If your app or your report connects as the owner, the whole rule has no effect. `FORCE ROW LEVEL SECURITY` also binds the owner. Always test with the real role, and not with your own.

## Roles, not people

If 80 people each have their own rights, after a year nobody knows why. So in between there are roles:

```mermaid title="People get tasks, and tasks get data"
flowchart LR
  P1["Amina"] --> R1["Role: analyst BD"]
  P2["Jonas"] --> R1
  P2 --> R2["Role: finance"]
  R1 --> D1["sales, only BD,<br/>without personal data"]
  R2 --> D2["invoices, all"]
```

- **People → task** comes from the company's directory (single sign-on). If somebody changes department, the rights change with it. If they leave, everything is gone on the same day.
- **Task → data** is code in Git, with a review by the owner of the data.

But beware of the explosion: `analyst_bd_marketing_without_email_read`. With 20 countries and 10 departments, there are 200 roles. Then **properties** are better: the row rule compares `country` with the country of the person. One rule instead of 20 roles:

```sql
CREATE TABLE access_countries (login text, country text);

CREATE POLICY by_assignment ON sales FOR SELECT USING (
  country IN (SELECT country FROM access_countries WHERE login = current_user)
);
```

And marks instead of single columns: whatever is marked as `personal` in the [catalogue](/en/data-engineering/data-catalogues-and-lineage/) is masked everywhere, new tables included. Then the health column from the beginning would have been protected from the first day.

## The ways around it

The rule on the table is good. But data also flows past it. Go through these points, because the gap is almost always here:

- **Files.** Whoever can read the storage underneath the lakehouse directly does not see any row rule. Only the engine may get at the files.
- **Derived tables.** Somebody builds `sales_copy` with a role that is allowed everything, and gives it to everybody. Protection has to travel along, by marks and lineage.
- **The reporting tool.** It often connects with **one** strong account, for everybody. Then its own rules apply and not those of the database. Pass on the person instead, or set the rule in **one** place deliberately.
- **Extracts.** The tool stores a copy for speed. With whose rights was it made?
- **Export into a spreadsheet**, from there by email. You cannot prevent it completely. Give fewer details, limit downloads, and offer something better.
- **Test environments** with a copy of the real data.
- **AI assistants.** They have to ask with the rights **of the person**, not with their own. Otherwise, somebody asks nicely and gets everything. This also applies to a search over documents. ([Guardrails](/en/ai/guardrails/))
- **Service accounts** of pipelines are often allowed to do everything, and their password has been in a file for years.

## Small groups give people away

"Average salary in the department" sounds harmless. If the department has one person, it is their salary. If it has two, each knows that of the other.

So for sensitive data, set a **minimum group:** results from fewer than, say, 10 people are not shown. And think about differences: "all employees" minus "all except Lena" also gives one person. Complete safety needs more mathematics (*differential privacy*). For internal reports, a minimum group and few free combinations are a good beginning.

And pseudonyms are not anonymous. If `customer_id` is replaced by a random number, but postcode, date of birth and gender are still there, many people can be recognised. ([Personal Data in Pipelines](/en/data-engineering/personal-data-in-pipelines/))

## The way to the right

Protection fails if the official way takes three weeks. Then people pass passwords around. A good way:

1. **Ask where the table is found**, with one click in the catalogue: which table, what for, for how long?
2. **The owner of the data decides**, not IT. For harmless data: automatically yes.
3. In **a day**, not in a month.
4. **With an end.** 90 days, extended by one click. Permanent rights only through the role.
5. Everything is written down.

Divide into three or four classes, and define once what applies to each:

| Class | Example | Access |
|---|---|---|
| Open | Product list, opening hours | Everybody in the company |
| Internal | Turnover by region | Everybody after signing in, without asking |
| Confidential | Customers with names | By role, with a purpose |
| Strict | Health, salaries, identity cards | Few by name, time limit, every access logged |

**Most of it should be "internal".** If everything is locked, that is not safe, but expensive. The people in the company have good reasons to ask questions.

## Check and prove

- **Automatic tests for rights:** sign in as `analyst_bd`, and expect that there are no rows from `DE` and that `email` fails. In the CI, like every other test.
- **A log** of who read what in the strict class. And somebody or something that **looks at it**: a person who downloads 200,000 customers at night is worth a question.
- **Twice a year:** the owners get the list of who has access, and confirm it. What is not confirmed is removed. Better still: whatever was not used for 90 days goes away by itself.
- **The emergency:** somebody needs to get at everything quickly, for a failure. Provide a way for this, for one hour, with an alarm to the others. Otherwise, somebody has these rights permanently "just in case".

## Begin

1. Take away public access and shared accounts.
2. Find the strict data, and lock it properly. It is usually few tables.
3. Personal data into columns that are masked by default.
4. Roles from the directory.
5. Only then row rules, where they are needed.

## Common mistakes

- **Rights for single people.**
- **Testing the rule with your own admin account.**
- **Protecting the table, and not the files underneath.**
- **One strong account for the reporting tool.**
- **Locking everything**, so that shadow copies come into being.
- **Rights without an end.**

## Summary

- Distinguish table, column, row and purpose.
- Row rules and masks work without the person asking having to do anything.
- People get roles or properties from the directory, and roles get data by code.
- Most gaps are beside the table: files, copies, reporting tools, exports, AI assistants.
- Make the right way fast, limited in time, and test it automatically.

## Check yourself

> [!QUESTION] What is the advantage of a row rule over "always write `WHERE country = 'BD'`"?
>
> - [ ] It is faster
> - [x] It always applies, and nobody can forget or leave out the filter
> - [ ] It needs no rights
>
> The database adds the condition itself. A filter in the query is a request, and not a limit.

> [!QUESTION] You have a row rule in PostgreSQL, and test it as the owner of the table. You see all rows. Why?
>
> - [x] For the owner, the rule does not apply by default
> - [ ] The rule only applies after a restart
> - [ ] Row rules only work with columns
>
> Test with the real role. And do not let apps connect as the owner, or use `FORCE ROW LEVEL SECURITY`.

> [!QUESTION] An AI assistant answers questions about the warehouse. With which rights?
>
> - [ ] With its own, which may read everything
> - [ ] With none
> - [x] With those of the person who is asking
>
> Otherwise, everybody can see everything by asking the assistant. An instruction in the prompt does not replace a right.

> [!QUESTION] A report shows the average salary for each team. One team has a single person. What do you do?
>
> - [ ] Nothing, it is only an average
> - [x] Do not show groups under a minimum size
> - [ ] Only leave out the name
>
> With one person, the average is their salary. Small groups give away individuals, even without a name.

**Next:** many of these rules have a legal reason. [Privacy Laws Around the World: What Engineers Need to Know](/en/security/privacy-laws/).

**Read more:** [Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) in the PostgreSQL documentation, with all the exceptions.
