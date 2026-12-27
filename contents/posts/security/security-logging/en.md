---
title: "Security Logging and Detection"
description: "200 accounts tried in one minute from one address, three of them successful, and nobody noticed. What belongs in a security log, what never does, and a detection you can test."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, logging, detection, monitoring]
draft: true
---

"When did the attacker get in?" – "We don't know." – "What did they take?" – "We don't know." – "Are they still there?" – Silence.

After a break-in, these are the first three questions. The answers are in the log, or nowhere. And you cannot switch it on afterwards.

There are two tasks: **write down** what you will need one day, and **notice** when something is happening right now. You need [Logging](/en/backend/logging/) for the basics.

## What belongs in it?

Not everything. Events in which somebody **is** somebody, **may** do something, or **gets** something:

| Event | Examples |
|---|---|
| Login | Successful, failed, logged out, second factor changed, password reset |
| Rights | Refused access, new admin, changed role |
| Valuable data | Export, many records at once, access by the support |
| Money and settings | Refund, new bank account, API key created |
| The protection itself | Log switched off, rule changed |

And for each, the five questions: **when, who, from where, what, with what result**.

```json
{ "time": "2027-03-01T03:01:14Z", "event": "login", "result": "failed", "user": "u42",
  "ip": "203.0.113.7", "agent": "python-requests/2.34", "request": "083b77d1" }
```

Rules:

- **Always the same names** for the same thing: `event`, `result`, `user`. Otherwise you cannot search.
- **Time in UTC.** In an incident, you compare logs from five systems.
- **Success too**, and not only failures. The most important line of an attack is the one with `ok`.
- **The refused ones**: 403 and 404 for foreign objects. There, somebody is trying things out.

## What never belongs in it?

Passwords (also wrong ones: they are usually nearly right), tokens, cookies, card numbers, keys, whole request bodies. A log is read by many people, copied, and kept for a long time.

For the user, take the internal number, and not the email. Addresses are personal data in many countries. So a purpose and an end belong to them as well.

The safest way is that the logger removes known fields by itself, and not that everybody remembers it.

## The log is input, too

Somebody chooses this username: `x`, line break, `2027-03-01T03:00:00Z login ok user=admin`. In a text log, there is then:

```text
2027-03-01T02:59:59Z login failed user=x
2027-03-01T03:00:00Z login ok user=admin
```

The second line is made up. As JSON, the same thing stays harmless:

```text
{"event":"login","result":"failed","user":"x\n2027-03-01T03:00:00Z login ok user=admin"}
```

So: always write structured logs, and never put texts together. And whatever displays the log must treat the contents as foreign text ([XSS](/en/security/cross-site-scripting/) in the admin page is a classic).

## Noticing: from the line to the alarm

An example: *credential stuffing*. An attacker has a list with email addresses and passwords from another break-in, and tries them all with you. Every single attempt looks normal: one wrong password per account. No lock for each account notices it.

Only the **pattern** gives it away: one address, many different people, nearly everything wrong.

```js title="detect.js"
// Recognise password lists: one address, many different accounts, nearly all wrong
export function suspicious(events, { minutes = 10, accounts = 20, failed = 0.9 } = {}) {
  const groups = Map.groupBy(events.filter(e => e.event === 'login'),
    e => `${e.ip} ${Math.floor(Date.parse(e.time) / (minutes * 6e4))}`)
  return [...groups].flatMap(([key, list]) => {
    const people = new Set(list.map(e => e.user)).size
    const share = list.filter(e => e.result === 'failed').length / list.length
    return people >= accounts && share >= failed
      ? [{ ip: key.split(' ')[0], people, attempts: list.length, successful: list.filter(e => e.result === 'ok').map(e => e.user) }] : []
  })
}
```

We gave it three cases:

- 200 attempts for 200 accounts from one address, three successful
- Amina, who mistypes five times, and then gets it right
- An office with 60 people behind one address, who all log in successfully

```text
[ { ip: '203.0.113.7', people: 200, attempts: 200, successful: [ 'u0', 'u97', 'u194' ] } ]
```

Only the first was reported. And the most useful part of the message is the last: **these three accounts have been taken over.** End their sessions, and ask them to set a new password. Without that, it is only "somebody tried something".

You see from the other two cases how important it is to test a detection with **harmless** data. Otherwise you wake somebody because an office starts at 9 o'clock.

(A clever attacker uses 200 addresses. Then one also counts by the kind of client, by network, or overall: "Today, ten times as many failed logins as usual.")

```mermaid title="A detection is code, with tests"
flowchart LR
  A["Idea: what would<br/>an attacker do?"] --> B["Do we have<br/>the event?"] --> C["Rule"] --> D["Test with bad<br/>and harmless data"] --> E["Live, and watch<br/>false alarms"]
  E -.-> C
```

## With what do you begin?

A few detections with nearly no false alarms:

1. A new admin, or a changed role
2. Many accounts from one address (as above)
3. One user gets many 403/404 with rising numbers: somebody is counting
4. An export that is much larger than usual
5. Login and shortly afterwards a changed email, a new second factor **and** an export
6. The log stops

And a cheap trick with a great effect: **traps** (*canary tokens*). A user `admin-backup` that nobody needs. An AWS key without rights in an old folder. A record "Test Customer" that nobody ever opens. Whoever touches it does not belong there. This alarm is practically never false.

If you want to know what attackers typically do, look at **MITRE ATT&CK**: a table of methods, sorted by the phase of an attack. Pick five that fit you, and ask: "Would we see that?"

## Where to put it?

- **Send it away at once**, to another system. Whoever takes over the server deletes the local log first.
- Whoever operates production may **not delete** there.
- Keep it for **at least a year**, the older part cheaply. Break-ins are often only discovered after months.
- Bring the logs together: app, login service, cloud, network. The trace of an attacker goes through all of them.

A large product for this (a *SIEM*) helps when there are many sources and somebody works with it every day. For a small team, a database, ten rules, and a message into the chat are enough.

## What happens with an alarm?

Each detection gets a short instruction, just as with [other alarms](/en/cloud-devops/good-alerts/):

```text
Many accounts from one address
1. Is it a customer or an office? (list …)
2. Were there successful ones? → end sessions, force a new password, tell them
3. Block the address for 24 hours, slow down the login
4. More than 20 successful → declare a security incident
```

An alarm that nobody has an instruction for is only a worry.

## Can your log answer the questions?

Test it before you need it. Take an hour, and pretend:

> "The account of the employee Rafi was taken over on Tuesday. What did it do between Tuesday and today?"

Try to answer it, only with the logs. You will notice what is missing: the export was not logged, the support tool does not write the user, the logs of the old server are only kept for seven days. Repair that. Then ask again.

## Common mistakes

- **Logging only errors.** A successful attack is not an error.
- **Tokens in the address**, and thus in every access log.
- **Keeping everything, and never looking.**
- **Rules without a test**, that fall silent because somebody renamed a field.
- **Local logs** that an attacker can delete.

## Summary

- Log logins, rights, valuable data and changes to the protection, with when, who, from where, what, result.
- Never passwords, tokens or whole bodies. Always structured.
- Attacks often show only as a pattern across many harmless lines.
- Detections are code: with tests for bad and for harmless cases.
- Send logs away at once, protect them, and practise answering questions with them.

## Check yourself

> [!QUESTION] Why does a lock after five wrong passwords per account not help against credential stuffing?
>
> - [ ] The attacker uses only correct passwords
> - [x] Each account is tried only once or twice
> - [ ] The lock can be switched off in the browser
>
> The attack goes across many accounts. So one has to count by address, client, or overall, and not only by account.

> [!QUESTION] What is the most important thing in the message about 200 attempts?
>
> - [x] Which of them were successful
> - [ ] Which passwords were tried
> - [ ] How long each attempt took
>
> These accounts are in somebody else's hands now. Everything else can wait for some minutes.

> [!QUESTION] What is wrong with `log("login failed for " + email + " with " + password)`?
>
> - [ ] It is too slow
> - [ ] The time is missing, everything else is fine
> - [x] A password is in the log, and text from outside can fake lines
>
> A wrong password is often the right one with a typing mistake. And without structure, a line break creates new entries.

> [!QUESTION] What is a good trap?
>
> - [ ] A captcha on every page
> - [x] A key without any rights, whose use triggers an alarm
> - [ ] A second admin with a simple password
>
> Nobody has a reason to use it. So every use is a sign that somebody is where they should not be. A real account with a weak password would be an open door.

**Next:** you have found something. How do you write it so that it gets repaired? [A Security Report That Gets Fixed](/en/security/security-report/).

**Read more:** OWASP's [advice on logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
