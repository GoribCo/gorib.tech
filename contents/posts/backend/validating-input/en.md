---
title: "Validating Input: Never Trust a Request"
description: "Check everything that a client sends before you use it: types, limits and unknown fields. First see what goes wrong without checks, then write the rules in one place."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [validation, api, security, backend]
draft: true
---

People sign up for your workshop on a web page. The page has a form that checks every field, so your server only gets good data. Or does it?

Anybody can send a request to your server without your page, with one line in a terminal. A browser with an old version of the page can do it too, and so can your own app if it has a bug. The server never sees the form. It sees only a request, and it has to decide for itself whether to believe it.

**Validating** means checking data before you use it. You need [REST API Design](/en/backend/rest-api-design/) and the Express framework used there.

## What happens without checks

This server stores sign-ups. A new sign-up is not paid yet:

```js title="naive.mjs"
import express from 'express'

const signups = []
const app = express()
app.use(express.json())

app.post('/signups', (req, res) => {
  const signup = { id: signups.length + 1, paid: false, ...req.body }
  signups.push(signup)
  res.status(201).json(signup)
})

app.get('/total', (req, res) => {
  let seats = 0
  for (const signup of signups) seats += signup.seats
  res.json({ seats })
})

app.listen(4000, () => console.log('Listening on http://localhost:4000'))
```

It works well for Amina, who books two seats. Then Rafael sends something a little different:

```text
$ curl -H 'Content-Type: application/json' -d '{"name":"Amina","seats":2}' http://localhost:4000/signups
{"id":1,"paid":false,"name":"Amina","seats":2}

$ curl -H 'Content-Type: application/json' -d '{"name":"Rafael","seats":"3","paid":true}' http://localhost:4000/signups
{"id":2,"paid":true,"name":"Rafael","seats":"3"}

$ curl http://localhost:4000/total
{"seats":"23"}
```

Two things went wrong, and there was no error at all:

- **He decided himself that he has paid.** `...req.body` copies every field that the client sends, also the ones that only the server should set. This mistake is called **mass assignment**.
- **There are now 23 seats.** `"3"` is text, and `2 + "3"` puts the two together as `"23"`. The wrong value came in with one request and shows up in a different place, perhaps weeks later.

## What to check

Go through these questions for every field:

| Question | Example |
|---|---|
| Is it there? | `name` is required |
| Is it the right type? | `seats` is a number, not text |
| Is it within limits? | 1 to 10 seats, and a name of at most 100 characters |
| Does it have the right form? | A date that really exists |
| Do we know this field? | `paid` is not something that a client may send |

Describe what you **accept**, and refuse the rest. The opposite, a list of forbidden things, always has a gap, because nobody can think of everything.

## Write the rules in one place

You can write all this with `if`, and for one or two fields that is fine. With more, a library is easier to read. This post uses [Zod](https://zod.dev/), version 4. You describe the shape of the data once, in a **schema**:

```bash
npm install express zod
```

```js title="signup.mjs"
import express from 'express'
import { z } from 'zod'

const Signup = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  seats: z.int().min(1).max(10),
  date: z.iso.date(),
})

const app = express()
app.use(express.json({ limit: '10kb' }))

app.post('/signups', (req, res) => {
  const result = Signup.safeParse(req.body)
  if (!result.success) {
    const errors = result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message }))
    return res.status(422).json({ title: 'The sign-up is not valid', status: 422, errors })
  }
  res.status(201).json(result.data)
})

app.listen(4000, () => console.log('Listening on http://localhost:4000'))
```

`safeParse` compares the data with the schema and gives you one of two results: `success` is true and `data` has the checked values, or `success` is false and `error.issues` lists **all** problems. A few words about the rules:

- `strictObject` refuses fields that are not in the list. Rafael's `paid` does not get through.
- `trim()` removes spaces at both ends, before the length is checked.
- `z.int()` accepts only whole numbers.
- `z.iso.date()` accepts `2027-02-14`, and only if that day exists.

The most important line is the last one of the route. It uses **`result.data`** and not `req.body`. From here on, the program works only with values that were checked.

```text
$ curl -H 'Content-Type: application/json' -d '{"name":" Amina ","email":"amina@example.com","seats":2,"date":"2027-02-14"}' http://localhost:4000/signups
{"name":"Amina","email":"amina@example.com","seats":2,"date":"2027-02-14"}

$ curl -H 'Content-Type: application/json' -d '{"name":"A","email":"a@example.com","seats":-5,"date":"2027-02-30"}' http://localhost:4000/signups
{"title":"The sign-up is not valid","status":422,"errors":[{"field":"seats","message":"Too small: expected number to be >=1"},{"field":"date","message":"Invalid ISO date"}]}
```

The answer names every wrong field at once. A form can show each message beside its field, and the person does not have to try five times.

## When the body cannot even be read

Broken JSON never reaches your route, because `express.json()` fails first. By default, Express then answers with a page that contains the names of files and folders on your computer. It does so unless the setting `NODE_ENV` is `production`. A stranger should not see that in any case, so handle errors yourself. Add this after all routes and before `app.listen`:

```js title="signup.mjs (add this)"
// After all routes. The four parameters tell Express that this handles errors
app.use((error, req, res, next) => {
  const status = error.status ?? 500
  if (status >= 500) console.error(error)
  const title = status >= 500 ? 'Something went wrong' : 'The request could not be read'
  res.status(status).json({ title, status })
})
```

```text
$ curl -H 'Content-Type: application/json' -d '{bad' http://localhost:4000/signups
{"title":"The request could not be read","status":400}
```

The same code also answers when a body is larger than `limit: '10kb'`, then with status `413`.

## Everything from outside is input

The body is the obvious part. But a client also controls:

- **the path**, such as the `7` in `/signups/7`,
- **the query**, such as `?page=2`,
- **headers and cookies**,
- **files** that it uploads, including their names.

Values in the path and the query are always text, even if they look like numbers. With `z.coerce`, Zod converts them first:

```js title="query.mjs"
import { z } from 'zod'

const Page = z.object({ page: z.coerce.number().int().min(1).max(1000).default(1) })

console.log(Page.parse({ page: '3' }))
console.log(Page.parse({}))
console.log(Page.safeParse({ page: 'abc' }).error.issues[0].message)
```

```text
{ page: 3 }
{ page: 1 }
Invalid input: expected number, received NaN
```

Answers from other companies' APIs are input as well. They can change or fail without telling you.

## What validation cannot do

- **It does not prove that something is true.** `amina@example.com` has the form of an email address. Whether it exists, and belongs to this person, you learn only by sending a message with a link.
- **It does not replace the protection at the place where you use the data.** A name such as `O'Brien` is valid and still breaks a badly written database query. The answer to that is to keep data and commands apart, which is the subject of [SQL Injection and How to Stop It](/en/security/sql-injection/).
- **It does not check permission.** A correct request for somebody else's data is still not allowed.

Also be careful not to be too strict. Names can have one word or five, with hyphens, apostrophes and letters from every script. Phone numbers and postal codes look different in each country. A rule such as "only A to Z" refuses real people.

> [!NOTE]
> Checks in the form on your page are still useful, because they help people at once. They are for comfort. The checks on the server are for safety, and you need them in any case.

## Common mistakes

- **Checking only in the browser.**
- **Checking `req.body` and then using it anyway.** Use the checked result.
- **Repairing data silently.** If somebody orders `-5` seats, do not turn it into 5. Refuse it, and say why.
- **No upper limit.** A name with ten million characters is text too.
- **Only one error at a time.** Collect them all.
- **Repeating the rules in every route.** Put the schema in its own file and use it where you need it.

## Summary

- The server cannot know who or what sent a request, so it checks everything.
- Check presence, type, limits, form, and unknown fields.
- Say what you accept, and refuse the rest.
- Use the checked data, never the raw body.
- The path, the query, headers and files are input too.

## Check yourself

> [!QUESTION] Your web page already checks the form. Why does the server have to check again?
>
> - [ ] Because browsers often calculate wrongly
> - [x] Because a request can be sent without your page
> - [ ] Because HTTPS can change the data on the way
>
> Your page is only one of many ways to send a request. A script, an old version of the page or an attacker does not run your checks.

> [!QUESTION] A server saves `{ paid: false, ...req.body }`. What is the danger?
>
> - [x] A client can send `paid: true` and overwrite the value
> - [ ] The body may contain spaces
> - [ ] The object can contain only one field
>
> The three dots copy all fields of the body, and later ones win. Accept only the fields that a client may set, and set the others yourself.

> [!QUESTION] `seats` arrives as `"3"` in a JSON body. What is a good reaction?
>
> - [ ] Save it, because it looks like a number
> - [ ] Save 0 instead
> - [x] Refuse it and say that a number is expected
>
> JSON has numbers, so a client can send one. If you accept text, it can cause strange results later, such as `2 + "3"`. Only values from the path and the query are always text.

> [!QUESTION] An email address passes your check. What do you know now?
>
> - [ ] That the person exists
> - [x] That it has the form of an email address
> - [ ] That it belongs to the person who sent it
>
> Validation looks at the form. To find out whether the address works and belongs to the person, send a message with a link that they have to open.

**Next:** the checked data now needs a place where it survives a restart. That is a database, and you talk to it in SQL: [SQL Basics](/en/databases/sql-basics/).

**Read more:** the [documentation of Zod](https://zod.dev/), [error handling in Express](https://expressjs.com/en/guide/error-handling/), and the OWASP pages on [input validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) and [mass assignment](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html).
