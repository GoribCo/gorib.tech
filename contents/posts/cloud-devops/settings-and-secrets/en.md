---
title: "Settings and Secrets: Keep Them Out of Your Code"
description: "Read settings from the environment, check them when the program starts, and know what to do when a password or key has ended up in Git."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [security, configuration, devops, beginners]
draft: true
---

You push your project to GitHub so that others can see it. In one file there is a line with the key of a paid service. Programs search public code for such keys all day long, and they are fast. The next thing you hear about it may be a bill.

Some values do not belong in the code. Some because they are **secret**, and some because they are **different** in each place: your computer uses another database than the real server. This post shows where to put them.

The examples use Node.js. The idea is the same in every language.

## What is a setting, and what is a secret?

| | Examples | If a stranger sees it |
|---|---|---|
| **Constant** | Notes per page | No problem, keep it in the code |
| **Setting** | The port, the log level, the address of a service | Not nice, but no disaster |
| **Secret** | Passwords, API keys, keys for signing | They can act as you |

A simple test: could you make the code public right now without any danger? If not, there is a secret in it.

## Environment variables

Every program gets a list of names and values from the system that starts it, the **environment**. In Node.js you find it in `process.env`. The code says only which name it needs. The value comes from outside:

```bash
PORT=5000 node show.mjs
```

So the same code runs everywhere, and each place brings its own values.

### Check them at the start

A forgotten setting is unpleasant if you notice it only when the first customer pays. So read all settings in one place, check them, and stop at once if something is missing. This uses [Zod](https://zod.dev/), as in [Validating Input](/en/backend/validating-input/):

```js title="config.mjs"
import { z } from 'zod'

const Config = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
})

const result = Config.safeParse(process.env)

if (!result.success) {
  // Name the settings, but never print their values
  for (const { path, message } of result.error.issues) console.error(`${path.join('.')}: ${message}`)
  process.exit(1)
}

export const config = result.data
```

```js title="show.mjs"
import { config } from './config.mjs'

console.log('Port:', config.PORT)
console.log('Log level:', config.LOG_LEVEL)
```

```text
$ node show.mjs
DATABASE_URL: Invalid input: expected string, received undefined

$ PORT=80a LOG_LEVEL=loud DATABASE_URL=postgres://localhost/notes node show.mjs
PORT: Invalid input: expected number, received NaN
LOG_LEVEL: Invalid option: expected one of "debug"|"info"|"warn"|"error"
```

The rest of your program imports `config` and never touches `process.env`. Two details matter:

- Environment variables are **always text**. `z.coerce.number()` turns `"5000"` into a number.
- The message names the setting, but **does not print its value**. It could be a password, and error messages end up in logs.

Give a default only to harmless settings. A default password is worse than an error, because one day it will be used in production without anybody noticing.

## A file for your own computer

Typing all values each time is tedious. While you develop, put them into a file named `.env`:

```text title=".env"
DATABASE_URL=postgres://postgres:only-for-my-computer@localhost:5432/notes
LOG_LEVEL=debug
```

Node.js can read it without any package:

```text
$ node --env-file=.env show.mjs
Port: 4000
Log level: debug
```

If a variable is already set in the environment, it wins over the file.

This file must **never** get into Git. Add it to `.gitignore` before your first commit, and to `.dockerignore` too:

```text title=".gitignore"
node_modules
.env
```

Instead, share a file that shows which names are needed, without real values:

```text title=".env.example"
DATABASE_URL=postgres://user:password@localhost:5432/notes
LOG_LEVEL=info
```

## On a real server

There you usually do not use a `.env` file. The place where your app runs has its own way to set these values:

- **Hosting services** have a page for environment variables or secrets.
- **GitHub Actions** has *Secrets* in the settings of a repository. They are hidden in the output.
- **Larger systems** use a **secret manager**, a service that stores secrets encrypted, notes who read them, and can change them regularly.

Whatever you use, give each place its own values. If the key on your laptop is lost, the real server is not affected.

## When a secret was in Git

Many people delete the line, commit, and believe that it is over. Try it in an empty folder: commit a `.env`, delete it, commit again. The file is gone. But:

```text
$ git log --oneline -p -- .env | grep DATABASE
-DATABASE_URL=postgres://postgres:only-for-my-computer@localhost:5432/notes
+DATABASE_URL=postgres://postgres:only-for-my-computer@localhost:5432/notes
```

[Git](/en/cloud-devops/git-and-github/) keeps the history. Everybody who has the repository has the secret, and copies may already be somewhere else.

```mermaid title="A secret has leaked: the right order"
flowchart TD
  A["1. Make the secret invalid<br/>and create a new one"] --> B["2. Put the new one into the<br/>environment, not into the code"]
  B --> C["3. Look at the logs of the service:<br/>was the old one used?"]
  C --> D["4. Clean the history<br/>if you still want to"]
```

**Changing the secret comes first**, before anything else. After that, the old one is only a useless piece of text. Cleaning the history alone does not help, because you cannot know who has already copied it.

Do not be ashamed, and tell your team at once. It happens to experienced people too, and minutes matter.

GitHub can help: with [push protection](https://docs.github.com/en/code-security/concepts/secret-security/push-protection), it refuses a push that contains a known kind of key. It does not recognise every secret, so it is a net and not a reason to be careless.

## Secrets and the browser

Everything that you send to a browser can be read: the code, the requests, and the values that a build tool put into the JavaScript. A key in a web page is **public**, even if the code looks unreadable.

So a web page that needs a paid service asks **your server**. The server keeps the key and calls the service. The same is true for mobile apps, because people can take them apart.

Some keys are made for the browser, for example for maps. The provider then lets you limit them to your own domain. Read its documentation.

## Give each key as little as possible

- **Only the rights that it needs.** A key that only reads cannot delete anything.
- **One key for each purpose.** Then you can block one without stopping everything.
- **An end date**, if the service offers one.
- **A spending limit**, for everything that costs money.

## Common mistakes

- **`.gitignore` after the first commit.** It has no effect on files that Git already tracks. Use `git rm --cached .env`, and change the secrets.
- **Real values in `.env.example`.**
- **Sending secrets by chat or email.** They stay there for years. Use a password manager that can share.
- **Printing the complete environment** to find a bug. Then every secret is in the log.
- **`if (production)` everywhere in the code.** Make a setting for what you really want to change, such as `LOG_LEVEL`.
- **Secrets in a Docker image.** Whoever has the image can read them.

## Summary

- Values that are secret or differ from place to place come from the environment.
- Check all settings when the program starts, and stop if one is wrong.
- `.env` is for your computer only and never goes into Git.
- A leaked secret must be replaced first. Deleting it is not enough.
- Everything in a browser is public.

## Check yourself

> [!QUESTION] You pushed a commit with an API key to a public repository. What do you do first?
>
> - [ ] Delete the line and push again
> - [x] Make the key invalid and create a new one
> - [ ] Make the repository private
>
> The key is in the history, and somebody may already have it. Only when it no longer works is the danger over. Everything else can wait.

> [!QUESTION] Why does the program check its settings when it starts?
>
> - [ ] Because environment variables get slower with time
> - [ ] Because secrets are encrypted at the start
> - [x] So that a missing value is noticed at once, and not when it is first used
>
> A server that does not start is noticed during the release. A missing key for payments might be noticed only when a customer wants to pay.

> [!QUESTION] A web page calls a paid service directly, with a key in its JavaScript. The code is minified. Is the key safe?
>
> - [x] No, everybody can find it in the browser
> - [ ] Yes, because minified code cannot be read
> - [ ] Yes, as long as the page uses HTTPS
>
> Minified code is only shorter, and the key is visible in the network panel anyway. HTTPS protects the way, not the ends. Let your own server call the service.

> [!QUESTION] What belongs in `.env.example`?
>
> - [ ] A copy of your real values, so that others can start quickly
> - [x] The names of all settings, with invented values
> - [ ] Nothing, it only has to exist
>
> The file goes into Git and shows new people what they have to fill in. Real values never belong there.

**Next:** your settings come from outside now, so a machine can run your tests with its own database: [CI Basics](/en/cloud-devops/ci-basics/).

**Read more:** the chapter on [configuration](https://12factor.net/config) in *The Twelve-Factor App*, and the OWASP cheat sheet on [managing secrets](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
