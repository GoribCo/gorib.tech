---
title: "Run Several Containers with Docker Compose"
description: "App, cache and tools with one command: names, health, settings for different computers, live changes while you work, and what Compose is not made for."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [docker, compose, containers, devops]
draft: true
---

Your app needs a database, a cache, and now and then a tool to look inside. Each has its own long `docker run` command with ports, names and passwords. They are in a text file somewhere, and one of them is out of date.

**Docker Compose** describes everything in one file. You saw it briefly in [Docker Basics](/en/cloud-devops/docker-basics/). Here you learn what you need in daily work.

## The example

A small server that counts its visitors in [Valkey](https://valkey.io/), a fast store that works like Redis:

```js title="server.mjs"
import { createServer } from 'node:http'
import { createClient } from 'redis'

const cache = createClient({ url: process.env.CACHE_URL })
await cache.connect()

const server = createServer(async (req, res) => {
  const visits = await cache.incr('visits')
  res.end(`${process.env.GREETING ?? 'Hello'}, visitor ${visits}\n`)
})
server.listen(4000, () => console.log('Ready'))

process.on('SIGTERM', () => server.close(() => cache.close()))
```

```dockerfile title="Dockerfile"
FROM node:26-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.mjs ./
USER node
CMD ["node", "server.mjs"]
```

(The package `redis` is installed with `npm install redis`.) And the file that holds everything together:

```yaml title="compose.yaml"
services:
  web:
    build: .
    environment:
      CACHE_URL: redis://cache:6379
      GREETING: ${GREETING:-Hello}
    ports:
      - "127.0.0.1:${WEB_PORT:-4000}:4000"
    depends_on:
      cache:
        condition: service_healthy
    restart: unless-stopped

  cache:
    image: valkey/valkey:9-alpine
    command: ["valkey-server", "--appendonly", "yes"]
    volumes:
      - cache-data:/data
    healthcheck:
      test: ["CMD", "valkey-cli", "ping"]
      interval: 2s
      retries: 15
    restart: unless-stopped

  tools:
    image: valkey/valkey:9-alpine
    entrypoint: ["valkey-cli", "-h", "cache"]
    profiles: ["tools"]

volumes:
  cache-data:
```

```bash
docker compose up -d --build
curl localhost:4000
```

```text
Hello, visitor 1
```

## What happens here

```mermaid title="One project, one network"
flowchart LR
  Y["You<br/>localhost:4000"] --> W
  subgraph P["Network of the project"]
    W["web"] -->|cache:6379| C["cache"]
    T["tools<br/>only when asked"] --> C
  end
  C --> V[("Volume<br/>cache-data")]
```

**Names are addresses.** `web` reaches the cache at `cache:6379`. The name of the service is enough. `localhost` would be the container itself.

**The cache has no `ports`.** Only services in the same network can reach it. That is what you want.

**Wait until it is ready.** `depends_on` alone waits only until the other container has **started**. With `condition: service_healthy`, it waits until the health check succeeds:

```text
 Container cache-1  Healthy
 Container web-1    Starting
 Container web-1    Started
```

Still, your app should be able to handle a cache that disappears later. This order applies only to the start.

**`restart: unless-stopped`** starts a container again if it crashes, and after the computer was restarted. If you stopped it yourself, it stays stopped.

**Data are in the volume.** After `docker compose down` and `up`, the counter goes on where it was. Only `down -v` deletes the volume. With the option `--appendonly yes`, Valkey writes every change to the disk.

## Settings from outside

`${GREETING:-Hello}` means: take the variable `GREETING`, and if there is none, "Hello". Compose looks for it in your environment and in a file named `.env` beside `compose.yaml`:

```text title=".env"
WEB_PORT=4001
GREETING=Good morning
```

So everybody can use another port without changing the shared file. `.env` does not go into Git. Put a `.env.example` there with the names.

For something that **must** be there, write `${TAG:?TAG is missing}`. Then Compose stops with this message.

What came out in the end? This shows the finished file with everything filled in:

```bash
docker compose config
```

It is the first thing to look at when a setting does not arrive. (It also shows passwords, so do not post it anywhere.)

## Different on your computer than on the server

While you work, you want other things than in operation. Compose automatically reads a second file, if it exists, and puts it on top:

```yaml title="compose.override.yaml"
services:
  web:
    environment:
      GREETING: Hello from my computer
    develop:
      watch:
        - action: sync+restart
          path: ./server.mjs
          target: /app/server.mjs
```

```text
$ docker compose up -d
$ curl localhost:4000
Hello from my computer, visitor 1
```

On the server, you name only the first file, and the second is ignored:

```bash
docker compose -f compose.yaml up -d
```

So the shared parts are written only once.

## See changes at once

In the second file, there is a part `develop: watch`. Start it like this:

```bash
docker compose watch
```

When you save `server.mjs`, Compose copies it into the container and starts it again. You do not have to build the image each time. There are three actions:

| Action | What it does | For |
|---|---|---|
| `sync` | Copies the file | Apps that reload by themselves |
| `sync+restart` | Copies, and starts the container again | Simple servers, settings |
| `rebuild` | Builds the image again | `package.json` |

## Tools only when needed

`tools` has a `profiles` line. So it does not start with `up`. You call it when you need it:

```bash
docker compose run --rm tools get visits
```

```text
3
```

That is useful for everything that you do only sometimes: a database shell, test data, migrations. `--rm` removes the container afterwards.

## Commands for every day

| Command | What it does |
|---|---|
| `docker compose up -d --build` | Build and start everything |
| `docker compose ps` | What is running, and is it healthy? |
| `docker compose logs -f web` | Follow the log of one service |
| `docker compose exec web sh` | A command line inside the running container |
| `docker compose restart web` | Start one service again, **without** new settings |
| `docker compose up -d web` | Start it again **with** new settings from the file |
| `docker compose down` | Stop and remove everything, but not the volumes |

The difference between the two in the middle has cost many people an hour: `restart` does not read `compose.yaml` again.

## When something does not work

Go in this order:

1. `docker compose ps`: is it running? If it says `Restarting`, it crashes again and again.
2. `docker compose logs web`: what did it say last?
3. `docker compose config`: did the settings arrive?
4. `docker compose exec web sh`, and from there: `wget -qO- http://127.0.0.1:4000`. Does it answer from inside?
5. If yes: is the port right, and on which address does the app listen? In a container, it must listen on all addresses, and not on `127.0.0.1`.

## Is this enough for a real server?

For **one** server: yes, often. Many small companies run their app exactly like this, with a web server for [HTTPS](/en/networking/https-and-tls/) in front, automatic [backups](/en/cloud-devops/backups/) and `restart: unless-stopped`.

What Compose does not do: it knows only one computer. If this one fails, everything is down. When you update, there is usually a short break. And it does not add containers by itself when more people come. For that, there are systems such as Kubernetes, which manage many computers. They bring a lot of new work, so change only when you feel the limits.

On the server, use finished images with a fixed version (`image: ghcr.io/amina/shop-api:1.4.2`), and not `build`. So exactly what was tested is running. The [next step](/en/cloud-devops/deployment-pipeline/) shows how.

## Common mistakes

- **`localhost` instead of the name of the service.**
- **`depends_on` without a condition**, and then surprise at the first start.
- **`ports` for the database.** On a server, it can then be reached from the internet, even [past the firewall](/en/networking/ip-addresses-ports-firewalls/).
- **`down -v` out of habit.**
- **An old line `version: "3"` at the top.** It has no effect any more, and you can delete it.

## Summary

- One file describes all the services, their network and their data.
- Services find each other by name.
- Wait with `service_healthy`, and not only for the start.
- Differences between your computer and the server go into a second file.
- For one server, it is often enough.

## Check yourself

> [!QUESTION] Your app in the container cannot reach the database at `localhost:5432`. What is right?
>
> - [ ] `127.0.0.1:5432`
> - [x] The name of the service, such as `db:5432`
> - [ ] Open port 5432 with `ports`
>
> Inside a container, `localhost` means the container itself. Compose makes a network in which the names of the services are addresses.

> [!QUESTION] You changed an environment variable in `compose.yaml` and ran `docker compose restart web`. Nothing changed. Why?
>
> - [x] `restart` uses the old settings; you need `docker compose up -d`
> - [ ] Environment variables can be set only while building
> - [ ] The volume has to be deleted first
>
> `up -d` compares the file with what is running, and makes the container again if something is different.

> [!QUESTION] What does `depends_on` without a condition guarantee?
>
> - [ ] That the database accepts connections
> - [ ] That the database never fails
> - [x] Only that the other container was started before
>
> A database needs a few seconds after the start. Only with a health check and `service_healthy` does Compose wait until it is really ready.

> [!QUESTION] Your app runs on one server for 300 people. When do you need Kubernetes?
>
> - [ ] Immediately, because Compose is only for trying out
> - [x] When one server is not enough, or may not fail
> - [ ] As soon as there are more than two containers
>
> For one server, Compose is a good and simple tool. More machines bring more work, and that has to be worth it.

**Next:** the machine should test before it builds: [CI Basics](/en/cloud-devops/ci-basics/).

**Read more:** the [Compose documentation](https://docs.docker.com/compose/) and the [description of all fields](https://docs.docker.com/reference/compose-file/).
