---
title: "Privacy by Design: Collect Less, Protect More"
description: "What you do not collect cannot be stolen, does not have to be deleted, and needs no explanation. How privacy becomes part of the design, from the form to the backup, with a table that every project should have."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [privacy, architecture, security, data]
draft: true
---

A customer writes: "Please delete everything that you have stored about me." You delete the row in `customer`. Done?

The address is also in the invoices, in the search index, in the log from March, in the warehouse, in an export that somebody took to their laptop, with the newsletter provider, and in 30 backups. Nobody has a list. The law in many countries gives you about a month.

Privacy that is added at the end is expensive and never complete. Built in from the beginning, it is mostly **leaving things out**. That is why it belongs to architecture. (This post explains the technology. It is not legal advice.)

## Begin with a table

Before you draw anything, write this down for each piece of personal data:

| Data | What for? | Who sees it? | How long? | Really needed? |
|---|---|---|---|---|
| Email | Login, confirmation | Customer, support | As long as the account exists | Yes |
| Date of birth | Is the customer 18? | Support | – | **No.** "Over 18: yes" is enough |
| Exact position | Nearest shop | Nobody | Do not store | Calculate in the browser |
| IP address | Prevent misuse | Operation | 14 days | Yes, but shortened after a day |
| Address | Delivery | Warehouse, carrier | Until delivered, in the invoice as the law requires | Yes |

The last column is the most important one. In almost every project, a third of the data disappears here, without anybody missing it.

"Perhaps we will need it one day" is not a purpose. In the EU, under the GDPR, you may only collect personal data for a **specific** purpose, and many other laws have similar rules. And looked at soberly, every field is also a risk: it can be stolen, it has to be deleted, explained and protected.

## Seven tools

In the order in which they protect best:

**1. Do not collect.** The best protection.

**2. Calculate on the device.** The nearest shop, the size of the shoes from a photo, the search in one's own notes: many things do not have to go to your server at all.

**3. Make it coarser.** Not the date of birth, but the age group. Not the position to the metre, but the city. Not the time to the second, but the day.

**4. Separate.** The name and address are in one place, with strict access. Everywhere else, there is only a random number. The statistics do not need to know who 8f3a… is. (This is called *pseudonymised*, and it is still personal data, since it can be connected again. *Anonymous* means that nobody can do so any more, and that is much harder than it looks: postcode, date of birth and sex together are unique for a large part of people.)

**5. Encrypt**, in transit and in storage. For particularly sensitive fields, additionally in the app, so that somebody with access to the database does not see them. ([Encryption](/en/security/encryption-hashing-signing/))

**6. Limit access**, and record it. Support sees the order, and not the medical note.

**7. Delete**, automatically and on time.

Strong protection for data that nobody needs is still worse than not having it.

## Deletion has to be designed

This is the part that nobody can add later without pain. Three things make it possible:

**One place that knows where everything is.** Each service that stores personal data registers: which data, and how to delete it.

```mermaid title="One request, and everybody confirms"
flowchart LR
  K["Customer:<br/>delete me"] --> O["Privacy service<br/>process 812"]
  O -- "delete customer 42" --> A["Orders"]
  O --> B["Search"]
  O --> C["Warehouse"]
  O --> D["Newsletter<br/>provider"]
  A -- "done, invoices kept<br/>until 2035 (law)" --> O
  B -- "done" --> O
  C -- "done" --> O
  D -- "done" --> O
```

**An expiry date from the start.** Every table with personal data has a rule: delete after n days. A job does it every night. What disappears by itself never has to be searched for.

**An answer for the backups.** You cannot pull a single person out of a backup. The usual way: backups expire after, for example, 30 days, and until then, there is a list of deleted ids. If you restore a backup, the list is worked through again first. Another way: the data of each person is encrypted with its own key, and deleting means throwing away the key.

And not everything may be deleted: invoices often have to be kept for years. Then you **block** them: only for accounting, no longer visible anywhere else. Tell the customer this too.

## Friendly defaults

Privacy *by default* means: whoever changes **nothing** has the best protection.

- The profile is not public.
- The newsletter is not ticked.
- "Share position" is off.
- "Reject" is as large and as close as "Accept".

Tricks in the design (*dark patterns*) not only cost trust, they are forbidden in more and more places.

## The places that everybody forgets

- **Logs.** Whole requests with names, tokens and addresses. Decide **which** fields are allowed, instead of filtering the bad ones. ([Logging](/en/backend/logging/))
- **Tools of others:** error reports, analytics, chat windows, fonts, maps. Each one receives at least the IP address, and often much more.
- **Test data.** Real customers in the test environment, which has far less protection. Use invented ones.
- **Exports.** The spreadsheet in the download folder of somebody who no longer works there.
- **AI.** What goes to a model provider? Is it stored, or used for training? Do conversations end up in [traces](/en/ai/trace-ai-apps/)?
- **Free text fields.** People write everything into "Remarks", including diagnoses.
- **Events** between services that are kept for ever, with the complete address in them.

## Rights of people

In many laws, people have similar rights. Build them as functions, and not as a manual procedure by email:

- **See:** what do you have about me? A button that creates a file.
- **Correct**
- **Take along**, in a form that a machine can read
- **Delete**
- **Object**, for example to advertising

And check **who** is asking. Otherwise somebody requests "their" data with a foreign name, and you send it to them yourself. A login is better than a copy of an identity card, which would only be the next thing to protect.

## In the project

Ask five questions in each [design](/en/career/technical-design-document/):

1. Which new personal data arises?
2. Could it be done with less?
3. Who gets it, also outside the company, and in which country?
4. When will it be deleted, and by what?
5. What would be the worst thing for **the person** if it became public?

The fifth changes the perspective. For you, a list of appointments is a table. For a patient, it says that they go to an oncologist every week.

If the risk is high (health, children, permanent observation, automatic decisions), the GDPR requires a written assessment before you begin (*data protection impact assessment*). Other laws have similar ones. Talk to whoever is responsible for data protection **early**. In the first week, they are a help, and in the last one, an obstacle.

And if it goes wrong: in the EU, you usually have 72 hours to report a data breach to the authority. Whoever does not know where which data is cannot even say what was stolen.

## Common mistakes

- **"We collect it, and decide later what for."**
- **Deleting only in the main table.**
- **Calling it anonymous**, because the name is missing.
- **Real data in the test environment.**
- **A long privacy policy** instead of less data.
- **Asking the data protection officer the day before the release.**

## Summary

- For every piece of data: what for, who, how long, really needed?
- First leave out, then calculate on the device, coarser, separate, encrypt, limit, delete.
- Design deletion from the start: a register, expiry dates, a plan for backups.
- The defaults protect those who change nothing.
- Think of logs, foreign tools, tests, exports and AI.

## Check yourself

> [!QUESTION] You have to make sure that customers are at least 18. What do you store?
>
> - [ ] The date of birth
> - [ ] A copy of the identity card
> - [x] Only that it has been checked, and when
>
> The purpose is a yes or no. Everything beyond it is only additional risk.

> [!QUESTION] You replace the names in a table with random numbers. There is a second table with the assignment. Is the data anonymous?
>
> - [x] No, it is pseudonymised, and still personal data
> - [ ] Yes, there are no names any more
> - [ ] Only at night
>
> With the second table, it can be connected again. And even without it, a combination of other fields can give somebody away.

> [!QUESTION] A customer wants to be deleted. What about the backups?
>
> - [ ] Delete all the backups at once
> - [x] Let them expire after a fixed time, and work through the list of deletions again after a restore
> - [ ] Backups do not count
>
> This way, the person does not reappear. The time must be reasonable and be written in the privacy notice.

> [!QUESTION] What does "privacy by default" mean?
>
> - [ ] The settings are hard to find
> - [ ] The user has to switch the protection on
> - [x] Those who change nothing get the best protection
>
> Most people never touch the settings. So the default decides what really happens.

**Next:** what does it all cost, and how do you design for it? [Cloud Costs](/en/cloud-devops/cloud-costs/).

**Read more:** the [guidelines on data protection by design and by default](https://www.edpb.europa.eu/documents/guidelines/guidelines-42019-on-article-25-data-protection-by-design-and-by-default_en) by the European data protection authorities.
