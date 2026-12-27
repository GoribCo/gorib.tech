---
title: "Design Detection and Security Monitoring"
description: "Terabytes of logs, and the customer noticed the break-in first. Which events you really need, how a good rule comes about, and why every alarm needs an answer to the question 'And then?'"
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, monitoring, detection, logging]
draft: true
---

After the break-in, somebody looks in the logs. Everything is there: the 3,000 failed logins, the new administrator at 2:14, the export of 40 GB. It had been there for three weeks. Nobody had looked. A customer called, because their data had turned up for sale.

Collecting logs is not detection. It is an archive. Detection begins with a **question**, and ends with a **person who does something**. In between lies what this post is about. How your app writes good security events is in [Security Logging](/en/security/security-logging/).

## Work backwards

The usual way is: collect everything, buy a tool, see what comes. The bill comes first. The better one goes from back to front:

```mermaid title="Think from right to left, build from left to right"
flowchart LR
  A["<b>4. Sources</b><br/>Which log<br/>shows it?"] --> B["<b>3. Rule</b><br/>What does it<br/>look like?"] --> C["<b>2. Reaction</b><br/>What does<br/>somebody do?"] --> D["<b>1. Scenario</b><br/>What must<br/>not happen?"]
```

1. Which attack on which valuable thing? ([Security Risk](/en/security/security-risk/), [ATT&CK](/en/security/mitre-attack/))
2. If we noticed it: what would we do?
3. By what does one recognise it?
4. What must be in the log for this?

If you have no answer to 2, you do not need the rule. If you find nothing for 4, then you have found the most important gap.

## Which sources first?

By benefit for the effort, for a company with a cloud and web apps:

1. **Login** (identity provider): every login, every change to second factors, every new trusted app
2. **Administrator actions in the cloud**, all accounts, all regions
3. **Mail:** rules for forwarding, phishing reported by users
4. **Your own app:** login, changed rights, exports, rejected accesses
5. **Computers of employees** (an EDR tool)
6. **Pipeline and code hosting:** new keys, changed rules
7. DNS and outgoing traffic

The first two together often cover half of all scenarios, and are small. Network logs are huge, and rarely bring anything at the beginning.

Keep them for at least 90 days immediately searchable, and a year cheaply. Break-ins are often only noticed after weeks. Separate from the system that they are about, and unchangeable. And all with the **same clock** (UTC), otherwise you cannot put a story together.

## A rule

Rules are code: in Git, with tests and a review. Two examples, small enough to run:

```python title="detect.py"
from collections import defaultdict

events = [   # minute, user, what, country
    (0, "amina", "login_failed", "BD"), (1, "amina", "login_ok", "BD"),
    *[(m, u, "login_failed", "XX") for m, u in enumerate(["lena", "omar", "jonas", "priya", "tom", "ines"], 10)],
    (17, "jonas", "login_ok", "XX"), (19, "jonas", "mfa_device_added", "XX"), (24, "jonas", "export", "XX")]

def password_spraying(events, window=30, users=5):
    """One country, many different users, one failed login each."""
    recent = defaultdict(list)
    for minute, user, what, country in events:
        if what == "login_failed":
            recent[country] = [(m, u) for m, u in recent[country] if minute - m < window] + [(minute, user)]
            if len({u for _, u in recent[country]}) == users:
                yield minute, f"password spraying from {country}"

def new_device_then_export(events, window=60):
    """A second factor is added, and data leaves shortly afterwards."""
    added = {}
    for minute, user, what, _ in events:
        if what == "mfa_device_added": added[user] = minute
        if what == "export" and minute - added.get(user, -999) < window:
            yield minute, f"{user}: new second factor, then export"

for rule in (password_spraying, new_device_then_export):
    for minute, message in rule(events): print(f"minute {minute}: {message}")

quiet = [(m, "amina", "login_failed", "BD") for m in range(8)]        # forgot the password
assert list(password_spraying(quiet)) == []
print("one person who forgot their password: no alarm")
```

```text
minute 14: password spraying from XX
minute 24: jonas: new second factor, then export
one person who forgot their password: no alarm
```

Look at what makes them good.

**Password spraying:** one person who mistypes eight times is normal. Six **different** people from the same place, one mistake each, is an attack. The rule looks for the **pattern**, not for the number of errors. A threshold of "10 failed logins" would have caught Amina and missed the attacker.

**New second factor, then export:** both are permitted and happen every day. Only the **order** within an hour is suspicious. Such combinations bring the fewest false alarms.

And the last lines are a **test that nothing happens**. Every rule needs both: one case that it must find, and one that it must leave alone.

In a real tool, you do not write Python, but its query language, or *Sigma*, an open format for rules that can be translated into many tools. In the collection from the Sigma project, there are thousands of finished ones. Take ten, not all of them.

## How do you recognise something bad?

From easy to change to hard to change for the attacker:

- **Known bad addresses and files.** Easy, and out of date tomorrow. As a supplement.
- **Behaviour.** "A web server starts a shell." An attacker can hardly do without this.
- **Unusual for this one.** "Jonas downloads 200 times more than ever before." Good, but noisy. People change.
- **Traps.** The best choice for the beginning!

A **trap** (*honeytoken*) is something that nobody needs: a key named `prod-admin-backup` in a private repository, a customer "Zebra Test Ltd." in the database, a file `passwords.xlsx`. Nobody has a reason to touch it. If somebody does, it is almost certainly an attack or somebody who is looking around. Practically no false alarms, an afternoon of work.

## And then?

An alarm without a next step is noise. For every rule, half a page:

```markdown title="runbook-new-admin.md"
# New administrator in the cloud account
Means:       Somebody got full rights. Rarely legitimate, usually planned
Urgent:      Immediately, also at night
Check:       1. Who did it, from where? 2. Is there a ticket? 3. Ask the person, by PHONE
If unclear:  Lock the new account AND the one that created it. This is allowed without asking
Then:        What did both do in the last 24 hours? (Link to the finished search)
Tested:      2026-11-12
False alarms: 1 in the last 90 days
```

"By phone", since the attacker may be reading the chat. And "allowed without asking" is the most important line: at 3 a.m., nobody may have to look for a manager. Better to lock wrongly once than to wait three hours.

Divide in three:

| Level | What | Reaction |
|---|---|---|
| **Wake somebody** | Almost certain and serious | Now |
| **During the day** | Suspicious | Today, somebody looks |
| **Only collect** | Interesting for later | No message |

The rules for good alarms are the same as in [operation](/en/cloud-devops/good-alerts/). More than a handful of "wake" a month: something is wrong with the rules.

## Too many false alarms

This is what most monitoring dies of. After 50 false ones, the 51st is clicked away, and that was the real one. So:

- Count for **every** rule: how many messages, how many were real? Under one in five: improve or switch off.
- After each false one: can the rule be made more exact? Exceptions **narrow** (this service, this action), and not "everything from the office".
- A rule that has found nothing in a year: is it broken? **Test** it. Perhaps the name of a field has changed.
- Automate the questions at the beginning: from which country, new device, does a ticket exist? Then a person sees a finished picture.

AI assistants are good at this preparation: collect, summarise, compare with old cases. Let them explain **why**, with links to the events, and let a person decide about locking. And note that the logs contain text from attackers. ([Security for AI Agents](/en/security/ai-agent-security/))

## Do it yourself or buy it?

Around the clock, you need at least eight people. Hardly any small or medium-sized company has them. An honest division:

- **During the day:** yourself, one or two people who know the systems.
- **At night and at weekends:** a service provider who watches (*MDR*), with the permission to lock certain things.
- **Knowledge of your app** stays with you. No provider knows that an export of 40 GB is unusual for you.

Clarify before signing: what may they do by themselves? How quickly? How do we test it? And then really test it.

## The first month

1. Logs from login and cloud into one place, 90 days.
2. **Five** rules: new administrator, second factor changed and then something sensitive, log switched off, login from an unusual place, forwarding rule in the mail.
3. Two traps.
4. A runbook for each.
5. **Try each one out**: create a real administrator. How long until somebody writes to you?

The last measurement is your real detection time. Do it again every quarter, without announcing it to the people on duty.

## Common mistakes

- **Collecting everything, without a question.**
- **Alarms without a runbook.**
- **Switching on 800 finished rules.**
- **Never testing a rule.**
- **Logs that the attacker can delete.**
- **Nobody may lock anything at night.**

## Summary

- Begin with a scenario and the reaction, and derive rule and source from them.
- Login and cloud administration are the best first sources.
- Good rules look for patterns and sequences, not for bare numbers, and have two tests.
- Traps have almost no false alarms, and cost an afternoon.
- Each alarm has a next step and somebody who may act. Measure how long it really takes.

## Check yourself

> [!QUESTION] What do you determine first for a new detection rule?
>
> - [ ] Which logs we have
> - [ ] Which tool is the best
> - [x] Which scenario it is about, and what somebody would then do
>
> Without a reaction, the message is useless. The logs are derived from it, and not the other way round.

> [!QUESTION] Why is "10 failed logins by one user" a weak rule against attacks?
>
> - [x] Attackers try one password with many users, and forgetful people trigger it
> - [ ] 10 is too high
> - [ ] Failed logins are not recorded
>
> The pattern counts: many different people from one source. This catches the attacker, and leaves the forgetful person in peace.

> [!QUESTION] What is so good about a trap, such as a key that nobody needs?
>
> - [ ] It stops the attacker
> - [x] Nobody has a reason to use it, so there are hardly any false alarms
> - [ ] It replaces the logs
>
> Normal work never touches it. If it rings, it is worth getting up.

> [!QUESTION] It is 3 a.m., and an unknown administrator account has appeared. What must the person on duty be allowed to do?
>
> - [ ] Write an email to the manager
> - [ ] Wait until the morning
> - [x] Lock the account immediately, without asking anybody
>
> Hours decide. An account locked by mistake is unlocked again in five minutes.

**Next:** the alarm was real. Now it counts. [Prepare for a Serious Incident](/en/security/prepare-for-a-serious-incident/).

**Read more:** the open collection of rules from [Sigma](https://sigmahq.io/).
