---
title: "Cloud Security Basics: Identity, Networks and Logs"
description: "Most cloud break-ins need no hacking: an open bucket, a key in Git, a role that may do everything. The ten settings that close the most, and how to notice the rest."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, cloud, iam, devops]
draft: true
---

In a data centre, there is a door. In the cloud, there is a web page. Whoever has the right key can copy your database, delete the backups, and start 500 servers to dig for coins, all from a sofa.

And most of the time, nobody has to break anything. The bucket was public. The key was in a repository. The test server had full rights. The cloud was not hacked. It did what it was **told**.

You need [Cloud Basics](/en/cloud-devops/cloud-basics/), and [Cloud Accounts](/en/cloud-devops/cloud-accounts/) for the first steps.

## Who is responsible for what?

| The provider | You |
|---|---|
| Buildings, hardware, network | Who may do what |
| The software of the managed services | How they are set |
| Isolation from other customers | Your data, your code, your updates on your own servers |

This is called *shared responsibility*. "We are with a large provider, so we are secure" is only true for the left side. The break-ins happen on the right.

## 1. Identity is the new wall

In the past, the network was the border. In the cloud, it is the question: **who** is calling the API? So this is the most important part.

**People:**

- Log in through **one** place (SSO), with a [passkey or a second factor](/en/security/passkeys-and-mfa/).
- No daily work with the main account (*root*). Lock it with a hardware key, and set an alarm on its use.
- More rights only for a time: "admin for one hour, because of ticket 812".
- When somebody leaves, **one** account is closed, and everything is closed.

**Programs:**

- **No fixed keys.** A server, a function, or a pod gets a role, and short-lived access from it. The CI gets it by OIDC.
- A key that must exist nevertheless has an owner, an end, and as few rights as possible.

A fixed key with the text `AKIA…` in a repository is found by robots **within minutes**.

### As few rights as possible

```json title="Bad: everything, everywhere"
{ "Effect": "Allow", "Action": "s3:*", "Resource": "*" }
```

```json title="Better: this one thing, in this one place"
{
  "Effect": "Allow",
  "Action": ["s3:GetObject", "s3:PutObject"],
  "Resource": "arn:aws:s3:::example-invoices/2027/*"
}
```

Nobody guesses the exact list at the first attempt. So: begin with little, look at the error messages, and add. Or the other way round: let the log show what a role has **really used** in the last 90 days, and delete the rest. The large clouds have a tool for that.

There are also rights that become **all** rights by a detour. If somebody may create a function **and** give it any role (`iam:PassRole` with `*`), they give it the admin role. Look for these combinations especially.

## 2. Several accounts

An account (or *project*, *subscription*) is the strongest wall in the cloud. So:

```mermaid title="A break-in in test stays in test"
flowchart TD
  O["Organisation:<br/>rules for all"] --> P["Production"]
  O --> T["Test"]
  O --> S["Security:<br/>logs, only readable"]
  O --> X["Trying out:<br/>with a cost limit"]
```

At the top, there are rules that nobody below can switch off, not even an admin: "No public bucket. Only these regions. Nobody deletes the logs."

## 3. Network

- **The database has no public address.** Never, not even "just for a moment".
- Only the load balancer is reachable from outside. Everything else is in private networks.
- No open SSH port. For access to a server, there are ways through the cloud (Session Manager, IAP), with a log.
- The way **out** is a danger too: a server that may only talk to three addresses is a poor tool for a thief.
- Protect the metadata address against [SSRF](/en/security/ssrf/).

The network is the second wall. "It is internal" is no reason to do without a login.

## 4. Data

- **Buckets are private**, and the block against public access is switched on for the whole account. For sharing with outsiders, there are [links that run out](/en/system-design/object-storage/).
- **Encryption** is on by default nearly everywhere. It protects against a stolen disk. It does **not** protect against somebody with the right to read. If something is especially sensitive, use a key of your own, for which rights are granted separately.
- **Snapshots and copies** are forgotten: a snapshot of the database can be shared too, by mistake even publicly.
- **Backups in another account**, and in such a way that nobody can delete them for a while. In an attack with blackmail, the backups are looked for first.

## 5. Logs: who did what?

The log of the cloud API (CloudTrail, Cloud Audit Logs, Activity Log) is your camera. Without it, you will not be able to say what was taken after a break-in.

1. Switched on in **all** regions, also in those that you do not use.
2. Stored in the **security account**, where nobody in production can delete.
3. Kept for at least a year. Many break-ins are only noticed after months.
4. Reading of sensitive data is often **not** in it by default. Switch it on for the important buckets.

Six alarms that are nearly never false:

- Login with the main account
- The log is switched off or changed
- A new user with a fixed key, or a new admin
- A bucket or a snapshot becomes public
- Large servers in a region that you never use
- The costs of today are far above those of yesterday

The last one is a good alarm for security, too. Whoever steals computing time shows up in the bill first.

The built-in services for detection (such as GuardDuty or Security Command Center) are worth switching on. Take care that somebody receives the messages. See [Security Logging](/en/security/security-logging/).

## 6. Everything as code

What somebody clicks, nobody checks. If the cloud is [described as code](/en/cloud-devops/terraform-in-a-team/), then an open port is a line in a pull request, a scanner can find it, and the nightly plan reports what was changed by hand.

## Begin today: an hour

1. Main account: second factor, no keys, alarm.
2. Block public access to storage for the whole account.
3. List the fixed keys. Delete every one that has not been used for 90 days.
4. Is a database reachable from the internet? Close it.
5. Is the API log on in all regions?
6. Set a budget with an alarm.

After that, a checker such as Prowler, or that of the provider, compares everything with the *CIS Benchmarks*. It will find hundreds of things. [Sort them by risk](/en/security/rate-a-vulnerability/): first, what is reachable from outside; then, who has too many rights.

## When a key has been stolen

1. **Lock** the key, do not just delete it. Then you can still see in the log what it did.
2. End sessions that were created with it. Short-lived access goes on working otherwise.
3. In the log: what did it do, from where, since when? Did it create **new** users, keys, or roles? This is what attackers do first, in order to stay.
4. Look at all the regions for servers that you do not know.
5. Then clean up, and [write down](/en/cloud-devops/blameless-postmortems/) how it got out.

## Common mistakes

- **`"Action": "*"`, for a start.** "For a start" lasts for years.
- **One account for everything.**
- **Keys on laptops** that never run out.
- **Looking at encryption as protection against wrong rights.**
- **Switching on logs, and nobody reads them.**

## Summary

- The provider secures the cloud, and you secure what you do in it.
- Identity comes first: SSO, a second factor, roles instead of fixed keys, few rights.
- Separate accounts limit the damage. Rules at the top cannot be switched off.
- Databases and buckets are not public. Backups are elsewhere, and cannot be deleted.
- Keep the API log safe, and set a few alarms that are nearly never false.

## Check yourself

> [!QUESTION] A bucket with customer data was publicly readable. Who is responsible, according to the usual model?
>
> - [ ] The provider, because it is their storage
> - [x] You, because you determine who may read
> - [ ] Nobody, that is bad luck
>
> The provider secures the building and the service. The settings are your part.

> [!QUESTION] How should a program on a server in the cloud get access to a bucket?
>
> - [x] Through a role that gives it short-lived access
> - [ ] With a key in the source code
> - [ ] With the key of a colleague
>
> Then there is no fixed key that somebody could steal, and the rights can be limited exactly.

> [!QUESTION] A database is encrypted. An attacker has stolen the rights of an admin. Does the encryption help?
>
> - [ ] Yes, they only see meaningless characters
> - [ ] Yes, if the key is long
> - [x] No, the service decrypts it for everybody with the right to read
>
> Encryption at rest protects against stolen disks. Against stolen rights, only fewer rights and good alarms help.

> [!QUESTION] Why does the log belong in a separate account?
>
> - [ ] It is cheaper there
> - [x] So that somebody who has taken over production cannot delete their traces
> - [ ] Because it is too large otherwise
>
> The first thing that an experienced attacker does is switch off the camera. There, they do not reach it.

**Next:** now you have a list of findings. Which one comes first? [Rate a Vulnerability](/en/security/rate-a-vulnerability/).

**Read more:** the free [CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks), with settings for each large cloud.
