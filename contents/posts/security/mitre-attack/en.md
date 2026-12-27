---
title: "MITRE ATT&CK: Know How Attackers Work"
description: "Attackers have habits. A free map lists them, with 15 goals and hundreds of ways. How to read it, how to compare it with your own defence in an afternoon, and why 100 % coverage is a bad goal."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, detection, attack, threat-intelligence]
draft: true
---

"Are we protected against hackers?" asks the manager. How do you answer? You have a firewall, antivirus software, a second factor. But against **what** does each help? And what is not covered by any of them?

Attackers are people with work routines. They use what worked last time. And since many of these routines have been observed, somebody has collected them: *MITRE ATT&CK*, a free map of what attackers really do after they have a goal. It makes "protected against hackers" into questions that one can answer.

(To learn how attackers think in general, begin with [Think Like an Attacker](/en/security/think-like-an-attacker/).)

## How it is built

- **Tactic:** the **goal** of a step. Why do they do it? ("Get passwords")
- **Technique:** the **way**. How? ("Read them from the browser")
- **Procedure:** an observed case. ("Group X did it with tool Y")

For companies (*Enterprise*), there are currently 15 tactics (version 20, from October 2026). In the order in which they often come:

```mermaid title="The goals, shortened to a story"
flowchart LR
  A["<b>Prepare</b><br/>Reconnaissance,<br/>Resource<br/>Development"] --> B["<b>Get in</b><br/>Initial Access,<br/>Execution"] --> C["<b>Stay and grow</b><br/>Persistence,<br/>Privilege Escalation,<br/>Stealth, Defense<br/>Impairment"] --> D["<b>Look around</b><br/>Credential Access,<br/>Discovery,<br/>Lateral Movement"] --> E["<b>Reach the goal</b><br/>Collection, Command<br/>and Control,<br/>Exfiltration, Impact"]
```

If you know an older version: the earlier tactic *Defense Evasion* was divided into two, *Stealth* (not being noticed) and *Defense Impairment* (switching off the protection). The map changes about twice a year.

Every technique has a number. `T1566` is phishing, and `T1566.002` is phishing with a link. This sounds like bureaucracy, but it is the greatest benefit: two people from two companies mean **exactly the same thing**.

There are maps of their own for mobile devices and for industrial plants. And for attacks on AI systems, there is a sister with the same structure, *MITRE ATLAS*.

## Read an incident with it

An example, as it happens often:

| What happened | Tactic | Technique |
|---|---|---|
| Mail with a link to a false login page | Initial Access | Phishing (T1566) |
| Login with the stolen password | Initial Access | Valid Accounts (T1078) |
| A rule in the mailbox hides answers from the bank | Stealth | Email Hiding Rules (T1564.008) |
| Searches the mailbox for "invoice" | Collection | Email Collection (T1114) |
| Sends a customer new bank details | Impact | Financial Theft (T1657) |

Look at which steps are there: **five places** at which you could have noticed something. The defenders do not have to stop everything. The attacker has to get through all the steps, and you only have to notice **one**.

And no virus anywhere. Nothing for the antivirus software. Many attacks today consist only of a valid login and normal functions. That is why the question "Which techniques?" is better than "Which malware?"

## Comparing in an afternoon

You do not go through all the techniques (there are over 200, plus more than 400 variants). Instead:

**1. Who is interested in us?** A small shop: criminals who want money, not a secret service. Look at reports of attacks on companies **like yours**. Many of the yearly reports from security companies name the ATT&CK numbers.

**2. Choose 10 to 15 techniques** that occur there again and again. For ordinary companies, these are almost always:

- Phishing, and login with stolen passwords (T1566, T1078)
- Holes in something that can be reached from outside (T1190)
- Trying out passwords (T1110)
- Scripts and command line (T1059)
- Creating additional accounts or keys (T1136, T1098)
- Switching off protection (tactic *Defense Impairment*)
- Moving on with remote access (T1021)
- Copying data to a cloud storage (T1567)
- Encrypting everything (T1486)

**3. Three questions for each**, honestly:

| Technique | Do we prevent it? | Would we **notice** it? | Tried out? |
|---|---|---|---|
| Stolen password | Passkeys: yes | Login from a new country: yes | Yes, in May |
| Additional key in the cloud | Forbidden: yes | Alarm: yes | **No** |
| Copying to a cloud storage | No | **No** | No |
| Rule in the mailbox | No | **No** | No |

There is your work for the next quarter. The free *ATT&CK Navigator* paints this as a coloured map, which management also understands.

## Try it out

"Would we notice it?" is a claim, until somebody does it. For each technique, there are small, harmless tests, for example in the open collection *Atomic Red Team*: a command that does exactly this one thing. In a **test environment**, or announced and agreed on.

Then look: did something appear in the log? Did an alarm come? Did somebody react? Often it stops at the first: the log was never switched on.

If attackers and defenders do this **together**, on one screen, it is called *purple teaming*: "I'm doing T1098 now. Do you see anything?" – "No." – "Now?" – "Yes, but no alarm." One such afternoon brings more than a report with 80 pages.

> [!IMPORTANT]
> Only on systems that belong to you, or for which you have written permission. ([Security Practice and the Law](/en/security/security-practice-and-the-law/))

## What the map does not do

- **100 % is not a goal.** Some techniques are simply normal functions. "Reads files" cannot be prevented. And a green box only says that **one** variant is recognised.
- It shows what **was observed and published**, not everything that exists.
- It does not say what is likely or expensive for you. For this, you need your [risks](/en/security/security-risk/).
- It only begins to help when the basics are there. Without a second factor, updates and backups, colouring in a map is a way of avoiding work.

And be careful with products: "covers 98 % of ATT&CK". Ask which techniques **for you**, how, and with how many false alarms.

## For different people

- **Developers:** which techniques aim at my app? T1190, T1078, T1552 (passwords in files). What do I have to write to the [log](/en/security/security-logging/) for this?
- **Operations:** what would I see if somebody does T1098 in our cloud?
- **Analysts:** what usually comes **next**? After "Discovery" comes "Lateral Movement". So look there.
- **Management:** the coloured map, before and after.

There is also a counterpart: *D3FEND*, a map of the defences, that refers to ATT&CK.

## A start for this week

1. Read the last incident, yours or a public one, and write the techniques next to it.
2. Ask at each step: would we have seen it?
3. Take **one** no. Switch on the log, build an alarm, try it out.
4. Next week, the next one.

After half a year, that is 25 steps, all tried out. Few companies can say that.

## Common mistakes

- **Wanting to cover everything.**
- **Colouring in without trying it out.**
- **Only looking at malware**, and not at normal functions in the wrong hands.
- **The numbers as an end in themselves**, in reports that nobody understands.
- **Testing in production without an agreement.**

## Summary

- ATT&CK collects what attackers really do: goals (tactics) and ways (techniques), with fixed numbers.
- An attack is a chain. You only have to notice one link.
- Choose the 10 to 15 techniques that affect companies like yours.
- For each: do we prevent it, would we notice it, have we tried it?
- It is a map and not a risk assessment. 100 % is not a goal.

## Check yourself

> [!QUESTION] What is the difference between a tactic and a technique?
>
> - [ ] A tactic is more dangerous
> - [x] The tactic is the goal of a step, the technique the way there
> - [ ] They are two words for the same thing
>
> "Get login data" is a goal. Phishing, trying out passwords or reading the browser's memory are ways.

> [!QUESTION] An attacker needs eight steps to get to your data. How many do you have to notice?
>
> - [ ] All eight
> - [ ] The first one in any case
> - [x] At least one, early enough
>
> This is the advantage of the defenders. So distribute your attention along the chain, instead of putting everything into the first door.

> [!QUESTION] A product promises "98 % coverage of ATT&CK". What do you ask?
>
> - [x] Which techniques matter to us, how it recognises them, and how many false alarms there are
> - [ ] When it will be 100 %
> - [ ] Whether it also exists in blue
>
> The share says little. A single variant is enough for a tick, and many techniques do not concern you at all.

> [!QUESTION] The table says that you would notice new keys in the cloud. What is missing?
>
> - [ ] A nicer colour
> - [x] The test: create one and see whether the alarm arrives
> - [ ] Nothing
>
> Logs are switched off, rules contain typing mistakes, messages end up in a channel that nobody reads. Only trying it out shows it.

**Next:** you know what to look for. How do you build something that sees it? [Design Detection and Security Monitoring](/en/security/detection-and-monitoring/).

**Read more:** [MITRE ATT&CK](https://attack.mitre.org/), with the complete map, all groups and countermeasures.
