---
title: "Docker Basics: Run Your App the Same Way Everywhere"
description: "Pack an API and everything it needs into an image, start it together with its database with one command, and keep the data when containers come and go."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [docker, containers, devops, beginners]
draft: true
---

"It works on my computer." On your colleague's laptop, the same app does not start. They have another version of Node.js, a different operating system, and no PostgreSQL. You write a page with instructions. Half a year later, half of it is wrong.

**Docker** solves this by packing the app **together with everything that it needs**. Whoever has the package can run it, with one command, on a laptop or on a server. In this post you pack an API and start it with a real database.

You need the [command line](/en/operating-systems/command-line-basics/). The example is the notes API from [Connect an API to PostgreSQL](/en/backend/connect-api-to-postgresql/) and [Testing an API](/en/backend/testing-an-api/), but the steps are the same for other apps and languages.

## Three words

| Word | What it is | Compare it with |
|---|---|---|
| **Image** | A package with your app, its libraries and the programs it needs. It never changes | A recipe with all ingredients in a box |
| **Container** | A running copy of an image. You can start many, and throw them away | The meal cooked from it |
| **Registry** | A place on the internet where images are stored, such as [Docker Hub](https://hub.docker.com/) | The shop |

A container is not a complete computer inside your computer, as a virtual machine is. It is a normal [process](/en/operating-systems/processes-and-threads/) that sees only its own files and its own network. So it starts in a moment and needs little memory.

## Install and try it

Follow the [official instructions](https://docs.docker.com/engine/install/). On Linux, you can install Docker Engine, which is free software. On Windows and macOS, most people use Docker Desktop. It is free for personal use, for learning and for small companies. Larger companies [need a paid plan](https://docs.docker.com/subscription/desktop-license/). [Podman](https://docs.podman.io/en/latest/) is a free alternative that understands almost the same commands.

```bash
docker run --rm node:26-alpine node -v
```

Docker downloads an image with Node.js 26, starts a container, prints the version and removes the container again (`--rm`). You do not even need Node.js on your computer.

The name has two parts: `node` is the image, and `26-alpine` is the **tag**, here the version. Alpine is a very small Linux.

## Write a Dockerfile

A **Dockerfile** describes how to build your image, step by step. Your project needs a `package.json` and a `package-lock.json`, which `npm install` has made for you. Put this file beside them:

```dockerfile title="Dockerfile"
FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production

# First only the list of packages, so that this step can be reused
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

USER node
EXPOSE 4000
CMD ["node", "server.mjs"]
```

- **`FROM`**: begin with an image that already has Node.js.
- **`WORKDIR`**: the folder inside the image in which everything happens.
- **`COPY`** and **`RUN`**: copy files into the image, and run a command while building. `npm ci` installs exactly the versions from `package-lock.json`.
- **`USER node`**: do not run the app as the all-powerful `root` user. If somebody breaks into your app, they can do less.
- **`EXPOSE`**: a note for readers that the app uses port 4000. It does not open anything.
- **`CMD`**: what to run when a container starts.

A second file says what must **not** be copied. Without it, your secrets and thousands of unnecessary files would end up in the image:

```text title=".dockerignore"
node_modules
.git
.env
*.test.mjs
```

Build it:

```bash
docker build -t notes-api .
```

### Why the order matters

Each step makes a **layer**, and Docker keeps the finished ones. If nothing has changed for a step, it is reused. Change one line in `server.mjs` and build again:

```text
#7 [3/5] COPY package.json package-lock.json ./
#7 CACHED
#8 [4/5] RUN npm ci --omit=dev
#8 CACHED
#9 [5/5] COPY . .
#9 DONE 0.1s
```

(Shortened.) The packages were not installed again, because the list of packages is the same. If you copied everything in one step at the beginning, each small change would install them all again. So put what changes rarely at the top, and what changes often at the bottom.

## Start the app with its database

The API needs PostgreSQL. You could start two containers by hand and connect them. **Docker Compose** does it from one file:

```yaml title="compose.yaml"
services:
  db:
    image: postgres:19-alpine
    environment:
      POSTGRES_PASSWORD: only-for-my-computer
      POSTGRES_DB: notes
    volumes:
      - db-data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U postgres"]
      interval: 2s
      retries: 15

  migrate:
    build: .
    command: ["node", "migrate.mjs"]
    environment: &app-env
      DATABASE_URL: postgres://postgres:only-for-my-computer@db:5432/notes
    depends_on:
      db:
        condition: service_healthy

  api:
    build: .
    environment: *app-env
    ports:
      - "127.0.0.1:4000:4000"
    depends_on:
      migrate:
        condition: service_completed_successfully

volumes:
  db-data:
```

It describes three services:

- **`db`** is PostgreSQL. The `healthcheck` asks every two seconds whether it is ready.
- **`migrate`** waits until the database is ready, runs the [migrations](/en/databases/database-migrations/), and ends.
- **`api`** starts when the migrations are done.

(`&app-env` gives a part of the file a name, and `*app-env` uses it again.)

```bash
docker compose up --build
```

```text
$ curl -H 'Content-Type: application/json' -d '{"text":"From a container"}' http://localhost:4000/notes
{"id":1,"text":"From a container","created_at":"2026-12-26T22:29:51.967Z"}
```

A new colleague now needs Docker, your project and this one command.

### Names and ports

```mermaid title="What Compose starts"
flowchart LR
  Y["Your browser<br/>localhost:4000"] --> A
  subgraph N["Network of this project"]
    A["api<br/>port 4000"] --> D["db<br/>port 5432"]
  end
  D --> V[("Volume<br/>db-data")]
```

- Inside the network, a service is reached by its **name**. That is why the address of the database contains `@db:5432` and not `localhost`. Inside a container, `localhost` means the container itself. This is the most common mistake with Docker.
- **`ports`** opens a door from your computer: `127.0.0.1:4000:4000` connects port 4000 of your computer with port 4000 of the container. With `127.0.0.1`, only your own computer can use it. Without it, others in your network might be able to.
- The database has no `ports`, so nobody outside can reach it.

## Where data lives

When a container is removed, everything written inside it is gone. That is on purpose: you can always start again from the image. But a database must not forget. So its files are in a **volume**, a storage place outside the container.

```text
$ docker compose down
$ docker compose up -d
$ curl http://localhost:4000/notes
{"items":[{"id":1,"text":"From a container","created_at":"2026-12-26T22:29:51.967Z"}]}
```

`down` removed the containers, and the note is still there.

> [!WARNING]
> `docker compose down -v` also deletes the volumes, and with them all your data.

> [!NOTE]
> Since version 18, the PostgreSQL image keeps its data under `/var/lib/postgresql`. Older examples use `/var/lib/postgresql/data`. When you copy one, check the version.

## Commands for every day

| Command | What it does |
|---|---|
| `docker compose up --build -d` | Build and start everything in the background |
| `docker compose logs -f api` | Show the log of one service, and keep following it |
| `docker compose ps` | What is running? |
| `docker compose exec db psql -U postgres notes` | Run a program inside a running container |
| `docker compose down` | Stop and remove the containers |
| `docker system df` | How much space does Docker use? |

## When you do not need it

For a small program with no other services, Docker is one more thing to learn and keep up to date. For a page that is only HTML, CSS and JavaScript, [simple hosting](/en/cloud-devops/publish-your-site-github-pages/) is easier. Many people also use Docker only for the database, and run their own code directly while they work on it. That is a good start.

## Common mistakes

- **`localhost` inside a container** for something in another container.
- **`latest` as the tag.** Tomorrow it can be another version. Write the version you mean.
- **Secrets in the Dockerfile or in the image.** Whoever has the image can read them, also from older layers. Pass them in when the container starts.
- **No `.dockerignore`.** Then your local `node_modules`, made for another system, gets into the image.
- **Data in a container without a volume.**
- **Running as `root`.**
- **Never updating.** An image also contains a Linux with its own security problems. Build it again regularly with `--pull`, which fetches the newest base image.

## Summary

- An image is a package, and a container is a running copy of it.
- The Dockerfile builds the image. Put rare changes first.
- Compose starts several services together, and they find each other by name.
- Data that must survive belongs in a volume.
- Keep secrets out of images, and do not run as `root`.

## Check yourself

> [!QUESTION] Your API runs in a container, and the database in another one of the same Compose file. How does the API reach it?
>
> - [ ] With `localhost:5432`
> - [ ] With the IP address of your computer
> - [x] With the name of the service, such as `db:5432`
>
> Compose gives the services a common network in which each can be found by its name. `localhost` inside the API's container is that container itself.

> [!QUESTION] Why is `package.json` copied before the rest of the code?
>
> - [x] So that packages are only installed again when the list changes
> - [ ] Because Docker sorts files by name
> - [ ] So that the image contains the file twice
>
> Docker reuses a step if nothing before it has changed. Your code changes all the time and the list of packages rarely, so the slow step can be skipped.

> [!QUESTION] What happens to a file that your app writes inside its container?
>
> - [ ] It becomes part of the image
> - [x] It is lost when the container is removed, unless it is in a volume
> - [ ] It is copied to your computer
>
> The image never changes. What a container writes belongs only to it. Keep data that matters in a volume or in a database.

> [!QUESTION] What does `EXPOSE 4000` do?
>
> - [ ] It opens port 4000 of your computer
> - [ ] It lets only port 4000 use the internet
> - [x] It only documents which port the app uses
>
> You open a port with `ports` in Compose or with `-p` when you start a container. `EXPOSE` is information for people and tools.

**Next:** `compose.yaml` contains a password. For your own computer that is all right, but not for a real server: [Settings and Secrets](/en/cloud-devops/settings-and-secrets/).

**Read more:** Docker's [getting started guide](https://docs.docker.com/get-started/), its [advice for building images](https://docs.docker.com/build/building/best-practices/), and the pages of the official images for [Node.js](https://hub.docker.com/_/node) and [PostgreSQL](https://hub.docker.com/_/postgres).
