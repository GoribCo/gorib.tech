---
title: "Database Migrations: Change Tables Without Losing Data"
description: "Write changes to your tables as numbered files, run them the same way everywhere, and change a live database without breaking the app that uses it."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [database, postgresql, migrations, backend]
draft: true
---

Your notes need a new column, `done`. You open `psql`, type one command, and it works on your computer. Then you deploy the new version of the app, and it fails, because the real database does not have the column. A colleague has the same problem the next day. And nobody remembers exactly what was typed.

Code has a history in [Git](/en/cloud-devops/git-and-github/). The structure of your database needs one too. A **migration** is a small file with one change to the database, kept together with the code. A program runs all files that a database has not seen yet, in order. So your computer, your colleague's and the real server all end up with the same tables.

You need [Connect an API to PostgreSQL](/en/backend/connect-api-to-postgresql/).

## One change, one file

```text
migrations/
  001_create_notes.sql
  002_add_done.sql
```

```sql title="migrations/001_create_notes.sql"
CREATE TABLE notes (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  text       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

```sql title="migrations/002_add_done.sql"
ALTER TABLE notes ADD COLUMN done boolean NOT NULL DEFAULT false;
```

The number decides the order. The most important rule is: **once a migration has run anywhere else than on your computer, never change it.** Other databases have already run the old version and will not run it again. If something was wrong, write a new file that repairs it.

## A small runner

How does a database know what it has already run? It keeps a list, in a table. This program does everything that is needed. It uses `db.mjs` from the previous post:

```js title="migrate.mjs"
import { readdir, readFile } from 'node:fs/promises'
import { pool } from './db.mjs'

const folder = new URL('./migrations/', import.meta.url)
const client = await pool.connect()

try {
  // Only one program may migrate at a time. The number is our own choice
  await client.query('SELECT pg_advisory_lock(2027)')
  await client.query(`CREATE TABLE IF NOT EXISTS migrations (
    name   text PRIMARY KEY,
    run_at timestamptz NOT NULL DEFAULT now()
  )`)

  const { rows } = await client.query('SELECT name FROM migrations')
  const done = new Set(rows.map(row => row.name))
  const files = (await readdir(folder)).filter(name => name.endsWith('.sql')).sort()

  for (const name of files) {
    if (done.has(name)) continue
    await client.query('BEGIN')
    await client.query(await readFile(new URL(name, folder), 'utf8'))
    await client.query('INSERT INTO migrations (name) VALUES ($1)', [name])
    await client.query('COMMIT')
    console.log('Done:', name)
  }
  console.log('The database is up to date')
} catch (error) {
  await client.query('ROLLBACK')
  console.error('Failed:', error.message)
  process.exitCode = 1
} finally {
  client.release()
  await pool.end()
}
```

Run it, add some data and the second file, and run it again:

```text
$ node migrate.mjs
Done: 001_create_notes.sql
The database is up to date

$ node migrate.mjs
Done: 002_add_done.sql
The database is up to date

$ node migrate.mjs
The database is up to date
```

The third time, nothing happens. You can run it as often as you like, so it can simply be part of every release. The old notes are still there, and they have the new column:

```text
SELECT id, text, done FROM notes;
 id |    text    | done
----+------------+------
  1 | Buy rice   | f
  2 | Call Amina | f
(2 rows)
```

Two details in the program matter:

- **`BEGIN` and `COMMIT`** put each file into a [transaction](/en/databases/sql-basics/). Either the whole file works, or nothing of it does.
- **`pg_advisory_lock`** makes a second runner wait. If two servers start at the same time, only one of them changes the tables.

## When a migration fails

Now every note should have an author. This looks harmless:

```sql title="migrations/003_add_author.sql"
ALTER TABLE notes ADD COLUMN color text;
ALTER TABLE notes ADD COLUMN author text NOT NULL;
```

```text
$ node migrate.mjs
Failed: column "author" of relation "notes" contains null values
```

The table already has two notes. They would have no author, and `NOT NULL` forbids that. On an **empty** table, the same file would have worked. That is why you should test migrations with data in the tables, and not only on a fresh database.

Because of the transaction, the column `color` was not added either. You can repair the file and try again, since it has not run anywhere. Tell the database what to do with the old rows:

```sql title="migrations/003_add_author.sql"
ALTER TABLE notes ADD COLUMN author text;
UPDATE notes SET author = 'unknown';
ALTER TABLE notes ALTER COLUMN author SET NOT NULL;
```

> [!NOTE]
> PostgreSQL can undo changes to tables in a transaction. In MySQL, most of them are final at once, so a migration that fails can leave half of its work behind. Put only one change into each file there.

## Change a database that is in use

While you release a new version, the old one is often still running for a while. For some minutes, **both versions of the code use the same database**. So a migration must not break the old code.

| Change | Is the old code all right? |
|---|---|
| Add a table | Yes |
| Add a column that may be empty or has a default | Yes |
| Add a column with `NOT NULL` and no default | No, its `INSERT` does not fill the column |
| Remove or rename a column | No, it still uses the old name |

By that table, our `author` is a problem: the old code does not send one. With `DEFAULT 'unknown'`, both versions would work.

To rename a column safely, you go in small steps, each with its own release:

```mermaid title="Rename text to body without a break"
flowchart TD
  A["1. Add the column body"] --> B["2. New code writes to both,<br/>and still reads text"]
  B --> C["3. Copy the old values<br/>from text to body"]
  C --> D["4. New code reads and writes<br/>only body"]
  D --> E["5. Remove the column text"]
```

It looks slow. But at every step you can go back, and nobody sees an error. This way is called **expand and contract**: first make room for the new, then remove the old. For a small project, a rename in one step and a minute of downtime can be perfectly fine. Decide it on purpose.

## Going back

Many tools let you write a second file that undoes a migration. It is handy on your own computer. For real data it is less useful than it sounds: if a migration removed a column, undoing it brings back the column, but not its content. In production, most problems are repaired by a **new** migration. What saves you when data is lost is a **backup**. Make one before each risky change, and try to restore it before you need it.

## Tools

The runner in this post is small enough to understand, and fine for learning. In a team, take a tested tool:

- [node-pg-migrate](https://salsita.github.io/node-pg-migrate/) for PostgreSQL and Node.js,
- the migration part of your ORM, such as Prisma or Drizzle,
- [Flyway](https://documentation.red-gate.com/flyway) or [Liquibase](https://docs.liquibase.com/), which work with any language.

Some of them compare your code with the database and write the migration for you. **Read the file before you run it.** If you rename a field, such a tool may think that one column was removed and another added, and your data would be gone.

## Common mistakes

- **Changing a file that has already run.** Write a new one.
- **Changing the real database by hand.** The next migration then meets a database that it does not expect.
- **Testing only with empty tables.**
- **Removing a column in the same release as the code that used it.** Remove it one release later.
- **Two files with the same number**, when two people work at the same time. Look before you merge. Many tools use the date and time instead of a number.
- **Big updates at busy times.** Changing millions of rows in one command can block others for a long time. Do it in parts.

## Summary

- A migration is a numbered file with one change, and lives with the code.
- The database keeps a list of what has already run.
- Never change a migration that others have run.
- Old and new code often use the database at the same time, so add first and remove later.
- A backup is the only real way back for lost data.

## Check yourself

> [!QUESTION] A migration has run in production, and you find a mistake in it. What do you do?
>
> - [ ] Correct the file and run all migrations again
> - [ ] Correct the real database by hand
> - [x] Write a new migration that repairs the mistake
>
> The database has marked the file as done and will not run it again. With a new file, every database gets the repair, in the same order.

> [!QUESTION] `ADD COLUMN author text NOT NULL` works on your computer and fails in production. Why?
>
> - [x] The production table has rows, and they would have no author
> - [ ] Production databases do not allow new columns
> - [ ] The file has the wrong number
>
> With an empty table there is no row that breaks the rule. Test with data, and give a default or fill the column before you set `NOT NULL`.

> [!QUESTION] Why should you not rename a column in the same moment as you release the new code?
>
> - [ ] Because renaming deletes the values
> - [x] Because the old code may still be running and uses the old name
> - [ ] Because PostgreSQL cannot rename columns
>
> During a release, old and new code often run side by side. If the old name is gone, the old code fails. Add the new column first, and remove the old one later.

> [!QUESTION] What does the table `migrations` contain?
>
> - [ ] A copy of the old data
> - [ ] The SQL that still has to run
> - [x] The names of the files that this database has already run
>
> The runner compares this list with the files in the folder and runs only what is missing. That is why you can start it as often as you like.

**Next:** your API has data, and now it needs users: [Login, Sessions and Tokens](/en/security/login-sessions-tokens/).

**Read more:** the PostgreSQL documentation on [changing tables](https://www.postgresql.org/docs/current/ddl-alter.html) and [transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html).
