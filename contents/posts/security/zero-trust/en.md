---
title: "Zero Trust Architecture"
description: "'Inside is safe' was never true. What zero trust really means according to NIST, how a request is checked step by step, which parts you need, and a realistic order for the first year."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, architecture, identity, networking]
draft: true
---

The company network has a strong wall. From outside, you only get in through the VPN. Inside, everybody trusts everybody: the wiki, the database, the printer server from 2014.

Then an employee clicks on a link. Now somebody is **inside**. They move from computer to computer for three weeks, unnoticed, because inside nobody asks anything. In the end, they are in the database, although the wall never had a hole.

The mistake is in the sentence "inside is safe". *Zero trust* deletes it. And it is not a product, although there are many boxes with this label.

## What does it mean?

The American institute NIST describes it in its publication SP 800-207. The core in three sentences:

1. **The place says nothing.** That a request comes from the company network is no reason for trust.
2. **Every access is decided individually:** who, with which device, to what, under which circumstances. And only for this one thing, for a short time.
3. **You assume that somebody is already inside.** So you build it so that they do not get far, and are noticed.

"Zero trust" does not mean that you trust nobody. It means that trust has to be **justified** each time, instead of being given once at the door.

| Wall ("castle") | Zero trust |
|---|---|
| VPN, then everything | Each app checks for itself |
| Address in the network = permission | Identity of person **and** device = permission |
| Login in the morning, valid all day | Checked again when something changes |
| Services trust each other | Services prove who they are |

## How is a request decided?

```mermaid title="Between every request and every resource, there is a decision"
flowchart LR
  U["Person<br/>+ device"] --> E["Gate<br/>(enforces)"]
  E -- "allowed?" --> P["Decision<br/>(rules)"]
  I["Identity:<br/>who, which role,<br/>second factor?"] --> P
  G["Device:<br/>known, encrypted,<br/>up to date?"] --> P
  C["Circumstances:<br/>unusual place,<br/>time, amount?"] --> P
  P -- "yes, for 15 min" --> E
  E --> R["Resource:<br/>one app,<br/>not the network"]
```

Two parts are important, and they are separate: one that **decides** (*policy decision point*), and one that **enforces** it (*policy enforcement point*). The gate stands directly in front of the resource, and not somewhere at the edge.

A rule could be, in words: "The payroll may be opened by people in the group HR, with a passkey, on a device managed by us with current updates. If one of these is missing: no. Exporting needs a new confirmation."

## The building blocks

**1. One identity for people.** One central login (*single sign-on*) for everything, with [passkeys](/en/security/passkeys-and-mfa/). Whoever leaves the company is blocked in **one** place. This is the foundation. Without it, nothing else works.

**2. Devices.** A right password on an infected computer is not a good sign. So the device needs an identity as well (a certificate), and a state: disk encrypted, system up to date.

**3. Access to apps instead of the network.** Instead of a VPN into everything, there is a proxy in front of each app that checks identity and device. Whoever may use the wiki sees the wiki, and does not even learn that there is a database.

**4. Identity for services.** Services do not show a shared password, but a short-lived proof of who they are: in the clouds through roles, between services through certificates that are renewed automatically ([service mesh](/en/cloud-devops/service-mesh/), SPIFFE), and in the CI through OIDC instead of stored keys.

**5. Small areas.** Not everything may talk to everything: [network rules](/en/cloud-devops/kubernetes-networking/) that forbid by default, and separate accounts. This is the part that makes it hard for somebody who is already inside.

**6. Rights for the data.** At the end stands your code: does **this** user have access to **this** invoice? Zero trust at the gate does not replace this check. It is still the [most frequent gap](/en/security/broken-access-control/).

**7. Seeing.** Every decision is recorded: who, what, allowed or not. If one account suddenly touches 400 systems, somebody has to notice. See [Security Logging](/en/security/security-logging/).

## Between services

Many companies stop with the people. But most accesses are between machines. A sober example:

```text
Before:  orders calls stock with a password that has been in a variable since 2021.
         Three other services know it too. Nobody dares to change it.

After:   orders shows a certificate: "I am orders, in the area shop", valid for 1 hour.
         stock checks: may orders reserve? Yes. May orders delete? No.
         The request also says on whose behalf: customer 42.
```

The last line is often forgotten. If a service may do **everything**, then an attacker only has to get it to do something for them (*confused deputy*). So pass on **for whom** you are asking, and check both.

## In which order?

You cannot buy it, and you cannot switch it over on one weekend. A realistic way for a company of medium size:

1. **What is worth protecting?** The five most important things: customer data, money, access to production, source code, keys. Not everything at once.
2. **One login with passkeys** for everybody. First for administrators and for whatever is on the list. This alone stops the largest part of real attacks.
3. **Clean up rights.** Who has administrator rights and does not need them? Raised rights only for a time, on request, with a reason.
4. **Remove permanent keys**, first in the CI and in the cloud.
5. **The first app behind a checking proxy**, without the VPN. Then the next one.
6. **Divide the network:** production away from the office, and services only where necessary. First only record, then block.
7. **Switch off the VPN**, or keep it only for the old things that cannot do it any other way.

After steps 2 and 3, most of the benefit is already there. If you only have the strength for two things, take these.

> [!WARNING]
> Prepare for the day on which the login does not work. If everything depends on it, a failure there stops the whole company. You need a few emergency accounts, with keys in a safe, monitored, and tried out twice a year.

## And old systems?

The machine control from 2009 does not know any passkeys, and never will. Put a proxy in front that checks, and let nobody reach the system except through it. Its own area in the network, no way to the internet, everything recorded. It is not perfect, but far better than before.

## People

Zero trust that annoys everybody is bypassed. If you have to log in eleven times a day, you look for a detour. Well built, it is **more convenient** than before: no VPN, one login, one touch on the fingerprint sensor. Only for unusual things does it ask again.

And say what is recorded and what is not. Checking the state of a device does not mean reading along on it. In many countries, employees or their representatives have a right to be involved in this.

## Common mistakes

- **Buying a product called "zero trust"**, and being finished.
- **Only for people**, while services share a password.
- **Everything at once.**
- **Checking at the gate, and nothing behind it.**
- **No emergency access.**
- **Rules that nobody understands any more**, so that everybody gets an exception.

## Summary

- The place in the network is no reason for trust. Each access is decided individually.
- Identity of person and device, circumstances, and only this one resource, for a short time.
- Services need an identity too, and pass on for whom they are asking.
- Begin with one login with passkeys, and with tidying up rights.
- It is a direction in which you go for years, and not a product.

## Check yourself

> [!QUESTION] What is the core of zero trust?
>
> - [ ] A stronger firewall at the edge
> - [x] No access is trusted because of its place. Each one is checked
> - [ ] Employees are not trusted
>
> A wall at the edge does not help against somebody who is already inside. So the check is in front of each resource.

> [!QUESTION] You can only do one thing this quarter. What brings the most?
>
> - [x] One login for everything, with passkeys
> - [ ] A service mesh for all services
> - [ ] A second VPN
>
> Stolen passwords are among the most frequent ways in. And without a common identity, all the other steps have no foundation.

> [!QUESTION] All apps are behind a proxy that checks the person and the device. Do you still need checks in your code?
>
> - [ ] No, the proxy has checked everything
> - [ ] Only on Mondays
> - [x] Yes, whether this user may see this particular record
>
> The proxy knows who is coming. It does not know whether invoice 4711 belongs to them.

> [!QUESTION] What belongs to it, so that a failure of the login does not stop the company?
>
> - [ ] A shared password that everybody knows
> - [x] A few monitored emergency accounts that are tried out regularly
> - [ ] Switching off all the checks
>
> They are strictly protected, every use triggers an alarm, and you know that they work, because you have practised it.

**Next:** the best protection for data is not to have it. [Privacy by Design](/en/security/privacy-by-design/).

**Read more:** [NIST SP 800-207](https://csrc.nist.gov/pubs/sp/800/207/final), the basis that most others refer to.
