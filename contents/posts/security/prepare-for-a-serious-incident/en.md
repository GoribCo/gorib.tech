---
title: "Prepare for a Serious Incident"
description: "Somebody is in your network, and is possibly reading along in the chat. What is different from an ordinary failure, what has to be decided beforehand, and which seven things must be ready in a folder."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, incident-response, planning, leadership]
draft: true
---

Tuesday, 16:40. A server that has nothing to do with the outside is sending data to an unknown address. Somebody writes in the general chat: "I think we've been hacked???" In the next ten minutes, three people restart servers, one deletes a suspicious file, one informs a customer, and nobody writes anything down. The attacker, who is reading the chat, creates two more ways in.

Everybody meant well. With an ordinary failure, that would even be partly right. With an attack, the rules are **different**, and nobody learns them at 16:40.

The basics (roles, communication, record) are in [Incident Response](/en/cloud-devops/incident-response/). Here is what is added when a **person** is behind it.

## What is different?

| Failure | Attack |
|---|---|
| Nobody is acting against you | Somebody reacts to what you do |
| Restarting often helps | Restarting destroys traces in memory |
| Repair as quickly as possible | First understand how far they have got, then all at once |
| Talk openly in the chat | The chat may be known to them |
| Over when it runs again | Over when you know that they are **out** |
| Customers are informed | There are legal deadlines, evidence, police |

The fourth row surprises most people. If an administrator account was taken over, the attacker can read mail and chat. So you need a second way to talk, **prepared**.

## Seven things that must be ready

Not in the wiki, which may be locked or being read. But printed and in a second place:

1. **Names and phone numbers.** Who leads? Who decides about switching off? Deputies.
2. **A second channel.** A group in a different messenger or a phone conference, with accounts that do not depend on the company login.
3. **Help from outside**, with a contract signed **beforehand**: a company for forensics, a lawyer. In the middle of an emergency, a new contract takes days. If you have cyber insurance: its number, and what it demands. Many prescribe whom you may call.
4. **Permission.** "The on-call lead may switch off the shop, without asking, up to 4 hours." Signed by the management.
5. **Deadlines:** which authorities, which customers, how quickly? A table. ([Privacy Laws](/en/security/privacy-laws/), [Security Laws](/en/security/security-laws/))
6. **Templates** for texts: to employees, customers, authorities. With gaps.
7. **Emergency access** and an overview of the systems.

And technically: logs for at least 90 days, **outside** the affected systems. Without them, nobody can answer the most important question: since when, and what did they take?

## The first hour

```mermaid title="Not everything at once, and not everybody everything"
flowchart TB
  A["1. Is it real?<br/><i>second person looks</i>"] --> B["2. Somebody leads,<br/>second channel"]
  B --> C["3. Is damage happening<br/>right now?"]
  C -->|"yes: data flowing out,<br/>encryption running"| D["Isolate at once"]
  C -->|"no"| E["Watch and understand<br/>quietly, prepare"]
  D --> F["4. Save evidence"]
  E --> F
  F --> G["5. Who has to know,<br/>until when?"]
```

**Isolate, do not switch off.** Separate from the network, but leave it running: what is in memory (programs, keys, connections) is gone after switching off. In the cloud: a network group that lets nothing through, and a copy of the disk. For ransomware that is just running, an exception applies: if you cannot separate it, then pull the plug.

**One person writes.** Time, what, who, why. By the minute. This list becomes the report, the evidence and the lesson.

**Say little, and only what is certain.** "We have noticed unusual activity and are investigating" is true. "No customer data is affected" is a sentence that comes back after three days.

## The difficult moment: when to throw them out?

You find one access. If you lock it at once, the attacker knows that you know, and uses the second, which you have not found. So first ask: how did they get in? Which accounts, machines, keys? Which ways did they leave for themselves?

Then **everything at once**, in a planned hour: lock accounts, replace keys, close ways in, end sessions, close the original hole. Afterwards, watch very carefully: do they come back?

But you cannot wait for ever. If data is flowing out right now, stop that first. How to weigh it up depends on the case, and that is why there is **one** person who decides, with advice from experts. Write the reason in the record.

### Evidence

- Copy, and work on the copy. Calculate a hash value, write down who had it when.
- Save logs **before** they are overwritten.
- Do not "clean up" with a virus scanner before the copy is made.
- Whoever needs it later: police, insurance, court, yourselves.

## People

- **Shifts.** Such a case takes days or weeks, not hours. After 10 hours, somebody makes the mistake that makes everything worse. Two teams, a fixed handover, food.
- **Somebody for communication**, so that those who are searching have peace.
- **Employees** learn it from you, and not from the press: what do we know, what should you do, who may speak to the outside?
- **No search for a guilty person.** If the person who clicked on the link is afraid, they will not tell you that they also entered the password.
- And the management does not sit on the shoulder of the technicians. It gets a report at fixed times, every two hours for example.

## Informing the outside

The most frequent question: "Do we have to say it?" Often the law answers it, with short deadlines. Under the GDPR, for example, 72 hours to the authority, from becoming aware, if there is a risk for people. You do not need to know everything by then. An early, honest first report with "will follow" is better than a perfect one that is late.

Good messages to customers have four parts:

1. **What** happened, in simple words
2. **What it means for you**, which data
3. **What you should do now**
4. **What we are doing**, and when we will speak again

What people do not forgive is less the attack than the feeling of having been lied to. "Security is our top priority" in the first sentence creates exactly this feeling.

## Practise

Twice a year, two hours, with everybody named in the plan, **including management and communication**. Somebody tells a story in stages:

> 09:00 A customer writes that their data is for sale on a forum, with a sample.
> 09:20 The sample is real. It contains a field that only exists since October.
> 09:40 A journalist calls. She wants a statement by noon.
> 10:00 You find out that a former employee still has a valid key.
> 10:15 The person responsible for the cloud cannot be reached.

At every stage: **who does what, now?** Not "we would probably". Who calls? Do you have the number? Try it.

You will find three things that do not exist: a number, a permission, a log. Get them, and practise again half a year later, with a different story.

## Afterwards

The review is like a [postmortem](/en/cloud-devops/blameless-postmortems/), with additional questions:

- How did they get in, and is the way closed **everywhere**, not only there?
- When could we have noticed it at the earliest? Which log, which rule was missing?
- How long until somebody decided? What was missing for that?
- Which part of the plan did nobody use?

And then really do it, with names and dates. In the first weeks after an incident, there is money and attention. After three months, not any more. Use this time for the two or three large things that have been on the list for years.

## Small company, no security team?

A page is enough: whom do we call (forensics, lawyer, insurance, police), who decides, a messenger group, the emergency access, where are the backups, what are the deadlines? One afternoon, once a year. Most companies that were attacked did not have this page.

In many countries, there is also an official place that helps for free. Look up its number **today**.

## Common mistakes

- **Discussing it in the normal chat.**
- **Restarting and deleting**, so that the traces are gone.
- **Locking the first access**, and warning the attacker.
- **Saying "No data is affected"** before you know it.
- **Looking for experts only when it burns.**
- **The plan lies on the encrypted server.**

## Summary

- With an attack, somebody reacts to you. Talk through a second channel, and do not act hastily.
- Seven things have to be ready beforehand: people, channel, outside help, permission, deadlines, templates, access.
- Isolate instead of switching off, save evidence, write down everything.
- First understand how far they have got, then throw them out in one go. Stop data that is flowing out at once.
- Practise with management twice a year, and use the time afterwards for the large repairs.

## Check yourself

> [!QUESTION] You suspect that an administrator account was taken over. Where do you discuss what to do?
>
> - [ ] In the general chat, so that everybody knows
> - [x] In a prepared second channel, independent of the company login
> - [ ] By email to all administrators
>
> The attacker can probably read everything that this account can read. If they see your plan, they act before you.

> [!QUESTION] A server is suspicious. Data is not flowing out at the moment. What do you do with it?
>
> - [x] Separate it from the network, leave it running, and make a copy
> - [ ] Restart it
> - [ ] Reinstall it immediately
>
> In memory there may be programs and keys that exist nowhere on the disk. After a restart, they are gone.

> [!QUESTION] You have found one of the attacker's accounts. Why not always lock it immediately?
>
> - [ ] Locking is not allowed
> - [ ] It costs too much
> - [x] They notice it and use other ways in that you do not know yet
>
> Better to find all the ways first, and close them at the same time. If damage is happening right now, stopping it comes first.

> [!QUESTION] What do you write to the authority after 60 hours, if you do not know everything yet?
>
> - [ ] Nothing, until the investigation is finished
> - [x] A first report with what is certain, and a note that more will follow
> - [ ] That no data is affected
>
> The deadline runs from when you became aware of it. An incomplete, honest report is intended in the law. A wrong one costs trust and perhaps money.

**Next:** the most common serious incident has a name, and its own rules. [Ransomware: Limit the Damage and Recover](/en/security/ransomware/).

**Read more:** NIST's current recommendations on [incident response](https://csrc.nist.gov/pubs/sp/800/61/r3/final) (SP 800-61, version 3), arranged by the functions of the CSF.
