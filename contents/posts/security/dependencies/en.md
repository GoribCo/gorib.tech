---
title: "Dependencies: Update Them Before They Hurt You"
description: "Most of the code in your app was written by strangers. Find known holes, update without fear, and protect yourself from packages that turn bad."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [security, npm, dependencies, supply-chain]
draft: true
---

You install one package. npm answers: `added 42 packages`. You know one of them. Behind the other 41 there are people you have never heard of, and their code runs with all the rights of your app, and on your computer.

That is not a reason to write everything yourself. But it is a reason to look after it. In the [OWASP Top 10](https://owasp.org/Top10/2025/A03_2025-Software_Supply_Chain_Failures/) of 2025, this subject is in third place.

You need [Modules and npm](/en/programming/modules-and-npm/). The examples are for npm, but the ideas apply to every language.

## Two different dangers

| | A **hole** in a good package | A package that **is** bad |
|---|---|---|
| What happened | Somebody made a mistake, and it became known | Somebody has built in something harmful on purpose |
| How it gets to you | You have not updated for a long time | You have updated or installed something new |
| What helps | Update quickly | Not be the first to install |

Look at the last line. The two pieces of advice contradict each other. We will come back to this.

## Find known holes

Known holes are collected in public lists. npm compares your packages with them. Here is a project with an old version of a popular package:

```text
$ npm audit
# npm audit report

lodash  <=4.17.23
Severity: high
Command Injection in lodash - https://github.com/advisories/GHSA-35jh-r3h4-6jhm
Prototype Pollution in lodash - https://github.com/advisories/GHSA-p6mc-m468-83gw
…
fix available via `npm audit fix`

1 high severity vulnerability
```

```text
$ npm audit fix
changed 1 package, and audited 2 packages in 746ms
found 0 vulnerabilities
```

`npm audit fix` updates only within the range that your `package.json` allows. With `--force`, it also takes large steps that can break something. Do that by hand, one at a time.

### Not every message is an emergency

After some time, you will see long lists, and most of it does not affect you. Ask:

1. **Does it run in operation**, or only while building? `npm audit --omit=dev` shows only the first kind.
2. **Do we use the part that has the hole?**
3. **Can a stranger reach it**, with data from outside?

Three times yes: today. Otherwise with the next normal update. But do not get used to ignoring the list.

## Update regularly, in small steps

Whoever updates every two weeks has small steps. Whoever waits for two years has to deal with ten large changes on the day on which a dangerous hole becomes known.

Let a program do it. On GitHub, this file is enough for **Dependabot**:

```yaml title=".github/dependabot.yml"
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    groups:
      small-updates:
        update-types: [minor, patch]
    cooldown:
      default-days: 7
```

It opens a pull request with the new versions, and your [tests](/en/cloud-devops/ci-basics/) say whether everything still works. That is the real key: **without tests, every update is a risk, and so nobody does it.** `groups` puts small updates together into one request.

Do not forget: the base image of your [container](/en/cloud-devops/good-dockerfile/), the actions in your workflows, and Node.js itself.

## Packages that turn bad

It has happened several times: attackers took over the account of somebody who maintains a popular package, and published a version with harmful code. It searched for keys and passwords on the computers of everybody who installed it. Often this was noticed within hours, but in these hours, thousands had already installed it.

How do you protect yourself?

### 1. Wait a little

`cooldown` in the file above says: suggest a version only when it is seven days old. In npm itself, you can also set this:

```ini title=".npmrc"
min-release-age=7
```

npm then takes only versions that are at least seven days old. This is the answer to the contradiction above: **wait a week normally, but install an important security update at once.** (Security updates by Dependabot are not affected by the waiting time.)

### 2. Do not run foreign scripts during installation

A package can bring a script that runs **as soon as you install it**. This is how most of this harmful code was started. Since version 12, npm no longer does that by itself:

```text
npm warn install-scripts 1 package had install scripts blocked because they are not covered by allowScripts:
npm warn install-scripts   bad@1.0.0 (postinstall: echo RAN > /tmp/ran)
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
```

Version 11, which comes with Node.js 26, only warns, and runs the script anyway. Update with `npm install -g npm@12`, or set `ignore-scripts=true`. A few packages really need their script, for example to prepare a program for your computer. Allow exactly those.

### 3. Use the lock file

`package-lock.json` contains the exact version and a hash of each package. With **`npm ci`** instead of `npm install`, you get exactly that, on every computer. If a file has been changed, the hash does not match, and the installation stops. So this file belongs in Git, and you should look when it changes although nobody updated anything.

### 4. Type names carefully

`expres`, `lodahs`: people publish packages with names that are easily mistyped. AI assistants also sometimes suggest packages that **do not exist**, and somebody can then create them. So before the first installation, look at the page of the package: who maintains it, since when, how many use it, and where is the code?

### 5. Few secrets where packages are installed

What is not there cannot be stolen. The job that installs and tests needs no key for your server. Separate it from the one that [releases](/en/cloud-devops/deployment-pipeline/).

## The best dependency is none

```mermaid title="Before you install something"
flowchart TD
  A["I need this"] --> B{"Can the language<br/>already do it?"}
  B -->|yes| C["Use that"]
  B -->|no| D{"Is it only<br/>a few lines?"}
  D -->|yes| E["Write them yourself"]
  D -->|no| F{"Maintained, known,<br/>few dependencies?"}
  F -->|yes| G["Install it"]
  F -->|no| H["Look for another"]
```

Many small packages from earlier times are no longer needed, because JavaScript and Node.js can now do it themselves: `fetch`, `structuredClone`, `crypto.randomUUID`, `node --test`.

But for passwords, encryption, and reading complicated files, **do** take a well-known package. Your own few lines would be more dangerous there.

And clean up. `npx knip` finds packages that nobody uses any more. What is not there needs no updates.

## When it has happened

You read that a package that you use was infected:

1. Do you have the bad version? `npm ls name-of-the-package`, and look in the lock file.
2. If it was installed anywhere, treat **all** secrets on this computer or in this job as stolen. Make them invalid and create new ones.
3. Go back to a good version and install everything again, without the old folder `node_modules`.
4. Look in the logs for strange sign-ins.

Changing the package alone is not enough. The keys are already gone.

## Common mistakes

- **Never updating**, because "it works".
- **Always taking the newest at once**, automatically and without tests.
- **`npm install` in the pipeline** instead of `npm ci`.
- **Letting warnings pile up** until nobody reads them any more.
- **`npm audit fix --force`** without looking at what it does.

## Summary

- Most of your code is from others, and it is your responsibility.
- Look for known holes, and update in small steps with tests.
- Wait some days with normal updates, but not with important security updates.
- Do not let foreign scripts run during installation, and use `npm ci`.
- Each package that you do not need is one worry less.

## Check yourself

> [!QUESTION] Why should you not install every new version in the first hour?
>
> - [x] If it was infected, somebody will probably notice it within days
> - [ ] New versions are slower at first
> - [ ] npm charges for early downloads
>
> Many such attacks were discovered quickly. A short waiting time lets others notice it first. For important security updates, make an exception.

> [!QUESTION] What makes regular updates possible at all?
>
> - [ ] A powerful computer
> - [ ] As many packages as possible
> - [x] Automatic tests
>
> They tell you in minutes whether something has broken. Without them, everybody is afraid of updates, and so they do not happen.

> [!QUESTION] What does `npm ci` do differently from `npm install`?
>
> - [ ] It installs only packages without holes
> - [x] It installs exactly the versions in the lock file
> - [ ] It installs always the newest versions
>
> So everybody has the same, and nothing new gets in unnoticed. If the lock file does not match `package.json`, it stops.

> [!QUESTION] An infected package was installed on your computer. You have deleted it. What is still missing?
>
> - [ ] Nothing, the danger is over
> - [ ] Start the computer again
> - [x] Make all the keys that were on this computer invalid, and create new ones
>
> The code has already run, and probably looked for keys. Deleting the package does not bring them back.

**Next:** now look at the whole field: [The OWASP Top 10 for Developers](/en/security/owasp-top-10/).

**Read more:** GitHub's [guide to Dependabot](https://docs.github.com/en/code-security/dependabot), and the npm documentation on [audit](https://docs.npmjs.com/cli/v11/commands/npm-audit) and on [all settings](https://docs.npmjs.com/cli/v12/using-npm/config).
