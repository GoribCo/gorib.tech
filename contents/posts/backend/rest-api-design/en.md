---
title: "REST API Design: Clear Addresses and Answers"
description: "Plan the addresses, methods and answers of an API before you write it, with a small library as the example, and make it easy to guess for the people who use it."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [api, rest, http, backend]
draft: true
---

You use an API for the first time. One address is `/getBooks`, another is `/book_list?id=3`, and a third is `/deleteLoan` that must be called with `GET`. Each one works, but you have to look up every single call, and your guesses are always wrong.

A well-designed [API](/glossary/#api) is the opposite: after you have seen two addresses, you can guess the third. This post shows how to plan one. The example is a small library that lends books.

You need the ideas from [HTTP for Backend Developers](/en/backend/http-for-backend-developers/). The code uses the Express framework, which you met at the end of [Your First Server](/en/backend/first-nodejs-server/).

## Think in things, not in actions

**REST** is a style of building APIs on top of HTTP. Its full definition is long, and most APIs that call themselves REST follow only a part of it. The part that helps you most is this:

- The address names a **thing**, called a **resource**: a book, a loan, a member.
- The method says **what to do** with it.

So you need no verbs in the address, because the method is already the verb:

| Instead of | Write |
|---|---|
| `GET /getBooks` | `GET /books` |
| `POST /createLoan` | `POST /loans` |
| `GET /deleteBook?id=3` | `DELETE /books/3` |

## Plan the addresses first

Begin on paper. Which things does the library have? Books and loans. What do people do with them?

| Request | What it does | Answer |
|---|---|---|
| `GET /books` | List the books | `200` and a list |
| `GET /books?language=bn` | List only some of them | `200` and a list, perhaps empty |
| `GET /books/1` | Show one book | `200`, or `404` |
| `POST /loans` | Borrow a book | `201`, or `409` if somebody has it |
| `GET /loans/1` | Show one loan | `200`, or `404` |
| `POST /loans/1/return` | Bring the book back | `200`, or `404` |

You can see the rules in the table:

- **Use plural nouns**: `/books`, and `/books/1` for one of them.
- **The path chooses the thing, and the query filters or sorts.** An empty list is a normal answer to a filter, so it is `200` and not `404`.
- **Go one level deep at most.** `/members/7/loans` is clear. `/members/7/loans/3/book/author` is not. If a thing has its own id, give it its own address, such as `/loans/3`.
- **Use lower case and hyphens** for names with two words: `/reading-rooms`.

### When an action does not fit

"Bring the book back" is an action. Often you can find the thing behind it: borrowing a book **creates a loan**, so it is `POST /loans`. Returning is harder. You could change the loan with `PATCH /loans/1`, or give the action its own address, as here. Both are fine. A clear address for an action is better than a strange thing that nobody understands.

## Build it

Create a folder, run `npm init -y` and `npm install express`, and save this:

```js title="library.mjs"
import express from 'express'

const books = new Map([
  [1, { id: 1, title: 'Pather Panchali', language: 'bn' }],
  [2, { id: 2, title: 'Don Quijote', language: 'es' }],
])
const loans = new Map()

const app = express()
app.use(express.json())

// One shape for every error (RFC 9457)
function problem(res, status, title, detail) {
  res.status(status).type('application/problem+json').send(JSON.stringify({ title, status, detail }))
}

app.get('/books', (req, res) => {
  const { language } = req.query
  const items = [...books.values()].filter(book => !language || book.language === language)
  res.json({ items })
})

app.get('/books/:id', (req, res) => {
  const book = books.get(Number(req.params.id))
  if (!book) return problem(res, 404, 'Book not found', `There is no book ${req.params.id}.`)
  res.json(book)
})

app.post('/loans', (req, res) => {
  const { bookId } = req.body ?? {}
  if (!books.has(bookId)) return problem(res, 422, 'Unknown book', 'bookId must be the id of a book.')

  const isOut = [...loans.values()].some(loan => loan.bookId === bookId && !loan.returnedAt)
  if (isOut) return problem(res, 409, 'Book is not available', 'Somebody has borrowed this book.')

  const loan = { id: loans.size + 1, bookId, borrowedAt: new Date().toISOString(), returnedAt: null }
  loans.set(loan.id, loan)
  res.status(201).location(`/loans/${loan.id}`).json(loan)
})

app.post('/loans/:id/return', (req, res) => {
  const loan = loans.get(Number(req.params.id))
  if (!loan) return problem(res, 404, 'Loan not found', `There is no loan ${req.params.id}.`)
  loan.returnedAt ??= new Date().toISOString()
  res.json(loan)
})

app.listen(4000, () => console.log('Listening on http://localhost:4000'))
```

Some parts of Express are new:

- `:id` in a path stands for any value. You find it in `req.params.id`, and it is always text, so `Number` converts it.
- `req.query` holds what comes after the `?`.
- `express.json()` reads the body and puts it into `req.body`.

Start it with `node library.mjs` and borrow a book, twice:

```text
$ curl -i -H 'Content-Type: application/json' -d '{"bookId":1}' http://localhost:4000/loans
HTTP/1.1 201 Created
Location: /loans/1
Content-Type: application/json; charset=utf-8

{"id":1,"bookId":1,"borrowedAt":"2026-12-26T22:21:05.539Z","returnedAt":null}

$ curl -i -H 'Content-Type: application/json' -d '{"bookId":1}' http://localhost:4000/loans
HTTP/1.1 409 Conflict
Content-Type: application/problem+json; charset=utf-8

{"title":"Book is not available","status":409,"detail":"Somebody has borrowed this book."}
```

(Some headers are left out.) `409` is right here, because the request itself is fine. It just does not fit what is true at the moment. When the book is back, the same request will work.

The table also has `GET /loans/1`, and `Location` points to it. It is missing in the code. Add it yourself: it looks almost like the route for one book.

## Make the answers easy to use

### One shape for lists

`GET /books` does not answer with a bare list, but with an object that contains it:

```json
{"items":[{"id":1,"title":"Pather Panchali","language":"bn"}]}
```

That looks like extra work. But one day you will want to add something, such as the total number or a link to the next page. In an object there is room for it. A bare list would have to change its shape, and every program that uses it would break.

Decide early what happens with very long lists too. Send a limited number, for example 50, and a way to ask for more.

### One shape for errors

An app that uses your API needs one piece of code for errors, not ten. The function `problem` gives every error the same fields. The names come from a standard, [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html): `title` says what kind of problem it is, `detail` says what happened this time, and the content type is `application/problem+json`.

### Values that everybody understands

| Value | Send it as | Why |
|---|---|---|
| A moment in time | `"2026-12-26T22:21:05.539Z"` | ISO 8601 in UTC. The `Z` means UTC, so nobody has to guess the time zone |
| A date without a time | `"2027-02-14"` | `02/03/2027` is February in one country and March in another |
| Money | `{"amount": 1999, "currency": "EUR"}` | Whole cents avoid [rounding errors](/en/programming/why-0-1-plus-0-2-is-not-0-3/), and the currency is clear |
| Nothing | `null` | `returnedAt: null` says "not yet". A missing field could also be a mistake |
| Language | `"bn"` | Standard language codes, not `"Bangla"` in one place and `"Bengali"` in another |

Choose one style for names, such as `borrowedAt`, and use it everywhere. JavaScript programs often use this `camelCase` style. Others use `borrowed_at`. Mixing the two is the only wrong choice.

## Repeating a request

Look at how the return is written: `loan.returnedAt ??= …` sets the time only if there is none yet. If an app loses its connection and sends the return again, the answer is the same:

```text
$ curl -X POST http://localhost:4000/loans/1/return
{"id":1,"bookId":1,"borrowedAt":"2026-12-26T22:21:05.539Z","returnedAt":"2026-12-26T22:21:05.567Z"}

$ curl -X POST http://localhost:4000/loans/1/return
{"id":1,"bookId":1,"borrowedAt":"2026-12-26T22:21:05.539Z","returnedAt":"2026-12-26T22:21:05.567Z"}
```

`POST` does not promise this, but your code can. Whenever you design a request that changes something, ask: what happens if it arrives twice?

## An API is a promise

When other people use your API, you can no longer change it as you like. Some changes are safe, and some break their programs:

| Usually safe | Breaks programs |
|---|---|
| Adding a new address | Removing or renaming an address |
| Adding a field to an answer | Removing or renaming a field |
| Accepting a new optional field | Demanding a new field |

So start small. It is easy to add something later, and hard to take it away.

Write down what each address does, with an example. For a small API, a page of text is enough. For larger ones, there is a standard format called [OpenAPI](https://www.openapis.org/), from which tools can make documentation and code.

## When REST is not the best choice

REST fits when clients read and change things over HTTP, which covers most web APIs. Other styles exist for other needs. **GraphQL** lets the client choose exactly which fields it gets. **gRPC** is made for fast calls between servers. If you do not have a special reason, start with REST, because every tool and every developer knows it.

## Common mistakes

- **Copying the database.** An API should show what clients need, not your tables. Internal fields such as a password hash must never appear.
- **Different names for the same thing**, such as `bookId` in one place and `book` in another.
- **`200` with an error inside.** Use the status code.
- **Numbers and dates in a local format**, such as `"12,50"` or `"3.2.27"`.
- **Planning for everything.** Build the addresses that somebody needs now.

## Summary

- Addresses name things, and methods say what to do with them.
- The path chooses, the query filters.
- Write down the addresses and answers before the code.
- Give all lists one shape and all errors one shape.
- Use standard formats for time, money and languages.
- Adding is easy and removing is hard, so start small.

## Check yourself

> [!QUESTION] Which address fits best for showing the loans of member 7?
>
> - [ ] `GET /getMemberLoans?member=7`
> - [ ] `POST /members/7/showLoans`
> - [x] `GET /members/7/loans`
>
> It only reads, so it is `GET`, and the path names things: the loans that belong to member 7. The word "show" or "get" is not needed, because the method says it.

> [!QUESTION] `GET /books?language=pt` finds no book. What should the API answer?
>
> - [x] `200` with an empty list
> - [ ] `404`, because nothing was found
> - [ ] `204`, because there is nothing to send
>
> The address exists and the question was answered: there are zero such books. `404` would tell the client that the address is wrong. With an empty list, the client's code works without a special case.

> [!QUESTION] Which change can break the programs that use your API?
>
> - [ ] Adding the field `pages` to each book
> - [x] Renaming `title` to `name`
> - [ ] Adding the address `/authors`
>
> Programs that read `title` get nothing any more. Most programs ignore fields and addresses that they do not know.

> [!QUESTION] Somebody wants to borrow a book that is out. Why `409` and not `422`?
>
> - [ ] Because `422` is only for broken JSON
> - [ ] Because the client is not allowed to borrow books
> - [x] Because the request is valid, but conflicts with the current state
>
> The same request will work when the book is back. `422` says that the content of the request is wrong, for example because there is no such book.

**Next:** our library believes almost everything that the client sends. The next part changes that: [Validating Input](/en/backend/validating-input/).

**Read more:** the [HTTP standard on methods](https://www.rfc-editor.org/rfc/rfc9110.html#name-methods), the [problem details standard](https://www.rfc-editor.org/rfc/rfc9457.html), and the [routing guide](https://expressjs.com/en/guide/routing/) of Express.
