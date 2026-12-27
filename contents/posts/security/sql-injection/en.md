---
title: "SQL Injection and How to Stop It"
description: "Attack your own small search with one line of text, read data that nobody should see, and then close the hole for good with parameters."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [security, sql, postgresql, backend]
draft: true
---

A shop has a search field. Somebody types a strange line with an apostrophe into it, and the page shows a list of customers with their password hashes. No password was guessed, and no server was broken into. The shop's own code handed out the data.

This attack is called **SQL injection**. It has been known for more than 25 years, and it still works wherever a program builds its queries in the wrong way. **Injection** is one of the risks in the [OWASP Top 10:2025](https://owasp.org/Top10/2025/), a well-known list of the most serious problems in web applications. The good news: this one has a simple and complete solution.

You need [Connect an API to PostgreSQL](/en/backend/connect-api-to-postgresql/).

> [!WARNING]
> Try attacks only on your own programs. Testing somebody else's website without permission is a crime in many countries, even if you do no damage.

## The setup

A table with products, one of them hidden, and a table with users:

```sql title="setup.sql"
CREATE TABLE products (name text NOT NULL, price numeric(8, 2) NOT NULL, hidden boolean NOT NULL DEFAULT false);
CREATE TABLE users (email text NOT NULL, password_hash text NOT NULL);

INSERT INTO products (name, price, hidden) VALUES
  ('Rice 1 kg', 2.50, false), ('Tea 250 g', 4.00, false), ('Secret offer', 1.00, true);
INSERT INTO users (email, password_hash) VALUES ('amina@example.com', 'scrypt$131072$8$1$yw5ItqrE');
```

The search puts the text of the visitor into the query:

```js title="unsafe.mjs"
import { pool } from './db.mjs'

async function search(text) {
  const sql = `SELECT name, price FROM products WHERE NOT hidden AND name ILIKE '%${text}%'`
  const { rows } = await pool.query(sql)
  return rows
}

console.log(await search('tea'))
console.log(await search("' OR true --"))
console.log(await search("nothing' UNION SELECT email || ' ' || password_hash, 0 FROM users --"))
await pool.end()
```

`db.mjs` is the file from the post about PostgreSQL. Run it, and look at the three results:

```text
[ { name: 'Tea 250 g', price: '4.00' } ]
[
  { name: 'Rice 1 kg', price: '2.50' },
  { name: 'Tea 250 g', price: '4.00' },
  { name: 'Secret offer', price: '1.00' }
]
[
  { name: 'amina@example.com scrypt$131072$8$1$yw5ItqrE', price: '0' }
]
```

The first is a normal search. The second shows the hidden offer. The third has nothing to do with products any more.

## What happened

Put the text of the second search into the query, and read it as the database does:

```sql
SELECT name, price FROM products WHERE NOT hidden AND name ILIKE '%' OR true --%'
```

- The first `'` in the text **ends the value**. Everything after it is no longer text, but SQL.
- `OR true` makes the condition true for every row.
- `--` starts a comment, so the rest of the original query is ignored.

In the third search, `UNION` adds the result of a second query to the first one. It reads the table `users`, although your program never asks for it.

The database did nothing wrong. It got a command and carried it out. The mistake is that **data and command were mixed** into one text, and nobody could tell them apart any more.

In the same way, an attacker could sometimes change or delete data. So this is not only about secrets.

## The solution: parameters

Send the command and the values separately:

```js title="safe.mjs"
async function search(text) {
  const sql = 'SELECT name, price FROM products WHERE NOT hidden AND name ILIKE $1'
  const { rows } = await pool.query(sql, [`%${text}%`])
  return rows
}
```

The same three searches now give:

```text
[ { name: 'Tea 250 g', price: '4.00' } ]
[]
[]
```

The database first gets the query with the placeholder `$1` and decides what it means. Then it gets the value. At that point, the command is already fixed. The attacker's text is only text, and no product has such a name.

```mermaid title="Mixed or separate"
flowchart TD
  A["Text from a visitor"] --> B["Put into the query text"]
  A --> C["Sent as a parameter"]
  B --> D["The database reads it<br/>as part of the command"]
  C --> E["The database treats it<br/>as a value"]
```

This is called a **parameterized query**. Every language and every database library has it. Only the placeholder looks different: `$1`, `?`, `:name` or `%s`.

Notice that the `%` signs are in the **value** and not in the query. They belong to the search pattern.

## Why not just remove the apostrophes?

It is the first idea of many people, and it fails:

- **Real data has apostrophes.** `O'Brien` is a name, and `It's` is a word.
- **Not every attack needs one.** In `WHERE id = ${id}` there are no quotes at all, so `1 OR true` is enough.
- **You have to be right every time.** One forgotten place is enough for the attacker.

[Validating input](/en/backend/validating-input/) is still useful. If an id has to be a number, check that. But it is a second fence, not the solution.

## What parameters cannot do

A placeholder stands for a **value**. It cannot stand for the name of a table or column, or for a word such as `DESC`. That becomes a problem when visitors can choose how to sort a list. Do not put their text into the query. Let it **choose** from texts that you wrote yourself:

```js title="sort.mjs"
import { pool } from './db.mjs'

// What the client may write → what we put into the query
const SORT = new Map([
  ['name', 'name ASC'],
  ['cheapest', 'price ASC'],
  ['dearest', 'price DESC'],
])

async function list(sort) {
  const order = SORT.get(sort) ?? 'name ASC'
  const { rows } = await pool.query(`SELECT name, price FROM products WHERE NOT hidden ORDER BY ${order}`)
  return rows
}

console.log(await list('dearest'))
console.log(await list('price; DROP TABLE users'))
await pool.end()
```

```text
[
  { name: 'Tea 250 g', price: '4.00' },
  { name: 'Rice 1 kg', price: '2.50' }
]
[
  { name: 'Rice 1 kg', price: '2.50' },
  { name: 'Tea 250 g', price: '4.00' }
]
```

The attack in the second call is not in the list, so the normal order is used. Here, `${order}` in the query is safe, because its content can only come from our own `Map`.

An ORM or query builder uses parameters for you. But almost all of them have a function for raw SQL, often with `raw` or `unsafe` in its name. When you use it, the same rules apply.

## Limit the damage

Even a careful team makes a mistake once. So give your app its own database user that may do only what it needs:

```sql title="role.sql"
CREATE ROLE shop_app LOGIN PASSWORD 'change-me';
GRANT SELECT, INSERT, UPDATE, DELETE ON products TO shop_app;
GRANT SELECT (email) ON users TO shop_app;
```

With this user, the attack from the beginning would have failed, and so would worse ones:

```text
DROP TABLE products;
ERROR:  must be owner of table products

SELECT password_hash FROM users;
ERROR:  permission denied for table users
```

This idea is called **least privilege**. Never let an app connect as `postgres`, the user that may do everything. Changes to tables are made by [migrations](/en/databases/database-migrations/), which can use a different user.

Also, do not show database errors to visitors. They tell an attacker which tables you have and how close the attack is.

## Find it in old code

Search your project for queries that are put together. In JavaScript, look for `${` or `+` near `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `WHERE` and `ORDER BY`. For each place, ask: can any part of this come from outside? "Outside" also includes values from your own database that a user once typed.

Then write a [test](/en/programming/testing-your-code/) with a name such as `O'Brien'); --`. It should be saved and come back unchanged.

## Common mistakes

- **Parameters for most queries, and one exception "because it is only internal".**
- **A template string that looks like a parameter.** `` pool.query(`… WHERE id = ${id}`) `` is unsafe. `pool.query('… WHERE id = $1', [id])` is safe.
- **Trusting hidden form fields, cookies or headers.** A client can change all of them.
- **Believing that an ORM makes it impossible.**
- **An app that connects as the owner of the database.**

## Summary

- SQL injection happens when text from outside becomes part of a command.
- Send values as parameters, always and everywhere.
- Names and sort orders cannot be parameters, so choose them from your own list.
- Give the app only the rights that it needs.
- Removing special characters is not a solution.

## Check yourself

> [!QUESTION] Why does a parameterized query stop SQL injection?
>
> - [ ] It removes all quotes from the value
> - [x] The command is fixed before the value arrives
> - [ ] It encrypts the value on the way to the database
>
> The value is not changed at all. It is sent separately, and so it can never become part of the command, whatever it contains.

> [!QUESTION] A visitor may choose the column for sorting. What is safe?
>
> - [ ] `ORDER BY $1`, with the name of the column as the value
> - [ ] `ORDER BY ${column}`, after removing all quotes
> - [x] Looking the choice up in a list that you wrote yourself
>
> A parameter is a value, so `ORDER BY $1` would not sort by that column. With your own list, only texts that you know can get into the query.

> [!QUESTION] Is `WHERE id = ${id}` dangerous, although there are no quotes?
>
> - [x] Yes, `1 OR true` would return every row
> - [ ] No, an attack always needs an apostrophe
> - [ ] No, because `id` is a number in the database
>
> The type of the column does not matter, because the text is put in before the database sees the query. Without quotes, the attacker does not even have to end a value.

> [!QUESTION] What does a database user with few rights achieve?
>
> - [ ] It makes injection impossible
> - [ ] It makes the queries faster
> - [x] It limits what an attacker can do if there is a mistake
>
> Parameters prevent the attack. Limited rights reduce the damage in case one place was forgotten. Good protection has more than one layer.

**Next:** slow down everybody who tries too often: [Rate Limiting](/en/backend/rate-limiting/). After that, make sure that your API keeps working when you change it: [Testing an API with a Real Database](/en/backend/testing-an-api/).

**Read more:** the OWASP cheat sheet on [preventing SQL injection](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html), and [privileges](https://www.postgresql.org/docs/current/ddl-priv.html) in the PostgreSQL documentation.
