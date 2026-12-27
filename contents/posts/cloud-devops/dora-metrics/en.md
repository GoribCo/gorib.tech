---
title: "DORA Metrics: Measure Delivery Without Blaming People"
description: "Five numbers that show how well a team delivers software, a script that calculates them, and the way they do damage when they become a target."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, metrics, teamwork, releases]
draft: true
---

"We are too slow." The sentence is said in every company, and nobody can prove it. So somebody begins to count: lines of code, tickets, commits per person. After a month, there are more commits, smaller tickets, and nothing has become faster.

You get what you count. So count something that is worth having. The research group **DORA** has been investigating for more than ten years what distinguishes teams that deliver well. It has found a few numbers that belong together, and that are hard to cheat.

## The five numbers

| | Question |
|---|---|
| **Throughput** | |
| Change lead time | How long from the commit to production? |
| Deployment frequency | How often do we release? |
| Failed deployment recovery time | How long until a failed release is repaired? |
| **Stability** | |
| Change fail rate | What share of the releases causes a problem that needs intervention? |
| Deployment rework rate | What share of the releases was unplanned, because something had to be repaired? |

(In older texts, there are four, and the repair time is called MTTR. The fifth was added in 2024.)

The most important finding is this: **fast and stable are not opposites.** The teams that release often tend to be the ones with fewer failures. The reason is the size: a small change is quickly read, quickly tested, and when it breaks something, you know at once what it was.

```mermaid title="Small steps make both better"
flowchart LR
  A["Small changes"] --> B["Easy to review<br/>and to test"] --> C["Fewer failures"]
  A --> D["Often live"] --> E["Cause found quickly"] --> F["Short repair"]
  C --> A
  F --> A
```

## Calculate them

You do not need a product for this. A list of the releases is enough:

```json title="deploys.json"
[
  { "commit": "2027-03-01T09:10", "live": "2027-03-01T11:30", "failed": false },
  { "commit": "2027-03-01T15:00", "live": "2027-03-02T10:00", "failed": false },
  { "commit": "2027-03-02T13:00", "live": "2027-03-02T16:20", "failed": true, "fixed": "2027-03-02T16:55" },
  { "commit": "2027-03-02T16:30", "live": "2027-03-02T16:55", "failed": false, "unplanned": true },
  { "commit": "2027-03-03T08:00", "live": "2027-03-04T14:00", "failed": false },
  { "commit": "2027-03-04T10:00", "live": "2027-03-05T09:30", "failed": false }
]
```

```js title="dora.js"
import { readFileSync } from 'node:fs'

const deploys = JSON.parse(readFileSync(new URL('./deploys.json', import.meta.url)))
const hours = (from, to) => (new Date(to) - new Date(from)) / 36e5
const median = list => { const s = [...list].sort((a, b) => a - b), m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const failed = deploys.filter(d => d.failed)

console.log({
  deploymentsPerWorkingDay: deploys.length / 5,
  leadTimeHours: +median(deploys.map(d => hours(d.commit, d.live))).toFixed(1),
  changeFailRate: `${Math.round(100 * failed.length / deploys.length)} %`,
  recoveryMinutes: Math.round(60 * median(failed.map(d => hours(d.live, d.fixed)))),
  reworkRate: `${Math.round(100 * deploys.filter(d => d.unplanned).length / deploys.length)} %`,
})
```

```text
{
  deploymentsPerWorkingDay: 1.2,
  leadTimeHours: 11.2,
  changeFailRate: '17 %',
  recoveryMinutes: 35,
  reworkRate: '17 %'
}
```

Notes:

- The **median**, and not the average. One change that lay around for three weeks would otherwise distort everything.
- For the lead time, take the first commit of the change. If you only count from the merge, you do not see the waiting for the review, and that is often the longest part.
- `failed` needs a clear rule. For example: "a rollback, a hotfix, or a disruption for users". Write it down, and do not change it.
- With six releases, 17 % is **one** failure. Look at months, and not at weeks.

The data come from the pipeline (when was which commit live?) and from the list of incidents.

## What do you do with it?

The number itself is not the interesting part. The question behind it is.

**Lead time 11 hours: where does it go?** Take five changes, and write down each step:

```text
writing             3 h
waiting for review  6 h    ← here
review              0.3 h
CI                  0.4 h
waiting for release 1.5 h
```

Working faster would bring nothing here. Agreeing that a review comes [within half a day](/en/career/code-review/) would. Usually, the time is in the **waiting**, and not in the work.

| Sign | Often the reason |
|---|---|
| Long lead time | Large changes, waiting for a review, a slow CI |
| Rare releases | Fear, work by hand, fixed dates |
| Many failures | Large packets, tests that do not find what matters |
| Slow repair | No quick way back, nobody notices it |

Then **change one thing**, and look after a few weeks at whether something moves.

## How it becomes damage

Goodhart's law: *when a measure becomes a target, it stops being a good measure.*

- **"Every team must release five times a day."** Then people release five times a day, empty changes too.
- **A ranking of the teams.** A team with a mobile app cannot release as often as one with a website. They are not comparable.
- **Per person.** These are numbers of a **system**: tests, pipeline, structure, agreements. One person alone cannot change them. Whoever is measured by them hides failures, and then you know nothing any more.
- **In the bonus.** Then the change fail rate falls to zero, because nobody reports anything any more.

So the rules that make it work:

1. The team sees its **own** numbers, and first.
2. They are compared with the team's own past, and not with others.
3. No number is looked at alone. Speed without stability is worth nothing, and the other way round.
4. A failure is a question to the system. See [Blameless Postmortems](/en/cloud-devops/blameless-postmortems/).
5. Above it is the question whether the right thing is being built at all. Delivering quickly what nobody needs is no success.

## What about AI assistants?

If code is written faster, more of it arrives at the review, the tests and the release. If these are slow, the queue there becomes longer. That is a good reason to look at **all** the numbers: a tool can speed up one step and slow down the whole. Look at whether the changes become larger, and whether the fail rate rises.

## Which numbers are good?

DORA publishes groups each year, from "low" to "elite". Do not stare at them. More useful is a simple picture of where you are heading:

- A change is live **within a day**.
- A release is **so boring** that nobody has to take part in it.
- If something breaks, the way back takes **minutes**.

If that is true, the exact number does not matter.

## A beginning for this week

1. Write down the last 20 releases, with time and result. By hand, in a table.
2. Calculate the five numbers.
3. Talk for half an hour in the team: does this fit with how it feels? What takes the longest?
4. Choose **one** thing.
5. Look again in six weeks.

And ask the team, not only the pipeline: "What stops you the most at work?" The answer is often more exact than any number.

## Common mistakes

- **First buy a dashboard, then think about what for.**
- **Counting commits, lines or tickets.**
- **Looking only at speed.**
- **Changing the definition when the number is unpleasant.**
- **Collecting, and changing nothing.**

## Summary

- Five numbers: lead time, frequency, repair time, fail rate, rework.
- Speed and stability go together, because small changes help both.
- Calculate them from a simple list, with the median.
- They belong to the team and not to persons, and never into a bonus.
- The number shows where to ask. The improvement comes from the answer.

## Check yourself

> [!QUESTION] A team wants fewer failures, and therefore releases only once a month. What is likely?
>
> - [ ] Fewer and smaller failures
> - [x] Larger packets, in which the cause is harder to find
> - [ ] A shorter lead time
>
> A month of changes goes live at once. When something breaks, 60 changes are suspects, instead of one.

> [!QUESTION] The lead time is 3 days, and 2 of them are waiting for a review. What helps most?
>
> - [ ] Faster computers for the CI
> - [ ] Writing code faster
> - [x] Smaller changes and a fixed time for reviews
>
> One improves where the time is lost. Everything else shortens a part that hardly matters.

> [!QUESTION] The change fail rate goes into the assessment of employees. What happens?
>
> - [x] Failures are no longer reported
> - [ ] The quality rises permanently
> - [ ] Nothing
>
> Everybody protects themselves. The number becomes beautiful and worthless, and you no longer learn from failures.

> [!QUESTION] Why the median, and not the average, for the lead time?
>
> - [ ] It is easier to calculate
> - [x] Single extreme values do not distort it
> - [ ] It is always smaller
>
> One change that lay around for weeks pulls the average far up. The median shows what a typical change experiences.

**Next:** to repair quickly, you have to see what is happening. [OpenTelemetry in Practice](/en/cloud-devops/opentelemetry-in-practice/).

**Read more:** DORA's own guide to [the metrics](https://dora.dev/guides/dora-metrics/).
