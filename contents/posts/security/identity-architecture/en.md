---
title: "Identity Architecture: People, Services and AI Agents"
description: "For every employee, there are dozens of keys belonging to programs, and nobody knows whom they belong to. How to build one login for people, short-lived proof for services, and rights for agents that act for somebody."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, identity, architecture, access-control]
draft: true
---

Jonas left the company in March. His account was locked on the same day, very well done. In September, somebody finds out that the nightly export still runs with a key that Jonas created two years ago. It may read everything. It is in three pipelines, in a text file on a server and in an old chat.

For people, we have learned a lot: one login, a second factor, a process when somebody leaves. But in a modern company, **programs** are the majority: services, pipelines, scripts, and now agents. They have no first day and no last day, and nobody asks them for a second factor.

An identity architecture answers three questions for all three kinds: **Who are you? What may you do now? And how does it end?**

## People: one door

Behind everything stands **one** identity provider (IdP). Every other system, bought or built, trusts it (OpenID Connect or SAML). ([OAuth and OpenID Connect](/en/security/oauth-and-openid-connect/)) From this follows:

- One place for [passkeys](/en/security/passkeys-and-mfa/), one place for locking.
- **HR is the source.** If somebody begins, changes or leaves there, it happens everywhere, automatically (with SCIM, a protocol for creating and removing accounts).
- Rights come from **tasks**, not from people: group "accounting" may see invoices. Whoever changes department automatically loses the old rights. That is the most forgotten case. After ten years and four departments, somebody can do everything.

What to look for when buying software: does it support single sign-on, and removing accounts automatically? If this only exists in the most expensive version, include the price in the comparison.

### Powerful rights only for a time

Nobody is an administrator **permanently**. Whoever needs it gets it for two hours, with a reason, and it is written down. For especially dangerous things, a second person agrees.

And an **emergency access** for the day when the IdP is down: two accounts, long passwords in a safe, hardware keys, a loud alarm at every use. Try it out twice a year.

## Services: proof instead of passwords

The basic problem of a key in a file: whoever has it **is** the service. For ever. From everywhere.

```mermaid title="The environment vouches for the service. Nothing is stored"
sequenceDiagram
  participant S as Service "orders"
  participant P as Platform
  participant T as Token service
  participant B as Service "billing"
  S->>P: Who am I?
  P-->>S: Signed proof: "orders, production"
  S->>T: Proof, I want to talk to billing
  T-->>S: Token, only for billing, 10 minutes
  S->>B: Request + token
  B->>B: Signature, recipient, expiry OK?<br/>May "orders" do this?
```

The trick: the **platform** already knows who the service is, as it started it. Kubernetes gives each pod a signed token, clouds give each machine a role, GitHub Actions gives each run a proof. This proof is exchanged for a short-lived token. There is no secret that somebody could copy into a chat.

- **Within a cloud:** roles for workloads instead of keys. Always possible, start here.
- **From the pipeline into the cloud:** OIDC. Allow only a certain repository **and** a certain branch, otherwise every pull request may deploy.
- **Between clouds or your own data centre:** *SPIFFE* is an open standard for exactly this. Each service gets an identity like `spiffe://example.com/orders`, as a certificate that is renewed every hour.
- **To foreign services that only know API keys:** then in a [secret store](/en/cloud-devops/settings-and-secrets/), one for each service, with few rights, and replaced regularly.

The recipient has to check **everything**: signature, expiry, and whether the token was issued **for it**. If the last check is missing, "billing" can take a token that it received and use it to go to "customers".

### Tidying up

Begin with a list of all the machine identities. For each: who is responsible, what for, when last used? Your cloud can tell you the last one. From experience, a large part has not been used in 90 days. Lock first, wait two weeks, then delete.

## Agents: a new case

An AI agent is a program. But it **decides itself** what it does next, and is influenced by texts that it reads. And it often acts **for a person**. The two usual shortcuts are both wrong:

- **It uses the login of the person.** Then it may do everything that they may, and in the log it says that Amina deleted 400 files.
- **It has its own powerful account.** Then everybody who can talk to it can do everything that it can.

Better is a third: a token that contains **both**.

```json title="token.json"
{
  "sub": "amina@example.com",
  "act": { "sub": "agent:travel-assistant" },
  "aud": "https://calendar.example.com",
  "scope": "calendar.read calendar.propose",
  "exp": 1798370400
}
```

"The travel assistant, **on behalf of** Amina, may read the calendar and suggest appointments, for ten minutes." The service that receives it allows only what **both** may: the intersection of Amina's rights and those of the assistant. And in the log, both are written. For such exchanges, there is a standard (OAuth 2.0 Token Exchange, RFC 8693, with the claim `act`).

Further rules for agents:

- **As few rights as the task needs**, given out per task and not in advance.
- **Dangerous things** (pay, delete, send outside) need a confirmation by the person, shown by the app and not by the agent.
- If one agent calls another, the rights only get **smaller**, never larger.
- Each has an owner, a name and an off switch.
- For tools connected through MCP, the specification describes how the login works. A token for one server must not be passed on to another.

More in [Security for AI Agents and Tools](/en/security/ai-agent-security/).

## Customers are something else

Your customers do **not** belong in the same directory as your employees. Other numbers, other rules, other attacks. With business customers, there is one more level: the customer brings **their own** IdP, and their administrator decides who may do what. Plan for this early, since almost every large customer asks for it. ([Secure Multi-Tenant Systems](/en/security/multi-tenant-systems/))

Build your own login for customers only with very good reasons. Finished services and libraries have made the mistakes already.

## Where is it decided?

The login says **who**. What somebody **may** do is a second question, and it belongs somewhere else: rough rights in the IdP (which app at all), fine ones in the service ("this invoice?"). If you put 4,000 fine rights into the token, it is too large and out of date after five minutes. The models for it are in [Authorization Models](/en/security/authorization-models/).

## The IdP is now the crown jewel

Whoever controls it controls everything. So:

- Very few administrators, with hardware keys.
- Support can **not** reset a second factor by phone. Attackers call there, and are friendly. A second, checked way is needed.
- Alarm for: new administrator, new trusted app, changed login rules, login from an unusual place.
- Session tokens are as valuable as passwords. Short life for sensitive things, bound to the device where possible, and "sign out everywhere" really works.
- What if it is **down**? Which services continue to run, and for how long?

## An order

1. One IdP for people, passkeys, HR as the source.
2. Administrator rights only for a time. Test the emergency access.
3. Pipelines: OIDC instead of stored keys. Often half a day, with the greatest effect.
4. Services in the cloud: roles instead of keys.
5. List of the rest, with owner and end date.
6. Agents: own identity, on behalf of, small rights.

## Common mistakes

- **One shared account** for several services or people.
- **Rights that only ever increase.**
- **Tokens that nobody checks for the recipient.**
- **Agents with the password of the person.**
- **Keys without an owner and without an end.**
- **No emergency access**, or one that nobody has tried.

## Summary

- One directory for people, controlled by HR, with rights by task and administrator rights only for a time.
- Services prove who they are through their environment, and get short-lived tokens for one recipient.
- Agents have their own identity and act on behalf of somebody. The intersection of both rights applies.
- The login says who. The service decides what.
- Protect the identity provider best of all, and be prepared for its failure.

## Check yourself

> [!QUESTION] A pipeline needs access to the cloud. What is best?
>
> - [ ] A long-lived key as a secret in the CI
> - [x] A short-lived token through OIDC, only for this repository and this branch
> - [ ] The password of the administrator
>
> There is nothing to steal that is still valid tomorrow. The restriction to repository and branch prevents foreign pull requests from using it.

> [!QUESTION] An assistant is to read the calendar for Amina. With which rights?
>
> - [ ] With all of Amina's
> - [ ] With an account that may read all calendars
> - [x] With what both may: Amina's rights and the few of the assistant
>
> It can then neither do more than she can, nor more than its task needs. And the log shows both.

> [!QUESTION] Service B receives a token that was issued for service C. What does it do?
>
> - [x] Reject it, the recipient is wrong
> - [ ] Accept it, the signature is right
> - [ ] Pass it on to C
>
> Otherwise, everybody who ever receives a token could use it everywhere else. That is why the recipient is in it.

> [!QUESTION] Somebody moves from support to purchasing. What is most often forgotten?
>
> - [ ] The new rights
> - [x] Taking away the old rights
> - [ ] A new password
>
> If something is missing, people report it. If there is too much, nobody does. Rights that depend on the department solve this by themselves.

**Next:** signatures and encryption stand and fall with the keys behind them. [Key Management](/en/security/key-management/).

**Read more:** [SPIFFE](https://spiffe.io/), the standard for the identities of services, and the [authorization part of the MCP specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization).
