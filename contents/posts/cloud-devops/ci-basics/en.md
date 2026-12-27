---
title: "CI Basics: Test Every Change Automatically"
description: "Let GitHub run your tests, with a real database, for every push and pull request, and learn how to read the result and keep it fast and safe."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [ci, github-actions, testing, devops]
draft: true
---

You have tests. On Friday evening you change "only one line", and you are sure that nothing can happen, so you do not run them. On Monday, a colleague downloads your code, and nothing works.

People forget. A machine does not. **Continuous integration**, or **CI**, means that a server takes every change, builds the project in a clean place, and runs the tests. If something is broken, everybody sees it within minutes, while the author still remembers what they did.

In this post you set it up with GitHub Actions. You need a project on [GitHub](/en/cloud-devops/git-and-github/) that has tests. The example is the notes API from [Testing an API with a Real Database](/en/backend/testing-an-api/).

## The idea

```mermaid title="What happens after a push"
flowchart LR
  A[You push<br/>a change] --> B[A fresh computer<br/>starts]
  B --> C[It gets your code<br/>and installs packages]
  C --> D[It runs the tests]
  D -->|Green| E[The change may be merged]
  D -->|Red| F[You get a message<br/>and repair it]
```

"Fresh" is the important word. On your computer there are things that you once installed and forgot. The machine has none of them. If the tests pass there, the project really contains everything that it needs.

GitHub calls the description of these steps a **workflow**. For public repositories, the normal machines are [free](https://docs.github.com/en/actions/concepts/billing-and-usage). Private ones get a number of free minutes each month, which depends on your plan.

## The workflow

Create this file in your project. The folder must have exactly this name:

```yaml title=".github/workflows/test.yml"
name: Test

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 10

    services:
      postgres:
        image: postgres:19-alpine
        env:
          POSTGRES_PASSWORD: only-for-tests
          POSTGRES_DB: notes_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd "pg_isready -h 127.0.0.1 -U postgres"
          --health-interval 2s
          --health-retries 15

    env:
      DATABASE_URL: postgres://postgres:only-for-tests@localhost:5432/notes_test

    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: node migrate.mjs
      - run: npm test
```

From top to bottom:

- **`on`** says when it runs: for every push to `main`, and for every pull request.
- **`permissions`** limits what the workflow may do. It only has to read the code.
- **`runs-on`** chooses the machine, here a Linux. **`timeout-minutes`** stops it if something hangs.
- **`services`** starts PostgreSQL in a [container](/en/cloud-devops/docker-basics/) beside your job. The `options` make GitHub wait until the database is ready.
- **`env`** gives your program the address of this database. The password protects nothing, because the database lives for only a few minutes.
- **`steps`** are carried out one after the other. If one fails, the job stops and is red.

There are two kinds of steps. `uses` takes a ready-made action: `checkout` gets your code, and `setup-node` installs Node.js and keeps downloaded packages for the next time. `run` runs a command, exactly as in your terminal.

`npm ci` is not the same as `npm install`. It installs exactly what is in `package-lock.json`, and fails if that does not fit to `package.json`. So the machine tests the same versions that you have.

`npm test` needs a script in `package.json`:

```json title="package.json (a part of it)"
"scripts": {
  "test": "node --test"
}
```

## See it run

Commit the file and push it. Then open the **Actions** tab of your repository. You see each step with its output, and at the end the same lines as at home:

```text
✔ creates a note and finds it again
✔ refuses a note without text, and stores nothing
✔ answers 404 for the note 99
✔ answers 404 for the note abc
✔ answers 404 for the note 99999999999
```

Now break something on purpose, on a branch, and open a pull request. You will see a red cross beside it. It is good to see once that the alarm works.

## Make it count

A red cross that everybody ignores is worth nothing. In the settings of your repository, you can protect the branch `main`, so that a pull request can be merged only when the job `test` is green. For whom this is available depends on your plan; for public repositories it is free.

Agree on one rule in the team: **if `main` is red, repairing it comes first.** Otherwise the next person cannot tell whether their change or the old problem is the cause.

## When it is red, but works on your computer

This is annoying at first, and it is exactly what CI is for. Usual reasons are:

| Reason | How to notice it |
|---|---|
| You forgot to commit a file | `Cannot find module` |
| Upper and lower case in a file name | `./Notes.mjs` and `./notes.mjs` are different on Linux, but often not on macOS and Windows |
| Another version of Node.js | Compare with `node -v` |
| A setting is missing | It is only in your `.env` file |
| Another time zone or language | The machine uses UTC |
| Tests that depend on the order or on time | They fail only sometimes |

Read the **first** error in the output, not the last one.

A test that is sometimes green and sometimes red without a change is called **flaky**. Do not just start it again until it is green. After a few weeks, nobody believes the red ones any more. Find the reason, or remove the test.

## Keep it fast

If you wait for twenty minutes, you will do something else and forget the result. A few minutes are fine.

- Let the action keep downloaded packages, as `cache: npm` does here.
- Run what is quick first, such as checking the style or types, and the slow tests after it.
- Split large test suites into jobs that run at the same time.

## Keep it safe

A workflow runs code, and sometimes it has access to secrets. So be careful with it:

- **Give few permissions**, as with `contents: read` here.
- **Put secrets into the settings of the repository**, never into the file. You use them as `${{ secrets.NAME }}`. Our example needs none.
- **An action is code from somebody else.** `@v7` points to the newest version 7, and its owner can change what that is. For actions from people you do not know, use the long commit id instead of the version, because it cannot be changed.
- **Do not use `pull_request_target`** if you are not sure what it does. It can give strangers' code access to your secrets.

## CI and CD

You will often see both together as "CI/CD". **CD** stands for continuous delivery or deployment: when the tests are green, the new version is prepared for release, or released, automatically. First make the tests reliable. Then let a machine release for you.

GitHub Actions is only one tool. GitLab CI/CD, Forgejo Actions, Jenkins and others follow the same idea: a file in the project, a clean machine, and steps.

## Common mistakes

- **Tests that run only at home.** If they need a file or a service, the workflow has to bring it.
- **`npm install` instead of `npm ci`.**
- **A workflow that is always green**, because it runs no tests or ignores errors. Break it once to be sure.
- **Too much in one step.** With separate steps, you see at once which part failed.
- **Copying a large workflow** that you do not understand. Begin with ten lines.

## Summary

- CI builds and tests every change on a clean machine.
- In GitHub Actions, a file in `.github/workflows` describes it.
- A real database can run beside the tests as a service.
- Protect `main`, so that only green changes get in.
- Use few permissions, and be careful with other people's actions.

## Check yourself

> [!QUESTION] What does CI find that running the tests on your computer does not?
>
> - [ ] Mistakes in the logic that no test checks
> - [x] Files and settings that exist only on your computer
> - [ ] Slow queries in production
>
> The machine starts empty and has only what is in the repository. It runs the same tests, so it cannot find a mistake that no test looks for.

> [!QUESTION] Why does the workflow use `npm ci`?
>
> - [x] It installs exactly the versions from the lock file
> - [ ] It installs the newest version of every package
> - [ ] It also runs the tests
>
> With exact versions, everybody tests the same thing. `ci` stands for "clean install". The tests are a step of their own.

> [!QUESTION] A test fails about once in ten runs, without a change. What is the best reaction?
>
> - [ ] Start it again until it is green
> - [ ] Run it ten times and count the greens
> - [x] Find out why, or remove it until it is repaired
>
> If red often means nothing, people stop looking. Then a real mistake gets through. The reason is often time, order, or data left by another test.

> [!QUESTION] The password of the test database is written in the workflow file. Is that a problem here?
>
> - [ ] Yes, passwords must never be in a file
> - [x] No, it protects an empty database that exists only for a few minutes
> - [ ] No, because workflow files are always secret
>
> The database can be reached only during the job, and has nothing in it. Workflow files are as public as your repository, so a password that protects something real must be stored as a secret.

**Next:** the tests are green on a clean machine. Now bring your app to where others can use it: [Deploy Your First API](/en/cloud-devops/deploy-your-first-api/).

**Read more:** GitHub's [quickstart](https://docs.github.com/en/actions/get-started/quickstart), its guide to [PostgreSQL in a workflow](https://docs.github.com/en/actions/tutorials/use-containerized-services/create-postgresql-service-containers), and its [advice on security](https://docs.github.com/en/actions/reference/security/secure-use).
