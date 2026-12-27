---
title: "Deploy in a Customer's Cloud or Private Network"
description: "It runs on your laptop. The customer's servers have no internet, a proxy with its own certificate, and updates only on Tuesdays. What to ask beforehand, and how to build a package that arrives."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [cloud, deployment, fde, containers]
draft: true
---

`docker pull` … and nothing happens. The server at the customer's has no access to the internet. You copy the image by USB stick, after two days for the approval. It starts, and crashes: it wants to load a language model from the internet. Then: "certificate not trusted". And then the news that changes are only allowed on Tuesdays between 20:00 and 22:00. It is Wednesday.

In your own cloud, you decide. At the customer's, you are a guest, with luggage. It should be packed so that everything is in it.

## Three environments

| | You have | Typical |
|---|---|---|
| **Your cloud**, one area per customer | Full control | Most products |
| **The customer's cloud** (AWS, Azure, Google Cloud) | Limited rights in their account | Larger companies |
| **Private network**, possibly without internet (*air-gapped*) | A person who types for you | Hospitals, factories, authorities, banks |

The further down, the more expensive for everybody. So first ask whether "It has to run at ours" is really a requirement. Sometimes "The data must be stored in the EU" is behind it, and this can be solved more simply. But if it is a requirement, take it seriously from the first day.

## Twenty questions on the first day

Do not send them as a questionnaire. Go through them with the administrator, 45 minutes:

**Network:** Is there internet to the outside? Directly, through a proxy, only to certain addresses? Who reaches our application, from where? Who issues names (DNS) and certificates? Does the proxy break open encrypted connections?

**Platform:** Kubernetes, Docker, virtual machines? Which versions, which processor (x86 or ARM)? Do containers have to run without root? Is there an internal registry for images?

**Data:** Which database may we use? Who makes backups? Where may files go?

**Login:** Which identity provider? Does our service get an account of its own?

**Operation:** When may something be changed? Who approves it, how long beforehand? Where do logs go? Who is called at night?

**Access:** How do **we** get in if something is wrong? VPN, only on site, only with somebody watching?

The answers go on one page that you keep up to date. Each unasked question costs you about three days later.

## A package that needs nothing

The basic rule: **everything that is needed is in the package, or is explicitly on the list of requirements.**

```mermaid title="Package outside, check, bring in, install"
flowchart LR
  A["Your pipeline:<br/>images, chart, scripts,<br/>models, instructions"] --> B["Signed package<br/>+ checksums<br/>+ SBOM"] --> C["Customer checks<br/>and scans"] --> D["Internal<br/>registry"] --> E["Test system"] --> F["Production"]
```

Without internet, images are written into a file and read in again there:

```bash title="outside.sh"
docker buildx build --platform linux/amd64 -t shop-assistant:1.4.2 --load .
docker pull --platform linux/amd64 postgres:19-alpine
docker save shop-assistant:1.4.2 postgres:19-alpine | gzip > images-1.4.2.tar.gz
shasum -a 256 images-1.4.2.tar.gz > images-1.4.2.sha256
```

```bash title="inside.sh"
shasum -a 256 -c images-1.4.2.sha256
docker load -i images-1.4.2.tar.gz
docker tag shop-assistant:1.4.2 registry.customer.internal/shop-assistant:1.4.2
docker push registry.customer.internal/shop-assistant:1.4.2
```

(Under Linux, the command is often `sha256sum`.) Note `--platform`: your Mac builds for ARM, and the server is an x86. This is a classic for the first evening. For larger installations on Kubernetes without internet, there are tools that pack everything together, such as [Zarf](https://zarf.dev/).

What people forget to put in:

- **Models** and tokenizer files that a library loads when starting
- Fonts, maps, scripts from a CDN in the interface
- Packages that are installed at start-up
- Base images of helpers and `initContainers`
- Licence checks that "phone home"

### The test: pull the plug

Before you travel: start your package on a machine **without** internet. For a first impression, this is enough:

```bash
docker run --rm --network none shop-assistant:1.4.2
```

It will complain that the database is missing. But it must not try to load something. Do it properly once with a complete test environment that has no way out. It almost always finds one thing.

## Settings outside, not inside

One package for all customers. What differs comes from outside: addresses, names, limits. Three things that you should provide for, as almost every second customer needs them:

1. **A certificate authority of their own.** Internal servers and proxies use certificates that your container does not know. There must be a place where one can put the file, and it must be used by **all** parts, including your Python or Node libraries. The wrong way is to switch off the check (`verify=False`). Never do that, not even "just for a test".
2. **A proxy:** `HTTP_PROXY`, `HTTPS_PROXY`, and also `NO_PROXY` for the internal addresses.
3. **Images from another registry:** the address in the chart must be adjustable.

Secrets come from the customer's store, and not from your file. And at start-up, the program should check everything and say **clearly** what is missing: "Cannot reach the database db.internal:5432 (timed out)" instead of a stack trace. At the other end, there is a person who does not know your code, and reads it to you over the phone.

## Few rights

Ask for as little as possible, and explain each right. A list like this speeds up any approval:

| Right | What for | Where |
|---|---|---|
| Read | Bucket `invoices-in` | only this |
| Write | Bucket `invoices-out` | only this |
| Use | Key for encryption | only this one |

In the customer's cloud: a role with a time limit that your pipeline takes on through a trust relationship (OIDC), no permanent keys. "We need administrator rights" is the sentence with which you lose weeks. ([Cloud Security Basics](/en/security/cloud-security-basics/))

And everything as code: with Terraform or OpenTofu, their team can **read** what you will create before it exists. ([Infrastructure as Code](/en/cloud-devops/infrastructure-as-code/))

## AI in a closed network

If no data may go out, there are three ways: a model in the customer's **own** cloud (many cloud providers offer strong ones in the customer's region), an open model on their hardware, or an approved exception with a contract. Clarify it **before** the prototype. A demo with the strongest model over the internet, which then has to run with a small one in the basement, ends in disappointment. ([Buy, Host or Train](/en/ai/buy-host-or-train/))

## Updates

It is installed once, and updated for years. This is where the real effort is:

- **A version that is still supported** for each customer, written in a list. After two years, five customers have five versions, unless you prevent it. Agree: at most two versions back.
- **Skipping must work.** The customer goes from 1.4 to 1.9. Test this path, including the changes to the database.
- **A way back**, described and tried out. A backup beforehand is part of the instructions.
- **Instructions that somebody can carry out without you**: numbered, with the expected output after each step.
- **Security holes do not wait** until Tuesday. Agree on a quick way for emergencies.

## When something is wrong, and you can't get in

Build in a command that creates a **diagnostic package**: versions, settings (without secrets), the last logs, results of a self-test. The customer looks at it, sends it to you. That replaces ten emails of the kind "Can you please also send …".

```text
$ assistant doctor
[ok]     version 1.4.2
[ok]     database reachable, 41 migrations applied
[FAILED] identity provider: certificate not trusted (issuer: Customer Root CA)
         → put the certificate in /etc/assistant/ca/ and restart
[ok]     storage writable, 212 GB free
```

It is one day of work, and pays off with the first customer.

## Common mistakes

- **Asking about the network after building.**
- **Loading something from the internet at start-up.**
- **Built for the wrong processor.**
- **Switching off the certificate check.**
- **Demanding administrator rights.**
- **Thinking of the installation and not of the updates.**

## Summary

- Clarify network, platform, login, change times and access on the first day.
- The package contains everything, with checksums, and is tried out once without any network.
- Differences come from settings: own certificates, proxy, registry, addresses.
- Ask for few, justified rights, and show everything as code.
- Plan updates, a way back and a diagnostic command from the beginning.

## Check yourself

> [!QUESTION] Your container starts at your place, but not at the customer's without internet. What is the most frequent cause?
>
> - [ ] Too little memory
> - [x] It loads something from outside at start-up, a model for example
> - [ ] Docker needs an internet connection
>
> You do not notice it with an internet connection. A test with `--network none` before the trip shows it in a minute.

> [!QUESTION] "certificate not trusted" when calling an internal service of the customer. What is right?
>
> - [ ] Switch off the check, it is an internal network after all
> - [ ] Use HTTP
> - [x] Add the customer's certificate authority to the container
>
> Internal services often use certificates of the company's own. Without the check, anybody in the network could pretend to be this service.

> [!QUESTION] Which request for rights will be approved fastest?
>
> - [x] A short table: which right, for what, for which single resource
> - [ ] Administrator, reduced later
> - [ ] "What you think is right"
>
> The people there must be able to answer for it. If they can see and understand every line, they have no reason to hesitate.

> [!QUESTION] After two years, eight customers have six different versions. What should have been agreed?
>
> - [ ] That nobody gets updates
> - [x] How many versions back are supported, and how updates are done
> - [ ] That every customer gets their own code
>
> Without an agreement, everybody stays where it works. Then you repair each security hole six times.

**Next:** before you may install anything, somebody sends you 200 questions. [Pass a Customer's Security Review](/en/career/pass-a-security-review/).

**Read more:** the documentation of [Zarf](https://docs.zarf.dev/) shows what a package for networks without internet really has to contain, also if you never use it.
