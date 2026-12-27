---
title: "Write a Good Dockerfile"
description: "From 1.9 GB to 260 MB, faster builds, no secrets inside, and an app that ends politely: improve a Dockerfile step by step."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [docker, containers, security, performance]
draft: true
---

Your first Dockerfile works. But the image has almost 2 GB, each build takes minutes although you changed only one line, and when you stop the container, requests are cut off in the middle.

All three are easy to repair. In this post you improve one step by step, and measure what it brings.

You need [Docker Basics](/en/cloud-devops/docker-basics/). The example is a small server in TypeScript. It has a build step, as most real projects do.

## Where we begin

```dockerfile title="Dockerfile"
FROM node:26
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build
CMD npm exec -- node dist/server.js
```

And the server:

```ts title="server.ts"
import { createServer } from 'node:http'

const port = Number(process.env.PORT ?? 4000)

const server = createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify({ status: 'ok', path: req.url }))
})

server.listen(port, () => console.log(`Ready on port ${port}`))

process.on('SIGTERM', () => {
  console.log('Closing')
  server.close()
})
```

It works. The image takes **1.87 GB** on the disk.

## Step 1: build in one place, run in another

To **build**, you need the TypeScript compiler. To **run**, you do not. So why should it be in the finished image?

A Dockerfile may have several stages. Each begins with `FROM`, and only the last one is kept:

```dockerfile title="Dockerfile"
# Stage 1: build
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json server.ts ./
RUN npm run build

# Stage 2: only what the app needs to run
FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
USER node
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=3s CMD wget -qO- http://127.0.0.1:4000/ || exit 1
CMD ["node", "dist/server.js"]
```

`COPY --from=build` fetches only the finished JavaScript out of the first stage. The compiler and the TypeScript files stay behind.

```mermaid title="Two stages, only one is delivered"
flowchart LR
  subgraph A["Stage 1: build"]
    A1["All packages"] --> A2["Compiler"] --> A3["dist/"]
  end
  subgraph B["Stage 2: the image"]
    B1["Node.js"] --- B2["Packages for<br/>running"] --- B3["dist/"]
  end
  A3 -->|COPY --from=build| B3
```

| Version | On the disk | Sent over the network |
|---|---|---|
| Before | 1.87 GB | 459 MB |
| After | 262 MB | 69 MB |

It is seven times smaller. A large part comes from `node:26-alpine` instead of `node:26`: the large image contains many tools that our app never uses.

Smaller is not only faster. What is not in there cannot have a security problem either.

**Which base image?** Alpine is very small, but it uses another system library (musl instead of glibc). A few packages with native parts have trouble with it. If you see strange errors, take `node:26-slim`, which is based on Debian. For languages such as Go, the last stage can even be almost empty.

## Step 2: what rarely changes comes first

Docker keeps each finished step and uses it again if nothing has changed. As soon as **one** step is different, everything below it is done again.

```dockerfile
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json server.ts ./
```

If you change only `server.ts`, the packages are still there. With `COPY . .` at the beginning, every small change would install them all again.

Also: `npm ci` instead of `npm install`. It installs exactly what is in `package-lock.json`, and fails if the two files do not fit together. So everybody gets the same.

## Step 3: leave out what does not belong in

```text title=".dockerignore"
node_modules
dist
.git
.env
```

Without this file, `COPY . .` also takes your passwords and the history of the project.

## Step 4: no secrets, not even for a moment

This looks harmless:

```dockerfile
FROM alpine
COPY key.txt /key.txt
RUN rm /key.txt
```

The file is deleted. But each step is a **layer**, and the layer in which it was copied is still in the image. We save the image as a file and look inside:

```bash
docker save my-image | tar -x -C layers
for layer in layers/blobs/sha256/*; do
  tar -xzOf "$layer" key.txt 2>/dev/null
done
```

```text
my-secret
```

There it is. The same is true for `ENV` and `ARG`: `docker history` shows them.

If you need a secret **while building**, for example for a private package, use a secret mount. It is there only during this one step and leaves nothing behind:

```dockerfile
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci
```

```bash
docker build --secret id=npmrc,src=$HOME/.npmrc -t shop-api .
```

Secrets for **running** come from outside when the container starts. See [Settings and Secrets](/en/cloud-devops/settings-and-secrets/).

## Step 5: not as root

`USER node` makes the app run as a normal user. If somebody breaks into it, they cannot change the system in the container, and it is harder to get out of it. The Node.js images already have this user. In others, you create one: `RUN adduser -D app`.

## Step 6: end politely

When a container is stopped, the app gets the signal `SIGTERM` and has 10 seconds to finish. Our server handles it: it accepts no more requests, and prints "Closing".

We stop both versions and look at the logs:

```text
$ docker logs simple
Ready on port 4000

$ docker logs good
Ready on port 4000
Closing
```

In the first one, "Closing" is missing: the signal never reached our program. The reason is the last line:

| Form | What happens |
|---|---|
| `CMD npm exec -- node dist/server.js` | Docker starts a shell, the shell starts npm, and npm starts your app. The signal gets lost on the way |
| `CMD ["node", "dist/server.js"]` | Docker starts your app directly |

So: use the form **with square brackets**, and start the program itself. This matters with every release, because then the old container is stopped while people are using it.

## Step 7: say whether you are healthy

"The container is running" does not mean that the app answers. `HEALTHCHECK` lets Docker ask it regularly. `docker ps` then shows `healthy` or `unhealthy`, and [Compose](/en/cloud-devops/docker-compose/) can wait for it. `wget` is already in Alpine. In other images, you may have to use something else, for example a line of Node.js.

(Platforms such as Kubernetes ignore this line and have checks of their own.)

## Which version of the base image?

| You write | You get |
|---|---|
| `node:latest` | Something else tomorrow |
| `node:26-alpine` | Always version 26, with security updates when you build again |
| `node:26.15.1-alpine` | Exactly this one |
| `node:26-alpine@sha256:…` | Exactly these bytes |

`node:26-alpine` is a good middle way, **if** you build regularly, with `--pull` so that the newest one is fetched. If you fix it exactly, let a tool such as Dependabot or Renovate suggest updates. An image that nobody has built for a year contains a year of known security problems, even if your code has not changed.

Tools such as `docker scout` or [Trivy](https://trivy.dev/) show which ones they are.

## Common mistakes

- **`COPY . .` at the very beginning.**
- **`apt-get update` and `apt-get install` in two separate `RUN` lines.** The first one is reused for months. Write them together with `&&`.
- **Deleting in a later step.** It does not make the image smaller, because the layer before is still there.
- **Building on the server where it runs.** Build once, test it, and run exactly this image everywhere.
- **Making it as small as possible at any price.** Without a shell, searching for mistakes becomes hard. Find the middle.

## Summary

- Build in one stage and copy only the result into the second.
- What rarely changes stands at the top.
- What was once in a layer stays in the image, secrets too.
- Not as root, and `CMD` with square brackets, so that signals arrive.
- Build again regularly to get security updates.

## Check yourself

> [!QUESTION] You copy a key into the image, use it, and delete it in the next line. Is it safe?
>
> - [ ] Yes, it was deleted
> - [ ] Yes, if the image is private
> - [x] No, it is still in the earlier layer
>
> Every step is stored separately, and whoever has the image can unpack it. Use a secret mount for building.

> [!QUESTION] You change one line of code, and all packages are installed again. What is the reason?
>
> - [x] The code is copied before the packages are installed
> - [ ] The packages are out of date
> - [ ] Docker never keeps anything
>
> When the step with `COPY` is different, everything below it is done again. First copy only the lists of packages, install, and then the code.

> [!QUESTION] Why is the compiler not in the finished image?
>
> - [ ] It does not work on Alpine
> - [x] The app only needs the finished result to run
> - [ ] Docker removes it by itself
>
> The first stage builds, the second gets only `dist`. This makes the image smaller, and there is less in it that could be attacked.

> [!QUESTION] When you stop the container, requests are cut off, although your app handles `SIGTERM`. What do you check?
>
> - [ ] Whether the image is too large
> - [ ] Whether the port is right
> - [x] Whether `CMD` is written with square brackets and starts the app directly
>
> With a shell or npm in between, the signal may never reach your program. Then it is simply ended.

**Next:** an app rarely comes alone: [Run Several Containers with Docker Compose](/en/cloud-devops/docker-compose/).

**Read more:** Docker's own [best practices](https://docs.docker.com/build/building/best-practices/) and its page on [multi-stage builds](https://docs.docker.com/build/building/multi-stage/).
