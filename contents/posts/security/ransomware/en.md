---
title: "Ransomware: Limit the Damage and Recover"
description: "Monday, 6:50: no file can be opened any more, and on the screens there is a clock. What the attackers did in the two weeks before, how a backup survives them, and what to consider before anybody pays."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, ransomware, backup, incident-response]
draft: true
---

Monday, 6:50. The first person in the office cannot open any file. On the screen is a text with a clock: 72 hours, then the price doubles. And in case you have a backup: "We have also copied 200 GB of your data. If you do not pay, we will publish it."

It looks like a sudden disaster. It was not one. The attackers had been in there for days or weeks. The encryption is only the **last** step, and usually happens at night or on a weekend. Between breaking in and the clock lies the time in which one can stop it, and in which almost everybody notices nothing.

## The business

Behind it are not lone hackers, but a division of labour. Some sell access, others the software, others negotiate. They choose victims who are easy to reach, not those who are important. So "We are too small" is wrong: small companies pay, too, and are less protected.

And there is hardly any case any more with only encryption. Usual is a **double** threat: encrypt **and** publish. A backup helps against the first, and not against the second.

## The path

```mermaid title="Six steps, and you can stop it at each"
flowchart LR
  A["<b>Get in</b><br/>stolen password,<br/>open remote access,<br/>old hole"] --> B["<b>Become<br/>administrator</b>"] --> C["<b>Look<br/>around</b>"] --> D["<b>Destroy<br/>backups</b>"] --> E["<b>Copy<br/>data</b>"] --> F["<b>Encrypt</b>"]
```

Look at the fourth step. The attackers look for your backups **first**. They know that a company with a working backup does not pay. A backup that an administrator of the network can delete is therefore gone on that Monday.

## Before: what makes the difference

In order of effect:

**1. No remote access without a second factor.** VPN, mail, remote desktop, administrator interfaces. Best [passkeys](/en/security/passkeys-and-mfa/). A great part of all cases begins here.

**2. Repair what can be reached from outside within days.** VPN devices and firewalls themselves are popular ways in.

**3. A backup that nobody can delete.** The rule *3-2-1-1-0*:

- **3** copies
- on **2** kinds of storage
- **1** in another place
- **1** unchangeable or offline
- **0** errors when restoring, as it is tested

The second to last one is the important one. In the cloud: another account, other logins, with a lock for 30 days that even its administrator cannot remove. In the office: a storage that is disconnected. Details in [Backups](/en/cloud-devops/backups/).

**4. Few administrators, and not in everyday life.** If somebody reads mail with an administrator account, the second step is already done.

**5. Walls.** The computers of the office cannot talk directly to each other. Servers only what is necessary. Backup systems do not trust the ordinary login. Then it hits a department and not the company.

**6. Notice it.** Three signs that almost always come before: a tool for remote maintenance that nobody ordered, backups being deleted or switched off, unusually much data flowing out. If **one** of these alarms wakes somebody on Saturday night, there is no Monday. ([Detection](/en/security/detection-and-monitoring/))

None of this is spectacular. The first three together cost a small company a few days.

## The first hours

1. **Separate.** Network off, for everything affected, and Wi-Fi too. Do not switch the computers off, if you can separate them. If you see that files are being encrypted right now and cannot separate it: off.
2. **Protect the backups.** Disconnect them **before** you do anything else.
3. **The second channel, the leader, the outside help.** ([Prepare for a Serious Incident](/en/security/prepare-for-a-serious-incident/))
4. **Photograph the message**, keep a few encrypted files. From these, one can recognise which group it is. For some, there are free tools for decrypting (*No More Ransom*).
5. **Do not contact the attackers yourself.** Often, the clock only begins to run with this.
6. **Police and insurance.** Report it early. They know the groups.
7. Look at the **deadlines**. Data was probably copied, so it is also a data breach.

## Pay?

Authorities in most countries advise against it, and there are good reasons:

- You get a tool that often works slowly and badly. Restoring from it can take just as long as from a backup.
- "We will delete the copied data" is the promise of a criminal. Nobody can check it.
- Whoever has paid once is known as somebody who pays.
- Paying **can be illegal**, for example if the group is on a sanctions list. In some countries, there are bans for public authorities, or a duty to report payments.
- It pays for the next attack.

Still, there are companies that would otherwise go bankrupt, or hospitals in which lives are at stake. It is a decision for the management, with a lawyer, police, insurance and experts, and not for technicians at 4 a.m. Your task is to make sure that the question **does not arise**: with a backup that works. And to say honestly how long it will take without payment.

So decide **beforehand** on paper: who decides, whom do we ask, what is our basic attitude? In calm, one thinks better.

## Back

The greatest danger now is hurry. If you restore everything on Tuesday, and the attackers still have a way in, it all begins again on Friday.

1. **How did they get in?** Close this, and all the ways that they built in.
2. **Since when?** The backup from last week may contain their back door. Choose a point **before** the break-in, or set up systems anew and only bring back the **data**.
3. **Set up a clean area.** New network, new administrator accounts. Everything has to be checked before it comes in.
4. **Login first.** If the directory was taken over, all passwords and keys are considered known. Replace all of them.
5. Then the systems in the order of the business: what brings in money, what do people need in order to work? You decided this list [beforehand](/en/cloud-devops/disaster-recovery/).
6. Watch every returned system for two weeks, closely.

How long? Realistically: the most important things after days, everything after weeks. If your plan says "24 hours", then practise it once with **all** the systems at the same time. The restoring of one server takes an hour. Of 80, over the same line, it takes 80.

> [!TIP]
> Consider how the business continues **without computers** for three days. Paper forms, a printed list of customers, a phone tree. Hospitals practise this. For an online shop, it could be: a simple page with a phone number, at a different provider.

## The copied data

It is out there, whether you pay or not. So:

- Find out **what** it was. For this, you need logs and an idea of what was where.
- Inform the affected people honestly, with concrete advice. ("Your bank details were in it. Watch out for calls that seem to be from us.")
- What was stored that did not have to be? Applications from 2014, copies of identity cards? Whoever deletes early has less to be blackmailed with. ([Privacy by Design](/en/security/privacy-by-design/))

## An afternoon with the management

Ask these five questions. If the answer is "I don't know" twice, you have your plan for the next quarter:

1. Can an administrator of our network delete **all** the backups?
2. When did we last restore a complete system? How long did it take?
3. Is there any remote access without a second factor?
4. If everything stands still on Monday: whom do we call, with which number, and where is it written down?
5. How many days do we survive without income?

## Common mistakes

- **Backups that the normal administrator can delete.**
- **Never having tried a restore with everything at once.**
- **Restoring before the way in is closed.**
- **Believing that a payment ends it.**
- **Assuming that antivirus is enough.** Most steps use normal tools.
- **"Nobody is interested in us."**

## Summary

- Encryption is the last of about six steps. Days or weeks before, one can notice and stop it.
- Second factor, quick updates and a backup that nobody can delete make the greatest difference.
- First separate, protect backups, get help. Do not write to the attackers yourself.
- Paying does not reliably solve anything and can be illegal. Decide who decides beforehand.
- Come back clean: close the way in, new accounts, a point in time before the break-in, in the order of the business.

## Check yourself

> [!QUESTION] What do attackers usually do shortly **before** encrypting?
>
> - [ ] They write a warning
> - [x] They look for the backups and delete them
> - [ ] They leave the network
>
> Whoever can restore does not pay. That is why one copy has to lie where a stolen administrator account cannot reach it.

> [!QUESTION] You have a perfect backup. What does it **not** help against?
>
> - [x] Against the publication of the copied data
> - [ ] Against encrypted servers
> - [ ] Against deleted files
>
> In most cases today, data is copied first. Against this helps noticing early, and storing less.

> [!QUESTION] On Tuesday, all backups are ready to be restored. What has to happen first?
>
> - [ ] Start as quickly as possible with the largest server
> - [ ] Pay, to be on the safe side
> - [x] Find out how and since when they were in, and close all their ways
>
> Otherwise you bring back their back door, or they come in again the same way.

> [!QUESTION] Who decides about a payment?
>
> - [ ] The administrator on duty
> - [x] The management, with a lawyer, police, insurance and experts, by a procedure agreed beforehand
> - [ ] The insurance alone
>
> It is about law, money and responsibility. Technicians provide the most important information: how long does it take without paying?

**Next:** some of the duties you have just met are in laws that also affect your software. [Security Laws for Software Products](/en/security/security-laws/).

**Read more:** CISA's [#StopRansomware Guide](https://www.cisa.gov/stopransomware/ransomware-guide) with a checklist, and [No More Ransom](https://www.nomoreransom.org/) with free tools for decrypting.
