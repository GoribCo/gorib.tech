---
title: "Security Risk: Decide What to Protect First"
description: "A scanner finds 1,400 problems, and you have two people. Red, yellow and green do not tell you where to begin. How to turn fear into scenarios, scenarios into estimates in money, and those into a decision."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, risk, planning, architecture]
draft: true
---

The scanner reports 1,400 findings, 212 of them "critical". The team has two people. They begin at the top. After three months, 160 are done, and everybody is exhausted. Then the company loses 40,000, through something that was in no scan: somebody called accounting, sounded like the boss, and asked for a transfer.

Security never has enough time. So the most important skill is not finding holes, but **choosing**. For that, you need a common language in which a hole in the code, a stolen laptop and a wrong transfer can be compared.

## What is a risk?

Not "SQL injection". That is a weakness. A risk is a small story with an end:

> **Who** does **what**, by means of **which weakness**, and **what does it cost us**?

- "Somebody from outside reads all customers' addresses through the search field. We have to report it, lose customers, and pay for help."
- "An employee leaves and still has access to the invoices three months later."

If you cannot tell the end, it may be a finding, but it is not yet a risk. This removes a large part of the 1,400: many are in programs that nobody can reach, or behind which there is nothing of value.

## First: what is worth something here?

Ask the people who run the business, not the scanner:

- What must not stand still for a day?
- What must nobody read? What must nobody **change**?
- What would be in the newspaper?
- What do we earn our money with, and what would an attacker earn money with?

The answers fit on half a page. Usually, there are five to eight things. For a shop: taking orders, paying, customer data, the bank account, the reputation. Everything else is less important, and may be protected less. That is the point.

## Collect scenarios

An hour, five people from **different** areas: operations, development, accounting, support, management. For each valuable thing: "How could we lose this?" Do not forget the dull ones:

| Scenario | Overlooked because … |
|---|---|
| Boss fraud and changed bank details | No code involved |
| Password used twice, stolen elsewhere | "Not our mistake" |
| Service provider is hacked, and has our data | It is outside |
| Somebody deletes by mistake | Not an attack |
| A single person knows the only password | They are nice |
| Ransomware | Everybody thinks: others |

More methods are in [Threat Modelling](/en/security/threat-modelling/). For a system, that is the right one. Here it is about the whole company.

## Why the coloured matrix deceives

```text
             light   medium   heavy
likely       yellow  red      red
possible     green   yellow   red
unlikely     green   green    yellow
```

Everybody knows it, and it feels like an answer. But:

- "Likely" means once a month for one person and once in ten years for another.
- "Heavy" is 10,000 for development and 5 million for management.
- Everything that is discussed ends up in the middle, in yellow.
- You cannot add colours. Are three yellows worse than one red?
- And it does not say how much money a protection may cost.

As a drawing for a first conversation, it is fine. Do not use it for deciding.

## Estimate with ranges

"But we have no numbers!" You have more than you think, and you only need **ranges**. For each scenario, three questions:

1. How likely in a year? (Not "possible", but "about 1 in 20".)
2. If it happens: what does it cost if it goes lightly?
3. And if it goes badly? (So that you would only be surprised in 1 of 20 cases.)

Let five people write **silently** first, then compare. If one says 5 % and one 50 %, ask why. That is the most valuable part of the hour: usually one of them knows something.

A few lines then calculate what this means:

```python title="risk.py"
import math, random

# (chance per year, damage if it goes lightly, damage if it goes badly): estimates by five people
risks = {"ransomware":     (0.05, 200_000, 3_000_000),
         "data leak":      (0.08,  50_000, 1_500_000),
         "stolen account": (0.40,   2_000,    60_000),
         "lost laptop":    (0.90,     500,     3_000)}

def one_year(chance, light, bad):
    if random.random() > chance: return 0
    middle, spread = math.log(light * bad) / 2, math.log(bad / light) / 3.29   # 90 % lie in between
    return random.lognormvariate(middle, spread)

random.seed(1)
print(f"{'':16}{'average year':>14}{'worst of 100 years':>21}")
for name, estimate in risks.items():
    years = sorted(one_year(*estimate) for _ in range(100_000))
    print(f"{name:16}{sum(years) / len(years):>14,.0f}{years[99_000]:>21,.0f}")
```

```text
                  average year   worst of 100 years
ransomware              52,959            1,500,054
data leak               38,056              902,930
stolen account           7,547               85,317
lost laptop              1,279                4,252
```

(The estimates are made up. Yours will be different.)

Read the two columns separately:

- **Average year:** the lost laptop happens almost every year, and still hardly costs anything. Ransomware happens rarely, and nevertheless is the most expensive on average.
- **Worst of 100 years:** can the company **survive** this? 1.5 million may be the end for a small company, even if it is unlikely. This is about existence, and not about averages.

The numbers are not exact. But they are **honestly inexact**, and that beats "red". Somebody can contradict: "Why only 5 %?" With a colour, nobody can.

> [!TIP]
> Give your estimators practice. Ask ten questions with known answers ("How long is the Nile? Give a range in which you are 90 % sure."). Almost everybody makes the ranges far too narrow in the first round. After half an hour, they are noticeably better.

## Four answers

For every risk, there are only four, and somebody has to **choose** one:

| Answer | Example |
|---|---|
| **Reduce** | Passkeys instead of passwords |
| **Avoid** | Do not store date of birth at all |
| **Pass on** | Payment by a provider. Insurance |
| **Accept** | Lost laptop: disk is encrypted, the rest is fine |

"Accept" is a good answer, if the **right person** says it: the one who also bears the damage, with a name and a date. Not the developer, and not you as the security person. You explain, the business decides.

What does not exist is the fifth, most frequent answer: say nothing, and hope.

## What brings the most?

Now compare measures by what they take away and cost. In the example:

- **Second factor for everybody:** 6,000 a year. Reduces *stolen account*, but also *ransomware* and *data leak*, since many attacks begin with a stolen password.
- **Protected backup, practised:** 8,000. Makes ransomware from a catastrophe into a bad week.
- **Repairing all 212 "critical" findings:** half a year of work for two people. Perhaps 15 of them are reachable from outside and lead to something valuable. **These 15** first.

It is always the same few measures that affect many scenarios. That is why almost every list of basic rules is similar: passkeys or a second factor, updates, backups, few rights, know what you have. Whoever has not done these does not need a detailed calculation.

```mermaid title="From 1,400 findings to ten tasks"
flowchart LR
  A["Findings<br/>1,400"] --> B["Reachable for<br/>an attacker?"] --> C["Leads to something<br/>valuable?"] --> D["Being exploited<br/>somewhere already?"] --> E["Ten tasks<br/>this month"]
```

For the third question, there are public lists, such as the *Known Exploited Vulnerabilities* from CISA. A "medium" weakness that is being exploited right now is more urgent than a "critical" one that nobody uses. ([Rate a Vulnerability](/en/security/rate-a-vulnerability/))

## Keep it alive

A list with at most ten to fifteen risks, on one page:

```markdown title="risks.md"
| Risk | Per year, worst | Answer | Who decides | Next step | Checked |
|---|---|---|---|---|---|
| Ransomware stops the shop | 53k, 1.5m | Reduce | Head of operations | Restore exercise in March | 2027-01 |
| Former employees keep access | 4k, 60k | Reduce | HR | Automatic since December | 2027-01 |
| Lost laptop | 1k, 4k | Accept | Head of IT | – | 2027-01 |
```

Every quarter for 30 minutes: what is new, what has been done, is the estimate still right? And after every incident, here or in a similar company: did we have that on the list?

A list with 200 risks is not read by anybody, and says that nobody has chosen.

## Common mistakes

- **Working through the scanner's list from top to bottom.**
- **Naming weaknesses** instead of stories with an end.
- **Colours without numbers.**
- **Only thinking of hackers**, and not of mistakes, fraud and service providers.
- **Security accepts risks** that belong to somebody else.
- **Waiting for exact numbers.**

## Summary

- A risk is a story: who, what, by which weakness, and what does it cost us?
- Begin with what is valuable to the business, not with findings.
- Estimate probability and damage as ranges, and look at the average **and** the worst case.
- Reduce, avoid, pass on or accept: somebody with a name decides.
- A few basic measures affect many risks. Do those first.

## Check yourself

> [!QUESTION] Which of these is described as a risk?
>
> - [ ] "SQL injection in the search"
> - [x] "Somebody reads all customers' addresses through the search, and we have to report it and lose customers"
> - [ ] "CVSS 9.8"
>
> The others are a weakness and a number. Only with the story and its consequences can it be compared with something else.

> [!QUESTION] A loss happens almost every year and costs 1,000. Another one has a probability of 5 % and costs up to 3 million. What do you look at?
>
> - [ ] Only at the first, as it is certain
> - [ ] Only at the average
> - [x] At the average and at whether the company would survive the worst case
>
> Small, frequent losses are part of the costs. A rare one can be the end, and therefore deserves protection, even if it is unlikely.

> [!QUESTION] Who may accept a risk?
>
> - [x] Whoever is responsible for the damage, with a name and a date
> - [ ] The security team
> - [ ] Whoever found it
>
> You explain and advise. The decision belongs to those who bear the consequences.

> [!QUESTION] What do you begin with, if there are 212 "critical" findings?
>
> - [ ] With the first in the list
> - [x] With those that can be reached from outside, lead to something valuable, or are being exploited right now
> - [ ] With all of them at the same time
>
> "Critical" describes how bad the weakness is in general. Whether it matters to **you** depends on where it is and what lies behind it.

**Next:** others have thought about this too, and made lists. [NIST CSF 2.0 and ISO/IEC 27001: What They Ask For](/en/security/nist-csf-and-iso-27001/).

**Read more:** the [FAIR Institute](https://www.fairinstitute.org/), about the best-known method for estimating security risks in money.
