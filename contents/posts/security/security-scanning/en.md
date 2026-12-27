---
title: "SAST, DAST and Dependency Scanning"
description: "Four kinds of scanner, what each one finds and never will, and how to put them into the pipeline without everybody ignoring them after a week. With a rule of your own."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, ci, sast, devops]
draft: true
---

The new scanner reports 1,240 findings. The team looks at the first twenty: three are test files, five are "possible", one is real. After a week, nobody opens the page any more. Half a year later, the attacker uses number 847.

A scanner is quickly switched on. The work is making sure that people **believe** it. For that, you need to know what each kind can do, and begin small.

You need [CI](/en/cloud-devops/ci-basics/) and [Dependencies](/en/security/dependencies/).

## Four kinds

| | Looks at | Finds well | Never finds |
|---|---|---|---|
| **SAST** | Your code, without running it | SQL from pieces, dangerous functions | Whether an order belongs to you |
| **SCA** | Your packages | Known holes in libraries | New holes, your own mistakes |
| **Secrets** | Code and history | Keys, passwords | Those that do not look like one |
| **DAST** | The running app, from outside | Missing headers, simple XSS, wrong settings | What is behind a complicated login |

(SAST: *static application security testing*. DAST: *dynamic*. SCA: *software composition analysis*.) There are also scanners for images and for infrastructure code. You find those in [Supply Chain](/en/security/software-supply-chain/) and [Terraform in a Team](/en/cloud-devops/terraform-in-a-team/).

**No scanner finds missing rights and mistakes in your business logic.** Those need [tests](/en/security/owasp-api-top-10/), [reviews](/en/security/secure-code-review/) and [thinking](/en/security/threat-modelling/).

```mermaid title="Early what is quick, later what takes time"
flowchart LR
  A["While writing:<br/>secrets, editor"] --> B["Pull request:<br/>SAST, SCA<br/>(only what is new)"] --> C["After the release to test:<br/>DAST"] --> D["Every night:<br/>everything, all branches"]
```

## Secrets first

Because it is quick, has few false alarms, and does the greatest damage:

```bash
docker run --rm -v $PWD:/r ghcr.io/gitleaks/gitleaks:v8.30.1 git /r
```

Best of all before the commit already, as a hook. GitHub can also refuse a push with a known kind of key ("push protection").

If one is found in the history: **replace the key**, do not only delete the line. It has been seen.

## SCA: packages

```bash
osv-scanner scan source -r .
npm audit --omit=dev
```

The question with each finding: **does it concern us?** A hole in a tool that only runs while building is something different from one in your web server. Some tools check whether your code even calls the affected function (*reachability*). That saves a lot of work.

Keep up with small, regular updates by a bot. Then a serious finding is a small step, and not a jump over three main versions.

## SAST: your code

Semgrep and CodeQL are the best known. Semgrep has a special advantage: you can write **rules of your own**, and they look like the code that you are looking for.

```yaml title="rule.yml"
rules:
  - id: order-without-owner
    languages: [javascript]
    severity: ERROR
    message: Load an order only together with its owner
    pattern: |
      db.order.findUnique({where: {id: $ID}, ...})
  - id: sql-from-pieces
    languages: [javascript]
    severity: ERROR
    message: Values belong in the second argument of query()
    pattern: |
      $DB.query(`...${$X}...`, ...)
```

`$ID` stands for anything, and `...` for "whatever else is there". Our test file has four lines, two bad ones and two good ones:

```js title="src/orders.js"
export const show = (db, req) => db.order.findUnique({ where: { id: req.params.id } })
export const mine = (db, req) => db.order.findFirst({ where: { id: req.params.id, userId: req.user.id } })
export const search = (db, q) => db.query(`SELECT * FROM products WHERE name LIKE '%${q}%'`)
export const safe = (db, q) => db.query('SELECT * FROM products WHERE name LIKE $1', [`%${q}%`])
```

```bash
semgrep scan --config rule.yml --metrics=off --error src
```

```text
src/orders.js
  ❯❯❱ order-without-owner
        Load an order only together with its owner
          1┆ export const show = (db, req) => db.order.findUnique({ where: { id: req.params.id } })
  ❯❯❱ sql-from-pieces
        Values belong in the second argument of query()
          3┆ export const search = (db, q) => db.query(`SELECT * FROM products WHERE name LIKE '%${q}%'`)
```

Both bad ones were found, and the good ones left alone. With `--error`, the command ends with 1, and the build stops.

Look at the first rule: no finished scanner knows that orders in **your** company need an owner. Here lies the greatest value. Every [finding from a review](/en/security/secure-code-review/) that can be described in this way becomes a rule, and never comes back.

## DAST: from outside

ZAP opens your app and tries things out. The quick variant only looks, and does not attack:

```yaml title="in the workflow, after the release to test"
- run: >
    docker run --rm ghcr.io/zaproxy/zaproxy:2.17.1
    zap-baseline.py -t https://test.example.com -I
```

(`-I` means: warnings do not stop the build.) The complete variant attacks for real, fills in forms, and creates data. So **only against a test environment that belongs to you**.

If you have an [OpenAPI description](/en/backend/openapi/), give it to ZAP. Otherwise it finds only what is linked somewhere, and with an API, that is nothing.

## So that people believe it

This is the difficult part. A way that works:

**1. Only new things stop the build.** The 1,240 old ones are the starting line (*baseline*). They are listed, but nobody has to clear them away in order to change a comma. New ones do not get in. So the number can only fall.

**2. Begin with ten rules**, and not with a thousand. Those with nearly no false alarms, and with serious consequences. After a month, ten more. Look at how many of the findings are really repaired. If it is less than half, the rule is bad, and not the team.

**3. Quick.** A scan of a pull request takes at most a few minutes, and only looks at the changed files. The thorough one runs at night.

**4. At the right place.** As a comment on the line in the pull request, with a sentence on what to do. Nobody logs in to a separate page.

**5. Exceptions with a reason:**

```js
// nosemgrep: sql-from-pieces -- table name from a fixed list, see ticket 733
```

Without a reason and a name, an exception is only a way of switching it off.

**6. An owner for each finding.** "The security team" does not repair code. The team that wrote it does, and is helped.

**7. Sort by risk**, and not by colour. Something "medium" on the login page is more important than something "critical" in a script that nobody can reach. See [Rate a Vulnerability](/en/security/rate-a-vulnerability/).

## What does it cost?

For a small team, everything here is free: Gitleaks, OSV-Scanner, Semgrep in the open edition, ZAP. CodeQL is free for public repositories. More expensive products bring fewer false alarms, a common overview, and rights management. They are worth it when you have many repositories, and **after** you know that somebody deals with the findings.

AI assistants can help to sort: "Is this finding reachable, and why?" The answer is a suggestion, and not a decision. Do not let them close findings by themselves.

## In which order?

1. Secrets, with a stop, today.
2. SCA with an update bot, this week.
3. SAST with ten rules, only for new things, this month.
4. DAST, the quick variant, against the test environment.
5. Rules of your own from your reviews.

## Common mistakes

- **Switching on everything at once.**
- **Stopping the build because of old findings.** Then somebody switches the scanner off.
- **Counting findings as success.** What counts is what was repaired.
- **"The scanner is green, so we are secure."**
- **DAST with full force against production.**

## Summary

- SAST reads code, SCA packages, DAST looks from outside, and a secret scanner looks for keys.
- None of them finds missing rights or mistakes in the business.
- Begin with few, reliable rules, and stop only new findings.
- Rules of your own are the most valuable: they know your code.
- Findings need an owner, a reason for exceptions, and a sensible order.

## Check yourself

> [!QUESTION] Which kind finds that a library has a known hole?
>
> - [ ] SAST
> - [x] SCA
> - [ ] DAST
>
> It compares the list of your packages with databases of known holes. SAST looks at your own code.

> [!QUESTION] A new scanner reports 1,200 old findings. What do you do with the pipeline?
>
> - [ ] Stop everything until all are repaired
> - [ ] Switch the scanner off again
> - [x] Let only new findings stop the build, and clear away the old ones by risk
>
> This way, nothing gets worse from today on, and the team can go on working. The old ones become fewer step by step.

> [!QUESTION] The scanner finds an AWS key in an old commit. The line has already been deleted. What is necessary?
>
> - [x] Lock the key and create a new one
> - [ ] Nothing, it is no longer there
> - [ ] Hide the finding
>
> It stays in the history, and may have been copied long ago. Only a new key makes the old one worthless.

> [!QUESTION] Your scanners are all green. What do you still not know?
>
> - [ ] Whether a known hole is in a package
> - [ ] Whether SQL is put together from pieces
> - [x] Whether one customer can see the orders of another
>
> No tool knows who owns what. For this, you need tests with two users, and people who think.

**Next:** your code is checked. What about the cloud in which it runs? [Cloud Security Basics](/en/security/cloud-security-basics/).

**Read more:** the documentation of [Semgrep](https://semgrep.dev/docs/), also on writing rules.
