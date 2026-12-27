---
title: "Break a Vague Problem into Parts You Can Build"
description: "'Make our deliveries more punctual.' There is nothing in this sentence that you could program. Six steps from a wish to something that somebody can use on Friday."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, problem-solving, planning]
draft: true
---

"Our deliveries are too often late. Can you do something about that with AI?" The managing director looks at you. There is nothing in this sentence that you could program. Whoever now says "Sure, we'll build a prediction!" has already lost: they have found a solution before there was a problem.

Breaking down (*decomposition*) is the most important technical skill of an FDE. It is also a separate round in most interviews. And it is a craft, with steps that you can practise.

## Six steps

```mermaid title="From a wish to Friday"
flowchart LR
  A["1. What<br/>number should<br/>change?"] --> B["2. What does<br/>it consist of?"] --> C["3. Where is<br/>the loss?"] --> D["4. Who would<br/>do what<br/>differently?"] --> E["5. Smallest<br/>useful piece"] --> F["6. Riskiest<br/>question first"]
```

### 1. Which number should change?

"More punctual" means something different for everybody. Ask until there is a number:

- What is "late"? One minute, or one day? Promised to whom?
- How often is it today? Where does the number come from?
- What would be good? And what is it worth to you?

> Late = more than 30 minutes after the promised time. Today 18 % of 400 deliveries a day. Goal: under 10 % by autumn. Each late one costs about 12, because the customer calls and somebody drives again.

18 % of 400 = 72 a day × 12 = 864 a day. Now you know how much effort is appropriate. (Invented numbers. The way is what matters.)

### 2. What does it consist of?

Divide the problem into parts that **together result in the whole** and do not overlap. For a process, follow the path:

> Late because …
> (a) the order was released late
> (b) loaded late
> (c) the route was badly planned
> (d) delayed on the way
> (e) nobody was there, second attempt
> (f) the promised time was unrealistic from the beginning

The sixth is one that is often forgotten: **the promise itself**. If sales promise "by 10 o'clock" to everybody, no route planning will help.

Test: is there a late delivery that does not fit in anywhere? Then a part is missing.

### 3. Where is the loss?

Do not guess. Take **50 real late cases**, and sort them, half a day with somebody who knows about it:

| Reason | Of 50 |
|---|---|
| (f) Promise unrealistic | 19 |
| (b) Loaded late | 14 |
| (e) Nobody there | 9 |
| (d) On the way | 5 |
| (c), (a) | 3 |

The managing director thought of traffic. This is five out of fifty. The two largest are the promise and the loading. A wonderful AI for route planning would have changed three cases.

These 50 cases are the most valuable half day of the whole project. No data? Then collect them for a week, by hand, on paper. This is allowed, and often better than what is in the system.

### 4. Who would do what differently?

Software changes nothing by itself. Somebody has to **decide or do** something differently. For each of the large parts:

> **Who** sees **what**, **when**, and does **what** differently?
>
> - Sales sees, while on the phone, which time is realistic for this address, and promises that one.
> - The shift leader sees at 5:30 which three trucks are in danger of being late, and brings somebody over.

If you cannot complete this sentence, it is not a function yet, but a report that nobody reads. "A dashboard for deliveries" fails this test. "The shift leader sees at 5:30 …" passes it.

### 5. The smallest useful piece

Now cut. **Lengthwise and not crosswise**: not first the database, then the interface, but a thin slice through everything that already helps somebody.

| Version | What | Days |
|---|---|---|
| 0 | A list by hand: average time per area, printed, next to the phone in sales | 1 |
| 1 | A page: enter address → realistic time, from the last 90 days | 5 |
| 2 | Built into the order form | 8 |
| 3 | Takes weather and weekday into account | ? |

Version 0 is no joke. It costs one day, and shows by Friday whether sales will use realistic times **at all**. Perhaps the real reason is that they are praised for quick promises. Then you would have built version 2 in vain.

A question that helps: "If we had to stop after this piece, would it have been worth it?" If yes, it is well cut.

### 6. The riskiest question first

Each plan is based on assumptions. Write them down, and sort them by "How bad if it is wrong?" and "How unsure am I?":

> 1. The times of the last 90 days are recorded reliably. ← **check today**, one query
> 2. Sales will promise later times. ← version 0 shows it
> 3. Customers accept 14:00 instead of 10:00. ← ask ten
> 4. We get access to the order form. ← ask IT, takes long, **begin now**

Do the uncertain things first, and not the easy ones. Everybody likes to begin with the login page, because they know how to do it. If the project fails, then because of number 1 or 2.

## On one page

```markdown title="punctual-deliveries.md"
**Goal:** late deliveries from 18 % to under 10 % by autumn
**Found:** 19 of 50 because of unrealistic promises, 14 because of loading, 5 because of traffic
**First piece:** sales sees a realistic time for each address, by 24 May
**We recognise success by:** share of promises before the realistic time falls from 60 % to 20 %
**Not now:** route planning, traffic, app for drivers
**Uncertain:** quality of the time data (result on Wednesday)
**We need:** read access to deliveries, one contact person in sales
```

Note the fourth line: a **near** number that already moves after a week. The large one (18 %) reacts slowly, and to many things. You need both.

And "Not now" is the most important line for peace in the project. It says: heard, not forgotten, decided.

## Other ways to cut

The path (as above) fits processes. For other problems:

- **By groups:** "Customers are cancelling." Which ones? New or old, large or small? Often one group makes up most of it.
- **By calculation:** revenue = visitors × share who buy × amount. Which factor has fallen?
- **By decision:** "We need better data." Which three decisions do you make every week, and what do you lack for them?
- **By certainty:** what can be decided by a rule, what needs a person, what lies in between?

Try two. If both point to the same place, you can be fairly sure.

## Practise: ten minutes a day

Take a wish like this, and go through the six steps on paper:

- "Our employees can't find anything on the intranet."
- "The waiting times in our surgery are too long."
- "We throw away too much food."

Set a clock. After ten minutes, you should have: a number, parts, a suspicion with "I would check this by …", and a first piece for one week. After ten of these, you will automatically hear the next vague sentence differently.

## Common mistakes

- **A solution in the first five minutes.**
- **Believing the boss's suspicion** without looking at 50 cases.
- **Dividing by technology**: database, API, interface.
- **A dashboard as an answer** to everything.
- **Beginning with the easy part.**
- **No "Not now".**

## Summary

- Turn the wish into a number: what, how much today, what goal, what is it worth?
- Divide it into parts that make up the whole, and count with real cases where the loss is.
- Complete the sentence: who sees what when, and does what differently?
- Cut a thin slice that already helps somebody, even if it is a printed list.
- Clarify the riskiest assumption first, and write down what you do not do now.

## Check yourself

> [!QUESTION] The managing director suspects traffic. What do you do before you plan anything?
>
> - [ ] Look for a provider of traffic data
> - [x] Sort 50 real late deliveries by reason
> - [ ] Ask the drivers for their opinion about it
>
> In the example, traffic was 5 of 50. Half a day of sorting saved months of work in the wrong place.

> [!QUESTION] Which first piece is best cut?
>
> - [x] Sales sees a realistic time for an address, from old data
> - [ ] The complete database for all later functions
> - [ ] The interface of all pages, still without data
>
> It is small, goes through all the layers and already helps somebody. The other two only become useful when something else is finished.

> [!QUESTION] "A dashboard with all delivery data." Why does this idea fail the test in step 4?
>
> - [ ] Dashboards are technically difficult
> - [ ] There are too many data
> - [x] It does not say who does what differently because of it
>
> Without a decision that changes, it stays a nice picture. "The shift leader sees at 5:30 which trucks are in danger" says who acts.

> [!QUESTION] You need access to a foreign system, and are not sure whether the times in it are right. The login page would be quickly done. What first?
>
> - [ ] The login page, for a quick success
> - [x] Request access, and check the times with one query
> - [ ] Everything in parallel, with the same priority
>
> If the times are wrong, the whole plan collapses. You want to know this on day 1, and not after the login page is beautiful.

**Next:** there is a first piece. But should it be AI at all? [Should This Be AI? Choose Problems That Fit](/en/ai/should-this-be-ai/).

**Read more:** Basecamp's free book [Shape Up](https://basecamp.com/shapeup) on cutting work so that it fits into a fixed time.
