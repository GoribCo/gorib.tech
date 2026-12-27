---
title: "Deploy Your First API"
description: "Bring an API and its database online for free, check that it is really ready, and know what to do when a release goes wrong."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [deployment, docker, devops, backend]
draft: true
---

Your API works at `http://localhost:4000`. You send this address to a friend, and nothing opens. Of course not: `localhost` always means "this computer", and on your friend's computer there is no such server.

To [deploy](/glossary/#deploy) means to bring your program to a computer that is always on and that others can reach. In this post you do it with a small API and a PostgreSQL database, without paying. The most important part is the same for every hosting service: what the program must be able to do before it can live somewhere else.

You need the notes API with its Dockerfile from [Docker Basics](/en/cloud-devops/docker-basics/), in a repository on [GitHub](/en/cloud-devops/git-and-github/).

## Where can an API live?

An API is a program that runs all the time. A service that only hands out files, such as [GitHub Pages](/en/cloud-devops/publish-your-site-github-pages/), is not enough.

| Kind | You take care of | The service takes care of |
|---|---|---|
| **Platform**, such as Render, Railway or Fly.io | Your code | Server, HTTPS, restarts |
| **Functions** (serverless) | Single functions | Everything else, also starting and stopping |
| **Virtual server** (VPS) | Everything: system, updates, HTTPS, backups | Only the machine |

For a first deployment, a platform is the easiest. You learn the ideas without looking after a Linux server at the same time.

## Is the app ready?

Go through this list. Each point has bitten many people:

- [ ] **The port comes from the environment**, as in `process.env.PORT ?? 4000`. The platform decides which one it is.
- [ ] **All [settings and secrets](/en/cloud-devops/settings-and-secrets/) come from outside.**
- [ ] **Nothing important is stored in local files.** The machine can be replaced at any time. Data belongs in the database.
- [ ] **[Migrations](/en/databases/database-migrations/) run automatically.**
- [ ] **The server stops politely** when it gets `SIGTERM`.
- [ ] **There is an address for a health check.**
- [ ] **The [tests](/en/cloud-devops/ci-basics/) are green.**

Two of them are still missing in our app.

### A health check

The platform wants to know whether your program is alive. Add a route to `app.mjs`:

```js title="app.mjs (add this inside createApp)"
// For the hosting service: is this program running?
app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})
```

It does not ask the database, on purpose. If the database is away for a minute, a restart of your API would not help, and the platform might restart it again and again.

### Migrations before the start

Change the last line of the `Dockerfile`:

```dockerfile title="Dockerfile (the last line)"
CMD ["sh", "-c", "node migrate.mjs && exec node server.mjs"]
```

`&&` means that the server starts only if the migrations worked. `exec` puts Node.js in the place of the shell, so that the signal `SIGTERM` reaches your program. Our `migrate.mjs` makes a second runner wait, so it is safe even if two copies start at once.

Try it at home first, with another port, as the platform would do. If the database of your Compose file is running:

```bash
docker compose run --build --rm -e PORT=10000 -p 10000:10000 api
```

```text
$ curl http://localhost:10000/health
{"status":"ok"}
```

What does not work here will not work there either, and here it is much easier to repair.

## Step 1: a database

You could take the database from the same platform. Look at the conditions first: on [Render](https://render.com/docs/free), a free PostgreSQL database expires after 30 days. So this example uses [Neon](https://neon.com/docs/introduction/plans), whose free plan has no monthly cost and includes up to 1 GB for each project. (Checked in December 2026. Such offers change, so read the pages before you decide.)

1. Create an account and a project. Choose a region near your users.
2. Copy the **connection string**. It begins with `postgresql://` and contains the password. Treat it as a secret.
3. Leave the part `sslmode=require` in it. The data now travels over the internet, so the connection must be encrypted.

## Step 2: the API

These are the steps for Render. Other platforms ask for nearly the same things, with other names.

1. Create a **web service** and connect your GitHub repository. Render finds the `Dockerfile` and builds the image from it.
2. Choose the same region as for the database, or one nearby. Every query travels between the two.
3. Choose the free plan.
4. Add the environment variable `DATABASE_URL` with your connection string. You do not need to set `PORT`.
5. Set the path for the health check to `/health`.
6. Start it, and watch the log. You know the lines:

```text
Done: 001_create_notes.sql
Done: 002_add_done.sql
The database is up to date
Ready
```

At the end you get an address with `https://`. The certificate is made for you.

```mermaid title="What you have built"
flowchart LR
  U["Anybody"] -->|HTTPS| P["Platform<br/>your container"]
  P -->|encrypted| D[("Database<br/>in another service")]
  G["GitHub"] -->|new version<br/>after a push| P
```

> [!IMPORTANT]
> A free service on Render goes to sleep after 15 minutes without a visitor, and needs about a minute to wake up. The first request then seems to hang. For a portfolio that is all right, if you mention it in your README. For real customers, it is not.

## Step 3: check it like a stranger

```bash
curl https://your-app.example/health
curl -H 'Content-Type: application/json' -d '{"text":"Hello world"}' https://your-app.example/notes
curl https://your-app.example/notes
```

Then try what should **not** work: broken JSON, a note without text, an address that does not exist. No answer should contain the names of files or tables.

And remember that everybody can write notes now. Programs that search the internet for open servers will find yours, often within hours. Before you show it around, add a [login](/en/security/login-sessions-tokens/) and [rate limiting](/en/backend/rate-limiting/), or leave out the routes that write.

## The next release

From now on, a push to `main` starts a new version. What happens then?

1. The platform builds a new image. If that fails, the old version simply goes on.
2. It starts the new version **beside** the old one.
3. When the health check answers, new visitors go to the new version.
4. The old one gets `SIGTERM`, finishes its open requests, and ends.

For a moment, both use the same database. That is why a migration must not break the old code.

Many platforms can wait for your tests before they deploy. Turn it on. Otherwise a red test does not stop anything.

## When it goes wrong

| What you see | Look here first |
|---|---|
| The build fails | The log of the build. Is `package-lock.json` in Git? |
| It starts and stops at once | The log of the app. Is a setting missing? |
| `502`, or "no open port" | Does the app use `PORT`? Does it listen on all addresses, and not only on `127.0.0.1`? |
| `500` for every request with data | `DATABASE_URL`, and whether the migrations ran |
| The first request is slow | The free service was asleep |

If a new version is broken, **go back first and search later.** Most platforms have a button for the previous version. That works only if the old code fits to the new tables, which is one more reason for careful migrations.

## Before real people use it

- **Backups.** Find out what your plan includes, and restore one as a test. A backup that was never tried is only a hope.
- **A watcher.** A free service that opens `/health` every few minutes and writes to you when there is no answer.
- **A spending limit or alert**, as soon as you add a credit card.
- **The law.** If you store names or email addresses, privacy rules apply, depending on where you and your users live.

## Your own server instead?

With a virtual server, you have more control, and often more power for the money. You could copy your project there and start `docker compose up -d`. In front of it, you put a program such as [Caddy](https://caddyserver.com/docs/quick-starts/reverse-proxy), which gets HTTPS certificates [by itself](https://caddyserver.com/docs/automatic-https).

But then you are the platform. Security updates, the firewall, backups and full disks are your job, also on holiday. It is a very good way to learn, best with a project that may be offline for a day.

## Common mistakes

- **`localhost` in the settings of the platform.** The database is somewhere else.
- **Listening only on `127.0.0.1`.** Then only the container itself can reach the app.
- **Uploading files into the container.** They are gone after the next release. Use a storage service for files.
- **API and database on different continents.** Every query takes much longer.
- **Changing things directly on the server.** The next release overwrites them. Change the code.
- **Releasing just before the weekend.** Do it when you have time to look.

## Summary

- An app is ready when port and settings come from outside, and when no data is stored in local files.
- A health check tells the platform whether your program is alive.
- Migrations run before the new version starts.
- After a release, check it like a stranger, and know how to go back.
- Free plans have limits. Read them before you depend on them.

## Check yourself

> [!QUESTION] The log says "Ready", but the platform reports that no port is open. What is the likely cause?
>
> - [ ] The database is empty
> - [x] The app uses a fixed port instead of `PORT`
> - [ ] The health check is too fast
>
> The platform chooses the port and tells your app in `PORT`. If the app listens on another one, the platform waits at the wrong door.

> [!QUESTION] Your app saves uploaded pictures in a folder beside the code. What happens after the next release?
>
> - [x] The pictures are gone
> - [ ] They are moved to the new version
> - [ ] They are added to your repository
>
> Each release starts a new container from the image, and the image does not contain the pictures. Use a storage service, or a volume if the platform offers one.

> [!QUESTION] The new version answers every request with `500`. What do you do first?
>
> - [ ] Search the code for the mistake
> - [ ] Delete the database and start again
> - [x] Go back to the previous version
>
> Your visitors need a working app now. When the old version is running again, you can look for the cause in peace, and then release a repaired one.

> [!QUESTION] Why does the health check not ask the database?
>
> - [ ] Because the database would become too slow
> - [x] Because restarting the API would not repair the database
> - [ ] Because a health check may not use `async`
>
> The platform restarts a program that seems dead. If only the database is away, the API itself is fine, and restarts would make things worse.

**Next:** you now have a real project online, and that is worth more than a certificate. [Build a portfolio project](/en/career/build-a-portfolio-project/) that you can talk about, and prepare for [the junior backend interview](/en/career/junior-backend-interview/).

**Read more:** Render's documentation on [Docker](https://render.com/docs/docker), [health checks](https://render.com/docs/health-checks) and [deploys](https://render.com/docs/deploys).
