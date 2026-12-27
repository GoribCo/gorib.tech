---
title: "Disaster Recovery: RTO, RPO and Practice"
description: "On paper, everything is back in 45 minutes. In the exercise, it took three and a half hours, and the instructions were on the server that was down. How to decide what is worth how much, and how to make it true."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud-devops, sre, disaster-recovery, reliability]
draft: true
---

In the document "Emergency plan v3 final", it says: *Restore in 45 minutes.* On the day it matters, the first hour goes by with finding the document. It is in the wiki. The wiki runs in the region that is down.

Disaster recovery is not a document but a **skill**. It consists of two decisions, one copy at another place, and practice. The first two take a week. Almost everybody leaves out the third.

## Two numbers

- **RTO** (*recovery time objective*): how long may it be down?
- **RPO** (*recovery point objective*): how much may be lost, measured in time?

```mermaid title="RPO looks back, RTO looks forward"
flowchart LR
  A["Last usable<br/>copy, 02:00"] -->|"lost data<br/>= RPO"| B["Disaster<br/>09:30"] -->|"standstill<br/>= RTO"| C["Running again<br/>13:00"]
```

If the last copy is from 02:00 and the failure happens at 09:30, 7.5 hours of orders are missing. No matter how quickly you are back.

These numbers are decided by the **business**, not by technology. But you have to ask properly. "How much failure is acceptable?" gets the answer "None". Better, a menu with prices:

| | Back in | Loss | Extra cost a month (made-up example) |
|---|---|---|---|
| A | 2 days | 1 day | 100 |
| B | 4 hours | 15 minutes | 900 |
| C | 15 minutes | Under a minute | 6,000 |
| D | Almost none | None | 15,000 and a more complicated system |

"What does an hour without the shop cost us?" If it is 2,000, then B is reasonable. If it is 200,000, C is cheap.

And **per service**. The payment gets C, the internal statistics A. Whoever wants C for everything pays for a lot that nobody would miss.

## What can happen?

The word "disaster" makes us think of a burning data centre. The list, sorted by how often it really happens:

1. Somebody deletes or destroys something. Or a faulty release writes nonsense.
2. A service of the cloud provider fails for a few hours.
3. An attacker encrypts or deletes. ([Ransomware](/en/security/ransomware/))
4. A certificate, a domain or a payment expires.
5. A whole region fails.
6. A provider is suddenly gone or blocks your account.

Notice: with 1 and 3, a **second region that copies everything immediately** does not help at all. The deletion arrives there two seconds later. Against this, only a copy from **before** helps. Replication and backup are two different things, and you need both.

## Four ways

| Way | At the other place | RTO | Costs |
|---|---|---|---|
| **Backup and restore** | Only copies, infrastructure as code | Hours to days | Small |
| **Pilot light** | Database runs along, the rest is switched off | Tens of minutes to hours | Medium |
| **Warm standby** | Everything runs, but small | Minutes | High |
| **Active-active** | Both serve customers | Almost zero | Very high, and complicated |

Most services are well served by the first two. The last one is not a stage of disaster recovery, but a different architecture, with its own problems with data. ([Multi-Region](/en/system-design/multi-region/))

A trap with the first two: in the disaster, you need machines at the other place, exactly when **all the others** need them too. Some sizes may then not be available. For what is really critical, reserve them or keep them running.

## What is often missing in the copy

The database is always saved. The others:

- **Secrets and keys.** An encrypted backup whose key was only in the region that is down is noise.
- **Files** in object storage, that belong to rows in the database, from the **same** time
- **DNS** and domains: who may change them, and does this work without the failed region?
- **Settings in user interfaces** that nobody has as code
- **Images** and packages: does the registry lie elsewhere?
- **The state of Terraform**
- The **pipeline** itself. How do you deliver if it is down?
- **Access.** If the company login is down, does anybody get in?
- **Contacts:** phone numbers of colleagues, the support contract with number, on paper
- And the **instructions**.

Draw what depends on what, and look for circles: the cluster needs the registry, the registry runs in the cluster. Such a circle is never noticed in everyday life, because something is always already running. After a complete failure, nothing starts. ([Single Points of Failure](/en/system-design/single-points-of-failure/))

## The plan

Two pages at most, for somebody who is tired and did not build it:

```markdown title="recovery-shop.md"
# Shop: move to region 2
Decides:     On-call lead. If not reachable after 15 minutes: Head of Engineering
When:        Region 1 not usable for 30 minutes and no end in sight
Loss:        Up to 15 minutes of orders. Support and Finance must be informed

1. Status page: "Failure, next message at …"          (support, 2 min)
2. STOP writing in region 1, even if it seems dead    ./stop-writes.sh eu-1
3. Make the database in region 2 the leader           ./promote.sh eu-2      ~5 min
   Check: SELECT max(created_at) FROM orders;   → write down the gap
4. Start the services                                 ./scale.sh eu-2 full   ~8 min
5. Test: place an order with the test customer        ./smoke.sh eu-2
6. Switch DNS over                                    ./dns.sh eu-2          ~5 min
7. Watch for 30 minutes, then status page

Way back: see page 2. NOT on the same day.
```

Step 2 is the one that gets forgotten. If region 1 comes back after half an hour and carries on writing, you have **two truths**. Putting these together again takes weeks.

And who **decides**? Moving costs data and nerves. If this is not clear, 40 minutes go by with "Shall we wait a little longer?" So write down beforehand: who, and from when on.

## Practise

Now the difference between 45 minutes and three and a half hours. In a real exercise, almost always more comes to light than expected. A made-up but typical protocol:

| Step | On paper | Measured |
|---|---|---|
| Notice and decide | – | 25 min |
| Find the instructions and access | – | 20 min |
| Restore the database | 30 min | 95 min |
| Start services | 10 min | 40 min |
| Test and switch over | 5 min | 30 min |
| **Total** | **45 min** | **3 h 30 min** |

The database had grown to four times the size since the plan was written. The first two rows were not in the plan at all.

A rhythm that works:

- **Automatically, every night:** restore the latest backup in a separate place, and check: number of rows, newest order, a sample. This is the best thing you can do for your sleep.
- **Every quarter:** one service, a complete restore, by somebody who did **not** build it. With a stopwatch.
- **Once a year:** a large exercise with a decision, communication, support and management. On paper is better than not at all.

Afterwards, write the **measured** time in the plan, not the wished-for one. If it is above the RTO, there are only two honest ways: get faster, or change the number.

## Back again

Region 1 is up again. Now, do not hurry. Moving back is a second move, with the same risk, but without the time pressure. First compare the data, then bring region 1 up as the follower, and move back on a quiet morning days later. Many simply stay where they are, and it is the first region that becomes the reserve from now on.

## Duties

In some industries, this is not voluntary. Banks in the EU, for example, must test their digital resilience regularly under DORA (the regulation, not the research programme), and other laws have similar demands. ([Security Laws](/en/security/security-laws/)) The evidence is the protocol of the exercise. You have it anyway.

## Common mistakes

- **Confusing replication with backup.**
- **The same class for everything.**
- **The plan is stored where the failure is.**
- **Estimating times** instead of measuring them.
- **Not stopping the old region.**
- **Keys and access that exist only once.**
- **A person without whom it does not work.**

## Summary

- RPO says how much may be lost, and RTO how long it may take. The business decides, with prices in front of it.
- Mistakes and attacks are more frequent than burning data centres. Only an older, protected copy helps against them.
- For most services, backup or a pilot light is enough.
- Look for what is missing in the copy: keys, DNS, access, instructions, circles.
- Practise, measure, and write the measured time into the plan.

## Check yourself

> [!QUESTION] Backups are made every 6 hours. What is the RPO at best?
>
> - [ ] 6 minutes
> - [x] Up to 6 hours can be lost
> - [ ] It depends on how fast the restore is
>
> In the worst case, the failure happens shortly before the next backup. How long the restore takes belongs to the RTO.

> [!QUESTION] Your data is copied to a second region immediately. Somebody deletes a table. What does the second region have?
>
> - [ ] The table, as a backup
> - [ ] Half of the table
> - [x] Nothing either, since the deletion was copied as well
>
> Replication protects against the failure of a place. Against mistakes, you need a state from before.

> [!QUESTION] What do you do before the database in region 2 takes over the lead?
>
> - [x] Make sure that nobody writes in region 1 any more
> - [ ] Change the DNS
> - [ ] Inform the customers that everything is fine
>
> Otherwise, two places accept orders at the same time. Joining these together again is worse than the failure.

> [!QUESTION] The plan says 45 minutes, and the exercise took 3.5 hours. What now?
>
> - [ ] Leave the plan, the exercise was bad luck
> - [x] Write down the measured time, and improve the longest steps or adjust the goal
> - [ ] No more exercises
>
> Now you know the truth, on a day when it costs nothing. An RTO that has never been measured is a wish.

**Next:** "Then let's simply use two clouds." Really? [Multi-Cloud: Reasons For and Against](/en/cloud-devops/multi-cloud/).

**Read more:** [Disaster Recovery Options in the Cloud](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html), with the four ways in detail.
