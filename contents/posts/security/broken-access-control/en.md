---
title: "Broken Access Control: When Users See Too Much"
description: "Change one number in the address and see a stranger's invoice. The most common serious mistake on the web, how to find it, and how to make it hard to forget."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [security, authorization, api, nodejs]
draft: true
---

You are signed in and look at your invoice: `/invoices/101`. You change the number to 102. And there is the invoice of somebody else, with name and amount.

No special knowledge is needed for that. The [OWASP Top 10](https://owasp.org/Top10/2025/A01_2025-Broken_Access_Control/) of 2025 puts this mistake in first place, under the name **broken access control**. In this post you see it, repair it, and build your app so that it is hard to forget.

You need an API with Express, as in [Your First Server](/en/backend/first-nodejs-server/), and [Login, Sessions and Tokens](/en/security/login-sessions-tokens/).

## Two different questions

| | Question | When it fails |
|---|---|---|
| **Authentication** | **Who** are you? | `401` |
| **Authorization** | **May** you do this? | `403` or `404` |

Most apps do the first one well. Then they believe that somebody who is signed in may see everything that they ask for.

## The mistake

```js title="app.mjs"
const invoices = new Map([
  ['101', { id: '101', userId: 'amina', amount: 40, paid: false }],
  ['102', { id: '102', userId: 'tom', amount: 95, paid: false }],
])

app.get('/invoices/:id', (req, res) => {
  const invoice = invoices.get(req.params.id)
  if (!invoice) return res.status(404).json({ title: 'Not found' })
  res.json(invoice)
})
```

Amina is signed in, and asks for both:

```text
/invoices/101 → {"id":"101","userId":"amina","amount":40,"paid":false}
/invoices/102 → {"id":"102","userId":"tom","amount":95,"paid":false}
```

The code checks whether the invoice **exists**. Nobody asks **whose** it is.

It hides well, because everything works in the app: in the list, Amina sees only her own invoices. Only whoever types another number notices it.

## The repair

Ask for the thing **together with its owner**, in one step:

```js title="app.mjs"
function findOwnInvoice(id, userId) {
  const invoice = invoices.get(id)
  return invoice?.userId === userId ? invoice : undefined
}

app.get('/invoices/:id', (req, res) => {
  const invoice = findOwnInvoice(req.params.id, req.userId)
  if (!invoice) return res.status(404).json({ title: 'Not found' })
  res.json(invoice)
})
```

```text
/invoices/102 → {"title":"Not found"}
```

With a database, it is one more condition:

```sql
SELECT * FROM invoices WHERE id = $1 AND user_id = $2
```

Two details matter:

- **`req.userId` comes from the session**, and never from the request. If the address were `/users/amina/invoices/101`, a stranger could simply write `amina`.
- **`404` instead of `403`.** With "forbidden", you would tell that this invoice exists.

## It also happens when changing something

This route takes over everything that is sent:

```js
app.patch('/invoices/:id', (req, res) => {
  const invoice = findOwnInvoice(req.params.id, req.userId)
  if (!invoice) return res.status(404).json({ title: 'Not found' })
  Object.assign(invoice, req.body) // dangerous
  res.json(invoice)
})
```

The owner is checked now. But Amina sends `{"paid": true, "userId": "tom"}`:

```text
{"id":"101","userId":"tom","amount":40,"paid":true}
```

Her invoice is paid, and belongs to somebody else. This is called **mass assignment**. The same thing happens when somebody signs up with `"role": "admin"`.

Take only the fields that this person may change, by name:

```js
const { address } = req.body
if (address !== undefined) invoice.address = address
```

[Validating Input](/en/backend/validating-input/) shows how to do this cleanly.

## Where else does it hide?

- **Files:** the page checks, but the PDF at `/files/invoice-102.pdf` is open to everybody.
- **Admin pages:** the button is hidden, but the address works. A hidden button is not protection.
- **Lists and searches:** `/invoices?userId=tom`.
- **Exports and the mobile app,** which use other addresses for the same data.
- **Old versions:** `/api/v1/` was never repaired.
- **Creating:** a comment with `authorId` of somebody else.
- **Things inside things:** you may see this project, but does the task in the address belong to this project?

## Are numbers that cannot be guessed enough?

With `/invoices/7f3c9a1e-…` nobody can guess the next one. This makes trying harder, and is a good **second** layer. But such addresses are in emails, in the history of the browser, in logs and in screenshots. The check stays necessary.

## Make it hard to forget

If each route has to think of it, somebody will forget it once. So build it in such a way that forgetting leads to **closed**, and not to open:

```mermaid title="Closed unless allowed"
flowchart TD
  A["Request"] --> B{"Signed in?"}
  B -->|no| X["401"]
  B -->|yes| C{"Is there a rule for<br/>this action?"}
  C -->|no rule| Y["Forbidden"]
  C -->|yes| D{"Is it fulfilled for<br/>this thing?"}
  D -->|no| Y
  D -->|yes| E["Do it"]
```

1. **The login applies to everything**, and exceptions such as the start page are listed by name.
2. **One place for the rules:**

```js title="may.mjs"
const rules = {
  'invoice:read': (user, invoice) => invoice.userId === user.id || user.role === 'accounting',
  'invoice:refund': user => user.role === 'accounting',
}

export function may(user, action, thing) {
  const rule = rules[action]
  return rule ? rule(user, thing) : false
}
```

   What has no rule is forbidden. And if somebody asks who may see invoices, there is one line that answers.

3. **Data access only with a user.** Offer no function `getInvoice(id)`, but only `getInvoiceFor(user, id)`.
4. **The database can help too.** PostgreSQL has **row-level security**: rules about who sees which rows, as a second wall behind the app.

## Test it

You cannot find this mistake by using the app normally. You need a test with **two** users:

```js title="access.test.mjs"
test('nobody sees the invoices of others', async () => {
  const response = await fetch(`${url}/invoices/102`, { headers: { 'X-Key': 'key-amina' } })
  assert.equal(response.status, 404)
})
```

(`X-Key` stands for your real login.) Write such a test for **each** route with an id, also for changing and deleting. This is dull work, and more useful than any tool: a program does not know which invoice belongs to whom.

By hand, on your own app: sign in as user A and copy the address. Sign in as user B in another browser, and open it.

And write down in the log when somebody is refused. Fifty refusals in a minute mean that somebody is trying numbers.

## Common mistakes

- **Only checking whether somebody is signed in.**
- **Checking in the browser**, or hiding a button.
- **Taking the user from the request.**
- **Loading first and checking later**, after something has already been done.
- **Taking over all the fields** from a request.
- **Roles for everything.** "Is an admin" does not answer "Is it their own invoice?"

## Summary

- Signed in does not mean allowed. Check both, on the server, every time.
- Look for a thing together with its owner. The owner comes from the session.
- Accept only fields that this person may change.
- What has no rule is forbidden.
- Test with two users.

## Check yourself

> [!QUESTION] The page shows Amina only her own invoices, but `/invoices/102` also gives her Tom's. Where is the mistake?
>
> - [ ] In the page, which should hide the address
> - [x] In the server, which does not check the owner
> - [ ] In the login, which let her in
>
> Anybody can call the address directly. Only the server can decide who gets the data. What the page shows is only convenience.

> [!QUESTION] Where does the server get the id of the user for the check?
>
> - [ ] From the address: `/users/amina/invoices`
> - [ ] From a hidden field in the form
> - [x] From the session, which the server itself has created
>
> The user can change everything else at will. The session belongs to the login, and cannot be forged.

> [!QUESTION] You use long random ids. Do you still need the check?
>
> - [x] Yes, because addresses get into emails, logs and pictures
> - [ ] No, nobody can guess them
> - [ ] Only for administrators
>
> Random ids make trying harder. But whoever knows one, for whatever reason, must still not see the data.

> [!QUESTION] When signing up, somebody sends `"role": "admin"` as well, and becomes an administrator. What is the best repair?
>
> - [ ] Remove the field from the form
> - [x] On the server, take only the expected fields, such as name and email
> - [ ] Check whether the name is "admin"
>
> The field was never in the form. It was added by hand. A list of allowed fields also stops the ones that you have not thought of.

**Next:** here, somebody read too much. What if somebody lets **your** database do things? [SQL Injection](/en/security/sql-injection/).

**Read more:** OWASP's [cheat sheet on authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
