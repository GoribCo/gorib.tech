---
title: "Explain Security Risk to Leaders"
description: "'We have 47 critical vulnerabilities, CVSS 9.8.' The room nods, and the budget goes to the new website. How to turn technology into a decision, in one page and ten minutes."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, communication, leadership, risk]
draft: true
---

You have eight minutes on the agenda, between the trade fair and the parking spaces. You show a chart: 47 critical vulnerabilities, last month 52. Somebody asks: "Is that good?" You explain CVSS. Six minutes are gone. "Thank you, keep us informed." The new website gets the money.

Nobody in the room was stupid, and nobody was uninterested. They simply did not hear what they were supposed to **decide**. For people who run a company, risk is everyday work: exchange rates, suppliers, lawsuits. They are often better at it than you are. They only need it in their language.

## What they want to know

Behind every question from the management is one of these:

1. What can happen to **us**?
2. How likely, and how bad, in **money and days**?
3. What are the **options**, and what do they cost?
4. What do **you** recommend?
5. What do you need **from me**, today?

If your page answers these five, you need no chart.

## Translate

| You say | They hear | Better |
|---|---|---|
| "RCE in the VPN gateway, CVSS 9.8" | Something technical | "Somebody from outside could get into the network. This is happening to other companies right now" |
| "We need MFA" | Another tool | "One stolen password is enough today to read all our mail. This costs 6,000 a year to change" |
| "Our backup is not immutable" | ? | "If we are blackmailed, the attacker can delete our backup too. Then we stand still for weeks" |
| "We are 62 % compliant" | Almost two thirds, good! | "We would lose the contract with X, since they require it from July" |

The pattern: **cause → event → consequence for the business**. No abbreviations. Try it out on somebody who does not work in IT. If they ask, "And then?", the consequence is still missing.

## One page

```markdown title="decision-backup.md"
# Decision: protect the backups against blackmail

**What can happen**
If attackers take over our network, they can delete our backups today.
We could then not deliver for about 3 to 5 weeks.

**How likely, how bad**  (estimated by five people, basis: appendix)
About 1 in 20 per year. Damage 0.2 to 3 million. We have reserves for 6 weeks.

**Options**
| | Cost per year | Time | What remains |
|---|---|---|---|
| A. Leave it | 0 | – | As above |
| B. Second, locked copy | 8,000 | 3 weeks | Standstill of about 4 days |
| C. B + second location ready to run | 90,000 | 6 months | Standstill of a few hours |

**Recommendation:** B now. C is not in proportion for us.

**We need today:** 8,000 and two people for three weeks.
The project "New reports" is delayed by this until 15 March.
```

Several things in it are intentional:

- **"Leave it" is an option.** It is honest, and shows the price of doing nothing.
- **C is there, so that B is not the maximum.** It shows that you weigh things up. Do not invent a silly option in order to look better. People notice.
- **What does not get done instead.** Every decision costs something else. Whoever conceals that is found out in the next meeting.
- **A recommendation.** "What do you think?" is the question to which you must have an answer.

## Ten minutes

- The first sentence is the decision: "I need a yes today for 8,000, so that a blackmailer cannot shut us down for weeks."
- Then **one** short story: a company like yours, in your industry, public. What happened, how long, what did it cost? Stories remain, numbers do not.
- The table. Then be **silent**.
- Questions are good. "How sure are you about the 1 in 20?" – "Not very. If it were 1 in 50, I would recommend the same, because we would not survive the worst case."
- Write down the decision, also a no. With a name and a date.

Talk to the two most important people **beforehand**, individually. In the meeting, nobody should be surprised. The person for the finances often finds the hole in your calculation, and it is better they do so on Tuesday.

```mermaid title="Most of the work happens before the meeting"
flowchart LR
  A["Finances:<br/>is the calculation<br/>right?"] --> D["Meeting:<br/>10 minutes"]
  B["Operations:<br/>is the damage<br/>realistic?"] --> D
  C["Who will be<br/>against it, and<br/>why?"] --> D
  D --> E["Decision,<br/>name, date"]
```

## Do not frighten

"If we don't do this, we are finished!" works once. The second time, you are the person who always shouts. Fear brings quick, bad decisions and tools that nobody needs.

Stay calm, and say good things too: "Here we are better than most. Here we have accepted something deliberately. And here is something that worries me." Whoever also gives the all-clear is believed when it is serious.

And never exaggerate a number. If somebody finds out **once**, they will no longer believe any.

## The regular report

Every quarter, one page. Not "47 vulnerabilities", but:

1. **The five largest risks**, with an arrow: larger, smaller, the same. Why?
2. **What has changed**, here and in the world?
3. **What we promised**, and whether we did it
4. **Four or five numbers** that mean something:

| Number | Why |
|---|---|
| Time until an urgent hole is closed | Shows whether we are fast enough |
| Last successful restore, and how long it took | Can we come back? |
| Share of logins with a second factor | The most frequent way in |
| Time until we notice a test attack | Would we see it? |
| Number of accepted risks past their date | Are we forgetting something? |

No number without a goal and without "and that is why we are doing …". And always the same ones, so that one sees a direction.

## If they say no

It happens, and sometimes it is **right**. They know things that you do not: next month, there may be no money for salaries. So:

- Ask what it depends on: money, time, doubts?
- Offer a smaller step. "Then just the second copy for the customer database, 1,500?"
- If it stays a no: "Understood. I'll write down that we accept the risk until June, and that you decided it. I'll bring it up again then." Friendly, without a threat. This is not covering yourself, but good order. Surprisingly often, somebody then has another think.

What you should not do: keep it to yourself and be annoyed. Or do it secretly.

## Trust comes earlier

The easiest time to get a budget is right after an incident. The best time to earn trust is long before:

- Get to know what the company earns money with, and what the management lies awake over.
- Help other departments with **their** goals. If security makes a large contract possible, tell that story.
- Deliver what you promised. Small things, on time.
- Practise an emergency with them once. After two hours of "The journalist is calling, what do you say?", nobody needs a chart any more. ([Prepare for a Serious Incident](/en/security/prepare-for-a-serious-incident/))

In more and more countries, the management is also **personally** responsible for security. ([Security Laws](/en/security/security-laws/)) Mention it once, factually. It is not a stick, but a reason why they want to understand it themselves.

## Common mistakes

- **Number of holes as the main message.**
- **No clear question** at the end.
- **Only one option**, or none that costs nothing.
- **Horror stories.**
- **Hiding uncertainty.** "About 1 in 20, but I'm not sure" is stronger than "4.7 %".
- **First contact in the meeting itself.**

## Summary

- Leaders decide about risks every day. Bring it in their language: event, money, days, options.
- One page: what can happen, how bad, three options including "leave it", recommendation, request.
- Clarify most of it beforehand in single conversations. In the meeting, the decision comes first.
- Stay calm and honest, also about uncertainty and good news.
- A no is written down too, with a name and a date to look at it again.

## Check yourself

> [!QUESTION] Which first sentence fits best in a management meeting?
>
> - [ ] "We have a CVSS 9.8 in our gateway"
> - [ ] "I'd like to begin with an overview of our tools"
> - [x] "I need a yes for 8,000 today, so that a blackmailer cannot stop us for weeks"
>
> Everybody immediately knows what it is about and what is wanted. Details follow if somebody asks.

> [!QUESTION] Why does "leave it as it is" belong among the options?
>
> - [x] It makes visible what doing nothing costs, and is sometimes the right choice
> - [ ] So that the table gets longer
> - [ ] So that nobody chooses it
>
> Not deciding is also a decision. Written down with its consequences, it becomes a deliberate one.

> [!QUESTION] Somebody asks: "How sure are you about the 1 in 20?" You are not sure. What do you say?
>
> - [ ] "Quite sure, it was calculated"
> - [x] "Not very, but even at 1 in 50, I'd recommend the same, because …"
> - [ ] "One can't estimate that"
>
> Honest uncertainty strengthens trust. What matters is whether it changes the decision, and that is exactly what you show.

> [!QUESTION] The management says no. What next?
>
> - [ ] Do it anyway
> - [ ] Be silent, and wait for the incident
> - [x] Offer a smaller step, and otherwise write down the accepted risk with a name and a date
>
> The decision belongs to them. But it should be a deliberate one that somebody looks at again.

**Next:** you can weigh up, design and explain. That is exactly what is asked in the conversation for this role. [The Security Architect Interview](/en/career/security-architect-interview/).

**Read more:** the [Board Toolkit](https://www.ncsc.gov.uk/collection/board-toolkit) of the British NCSC, written for managers. It shows you which questions they learn to ask.
