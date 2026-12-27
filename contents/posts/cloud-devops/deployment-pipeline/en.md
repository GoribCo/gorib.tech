---
title: "Your First Deployment Pipeline with GitHub Actions"
description: "Push to main, and your server runs the new version: tested, built once, checked for health, and back to the old one by itself if something is wrong."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [github-actions, deployment, docker, ci-cd]
draft: true
---

To release a new version, you sign in to the server, fetch the code, build, restart, and look whether it works. There are nine steps, and you know them by heart. On the day when you are ill, nobody else can do it.

A **deployment pipeline** does these steps for you, always in the same way. In this post you build one: from a push on GitHub to a running container on your server, including the way back when something goes wrong.

You need [CI Basics](/en/cloud-devops/ci-basics/), a [good Dockerfile](/en/cloud-devops/good-dockerfile/), [Compose](/en/cloud-devops/docker-compose/) and a server that you reach with [SSH](/en/networking/ssh/).

## The plan

```mermaid title="From a push to a running version"
flowchart LR
  A["Push<br/>to main"] --> B["Test"]
  B -->|green| C["Build the image,<br/>put it in a registry"]
  C --> D["Server fetches<br/>this image"]
  D --> E{"Healthy?"}
  E -->|yes| F["New version<br/>is running"]
  E -->|no| G["Back to the<br/>old version"]
```

Two principles are behind it:

1. **Build once.** The image that was tested is exactly the one that runs. Nobody builds again on the server.
2. **Every version has a name of its own.** We take the number of the commit. So you always know what is running, and you can go back to each one.

## On the server: one file and one script

In the folder `shop`, there are two files. First, what should run:

```yaml title="shop/compose.yaml"
services:
  web:
    image: ghcr.io/amina/shop-api:${TAG:?TAG is missing}
    ports:
      - "127.0.0.1:4000:4000"
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:4000/health"]
      interval: 2s
      retries: 5
    restart: unless-stopped
```

`${TAG:?…}` means: the version must be given from outside. The [health check](/en/cloud-devops/docker-compose/) asks the app whether it answers.

Then the script that brings a new version:

```bash title="shop/deploy.sh"
#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
new=$1
old=$(cat current-tag 2>/dev/null || true)

start() {
  TAG=$1 docker compose up -d --wait --wait-timeout 60
}

TAG=$new docker compose pull --quiet

if start "$new"; then
  echo "$new" > current-tag
  echo "Now running: $new"
else
  echo "Version $new is not healthy" >&2
  if [[ -n "$old" ]]; then
    start "$old"
    echo "Went back to $old" >&2
  fi
  exit 1
fi
```

- It remembers the old version in the file `current-tag`.
- `up -d --wait` starts the new version and waits until it is healthy, for 60 seconds at most. If it is not, the command fails.
- Then the script starts the old version again and ends with `exit 1`, so that GitHub also shows red.

**Try it by hand first.** A script that does not work by hand will not work in a pipeline either, and there it is much harder to find out why. This is what it looks like with a good version, and then with one that starts but does not answer:

```text
$ ./deploy.sh v1
Now running: v1

$ ./deploy.sh v2
Version v2 is not healthy
Went back to v1
```

(The messages of Docker are left out.) During the second attempt, the app was away for some seconds. For a small project, that is acceptable. If it is not, you need two copies and a [load balancer](/en/system-design/load-balancing/) that sends visitors only to healthy ones.

## A key only for this purpose

GitHub has to get into your server. Make a key for it, and do not use your own:

```bash
ssh-keygen -t ed25519 -f deploy_key -N "" -C "github-deploy"
```

The public part goes into `~/.ssh/authorized_keys` on the server, for a user who may run Docker. Be aware of this: **who may use Docker is practically root** on this machine. So treat this key accordingly.

Then on GitHub, in your repository under **Settings → Environments**, create one with the name `production` and add:

| Name | Kind | Content |
|---|---|---|
| `DEPLOY_KEY` | Secret | The private key |
| `DEPLOY_KNOWN_HOSTS` | Secret | The output of `ssh-keyscan your-server`, after you have compared the fingerprint |
| `DEPLOY_TARGET` | Variable | `amina@203.0.113.7` |

Delete `deploy_key` from your computer after that.

Many examples on the internet write `StrictHostKeyChecking=no` instead of the second line. Then the pipeline would hand your new version to anybody who pretends to be your server.

## The workflow

```yaml title=".github/workflows/release.yml"
name: Release

on:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: production
  cancel-in-progress: false

env:
  IMAGE: ghcr.io/${{ github.repository }}

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm test

  build:
    needs: test
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v7
      - uses: docker/setup-buildx-action@v4
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v7
        with:
          push: true
          tags: ${{ env.IMAGE }}:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    needs: build
    runs-on: ubuntu-latest
    timeout-minutes: 10
    environment: production
    steps:
      - name: Deploy over SSH
        env:
          SSH_KEY: ${{ secrets.DEPLOY_KEY }}
          KNOWN_HOSTS: ${{ secrets.DEPLOY_KNOWN_HOSTS }}
          TARGET: ${{ vars.DEPLOY_TARGET }}
        run: |
          install -m 700 -d ~/.ssh
          install -m 600 /dev/null ~/.ssh/id_ed25519
          echo "$SSH_KEY" > ~/.ssh/id_ed25519
          echo "$KNOWN_HOSTS" > ~/.ssh/known_hosts
          # shellcheck disable=SC2029
          ssh "$TARGET" ./shop/deploy.sh "$GITHUB_SHA"
```

Three jobs, one after the other. `needs` says what must be green before.

- **`permissions`**: at the top, everything may only read. Only the job `build` may write packages.
- **`concurrency`**: two releases never run at the same time. The second one waits.
- **`GITHUB_TOKEN`** is made by GitHub for each run and is worthless afterwards. You do not have to store a password for the registry.
- **`tags: …:${{ github.sha }}`** gives the image the number of the commit.
- **`cache-from` and `cache-to`** keep the finished layers, so that the next build is quicker.
- **`environment: production`**: only this job can read the secrets of this environment. In the settings, you can also say that somebody has to approve first.

The image lies in the registry of GitHub, `ghcr.io`. If it is private, the server has to sign in there once: `docker login ghcr.io`, with a token that may only **read** packages.

## The first run

Push a small change and watch the tab **Actions**. If something is red, go through it from the front: which job, which step, which line? The usual ones:

| Message | Reason |
|---|---|
| `denied` while pushing the image | `packages: write` is missing, or the name of the image contains capital letters |
| `Host key verification failed` | `DEPLOY_KNOWN_HOSTS` is empty or belongs to another server |
| `Permission denied (publickey)` | The key or the user is wrong |
| `unauthorized` on the server | The server is not signed in to the registry |

Then do the most important test: **push a version that is broken on purpose**, for example one that does not answer to `/health`. Does the old one come back? Do you get a message? You want to see this on a quiet afternoon, and not for the first time on the day when it counts.

## Go back by hand

Sometimes a version is healthy but still wrong: the prices are twice as high. Then:

```bash
ssh shop './shop/deploy.sh <number of an older commit>'
```

That takes seconds, because the image already exists. **Go back first, and search afterwards.**

This has a limit: the [database](/en/databases/database-migrations/). If the new version has deleted a column, the old one no longer runs. So change tables in small steps that both versions can live with: first add, later remove.

## CI, delivery, deployment

You will hear three terms:

- **Continuous integration:** every change is tested.
- **Continuous delivery:** every good change **can** be released, with one click.
- **Continuous deployment:** every good change **is** released by itself.

We have built the third. If you activate an approval for the environment, it becomes the second. Choose what fits: with good tests and small changes, automatic is the calmer way.

## What you could add next

- A message in your chat when a release fails.
- A second environment, `staging`, which looks like the real one and gets every version first.
- A check after the release that does what a user does: sign in, open a page.
- Instead of opening the SSH port for GitHub, let the server ask for new versions by itself, or use a platform. For a team, this is often the better way, because no key for the server lies outside.

## Common mistakes

- **Building on the server.** Then something else runs than what was tested.
- **The tag `latest`.** Nobody knows which version that is, and there is no way back.
- **Automatic releases without tests.** Then you only break things faster.
- **Changing something on the server by hand.** The next release overwrites it, or fails because of it.
- **No attempt with a broken version.**

## Summary

- A pipeline does each release in the same way: test, build, start, check.
- Build once, and give each version a unique name.
- Wait for the health check, and go back by yourself if it fails.
- A key of its own for the pipeline, in an environment, and never without checking the server.
- Practise the failure.

## Check yourself

> [!QUESTION] Why does the image get the number of the commit as its tag, and not `latest`?
>
> - [ ] `latest` is not allowed in a registry
> - [x] So that you know what is running, and can go back to a certain version
> - [ ] The image becomes smaller
>
> `latest` is a different image after each build. With the number, each version stays available under a name of its own.

> [!QUESTION] The new version starts, but the health check fails. What does our script do?
>
> - [ ] It waits until somebody looks at it
> - [ ] It leaves both versions running
> - [x] It starts the old version again and reports a failure
>
> People need a working app now. The red run on GitHub makes sure that the problem does not go unnoticed.

> [!QUESTION] Where is the image built?
>
> - [x] Once, in the pipeline
> - [ ] On the server at each release
> - [ ] On your laptop
>
> So exactly what was tested runs. If you build again on the server, a newer package may come in, and nobody has tested that.

> [!QUESTION] A release deleted a column, and the new version is broken. Why is it not enough to start the old image?
>
> - [ ] Old images are deleted automatically
> - [x] The old version expects the column that no longer exists
> - [ ] The registry allows only the newest version
>
> The image can go back, the database cannot. That is why you first stop using a column, and remove it only in a later release.

**Next:** a pipeline has keys and settings. Treat them well: [Settings and Secrets](/en/cloud-devops/settings-and-secrets/).

**Read more:** GitHub on [environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) and on the [container registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry).
