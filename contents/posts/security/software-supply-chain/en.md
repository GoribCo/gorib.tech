---
title: "Software Supply Chain Security: SBOMs, Signing and SLSA"
description: "You wrote 2 percent of what you deliver. How do you know what is in the rest, that nobody swapped it on the way, and that it really comes from your code?"
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, devops, supply-chain, containers]
draft: true
---

We built a tiny image: a server with 20 lines, on the base `node:26-alpine`. Then we asked a tool what is inside. The answer: **165 packages**. We had written one of them.

Everything that is involved between your keyboard and production is your **software supply chain**: packages, base images, build tools, the CI, the registry. Attackers like it, because one place in it reaches thousands of companies at once. In 2024, a back door was found in the compression library `xz`, prepared over years. In 2025, a widely used GitHub Action was changed so that it wrote secrets into logs, and a worm spread by itself through npm packages.

Good programs of your own do not help against that. Three questions do:

| Question | Tool |
|---|---|
| **What** is in it? | SBOM |
| **Who** built it, and from what? | Provenance (SLSA) |
| Has it been **changed** since then? | Signature |

You need [Dependencies](/en/security/dependencies/) and [CI](/en/cloud-devops/ci-basics/).

```mermaid title="Every link can be attacked"
flowchart LR
  A["Your code"] --> C["CI builds"]
  B["Packages,<br/>base image,<br/>actions"] --> C
  C --> R["Registry"] --> K["Cluster"]
  X1["taken-over<br/>package"] -.-> B
  X2["changed<br/>action"] -.-> C
  X3["swapped<br/>image"] -.-> R
```

## 1. SBOM: the list of ingredients

An SBOM (*software bill of materials*) lists every component with its version. There are two usual formats, SPDX and CycloneDX.

```bash
docker save shop:1 -o shop.tar
docker run --rm -v $PWD/shop.tar:/i.tar anchore/syft:v1.58.0 docker-archive:/i.tar -o spdx-json > sbom.json
```

What is it good for? For the day when the news says: "Serious hole in the library X." Without a list, you search through 60 repositories for two days. With it, you ask: "Which of our images contain X, and in which version?", and have an answer in a minute. So collect the SBOMs in one place where you can search. One that lies in a folder helps nobody.

It is also increasingly **required**: by large customers, by authorities in the USA, and in the EU by the Cyber Resilience Act, whose main obligations apply from December 2027.

An SBOM says nothing about whether something is bad. It is a list, and not a judgement.

## 2. Look for known holes

```bash
docker run --rm -v $PWD/shop.tar:/i.tar aquasec/trivy:0.77.0 \
  image --input /i.tar --ignore-unfixed --severity HIGH,CRITICAL
```

In our image with 20 lines, there were 40 known holes with a repair available, 25 of them "high". None was in our code. 28 were in `npm`, which is in the base image, and which our program never uses. The rest were in BusyBox.

With a base image without npm and without a shell, it was **0**. How that works is shown in [Container Security](/en/security/container-security/). This is the best lesson of the whole topic: **what is not in it needs no update.**

What do you do with the list, so that nobody drowns in it?

1. **Update the base image**, automatically, every week. This removes most of it.
2. Can the hole be reached at all? If not, write it down with a reason and an end date (formats such as VEX exist for this).
3. A new "critical" one with a repair stops the release. Everything else becomes a task.
4. Scan what is **running** too, every day. Holes are found after you have released.

## 3. Sign: has it been changed?

A signature proves two things: it comes from whoever has the key, and not one byte has changed. A small attempt with **Cosign**:

```text
sign the file        → ok
check the file       → Verified OK
add one line, check  → Error: invalid signature
```

But where do you put the key? If it is stolen, the thief signs. So there is a way **without a key of your own** ("keyless", with Sigstore): the CI job proves its identity with a token ("I am the workflow `release.yml` in `example/shop`, branch `main`"), gets a certificate for a few minutes, and signs. The signature is written into a public log. There is nothing that somebody could steal later.

In Kubernetes, a rule then checks (with Kyverno, for example): *only images that were signed by this workflow of ours may start.* A signature that nobody checks is only decoration.

## 4. Provenance: how did it come about?

A signature says "from us". It does not say whether it was built from the right commit, or on somebody's laptop. This is what a **provenance attestation** is for: a signed statement by the build system, with repository, commit, workflow and time.

**SLSA** (say "salsa") sorts how much you can trust it:

| Level | Meaning |
|---|---|
| Build L1 | There is a statement of how it was built |
| Build L2 | It was built on a hosted system, which signs the statement |
| Build L3 | The build is so isolated that the project itself cannot forge the statement |

L1 and L2 are quickly reached with GitHub Actions:

```yaml title=".github/workflows/release.yml"
name: release
on:
  push:
    branches: [main]

permissions: {}                 # nothing by default

jobs:
  image:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write           # push the image
      id-token: write           # prove who this job is
      attestations: write       # store the proof
    env:
      IMAGE: ghcr.io/example/shop
    steps:
      - uses: actions/checkout@v7
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v7
        id: build
        with:
          push: true
          tags: ${{ env.IMAGE }}:${{ github.sha }}
      - uses: anchore/sbom-action@v0
        with:
          image: ${{ env.IMAGE }}@${{ steps.build.outputs.digest }}
          format: spdx-json
          output-file: sbom.spdx.json
      - uses: actions/attest@v4             # who built it, from which commit
        with:
          subject-name: ${{ env.IMAGE }}
          subject-digest: ${{ steps.build.outputs.digest }}
          push-to-registry: true
      - uses: actions/attest@v4             # what is in it
        with:
          subject-name: ${{ env.IMAGE }}
          subject-digest: ${{ steps.build.outputs.digest }}
          sbom-path: sbom.spdx.json
          push-to-registry: true
```

Anybody can then check:

```bash
gh attestation verify oci://ghcr.io/example/shop:$TAG --repo example/shop
```

Look at `permissions` in the file: at the top, nothing, and in the job only what it needs. That is half of the security of a CI.

## The CI itself is the target

It has access to the code, the registry and production. That is why:

- **Fix foreign actions to a commit**, and not to a tag: `uses: some/action@8f4b…  # v3.2.1`. A tag can be moved, and that is exactly what happened in 2025. (To keep the example readable, there are tags in it. In your repository, take the long commit number. Dependabot and Renovate update those too.)
- **No fixed keys** to the cloud, but short-lived access by OIDC.
- **Code from strangers** (pull requests from forks) gets no secrets. Take particular care with `pull_request_target`.
- **`npm ci` and not `npm install`**, with a lock file. And with `--ignore-scripts`, where it works, no foreign code runs while installing.
- **Do not take new versions on the first day.** Taken-over packages are usually discovered within hours or days. A waiting time of some days (package managers and Renovate have a setting for this) avoids many of them.
- **A review** for changes to the workflows, as strict as for the code.

## Images: a fixed number, and not only a name

`node:26-alpine` is something different today than next month. With the **digest**, you always get the same:

```dockerfile
FROM node:26-alpine@sha256:…
```

Let a bot raise it regularly. Otherwise you have it stable, but old.

And also start images by their digest: then what was checked and what is running are really the same.

## In which order?

1. Lock files, and automatic updates in small steps.
2. `permissions` in all workflows, OIDC instead of keys, actions fixed.
3. Scan images, small base images.
4. Create SBOMs, and collect them where they can be searched.
5. Provenance and signatures, **and** the check in the cluster.

The first three bring the most, and cost the least. Many begin with number 5 because it sounds impressive.

## Common mistakes

- **An SBOM for the drawer.**
- **Signing without checking.**
- **500 reported holes**, which nobody sorts. Then the one that matters is overlooked.
- **`curl … | sh` in the build.** This is foreign code of today, without any check.
- **Actions from strangers with all rights.**

## Summary

- Most of what you deliver was written by others. Make a list of it.
- An SBOM answers "are we affected?" in minutes.
- A signature protects against swapping, and provenance shows the origin. Both only count if somebody checks them.
- The CI is a main target: few rights, short-lived access, fixed actions.
- The smallest image has the fewest holes.

## Check yourself

> [!QUESTION] In the evening, a serious hole in a widespread library becomes known. What helps the most now?
>
> - [ ] A signature on every image
> - [x] SBOMs of all the images, in which you can search
> - [ ] A faster CI
>
> First you have to know where the library is. After that come the update and the release.

> [!QUESTION] Why is `uses: some/action@v3` a risk?
>
> - [ ] Version 3 is always out of date
> - [ ] GitHub does not support it
> - [x] The tag can later point to different code
>
> Whoever takes over the project moves the tag, and your CI runs the new code. A commit number cannot be changed.

> [!QUESTION] What does a provenance attestation say?
>
> - [x] From which commit, and by which workflow, the image was built
> - [ ] That there are no holes in it
> - [ ] Who is allowed to use it
>
> It shows the origin. Whether the content is good is a different question, for which there are reviews and scanners.

> [!QUESTION] You sign all of the images, but the cluster starts unsigned ones too. How much does it bring?
>
> - [ ] Full protection
> - [x] Hardly anything, because nobody checks
> - [ ] It makes starting faster
>
> An attacker would simply bring in an image without a signature. Only the rule in the cluster closes the door.

**Next:** the image is clean. What may it do when it is running? [Container Security Basics](/en/security/container-security/).

**Read more:** the levels of [SLSA](https://slsa.dev/spec/v1.2/build-track-basics).
