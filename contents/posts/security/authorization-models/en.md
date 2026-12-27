---
title: "Authorization: Roles, Permissions and Ownership"
description: "'Admin or not' is enough for a month. Then somebody needs an exception. Build rules that can grow, live in one place and can be tested in a table."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, authorization, backend, architecture]
draft: true
---

At the beginning, there is `isAdmin`. Then the accounting department needs access to invoices, but not to users. Then a customer wants to share a document with one colleague, only for reading. And then somebody asks: "Who can see this contract?", and nobody knows, because the answer is spread over 60 `if`s.

[Broken Access Control](/en/security/broken-access-control/) showed how to close the holes. This post is about the **structure**: how do you describe who may do what, so that it still fits in two years?

## Three questions in each rule

> **Who** may do **what** with **which thing**?

"**Editors** may **change** **posts of their team**." If one of the three is missing in a rule, look closely.

There are three usual ways to answer it.

### Roles (RBAC)

People have a role, and a role has permissions:

```js
const roles = {
  reader: ['post:read'],
  editor: ['post:read', 'post:write'],
  admin: ['post:read', 'post:write', 'post:delete', 'member:invite'],
}
```

It is simple, and easy to explain to anybody. Its limit: a role says nothing about the **single thing**. "Editor" does not say of which posts.

### Properties (ABAC)

The decision looks at properties of the person, the thing and the situation: same team? Is the post locked? Is it during working hours? Very flexible, but harder to overlook.

### Relationships (ReBAC)

"Amina is a **member** of the team that **owns** the folder that **contains** the document." Whoever may see the folder may see what is in it. This is how shared drives work. Google described its system for this, [Zanzibar](https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/), and there are open programs based on it, such as [OpenFGA](https://openfga.dev/).

| | Good for | Becomes difficult when |
|---|---|---|
| **Roles** | Internal tools, clear tasks | Every customer wants a role of their own |
| **Properties** | Rules with conditions | Nobody can say any more who sees what |
| **Relationships** | Sharing, folders, teams in teams | You need only three roles |

In practice, one mixes: roles **within** a team, plus ownership, plus a few conditions.

## In code: one function

```js title="permissions.mjs"
const roles = {
  reader: ['post:read'],
  editor: ['post:read', 'post:write'],
  admin: ['post:read', 'post:write', 'post:delete', 'member:invite'],
}

// Extra conditions that depend on the thing itself
const conditions = {
  'post:write': (user, post) => !post.locked || user.role === 'admin',
}

export function can(user, action, thing) {
  if (thing.teamId !== user.teamId) return false              // never across teams
  const owner = thing.authorId === user.id && action !== 'member:invite'
  if (!owner && !roles[user.role]?.includes(action)) return false
  return conditions[action]?.(user, thing) ?? true
}

const post = { teamId: 1, authorId: 'tom', locked: false }
for (const user of [
  { id: 'amina', role: 'editor', teamId: 1 },
  { id: 'tom', role: 'reader', teamId: 1 },
  { id: 'eve', role: 'admin', teamId: 2 },
]) {
  console.log(user.id, user.role, ['post:read', 'post:write', 'post:delete'].map(action => can(user, action, post)))
}
```

```text
amina editor [ true, true, false ]
tom reader [ true, true, true ]
eve admin [ false, false, false ]
```

Read it line by line:

- **Amina** is an editor: she may read and write, but not delete.
- **Tom** is only a reader. But the post is **his**, so he may do everything with it.
- **Eve** is an admin, but of **another team**. She may do nothing.

The order in `can` is on purpose. First the hard border between teams, before everything else. Then ownership or role. Then conditions. And at the end, whatever has no rule is **forbidden**.

In the code, it now says everywhere:

```js
if (!can(user, 'post:write', post)) throw new Forbidden()
```

> [!IMPORTANT]
> Ask for the **permission**, and never for the role. `if (user.role === 'admin')` in 60 places means: when a new role comes, you have to search all 60. With `can(user, 'invoice:read', …)`, you change one table.

## The border between customers

If several companies use your app, there is one mistake that must never happen: company A sees the data of company B. This border deserves **two** walls:

**1. In the code**, as the first line of the check, and in every query: `WHERE team_id = $1`.

**2. In the database.** PostgreSQL can add this condition by itself, to every query:

```sql
ALTER TABLE note ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_team ON note
  USING (team_id = current_setting('app.team_id', true)::int);
```

```sql
SELECT * FROM note;             -- 0 rows, nobody has said which team
BEGIN;
SET LOCAL app.team_id = '1';
SELECT * FROM note;             -- only the notes of team 1
COMMIT;
```

If somebody forgets the `WHERE`, nothing comes instead of everything. Two conditions belong to it: your app must not sign in as the **owner** of the table or as a superuser, because the rules do not apply to those. And the setting belongs into the transaction (`SET LOCAL`), otherwise it remains on the [connection](/en/databases/connection-pools/) for the next person.

## Lists are different

For a single thing, you ask `can(...)`. For a list of 10,000 posts, you cannot load all of them and then sort out. The rule must go into the query:

```js
function visiblePosts(user) {
  return {
    sql: 'team_id = $1 AND (status = $2 OR author_id = $3)',
    values: [user.teamId, 'published', user.id],
  }
}
```

So the same rule exists twice: as a function and as SQL. That is the difficult part of the subject. Put both next to each other in the same file, and write a test that checks whether they give the same result.

## Test it as a table

Rules are easy to test, because they are pure functions:

```js title="permissions.test.mjs"
const cases = [
  // who                                    action         expected
  [{ id: 'amina', role: 'editor', teamId: 1 }, 'post:write', true],
  [{ id: 'amina', role: 'editor', teamId: 1 }, 'post:delete', false],
  [{ id: 'eve', role: 'admin', teamId: 2 }, 'post:read', false],
  [{ id: 'x', role: 'unknown', teamId: 1 }, 'post:read', false],
]
for (const [user, action, expected] of cases) {
  test(`${user.role} of team ${user.teamId}, ${action}: ${expected}`, () => {
    assert.equal(can(user, action, post), expected)
  })
}
```

Show this table to the people who decide about the rules. They can read it without being able to program. And test the **no** cases more carefully than the yes cases. If a yes is missing, somebody complains. If a no is missing, nobody does.

## Where is the check?

```mermaid title="Several places, one rule"
flowchart LR
  A["Page:<br/>hide the button"] --> B["Route:<br/>signed in?"]
  B --> C["Rules:<br/>can(user, action, thing)"]
  C --> D["Database:<br/>only this team"]
```

Hiding the button is politeness. The decision is made at the third place, where the thing has been loaded and its owner is known. An [API gateway](/en/system-design/api-gateway/) in front can check whether somebody is signed in, but it does not know whose invoice number 102 is.

The page needs the same information, though, in order to hide buttons. Do not send the rules there, but the result: `{ "id": 7, "can": ["read", "write"] }`.

## Who decided this?

- **Write down** when rights are changed: who gave whom what, and when.
- **Every right ends.** Temporary access gets a date from the beginning.
- **Support staff** who may look into a customer's account: only with a reason, visible in the log, and best of all with the customer's consent.
- **Do not put rights into a long-lived token.** If you take them away from somebody, the token still contains them for days. Put in the id, and look up the rest.

## Common mistakes

- **Asking for the role instead of the permission.**
- **`isAdmin` that applies across all customers.**
- **A role for each exception**, until there are 80.
- **Forgetting lists, exports and searches.**
- **Building a system like Google's** for three roles.

## Summary

- Every rule names who may do what with which thing.
- Roles for tasks, ownership and properties for the single thing, relationships for sharing.
- One function decides, and what has no rule is forbidden.
- The border between customers needs two walls.
- Test the rules as a table, especially the refusals.

## Check yourself

> [!QUESTION] Why is `can(user, 'invoice:read', invoice)` better than `user.role === 'accounting'`?
>
> - [ ] It is shorter
> - [ ] It is faster
> - [x] Because who has this permission is in one place and can change
>
> If the management should also see invoices, you change one line in the table. With roles in the code, you would have to find every place.

> [!QUESTION] An admin of company B calls up a document of company A. What should happen?
>
> - [ ] They see it, admins may do everything
> - [x] They do not see it, because their role applies only in their own company
> - [ ] They see it, but may not change it
>
> The border between customers comes before all roles. A role always means something within one team or company.

> [!QUESTION] You must show a list of 20 visible posts out of 100,000. How do you apply the rule?
>
> - [x] As a condition in the database query
> - [ ] Load all of them and check each with `can`
> - [ ] Check only the first 20
>
> Loading everything is too slow, and with the third way some pages would be half empty. So the rule is also needed as SQL, and a test keeps both the same.

> [!QUESTION] Which tests are especially important with permissions?
>
> - [ ] Those in which access is allowed
> - [x] Those in which access must be refused
> - [ ] Those for the speed
>
> If something allowed does not work, somebody will tell you. If something forbidden works, nobody notices until it is too late.

**Next:** the whole field in one list: [The OWASP Top 10](/en/security/owasp-top-10/). After that, your service meets others that do not answer: [Timeouts, Retries and Backoff](/en/backend/timeouts-retries-backoff/).

**Read more:** OWASP's [cheat sheet on authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
