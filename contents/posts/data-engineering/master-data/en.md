---
title: "Master Data: One Customer, Many Systems"
description: "The shop knows Maria Gonzales, support knows María González, and the invoice goes to M. Gonzalez. How to recognise the same person, when a machine may decide it, and why joining wrongly is worse than not joining."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, master-data, data-quality, architecture]
draft: true
---

Maria Gonzales orders in the shop. She calls support, where they write her down as "María González". The invoice goes to "M. Gonzalez". For the company, there are three customers. She gets the welcome discount twice, a letter to her old address, and when she asks for her data to be deleted, somebody finds two of the three.

*Master data* is the data about the things around which everything revolves: customers, products, locations, suppliers. They change rarely, are used **everywhere**, and exist in every system, each time slightly different.

## Three tasks

People often speak of the one big "golden record". In reality, there are three separate tasks, and you can do them one after another:

1. **Recognise:** which entries mean the same thing?
2. **Decide:** which address is right if there are three?
3. **Distribute:** who gets the result, and how?

The first one alone already brings most of the benefit. All it needs is **one table:**

| master_id | source | source_id |
|---|---|---|
| C-1001 | shop | S1 |
| C-1001 | support | T7 |
| C-1001 | billing | B3 |

Nothing is changed in the systems. But now you can count, join and delete.

## Recognise

First tidy up, then compare. Much of what looks different is only the notation:

- Lower case, spaces away, accents away for comparison (and **only** for comparison, since it is her name)
- Phone numbers in the international form: `+8801…`
- Dates in one format, countries as a code

Then rules. This is DuckDB, and it runs exactly like this:

```sql title="match.sql"
WITH clean AS (
  SELECT source || ':' || id AS key,
         lower(strip_accents(name)) AS name,
         lower(trim(email)) AS email,
         born
  FROM people
)
SELECT a.key AS one, b.key AS other,
       a.email = b.email AS same_email,
       a.born = b.born AS same_birthday,
       round(jaro_winkler_similarity(a.name, b.name), 2) AS name_similarity,
       CASE
         WHEN a.email = b.email AND a.born = b.born THEN 'same person'
         WHEN a.born = b.born                       THEN 'ask a person'
         ELSE 'different'
       END AS decision
FROM clean a JOIN clean b ON a.key < b.key
WHERE jaro_winkler_similarity(a.name, b.name) > 0.7
ORDER BY decision DESC, one, other;
```

```text
┌────────────┬────────────┬────────────┬───────────────┬─────────────────┬──────────────┐
│    one     │   other    │ same_email │ same_birthday │ name_similarity │   decision   │
│  varchar   │  varchar   │  boolean   │    boolean    │     double      │   varchar    │
├────────────┼────────────┼────────────┼───────────────┼─────────────────┼──────────────┤
│ shop:S1    │ support:T7 │ true       │ true          │            0.97 │ same person  │
│ billing:B3 │ shop:S2    │ false      │ false         │            0.74 │ different    │
│ shop:S1    │ shop:S2    │ false      │ false         │            0.94 │ different    │
│ shop:S2    │ support:T7 │ false      │ false         │            0.91 │ different    │
│ billing:B3 │ shop:S1    │ false      │ true          │            0.74 │ ask a person │
│ billing:B3 │ support:T7 │ false      │ true          │             0.8 │ ask a person │
└────────────┴────────────┴────────────┴───────────────┴─────────────────┴──────────────┘
```

Look at the third row. "Maria Gonzales" and "Mario Gonzales" are 0.94 similar, almost as similar as the real pair with 0.97. **The name alone decides nothing.** Only email and birthday tell them apart.

And there are three answers, not two. The middle one is the important one: what the machine does not know, a person decides.

### Not everybody with everybody

With a million customers, there are 500 billion pairs. So only compare those that have something in common: the same birthday, **or** the same first letters and postcode, **or** the same phone number. This is called *blocking*. Take several such groups, since every single one can contain a typing mistake.

For larger quantities, there are ready tools that learn from the data how much each match is worth. A common birthday says less than a common email, and "Mohammed Rahman" says less than a rare name. A free one is Splink, which works with DuckDB and Spark, among others.

> [!WARNING]
> Names are different everywhere. In many countries, people have one name, or the family name comes first, or it is written in three ways in Latin letters. Emails are shared by families. Test your rules with data from **each** country, or you will systematically treat some people worse.

## The two mistakes are not equally bad

- **Not joined** although it is the same person: annoying. Two letters.
- **Wrongly joined:** Mario sees Maria's invoices. That is a data breach. And separating it again is difficult, since the histories are now mixed.

So set the limit for automatic decisions **high**, and check samples: take 100 joined pairs each month, and let a person look. If more than one is wrong, the rule is too loose.

And make every join **reversible**. In the table above, separating means: change one row. If you had deleted the sources and only kept the merged record, there would be no way back. Never delete the originals, and write down **why** something was joined (rule, value, date, who).

## Decide which value is right

Three addresses. Which one? Rules per **field**, not per system:

| Field | Rule |
|---|---|
| Address for delivery | The one last confirmed by the customer |
| Name on the invoice | From billing, checked there |
| Email | The one confirmed by clicking |
| Consent to advertising | The **strictest**: if one says no, it is no |
| Birthday | If they contradict each other: leave it empty and ask |

"The newest wins" is tempting and often wrong. The newest is sometimes a typing mistake from this morning. And next to each value, note where it came from.

## Distribute: four ways

```mermaid title="From loose to tight"
flowchart LR
  A["1. Register<br/>only a table of ids"] --> B["2. For analysis<br/>merged in the warehouse"] --> C["3. Back to the systems<br/>as a suggestion"] --> D["4. One system<br/>is the source"]
```

1. **Register:** only the assignment. Every system stays as it is.
2. **Merged for analysis:** the warehouse has a dimension "customer". Good for reports, and nobody else notices anything.
3. **Return it:** the systems get the corrected values. Now it becomes delicate: who may overwrite whom?
4. **One place for creating:** customers only come into being in **one** service, and the others ask it. Clean, and a large project.

Begin with 1 and 2. Many companies never need more. For new systems, plan for 4: whoever creates a customer first **searches** for whether they already exist. Prevention is far cheaper than recognising later.

## Products are different

With products, there are often real numbers: the GTIN (the number under the barcode) or that of the manufacturer. Use them. The difficult part is something else: is the red T-shirt in size M a product of its own or a variant? Is the pack of six something different from six single ones?

That is not a question for an algorithm, but a **definition**, and it belongs in writing, like the metrics in the [semantic layer](/en/data-engineering/semantic-layer/).

For countries, currencies, languages and units, there are international codes (ISO 3166, ISO 4217 and so on). Never make your own list with "Great Britain", "UK" and "England".

## Who looks after it?

Master data is a permanent task, not a project. It needs:

- **An owner** per thing. For customers, often sales or support, not IT.
- **A queue** for unclear cases, with a person who looks into it for half an hour each day. Show them both records next to each other, and let them click "same", "different" or "don't know". Their answers show you which rule needs improving.
- **Two numbers** on a dashboard: share of duplicates in a sample, and age of the oldest open case.
- A way for others to **report** a wrong join.

And think of the law: the common id connects everything about a person. That is useful for requests about access and deletion, and equally useful for whoever steals it. So few people see the assignment table. And joining data from different purposes is not allowed just because it is technically possible. ([Privacy Laws](/en/security/privacy-laws/))

## Common mistakes

- **Joining by name.**
- **Deleting the originals** after joining.
- **Setting the limit low** so that there are fewer open cases.
- **Beginning with the perfect system for everything.**
- **Repairing in the warehouse** what is entered wrongly every day in the front. Repair the form.
- **"The newest wins"** for everything, including consents.

## Summary

- Master data are the things that appear in every system. Recognise first, then decide, then distribute.
- A table with id, source and number of the source is a small and strong beginning.
- Clean up, compare several properties, and leave unclear cases to a person.
- Wrongly joined is worse than not joined. Everything must be reversible.
- Choose the right value for each field, and appoint an owner.

## Check yourself

> [!QUESTION] Two entries have names that are 0.94 similar. Are they the same person?
>
> - [ ] Yes, from 0.9 on
> - [x] The name alone does not say, further properties are needed
> - [ ] No, only from 1.0 on
>
> Maria and Mario Gonzales are extremely similar and two people. Email, birthday or phone decide.

> [!QUESTION] Which mistake is worse?
>
> - [x] Joining two different people
> - [ ] Not recognising that two entries are the same person
> - [ ] Both are equally bad
>
> If joined wrongly, one sees the data of the other, and the histories get mixed. A missed duplicate can be made up for at any time.

> [!QUESTION] One system says "advertising yes", and another says "no". What applies in the merged record?
>
> - [ ] The newer value, always
> - [ ] Yes, as the shop is more important
> - [x] No, until the customer clearly decides otherwise
>
> With consent, the careful value counts. A mistake in the other direction can be illegal, and annoys people.

> [!QUESTION] What is a good first version?
>
> - [ ] A new central customer system for the whole company
> - [ ] Correcting all the source systems automatically
> - [x] An assignment table, with which nothing changes in the systems
>
> It can be made in weeks, brings most of the benefit for analysis and deletion, and can be corrected at any time.

**Next:** the joins are right, but they take three hours. [Tune Spark: Shuffles, Skew and Memory](/en/data-engineering/tune-spark/).

**Read more:** the documentation of [Splink](https://moj-analytical-services.github.io/splink/) also explains the theory behind matching very clearly.
