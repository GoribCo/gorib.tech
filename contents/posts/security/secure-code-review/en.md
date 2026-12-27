---
title: "Secure Code Review"
description: "In a review, everybody looks at names and style. This is how to read a change with an attacker's eyes: follow the input, look for what is missing, and write comments that help."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, code-review, testing, teamwork]
draft: true
---

Four people looked at this change, and all of them approved it:

```js
app.get('/invoices/:id', requireLogin, async (req, res) => {
  const invoice = await db.invoice.findUnique({ where: { id: req.params.id } })
  if (!invoice) return res.sendStatus(404)
  res.json(invoice)
})
```

It is clean. It is tested. It checks the login. And everybody who is logged in can read **all** the invoices.

Nobody saw it because the mistake is not **in** the code. It is something that is **missing**. Our eyes are good at finding what is wrong, and bad at finding what is not there. A security review is a way of reading that makes up for this.

You need [Code Review](/en/career/code-review/) and the most important [kinds of weakness](/en/security/owasp-top-10/).

## First: is it worth it?

You cannot read every line with the same attention. Look closely when a change concerns one of these:

- Login, sessions, passwords, rights
- A new way in: route, webhook, upload, message
- Money, vouchers, points
- Personal data: new fields, export, logs
- Calling something: databases, shell, templates, foreign addresses
- Encryption, tokens, random numbers
- Configuration: CORS, headers, cloud rights, workflows, new packages

A new button colour does not need it. The more honestly you sort, the more thoroughly you read what matters.

## Follow the data

Do not read from top to bottom, but along the **way of the data**: where does something come in (*source*), and where does it do something (*sink*)?

```mermaid title="From the source to the sink"
flowchart LR
  A["Source:<br/>URL, body, header,<br/>file, message, foreign API"] --> B["On the way:<br/>checked? limited?<br/>whose?"] --> C["Sink:<br/>SQL, HTML, shell, file,<br/>address, rights, money"]
```

Or backwards, which is often quicker: search for all the dangerous places, and ask where their values come from.

| Sink | Dangerous | Safe |
|---|---|---|
| Database | `` query(`… ${x}`) `` | `query('… $1', [x])` |
| HTML | `dangerouslySetInnerHTML`, `innerHTML` | Normal output of the framework |
| Shell | ``exec(`convert ${name}`)`` | `execFile('convert', [name])` |
| File | `path.join(dir, name)` | Check that the result is still in `dir` |
| Address | `fetch(req.body.url)` | [A list, or a real check](/en/security/ssrf/) |
| Object | `Object.assign(user, body)` | Only allowed fields |

Take care with **detours**: a name is stored today, and put into an email or a PDF by another function next week. What comes from the database was once input, too.

## Look for what is missing

For this, you need fixed questions, because you cannot see a gap. For every new way in:

1. **Who may do this?** Where in the code is it checked? Show me the line.
2. **Whose is it?** Is the owner in the query?
3. **What if somebody sends more, less, or something else?** An unknown field, an empty value, a list, −1.
4. **What if it happens 10,000 times?** Or twice at the same moment?
5. **What comes back?** Fields that nobody needs? Details in the error message?
6. **What is in the log?** Tokens, passwords, addresses?
7. **What if something in between fails?** Does it stay closed then, or does it open?

The seventh finds things like this:

```js
let allowed = true
try { allowed = await rights.check(user, 'refund') } catch (error) { log.error(error) }
if (allowed) await refund(order)
```

If the service for rights fails, everybody may refund. The starting value has to be `false`. A lock that opens during a power failure is not a lock.

## What is not in the diff

A diff shows only what has changed. Many mistakes are beside it:

- There is a new column `internal_note`, and an **old** route sends the whole object.
- There are four other places that do the same thing, and only one was repaired.
- The new route is not in the list for which the middleware applies.
- The test only checks the good case.

So open the whole file, and search in the project for similar places. If you find **one** mistake, then always ask: where else?

## Traps that are easily overlooked

- **Comparing secrets** with `===`. The time gives away how many characters were right. Take `crypto.timingSafeEqual`.
- **`Math.random()`** for a token. It can be predicted. Take `crypto.randomUUID()` or `randomBytes`.
- **`includes` instead of equal:** `origin.includes('example.com')` also matches `example.com.attacker.net`.
- **Reading a JWT with `decode`** instead of `verify`.
- **First checking, then doing**, with time in between: "Is there enough money?", and in the next line a withdrawal. Two at the same time both get through. See [Race Conditions](/en/programming/race-conditions/).
- **A new package** with a name that is nearly right. Look at it before you agree.

## Code by AI assistants

It looks tidy, and has comments and tests. That is why one is quickly satisfied. It often contains exactly the gap from the beginning: it does what was asked for, and nobody asked for the check of the owner. Assistants also like to invent packages, and take over old patterns. So the same questions apply, and the author must be able to **explain** every line.

The other way round, an assistant is a good second reader: "List every way in in this diff, and the line in which the right is checked." It finds a lot, and also claims some things that are not true. Check every finding yourself, and do not believe silence.

## Write a comment that helps

Bad: "This is insecure."

Good:

> Here, every logged-in person can read any invoice, because the owner is not in the query. I tried it: as Rafi, `GET /invoices/1` returns the invoice of Amina.
>
> Suggestion: `where: { id, userId: req.user.id }`, and a test with two users. The export in `export.js:40` has the same problem.

So: **what can happen, how one can see it, a suggestion, where else.** And be clear about how serious it is: must it be changed before the merge, or is it an idea?

If you are not sure, ask a real question: "Where is it checked that the invoice belongs to the user? I cannot find it." If you overlooked it, no harm is done. If it is missing, the author finds it themselves, and remembers it.

## Once, instead of every time

The best result of a review is that you never have to look for this mistake again:

| Finding | Permanent solution |
|---|---|
| The owner was forgotten | A function `ordersOf(user)`, and nobody gets to the table directly |
| SQL put together | A [rule in Semgrep](/en/security/security-scanning/) that stops the build |
| A route without a check | Everything is closed as long as nothing is stated |
| A token in the log | The logger removes known fields |

Each time you write the same comment for the third time, build something.

## Common mistakes

- **Only reading the diff.**
- **1,500 lines at once.** After 400, attention is gone. Ask for smaller changes.
- **Relying on the scanner being green.**
- **Commenting on style, and missing the rights.**
- **Being condescending.** Then people avoid you, and you no longer see their changes.

## Summary

- The most dangerous mistakes are missing lines. For them, you need fixed questions.
- Follow the data from the source to the sink, or backwards.
- Look beside the diff, and for the same mistake in other places.
- A good comment shows what can happen, proves it, and suggests something.
- Turn repeated findings into a rule or a building block.

## Check yourself

> [!QUESTION] What is missing in the first example of this post?
>
> - [ ] A check of whether somebody is logged in
> - [x] A check of whether the invoice belongs to this person
> - [ ] An answer if the invoice does not exist
>
> Logged in is not the same as allowed. The owner belongs in the query, so that nobody forgets the check.

> [!QUESTION] A service for rights cannot be reached. What should the code do?
>
> - [x] Refuse the action
> - [ ] Allow it, so that nobody is disturbed
> - [ ] Allow it, and write it into the log
>
> When in doubt, stay closed. Otherwise an attacker only has to disturb the service in order to be allowed everything.

> [!QUESTION] You find SQL put together from pieces. What do you do after your comment?
>
> - [ ] Nothing more, the author repairs it
> - [ ] Forbid SQL
> - [x] Search for the same thing in the whole project, and add an automatic rule
>
> A mistake is rarely alone. And a rule finds the next one while it is being written.

> [!QUESTION] Which comment helps the most?
>
> - [ ] "Security!!"
> - [ ] "Have you read the OWASP Top 10?"
> - [x] "As Rafi, I can read Amina's invoice. With `userId` in the query, it is closed."
>
> It shows the effect, can be checked, and gives a way out. The others only cause annoyance.

**Next:** what machines can do for you, and what they cannot: [SAST, DAST and Dependency Scanning](/en/security/security-scanning/).

**Read more:** the [25 most dangerous software weaknesses](https://cwe.mitre.org/top25/) by CWE, as a list of what to look for.
