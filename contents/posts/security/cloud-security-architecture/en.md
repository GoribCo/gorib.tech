---
title: "Cloud Security Architecture"
description: "In the cloud, nobody breaks down the wall. They find a key, or a door that was open. How an attack really goes, step by step, and which few decisions stop it at each step."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, cloud, architecture, identity]
draft: true
---

An attack on a cloud account rarely looks like in a film. Usually, it goes like this: in a public repository, there is a key from 2023. It belongs to a test user. This one may, for some reason, assign roles to machines. So the attacker starts a small machine with the role of the administrator. Twelve minutes later, they are copying the customer database, into a region that nobody ever looks at.

No clever trick, no unknown hole. Four small conveniences, one after another. That is why it helps to look at cloud security not as a list of 300 settings but as a **path**: how do they get in, how do they get further, and where do we stop them?

The basics are in [Cloud Security Basics](/en/security/cloud-security-basics/). Here it is about the structure of the whole.

## Who is responsible for what?

The provider protects the building, the hardware and the services. You protect what you **put in and how you set it**. Almost all cloud incidents happen in your half: open storage, keys, rights that are too wide. The more finished the service, the smaller your half. A managed database takes away updates of the operating system, but not the question of who may read it.

## The path of an attack

```mermaid title="Four places at which it can be stopped"
flowchart LR
  A["<b>1. Get in</b><br/>key, open door,<br/>hole in the app"] --> B["<b>2. More rights</b><br/>roles that are<br/>too wide"] --> C["<b>3. Move on</b><br/>other accounts,<br/>networks"] --> D["<b>4. Goal</b><br/>copy data,<br/>delete, mine coins"]
```

You will not make any of the four perfect. But if each stops most of it, little is left at the end.

### 1. Getting in

- **No permanent keys.** People sign in through the company login, and machines and pipelines through roles. ([Identity Architecture](/en/security/identity-architecture/)) What does not exist cannot be lying around. This one decision removes the most frequent beginning.
- **Nothing public that does not have to be.** Databases, admin interfaces and storage have no public address. A rule above all accounts forbids it.
- **Only one front door:** a load balancer or gateway, with protection against floods of requests, and behind it the app.
- **The metadata service** of the machine gives out the role's credentials. If your app has an [SSRF](/en/security/ssrf/) hole, an attacker can fetch them through it. Make the newer, protected version compulsory (at AWS: IMDSv2).

### 2. More rights

Here most of the time is well spent. Some rights look harmless and are **as good as administrator**:

- May pass a role to a new machine or function
- May change policies
- May change code that runs with a strong role (this includes **the pipeline**!)
- May create keys for other users
- May read all the secrets

Look for everybody who has one of these. There are tools that calculate the paths: "From this test user to the administrator in two steps." Such a path is worth more than 300 single findings.

Rights should be as small as what is **really used**. Clouds show you what was used in the last 90 days. Take away the rest. And set an upper limit (*permission boundary*) for roles that teams create themselves.

### 3. Moving on

- **Accounts as walls:** test and production, and each important system for itself. ([Landing Zones](/en/cloud-devops/landing-zones/)) Whoever takes over the test account should be standing in an empty room.
- Networks only connected where necessary.
- Trust between accounts only in **one** direction: production may write logs to the log account. The log account has no way back.
- The **pipeline** has a way into every account. So it is the most valuable target. Few may change it, there is a separate role for each environment, and production needs an approval.

### 4. The goal

- **Data can only go out through known ways.** Limit outgoing traffic to what is needed. Most servers do not need the whole internet. This is annoying to set up, and stops an astonishing number of attacks at the last step.
- **Access to data only from within your own organisation**, no matter who has the key (*data perimeter*). Even a stolen key is then useless from outside.
- **Key and data separate:** whoever may read the storage does not automatically have the right to decrypt. ([Key Management](/en/security/key-management/))
- **Backups** in another account, unchangeable.
- **Budget alarm.** Sounds like accounting, but it often finds coin miners first.

## Data comes first

Before all the technology: where is the valuable data? A list with four columns: where, what, how sensitive, who may. Then different strictness:

| | Ordinary | Strict |
|---|---|---|
| Account | Shared | Own |
| Key | From the provider | Own, with a log |
| Access for people | By role | Only for a time, with approval |
| Outgoing traffic | Limited | Only to named destinations |
| Log of each reading | No | Yes |

If everything is "strict", nobody keeps to it, and it costs a fortune. Usually it is a tenth.

## Look instead of hoping

Settings change every day. So:

- **Everything as code**, checked before it goes live. ([Policy as Code](/en/cloud-devops/policy-as-code/))
- **A scanner that looks regularly** at what is really there. (*CSPM* is the word for it, and by now part of larger packages.) It will find 2,000 things. Only take those that lie on a **path to something valuable**.
- **Drift:** was something changed by hand? Why?
- **Logs** of all administrator actions from all accounts and **all regions**, in one place. And a few good alarms:

| Alarm | Because |
|---|---|
| Permanent key created | Should no longer happen at all |
| Log switched off or changed | Almost always an attack |
| Something in an unused region | The attacker's favourite |
| New trust to a foreign account | A way in that stays |
| Emergency access used | Must always be explainable |
| Unusually much data out of a storage | The last step |

More on this: [Detection and Monitoring](/en/security/detection-and-monitoring/).

## Containers and functions

They run in the same account, with the same rules. In addition: one role **per workload**, not per cluster. Nodes without a strong role of their own, as otherwise every pod has it. Checked images. ([Container Security](/en/security/container-security/)) And functions: each gets only the rights that it needs. "All functions share one role" is very common, and very bad.

## Service providers in your cloud

Many tools want a role in your account: monitoring, cost analysis, security scanners. Each of them is an entrance. Check: only read? Only certain things? With an *external ID*, so that nobody else can use the tool against you? And is it still being used? Look through the list every half-year. A hacked provider with administrator rights at 500 customers is a well-known kind of attack.

## An order for the first 90 days

1. Protect the root account, passkeys for everybody, delete old keys.
2. Logs from all accounts into a separate one. Alarms from the table.
3. Remove public databases and storage. Rule against it at the top.
4. Separate test and production.
5. Pipeline: no stored keys, approval for production.
6. Find the paths to administrator rights, and cut them.
7. Backups separate and unchangeable, with a restore exercise.

The first three take about two weeks, and would have ended the story from the beginning at step 1.

## Common mistakes

- **Working through 2,000 findings from top to bottom.**
- **Strong protection on the outside, and everybody is administrator inside.**
- **Forgetting the pipeline.**
- **Logs in the same account** as the attacker.
- **Only looking at the regions that you use.**
- **Believing that the provider takes care of it.**

## Summary

- Cloud attacks are a path of small conveniences: get in, more rights, move on, goal.
- No permanent keys and nothing public by accident remove most beginnings.
- Look for rights that lead to administrator, above all in the pipeline.
- Separate accounts and limited outgoing traffic make a small break-in stay small.
- Know where the valuable data is, look constantly, and only repair first what lies on a path to it.

## Check yourself

> [!QUESTION] Which measure removes the most frequent beginning of a cloud attack?
>
> - [ ] A larger firewall
> - [x] No permanent keys any more, but roles and short-lived tokens
> - [ ] Encrypting the disks
>
> Keys end up in repositories, chats and laptops. What does not exist cannot be found by anybody.

> [!QUESTION] A test user may "pass roles to new machines". Is this harmless?
>
> - [x] No, they can start a machine with a stronger role, and so get its rights
> - [ ] Yes, they cannot read any data
> - [ ] Yes, as long as it is only a test user
>
> Such rights are indirectly as strong as the strongest role they can pass on. They belong to the first that you should look for.

> [!QUESTION] Why do you also monitor regions in which you run nothing?
>
> - [ ] Because of the costs of the log
> - [ ] That is unnecessary
> - [x] Attackers like to start machines there, because nobody looks
>
> Better still: forbid these regions completely with a rule above all accounts. Then an alarm for it is rarely needed.

> [!QUESTION] A scanner reports 2,000 findings. What do you begin with?
>
> - [ ] With the oldest ones
> - [x] With those that together form a path from outside to valuable data
> - [ ] With those that can be repaired quickest
>
> A single finding is often harmless. Four in a row are a break-in. If you cut one link, the path is gone.

**Next:** secure operation begins when building. [A Secure Development Lifecycle with NIST SSDF](/en/security/secure-development-lifecycle/).

**Read more:** the [Cloud Controls Matrix](https://cloudsecurityalliance.org/research/cloud-controls-matrix) of the Cloud Security Alliance, a list that fits all providers.
