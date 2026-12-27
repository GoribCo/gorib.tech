---
title: "API Versioning: Change an API Without Breaking Its Users"
description: "An app on somebody's phone still sends requests from two years ago. Learn which changes are harmless, how to make the others in steps, and how to say goodbye to an old version."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [api, versioning, backend, rest]
draft: true
---

You rename a field. In your own web page, you change it too, and everything works. The next morning, 40 emails arrive: the app no longer opens. The version on people's phones is from last year, and it still looks for the old name.

As soon as somebody else uses your API, it is a **promise**. This post shows how you can keep changing it without breaking the promise.

You need [REST API Design](/en/backend/rest-api-design/) and [OpenAPI](/en/backend/openapi/).

## What breaks something, and what does not?

| Harmless | Breaks others |
|---|---|
| A new address | Remove or rename an address |
| A new field in the answer | Remove or rename a field |
| A new, **optional** field in the request | A new **required** field |
| Accept more (longer names) | Accept less (shorter names) |
| | Another type: `7` becomes `"7"` |
| | Another meaning: a price suddenly without tax |

The last line is the nastiest. No tool finds it, because the form stays the same. All programs go on running, and calculate wrongly.

And two that look harmless and are not always:

- **A new value in a list.** So far, `status` was `open` or `paid`, and now also `refunded`. An app with two `if`s does not know what to do. Say from the beginning in the documentation: "New values can be added. Treat unknown ones as …"
- **A new field**, if the other side refuses unknown fields. Say that readers must ignore what they do not know.

## The best version is none

Most changes can be made so that nobody breaks. Instead of replacing, you **add**:

```mermaid title="Expand and contract"
flowchart LR
  A["1. Expand<br/>old and new field<br/>at the same time"] --> B["2. Move<br/>everybody changes<br/>in their own time"]
  B --> C["3. Contract<br/>remove the old one,<br/>when nobody uses it"]
```

```json
{ "id": 7, "title": "Dune", "pages": 412, "pageCount": 412 }
```

This looks a little untidy. But for some months, it is much cheaper than a second version. The method is called [parallel change](https://martinfowler.com/bliki/ParallelChange.html), and it works in databases too, as you will see in [Zero-Downtime Deployments](/en/cloud-devops/zero-downtime-deployments/).

If the meaning changes, take a **new name**: `priceWithTax` beside `price`.

So before you make a `v2`, ask: can I add it?

## If it has to be a new version

Sometimes a new structure is really necessary. Then the program has to say which one it means:

| Way | Example | For | Against |
|---|---|---|---|
| In the address | `/v2/books/7` | Visible, easy to test, everybody understands it | The same book has two addresses |
| In a header | `API-Version: 2027-01-10` | Addresses stay the same | Invisible, forgotten more easily |
| In the media type | `Accept: application/vnd.shop.v2+json` | Clean in theory | Awkward to use |

For most APIs, **the address** is a good choice, because it is the clearest. Large providers with many changes often use a **date in the header**. [Stripe](https://docs.stripe.com/api/versioning), for example, connects each account with the version that was current at the beginning, until the owner changes it.

More important than the way is: only count up when something breaks. `v1.3` in the address makes no sense. Harmless changes come to everybody without a number.

## Two versions, one core

The worst solution is to copy the code. Then you repair each mistake twice, and one is forgotten.

Better: **inside, there is only the newest form.** For old versions, a small translator stands at the edge:

```js title="versions.mjs"
// From the newest form, step by step back to older ones
const steps = {
  2: book => {
    const { pageCount, authors, ...rest } = book
    return { ...rest, pages: pageCount, author: authors.join(', ') }
  },
}
const NEWEST = 2

export function inVersion(book, wanted) {
  let result = book
  for (let version = NEWEST; version > wanted; version--) result = steps[version](result)
  return result
}

const book = { id: 7, title: 'Good Omens', pageCount: 412, authors: ['Terry Pratchett', 'Neil Gaiman'] }
console.log(inVersion(book, 2))
console.log(inVersion(book, 1))
```

```text
{
  id: 7,
  title: 'Good Omens',
  pageCount: 412,
  authors: [ 'Terry Pratchett', 'Neil Gaiman' ]
}
{
  id: 7,
  title: 'Good Omens',
  pages: 412,
  author: 'Terry Pratchett, Neil Gaiman'
}
```

If version 3 comes, you write one step from 3 to 2, and version 1 works by itself through both steps. When the old one is switched off, you delete one function. Because [HTTP and rules are separate](/en/backend/organise-a-backend/), the core notices nothing of it.

## Who still uses the old one?

Without this knowledge, you can never switch anything off. So write into the [log](/en/backend/logging/) for each request: version, and **who** (the key or the name of the app). Then you see a list, and can write to the last three yourself.

With fields it is harder, because you do not see what somebody reads. There it helps to announce it, remove it for an hour as a test, and see who gets in touch.

## Saying goodbye

An old version costs work: security, tests, questions. But whoever switches it off without warning loses trust. So with a plan:

1. **Announce it**, by email and in the documentation, with a date and a guide for changing over.
2. **Announce it in the answer.** There are standard headers for this:

```text
Deprecation: @1798761600
Sunset: Wed, 30 Jun 2027 23:59:59 GMT
Link: <https://shop.example/docs/v2>; rel="deprecation"
```

   [`Deprecation`](https://www.rfc-editor.org/rfc/rfc9745.html) says since when it is out of date, and [`Sunset`](https://www.rfc-editor.org/rfc/rfc8594.html) when it will be gone.

3. **Remind** those who still use it.
4. **Switch it off for a test**, for ten minutes, announced beforehand. Whoever has overlooked everything notices it now, and not on the last day.
5. **Answer `410 Gone`** after the end, with a link to the guide.

How long? For an internal API with two teams, a few weeks. For a public one, six to twelve months or more. For apps on phones, even longer, because many people never update. Therefore build in a way from the beginning in which the server can tell an app: "Please update."

## Only one app uses it, and it is yours?

Then keep it simple. If the frontend and backend are published together, you need no versions. But remember the minutes in between: somebody still has the old page open in their browser. Expand and contract is worth it even there.

## Common mistakes

- **`v2` for every small thing.**
- **Changing the meaning without changing the name.**
- **Copying all the code for the new version.**
- **Switching off without knowing who still uses it.**
- **No version at the beginning.** `/v1/` costs nothing on the first day.

## Summary

- Adding is harmless, and removing, renaming and reinterpreting break others.
- Try expand and contract first.
- If it is necessary: a clear version in the address or header.
- Inside, there is only the newest form. Translators at the edge serve the old ones.
- Measure who uses what, and announce the end early.

## Check yourself

> [!QUESTION] Which change is harmless for existing users?
>
> - [ ] Rename `pages` to `pageCount`
> - [x] Add a new field `language` to the answer
> - [ ] Make the field `email` required in the request
>
> Whoever does not know the new field ignores it. With the other two, old programs either find nothing or are refused.

> [!QUESTION] `price` was with tax, and from tomorrow it is to be without. What do you do?
>
> - [ ] Change it, the type stays the same
> - [ ] Change it, and mention it in the documentation
> - [x] Add a new field with a new name, and leave the old one
>
> Nobody would notice a silent change of meaning until the invoices are wrong. A new name forces nobody and surprises nobody.

> [!QUESTION] How do you support an old version with little work?
>
> - [x] Translate the newest form at the edge into the old one
> - [ ] Copy the whole code and keep both
> - [ ] Give each version its own database
>
> There is one core with one set of rules. When the old version goes, only the translator is deleted.

> [!QUESTION] You want to switch off version 1. What do you need first?
>
> - [ ] A version 3
> - [ ] More servers
> - [x] A list of who still uses it
>
> Without it, you only find out on the day of switching off. With it, you can write to the last ones directly.

**Next:** an address that returns all the books will be too slow one day: [Pagination, Filtering and Sorting](/en/backend/pagination-filtering-sorting/).

**Read more:** Martin Fowler on [parallel change](https://martinfowler.com/bliki/ParallelChange.html).
