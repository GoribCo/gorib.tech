---
title: "Pagination, Filtering and Sorting in an API"
description: "Why page 45,000 takes 3,000 times as long as page 1, why entries appear twice while scrolling, and how a cursor solves both."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [api, pagination, postgresql, backend]
draft: true
---

`GET /orders` returns all orders. With 50 of them, it is perfect. With a million, the server collects for a minute, the network is blocked, and the phone crashes.

So you give them out in pieces. The usual solution, "page 1, page 2, page 3", works well, until it no longer does. In this post you see why, and build a better one.

You need [SQL Basics](/en/databases/sql-basics/) and [Database Indexing](/en/databases/database-indexing/).

## Way 1: skip

```sql
SELECT id, created_at FROM orders
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 40          -- page 3
```

It is easy to build, and one can jump to any page. But it has two weaknesses.

**It gets slow at the back.** The database cannot jump to the 900,000th row. It has to read all those before it and throw them away. Measured in PostgreSQL with a million orders and a suitable index:

| | Rows read | Time |
|---|---|---|
| `LIMIT 20 OFFSET 900000` | 900,020 | 136 ms |
| The same 20 rows with a cursor | 20 | 0.045 ms |

(PostgreSQL 19 on a laptop. Your numbers will be different, but the relation will be similar.)

**Entries appear twice or are missing.** You read page 1. Meanwhile, three new orders arrive at the top. Everything moves down by three. On page 2, you see the last three of page 1 again. If something is deleted, the opposite happens: you never see some of them. For a person that is annoying, and for a program that copies all orders, it is a mistake in the data.

## Way 2: go on from here

Instead of "skip 40", you say: "**Give me the next 20 after this one.**" This is called a **cursor**, or keyset pagination:

```sql
SELECT id, created_at FROM orders
WHERE (created_at, id) < ($1, $2)      -- the last one that I have
ORDER BY created_at DESC, id DESC
LIMIT 20
```

The index leads directly to this place. It does not matter how far back it is. And new entries at the top disturb nothing.

```mermaid title="Skipping and going on"
flowchart LR
  subgraph O["OFFSET 900000"]
    A["Read 900,000 rows<br/>and throw them away"] --> B["20 rows"]
  end
  subgraph C["Cursor"]
    D["Index leads<br/>to the place"] --> E["20 rows"]
  end
```

Why is `id` in it too? Two orders can have the same time. Then their order would be left to chance, and one of them could disappear at the border between two pages. **The sorting must be unique.** So always add the id at the end.

The comparison in brackets means: first by `created_at`, and if equal, by `id`. The index needs the same columns: `(created_at, id)`.

## Build it

```js title="orders.mjs"
const encode = row => Buffer.from(JSON.stringify([row.created_at, row.id])).toString('base64url')

function decode(cursor) {
  try {
    const [time, id] = JSON.parse(Buffer.from(cursor, 'base64url'))
    if (Number.isNaN(Date.parse(time)) || !/^\d+$/.test(id)) throw new Error()
    return [time, id]
  } catch {
    throw new BadRequest('This cursor is not valid')
  }
}

app.get('/orders', async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100)
  const [time, id] = req.query.after ? decode(req.query.after) : [null, null]

  const { rows } = await pool.query(
    `SELECT id, total, created_at FROM orders
     WHERE $1::timestamptz IS NULL OR (created_at, id) < ($1, $2::bigint)
     ORDER BY created_at DESC, id DESC
     LIMIT $3`, [time, id, limit + 1])

  const more = rows.length > limit
  const items = rows.slice(0, limit)
  res.json({ items, next: more ? encode(items.at(-1)) : null })
})
```

With `limit=1`, the answer looks like this:

```json
{
  "items": [{ "id": "1000000", "total": 5, "created_at": "2026-08-20T11:33:20.000Z" }],
  "next": "WyIyMDI2LTA4LTIwVDExOjMzOjIwLjAwMFoiLCIxMDAwMDAwIl0"
}
```

The details:

- **`limit + 1`**: ask for one more than you need. If it arrives, there is another page. This saves a second query.
- **A maximum of 100.** Otherwise somebody asks for `limit=1000000`.
- **The cursor looks like nonsense**, on purpose. Nobody should build it themselves. Then you can change its content later. But it is not secret, so check it like every input.
- **`next: null`** says clearly: this is the end.

> [!NOTE]
> JavaScript knows only milliseconds, and PostgreSQL knows microseconds. If your times are more exact, the cursor cuts off a piece, and rows can be left out. Save the time as text from the database (`created_at::text`), or round the column to milliseconds.

## Which one when?

| | Skip | Cursor |
|---|---|---|
| Jump to page 7 | Yes | No |
| Fast far at the back | No | Yes |
| Correct while something changes | No | Yes |
| Easy to sort by any column | Yes | Needs a suitable index |
| Good for | Small tables, administration | Feeds, endless scrolling, exports, public APIs |

Nobody needs page 45,000. Whoever gets that far needs a filter.

## "Page 1 of 50,000"

For this, you have to count **everything** each time: `SELECT count(*)`. In PostgreSQL, this gets slower with every row. Often "more than 1,000 results" is enough, or no number at all. If it must be exact, offer it as a separate request, so that not everybody has to wait for it.

## Filtering

```text
GET /orders?status=open&created_after=2026-12-01&limit=50
```

- **Only allowed fields.** A list by name, and everything else is a `400`. Never put a name from the address into the SQL text.
- **Combine with "and".** If you allow "or" and brackets, you are building a small language. Think about whether you want that.
- **Each filter needs an index**, or it reads the whole table. With `status` and `created_at` together, for example `(status, created_at, id)`.
- **What a person may not see is always filtered**, no matter what is in the address: `WHERE user_id = $1`.

## Sorting

```text
GET /orders?sort=-total
```

The minus stands for descending. A column name cannot be a parameter in SQL. So translate with a fixed list:

```js
const SORT = { created: 'created_at', total: 'total' }
const column = SORT[name]
if (!Object.hasOwn(SORT, name)) throw new BadRequest('Unknown sort field')
```

And with a cursor, the sorted column belongs in it. If somebody changes the sorting, the old cursor is no longer valid. So also save **what** was sorted by, and refuse one that does not fit.

## Common mistakes

- **No maximum** for `limit`.
- **A sorting that is not unique.**
- **Introducing pages only later.** Whoever has received everything so far breaks. So return an object with `items` from the first day, and not a bare list.
- **Offering everything as a filter and sorting**, without an index.
- **Counting everything**, although nobody looks at the number.

## Summary

- Never return an unlimited list.
- Skipping gets slower and slower at the back, and shows things twice when something changes.
- A cursor continues at the last row: fast and correct.
- The sorting must be unique, and the index must fit it.
- Filters and sortings come from a fixed list.

## Check yourself

> [!QUESTION] Why does `OFFSET 900000` take so long, although there is an index?
>
> - [x] The database has to go through 900,000 entries before it can begin
> - [ ] The index is ignored with large numbers
> - [ ] The network has to transfer 900,000 rows
>
> An index knows the order, but not which entry is the 900,000th. Only 20 are sent, but all of the others have to be read.

> [!QUESTION] While somebody scrolls, new orders arrive at the top. What happens with skipping?
>
> - [ ] The new ones appear on the next page
> - [x] Some entries from the last page appear again
> - [ ] The database reports an error
>
> Everything moves down. A cursor does not count from the top, but continues at the last known row.

> [!QUESTION] Why do you sort by `created_at` **and** `id`?
>
> - [ ] So that the newest come first
> - [ ] Because every table needs an id
> - [x] So that the order is clear when two times are the same
>
> Otherwise two rows with the same time could be swapped, and at the border of a page one would appear twice or never.

> [!QUESTION] How do you find out whether there is another page, without counting everything?
>
> - [ ] Always say that there is one
> - [ ] Run `count(*)` once a day
> - [x] Ask for one row more than you show
>
> If 21 come instead of 20, there is more. You do not send the extra one along. This costs almost nothing.

**Next:** reading is harmless when it happens twice. Paying is not: [Idempotency](/en/backend/idempotency/).

**Read more:** Markus Winand on why one should [do without OFFSET](https://use-the-index-luke.com/no-offset).
