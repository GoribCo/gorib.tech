---
title: "Architecture Decision Records: Write Down Why"
description: "The code shows what was built. Nobody can see why, and what was rejected. One page per decision, next to the code: what belongs on it, a complete example, and how it stays alive."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, documentation, teamwork, decisions]
draft: true
---

A new colleague looks at the code: "Why do we have our own queue in PostgreSQL? Everybody uses a real broker for that!" Nobody answers. Two of those who were there then have left. The third believes that it had "something to do with backups".

Now there are two possibilities, and both are bad. Either it stays because nobody dares to touch it. Or somebody replaces it, and three months later finds out what the reason was.

Code shows **what** is there. It cannot show what was rejected, and which conditions applied at that time. For this, there is a very small tool: one page per decision, called an *Architecture Decision Record* (ADR).

## What it looks like

```markdown title="docs/decisions/0012-queue-in-postgresql.md"
# 12. Queue in PostgreSQL instead of a message broker

Date: 2027-02-11
Status: accepted
Decided by: Amina, Jonas, Priya (team orders)

## Situation

Emails and invoices should no longer be created during the request. We expect
about 20 jobs per second at the peak, and 5 on average. We are four people and
have no broker in operation. A job must never be lost when the order was saved.

## Decision

We store jobs in the table `job` in the existing PostgreSQL, in the same
transaction as the order. Workers fetch them with `FOR UPDATE SKIP LOCKED`.

## Alternatives

- **RabbitMQ:** more functions, but one more system with updates and backups. And we
  would still need an outbox, so that no job is lost.
- **Queue of the cloud provider:** no operation, but it does not run on the
  developers' computers, and we would need the outbox here as well.

## Consequences

- One system less. Job and order can never drift apart.
- The database carries more load. At 20 per second, this is not noticeable
  (measured: 400 per second on our test server).
- No distribution to several consumers. If a second team needs the same events,
  this solution no longer fits.

## Look at it again when

- more than 200 jobs per second are reached, or
- another team wants to listen to the same events.
```

(An invented example, with invented numbers.) Now the new colleague reads for two minutes, and knows everything. And if the condition at the end has come true, replacing it is not an attack on those who built it back then, but simply the next decision.

## What belongs on it, and what does not

- **Situation:** facts and forces. How many people, what load, what deadline, what the law demands. Write it so that somebody in three years understands it, without knowing the discussion. This part is the most important one, because it changes.
- **Decision:** one or two sentences, active: "We use …". Not "It should be considered …".
- **Alternatives:** the serious ones, each with the reason **against** it. This is what will be asked first later.
- **Consequences:** the bad ones as well. An ADR with only advantages is advertising.
- **Look at it again when:** the best line of all, and it is missing in most templates. It turns "for ever" into "for now".

What does not belong on it: instructions for building, diagrams of all the classes, the minutes of the discussion. One page. If you need ten, it is a [design document](/en/career/technical-design-document/). The two complement each other: the document helps you to **find** the decision, and the ADR **records** it.

## When do you write one?

Ask: **would it be expensive to change this again in a year?** Or: will somebody ask why?

| Yes | No |
|---|---|
| Which database, which language | Which library for dates |
| How services talk to each other | Names of variables |
| Where the border between two parts runs | The colour of a button |
| We do **not** do something that everybody expects | Whatever the formatter does anyway |
| A deliberate shortcut, with a date for repayment | |

The fourth line is easily forgotten. "We do **not** encrypt this field, because …" is worth more in an examination than any other.

For a team, one or two a month are normal. If there are ten a week, they are describing too small things.

## Never change, only replace

An accepted ADR is no longer edited (except for typing mistakes). If the decision changes, you write a **new** one:

```mermaid title="The history stays readable"
flowchart LR
  A["0012<br/>Queue in PostgreSQL<br/>status: replaced by 0031"] --> B["0031<br/>Events through Kafka<br/>status: accepted"]
```

In the old one, only the status changes. This way, you can still see what was known back then. "Why did they do something so stupid?" becomes "At that time, there were four people and 20 jobs per second. It was right".

The usual states: *proposed*, *accepted*, *rejected*, *replaced by …*. Keep rejected ones too. They save the same discussion from being held again every year.

## Where do they live?

**In the repository, next to the code**: `docs/decisions/0012-…md`, numbered consecutively. Then

- they come in through a pull request, and are reviewed like code,
- the search in the editor finds them,
- and you can refer to them in the code: `// see docs/decisions/0012`.

For decisions that apply to **several** teams, there is a shared repository. A wiki also works, but experience shows that things get moved, renamed and forgotten there.

## The way to a decision

The ADR is also a good way of deciding in the first place:

1. **One** person writes it as *proposed*, with the alternatives. Half a day.
2. As a pull request, open for a few days. Discussion in the comments, so that the arguments are written down.
3. Those **affected** are asked by name. "Everybody may comment" means that nobody does.
4. If it stays unclear: 30 minutes together, only about the open points.
5. It says beforehand who decides if there is no agreement.
6. Accept, merge, done.

Often the writing itself is the most useful part. If you cannot say what is against the alternative, you have not decided yet, but only have a preference.

> [!TIP]
> Is it already decided, but nowhere written down? Write it afterwards, with today's date and the note "recorded afterwards". The five most important decisions about an old system are one afternoon of work, and new colleagues will thank you.

## Does somebody read it?

A folder with 80 files that nobody opens is of no use. What helps:

- A **list** with title, status and one sentence. A script can create it.
- In the first week, new colleagues read the ten most important ones. Their questions show what is not understandable.
- In a review: "This contradicts 0012. Is that intended?"
- Once a year, go through all of them for an hour: does "look at it again when" apply?

And some decisions can be **checked by a machine**: "The module `orders` must not use `billing`" is better as a rule in the CI, with the number of the ADR in the error message. See [Modular Monolith](/en/system-design/modular-monolith-or-microservices/).

## Common mistakes

- **Written only for show**, after everything has long been built, with the alternatives invented.
- **Three pages of situation**, and the decision cannot be found.
- **No disadvantages.**
- **Editing the old one**, so that the history is lost.
- **For everything.** Then nobody reads the important ones.
- **"We use X because it is the best."** For whom, compared with what, measured by what?

## Summary

- Code shows what. An ADR shows why, and what was rejected.
- One page: situation, decision, alternatives, consequences, when to look at it again.
- For whatever would be expensive to change, and for deliberate omissions.
- Do not edit, but replace. Keep it next to the code.
- Writing it forces you to really know the reasons.

## Check yourself

> [!QUESTION] Which part of an ADR will help most in three years?
>
> - [ ] The names of all the files that were changed
> - [x] The situation at that time and the reasons against the alternatives
> - [ ] The minutes of the discussion
>
> What was built can be seen in the code. Under which conditions it was right cannot.

> [!QUESTION] A decision from last year is no longer right. What do you do with the ADR?
>
> - [ ] Delete it
> - [ ] Rewrite it, so that it fits today
> - [x] Write a new one, and mark the old one as replaced
>
> This way, one can follow how the thinking developed, and why it was right back then.

> [!QUESTION] What needs an ADR?
>
> - [x] "We deliberately do not use a message broker"
> - [ ] "We call the variable `count`"
> - [ ] "The button is now blue"
>
> Many expect a broker, and changing it later is expensive. Somebody will certainly ask why.

> [!QUESTION] What does the line "Look at it again when …" achieve?
>
> - [ ] It makes the decision invalid after a year
> - [x] It names the condition under which the decision no longer fits
> - [ ] It says who is to blame
>
> So nobody has to guess whether the reason still applies. You compare the condition with today.

**Next:** which dangers does a design have? You find them before others do: [Threat Modelling](/en/security/threat-modelling/).

**Read more:** [adr.github.io](https://adr.github.io/) collects templates and tools.
