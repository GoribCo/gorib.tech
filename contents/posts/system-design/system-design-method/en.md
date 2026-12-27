---
title: "A Step-by-Step Method for System Design"
description: "Seven steps that lead from an unclear request to a design you can defend, shown with one example from beginning to end."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, architecture, planning, interview]
draft: true
---

"We need something for booking appointments. Can you design it by Thursday?"

You know caches, queues and replicas. But where do you begin? Many people begin with the boxes that they like most. Two hours later, there is a beautiful picture, and nobody can say **why** there is a queue in it.

A method does not make you more creative. It makes sure that you ask the important question before you answer the unimportant one. This one has seven steps. It works for a real project, and it works in 45 minutes in front of a whiteboard.

You should know the building blocks from [System Design from Zero](/series/system-design-from-zero/).

```mermaid title="Seven steps, and the way back"
flowchart TD
  A["1. What must it do?"] --> B["2. How well?"]
  B --> C["3. How much? (numbers)"]
  C --> D["4. Interface and data"]
  D --> E["5. The simplest version<br/>that works"]
  E --> F["6. Where does it break?"]
  F --> G["7. Improve that,<br/>and say the price"]
  G --> F
```

Our example: patients book appointments at medical practices.

## 1. What must it do?

Write down **three to five** sentences of the form "Somebody can …":

- A patient sees free times of a practice.
- A patient books one, and can cancel it.
- A practice sets its opening hours.
- Both get a reminder.

Then the second list, which is just as important: **what it does not do**. No payment. No video calls. No search for "the best doctor near me".

Ask questions whose answer **changes the design**. "Which colour?" does not. These do:

- Can two people get the same time? (Never!)
- Do practices have their own calendar that also changes?
- One country, or many time zones?

## 2. How well?

"Fast and reliable" is what everybody wants. So make it concrete, and above all put it into an **order**:

| Property | Here |
|---|---|
| Correct | No time is given away twice. The most important thing |
| Available | Looking should always work. If booking fails for five minutes, it is annoying |
| Fast | Free times within 300 ms |
| Private | Health data. Only the practice and the patient see it |

The order decides later. If "correct" stands above "always available", then in doubt the system says "please try again" instead of booking twice. With a feed of pictures, it would be the other way round. This choice has a name, and [a post of its own](/en/system-design/cap-and-pacelc/).

## 3. How much?

[A few rough numbers](/en/system-design/back-of-the-envelope/), with the assumptions beside them:

- 5,000 practices with 40 appointments a day each: 200,000 bookings a day, about 2 per second. Monday at 8 perhaps 50.
- For each booking, 20 looks at free times: 4 million a day, about 50 per second, at the peak perhaps 1,000.
- One booking has 1 kB: 200 MB a day, about 70 GB a year.

**Say what follows from it.** "One database can do this for years. We do not need to split anything. Reading is the larger part." Numbers without a conclusion are only decoration.

## 4. Interface and data

Before the boxes, write what goes in and out:

```text
GET  /practices/{id}/free?from=2027-03-01&days=7
POST /bookings          { practiceId, startsAt, reason }   + Idempotency-Key
DELETE /bookings/{id}
```

And the heart of the data:

```sql title="booking.sql"
CREATE TABLE booking (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  practice_id bigint NOT NULL,
  starts_at   timestamptz NOT NULL,
  patient_id  bigint NOT NULL,
  UNIQUE (practice_id, starts_at)
);
```

Look at the last line. The most important requirement, "never twice", is now guaranteed by **one line** in the database, whatever happens elsewhere. (A real one also needs a rule for cancelled bookings and for appointments of different lengths.) Good designs often have such a line. Look for it.

For each table, ask: by what will people search? Who writes? How fast does it grow?

## 5. The simplest version that works

```mermaid title="Version 1"
flowchart LR
  U["Browser"] --> A["One app"]
  A --> D[("One database")]
  A --> W["Worker:<br/>reminders"]
  W --> M["Email service"]
```

Follow **one request** all the way through, aloud: "The patient clicks on 9:30. The app inserts a row. If the time has just been taken, the database refuses it, and we show the free times again."

If you cannot tell the story without a gap, something is missing. And if this version already meets the numbers from step 3, that is a **result** and not a disgrace.

## 6. Where does it break?

Now attack your own design. Three rounds of questions:

**Load.** What if there are ten times as many? What becomes full first? Here: looking at free times on Monday morning.

**Failure.** Go from box to box: "What if this one is gone?"

| If this fails | Then |
|---|---|
| The app | Nothing works. So two of them |
| The database | No booking. A [replica](/en/databases/replication/) takes over |
| The email service | The reminder comes later. The worker tries again |

**Correctness.** What if something happens twice, late, or at the same time? The patient clicks twice. The practice changes its hours while somebody is booking.

## 7. Improve that, and say the price

For **each** weak point one measure, and never one without a weak point:

| Problem | Measure | Price |
|---|---|---|
| Many looks on Monday | Cache free times for 10 seconds | Somebody sees a time that has just gone. The booking notices it |
| The app fails | Two instances and a load balancer | More to operate, some money |
| Reminder lost | [Outbox](/en/backend/outbox-pattern/) | One table more, and rarely a double email |

The third column shows that you understand it. Every measure costs something: money, work, freshness or simplicity. If you cannot name the price, you do not know the measure well enough yet.

Then go back to step 6, until the remaining risks are acceptable. And **stop**. "We do not need this until …" with a number is the best end.

## How long for each step?

| Step | In 45 minutes | In a project |
|---|---|---|
| 1 and 2: Questions | 8 | Some conversations over days |
| 3: Numbers | 4 | One hour, with real data |
| 4: Interface and data | 8 | Half a day |
| 5: Simple version | 8 | Half a day |
| 6 and 7: Break and improve | 15 | Several rounds with others |
| Summing up | 2 | A [design document](/en/career/technical-design-document/) |

In a real project, there is one step more between 5 and 6: **build a small piece and measure**. Half a day with a test beats a week of discussion.

## Three sentences that always help

- "I assume that … If that is wrong, … changes." You make assumptions visible.
- "There are two ways. I take this one because …" You show a choice.
- "This breaks first at …" You know the limits.

## Common mistakes

- **Drawing before asking.**
- **Collecting requirements for ever.** Four sentences are enough to begin.
- **Naming a product instead of a task.** "Something that keeps messages safely" comes first, and "Kafka" comes later.
- **Improving everything equally.** The weakest point first.
- **Hiding the price.**

## Summary

- What, how well, how much, interface and data, simple version, weak points, improvement.
- Put the properties into an order. It decides in case of doubt.
- Look for the one line that guarantees the most important rule.
- Each additional part needs a reason, and has a price.
- Stop when the numbers are met.

## Check yourself

> [!QUESTION] You are asked for a design and nobody has mentioned numbers. What do you do?
>
> - [ ] Design for a billion users, to be safe
> - [x] Assume some, say them aloud, and ask whether they are about right
> - [ ] Leave numbers out
>
> An assumption that has been said aloud can be corrected. Without any, you do not know whether one server is enough.

> [!QUESTION] What is the third column, the price, good for?
>
> - [x] It shows what you give up for the improvement
> - [ ] It calculates the monthly bill
> - [ ] It decides which provider you take
>
> A cache makes things faster and shows older data. Whoever names both can decide whether it is worth it here.

> [!QUESTION] Your simplest version already meets all the requirements. What now?
>
> - [ ] Add a cache and a queue, so that it looks professional
> - [ ] Begin again from the start
> - [x] Look for failures and doubles, and otherwise leave it like that
>
> Load is only one of three questions. Failures and correctness still have to be checked. But parts without a reason only make it harder to operate.

> [!QUESTION] Which question belongs at the very beginning?
>
> - [ ] Which message broker do we use?
> - [x] What must never happen?
> - [ ] How many servers do we need?
>
> "No time is given away twice" shapes the data, the interface and the behaviour in a failure. The other two follow from later steps.

**Next:** step 3 more exactly, for when money depends on it: [Capacity Planning](/en/system-design/capacity-planning/).

**Read more:** Google's chapter on [designing large systems](https://sre.google/workbook/non-abstract-design/), with a worked example including numbers.
