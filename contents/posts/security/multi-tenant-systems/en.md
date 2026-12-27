---
title: "Secure Multi-Tenant Systems"
description: "One forgotten WHERE, and customer A sees the invoices of customer B. How to build so that a forgotten filter returns nothing instead of everything, and where else customers meet in one system."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, architecture, databases, saas]
draft: true
---

An app for accounting, 300 companies as customers, one database. A developer writes a new report and forgets `WHERE tenant_id = …`. The tests are green, because in the test database there is only one company. On Monday, a customer opens the report and sees the turnover of 299 others.

For a company that sells software to other companies, this is the worst thing that can happen. Worse than a failure. And it is not a rare mistake, but the **normal** one: a single line, in one of 2,000 queries.

So the question for the architecture is not "How do we make sure nobody forgets it?" Somebody will. It is: **what happens when they do?**

## How much do they share?

```mermaid title="From cheap and close together to expensive and separate"
flowchart LR
  A["<b>Shared</b><br/>One table,<br/>column tenant_id"] --> B["<b>Own schema or<br/>database</b>,<br/>shared app"] --> C["<b>Own installation</b><br/>for each customer"]
```

| | Shared table | Own database | Own installation |
|---|---|---|---|
| Costs per customer | Tiny | Small | High |
| A forgotten filter | Catastrophe, without protection | Harmless | Harmless |
| 10,000 customers | Easy | Hard (changing 10,000 schemas) | Hardly |
| Restoring one customer alone | Hard | Easy | Easy |
| One customer slows down others | Yes | Partly | No |
| Own region, own key | Hard | Easy | Easy |

Often a mixture is the best: most share, and a few large ones or those with strict rules get their own. So build from the beginning so that a customer **can** be moved: a table says where each one lives, and the app asks there. ([Cell-Based Architecture](/en/system-design/cell-based-architecture/) is the same idea on a large scale.)

## A net under every query

If they share, the database must help. In PostgreSQL, with row-level security:

```sql title="tenant.sql"
CREATE TABLE invoices (tenant_id int NOT NULL, id int, cents int, PRIMARY KEY (tenant_id, id));
INSERT INTO invoices VALUES (1, 1, 500), (1, 2, 700), (2, 1, 9900);
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_tenant ON invoices
  USING (tenant_id = current_setting('app.tenant_id')::int);      -- also applies to writing

CREATE ROLE app LOGIN;                                             -- not the owner!
GRANT SELECT, INSERT, UPDATE, DELETE ON invoices TO app;

SET ROLE app;
BEGIN;
SET LOCAL app.tenant_id = '1';                                     -- only until COMMIT
SELECT * FROM invoices;                                            -- the WHERE was forgotten
INSERT INTO invoices VALUES (2, 99, 1);                            -- somebody else's tenant
ROLLBACK;

SELECT * FROM invoices;                                            -- nobody set a tenant
```

```text
 tenant_id | id | cents
-----------+----+-------
         1 |  1 |   500
         1 |  2 |   700

ERROR:  new row violates row-level security policy for table "invoices"

ERROR:  invalid input syntax for type integer: ""
```

Three attempts, three good results:

1. **The forgotten `WHERE`** returns only the customer's own rows.
2. **Writing into a foreign tenant** is refused.
3. **No tenant set:** an error. That is the most important line. If something is missing, there is nothing, and not everything. (*Fail closed*.)

What matters here:

- **`SET LOCAL`, inside a transaction.** Connections are [reused](/en/databases/connection-pools/). With a normal `SET`, the next request, of a **different** customer, would inherit the tenant.
- The app must not sign in as the **owner** of the table, since the rule does not apply to that one.
- `tenant_id` is part of every primary key, and of every reference. Then an invoice cannot refer to somebody else's customer.
- A test in the CI goes through all tables: does each with `tenant_id` have the rule switched on? Otherwise, the next new table forgets it.

It is a **net**, not a replacement. The app still filters itself.

## Where does the tenant come from?

From the **login**. Never from what the browser sends.

```ts title="tenant.ts"
// Wrong: anybody can write a different number here
const tenant = Number(request.headers['x-tenant-id']);

// Right: from the checked session, and the person must belong to it
const session = await requireSession(request);
const tenant = await membership(session.userId, params.companySlug);   // error, if not a member

await withTenant(tenant.id, async (db) => {        // BEGIN, SET LOCAL, …, COMMIT
  return db.query('SELECT * FROM invoices ORDER BY id');
});
```

People often belong to **several** companies (an accountant, for example). So it is in the address, `/acme/invoices`, and is checked with each request. And make `withTenant` the **only** way to a database connection. Then it cannot be bypassed by mistake.

If something is not yours, answer 404, and not 403. "Forbidden" gives away that the invoice exists.

## Where they also meet

The database is only the first place. The data of all customers passes through many others, and there nobody thinks of a net:

| Place | What goes wrong | Protection |
|---|---|---|
| **Cache** | Key `report:2026-11` without the tenant | Tenant is part of the key, built by **one** function |
| **Search index** | Filter forgotten | Filter set by one layer, or an index of its own |
| **Files** | `/files/123.pdf` can be guessed | Folder per tenant, short-lived signed links |
| **Queue, jobs** | The job no longer knows for whom | Tenant is in every message, and is set there again |
| **Logs, error messages** | Data of A appears in support for B | No contents, only ids |
| **Vector search and AI** | The assistant of A finds documents of B | Filter **in** the search. ([Pipelines for Embeddings](/en/data-engineering/pipelines-for-embeddings/)) |
| **Export, email** | Wrong recipient | A last check: does the content belong to this tenant? |
| **Reports for yourselves** | One dashboard, all customers | Separate access, with a log |

The cache is the most frequent of these. The database was protected perfectly, and then the first customer's report was served to everybody for five minutes.

## The noisy neighbour

Security also means that A cannot bring down B. If one customer imports 5 million rows, 299 others wait:

- **Limits per tenant:** requests, simultaneous jobs, size of exports.
- **A fair queue:** not first come, first served, but one after another from each customer.
- Time limits for queries.
- Observation **per tenant**. "95 % are fast" can mean that one customer is slow all the time.

## Your own people

The greatest danger is often not the other customer, but the support tool: "Show me the account as the customer sees it." So:

- Access to a customer only with a reason, for a limited time, and visible in the **customer's own log**.
- By default read only.
- Not every employee, and not for every customer.
- Never copy production data into tests.

Large customers will ask you about exactly this.

## Test it like an attacker

An automatic test that finds almost everything:

1. Create two tenants, A and B, each with data in **every** table.
2. Sign in as A.
3. Call **every** route, with the ids of **B**. Take the list from the router, not from memory, so that new ones are included automatically.
4. Expected: 404 everywhere. And nowhere in any answer does a distinctive word appear that only exists in the data of B.

```ts title="isolation.test.ts"
for (const route of allRoutes()) {
  test(`${route.method} ${route.path}: A cannot see B`, async () => {
    const answer = await as(userOfA).call(route, idsOf(tenantB));
    expect(answer.status).toBe(404);
    expect(await answer.text()).not.toContain('SECRET-OF-B');
  });
}
```

This one test is worth more than any guideline. And the test database always has at least **two** tenants. Then the mistake from the beginning would have been noticed on the first day.

More about this kind of mistake: [Broken Access Control](/en/security/broken-access-control/).

## The end of a customer

If a customer leaves: hand over their data, delete it after a deadline, everywhere (cache, search, files, backups). With their own data key, you can destroy the key instead. ([Key Management](/en/security/key-management/)) Have you ever tried how long it takes to find everything that belongs to one tenant? Large customers will ask.

## Common mistakes

- **Relying on nobody forgetting the filter.**
- **Taking the tenant from a header or the body.**
- **A cache key without the tenant.**
- **`SET` instead of `SET LOCAL`** with reused connections.
- **Testing with only one tenant.**
- **A support tool that may do everything and logs nothing.**

## Summary

- Somebody will forget the filter. Build so that then nothing is visible, and not everything.
- Shared, separate or mixed: decide by risk and number, and plan for moving a customer.
- Row rules in the database are a net. The tenant comes from the login.
- Cache, search, files, jobs, logs and AI need the same care.
- An automatic test with two tenants over all the routes finds most of it.

## Check yourself

> [!QUESTION] A developer forgets the filter for the tenant. What should happen in a well-built system?
>
> - [ ] All rows appear, but it is noted in the log
> - [x] Only the rows of the own tenant, or none at all
> - [ ] The program crashes for everybody
>
> The database adds the rule itself. People make mistakes, so the consequence has to be small.

> [!QUESTION] Where does the app get the tenant from?
>
> - [ ] From the header `x-tenant-id`
> - [ ] From the hidden field in the form
> - [x] From the checked login and the membership
>
> Everything that the browser sends can be changed by the user. Only the server knows who somebody is, and what they belong to.

> [!QUESTION] The database is protected with row rules. How can customer B still see the report of A?
>
> - [x] Through a cache whose key does not contain the tenant
> - [ ] Through a faster query
> - [ ] Not at all
>
> The cache answers before the database is asked at all. Every place through which the data passes needs the separation.

> [!QUESTION] Why does the test database need at least two tenants?
>
> - [ ] For better performance
> - [x] With only one, a missing filter is not noticed
> - [ ] Because the law demands it
>
> With one tenant, "all rows" and "their own rows" are the same. Only a second one makes the mistake visible.

**Next:** below the app lies the cloud, with a thousand switches. [Cloud Security Architecture](/en/security/cloud-security-architecture/).

**Read more:** the [Multi-Tenant Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html) by OWASP.
