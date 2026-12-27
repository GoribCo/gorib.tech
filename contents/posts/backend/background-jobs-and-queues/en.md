---
title: "Background Jobs and Queues"
description: "Answer the user at once and do the slow work afterwards. Build a small queue with PostgreSQL, two workers, and retries that do not make things worse."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [queues, backend, postgresql, system-design]
draft: true
---

Somebody signs up in your app. Your server saves the account, sends a welcome email, makes three sizes of the profile picture and tells the statistics service. All that takes six seconds, and the person looks at a spinning circle. Then the email service does not answer, and the sign-up fails completely, although the account was already saved.

Only the first of these steps is needed for the answer. The rest can wait a few seconds. In this post you learn how to do slow work **later and reliably**.

You need [Connect an API to PostgreSQL](/en/backend/connect-api-to-postgresql/) for the code.

## The idea

Think of a restaurant. The waiter does not cook your meal at the table. They write the order on a slip, hang it up in the kitchen, and are free for the next guest.

```mermaid title="Write a slip, and answer at once"
flowchart LR
  U["User"] -->|sign up| S["Server"]
  S -->|answers at once| U
  S -->|job: send email| Q[["Queue"]]
  Q --> W1["Worker"]
  Q --> W2["Worker"]
  W1 --> M["Email service"]
  W2 --> M
```

- A **job** is the slip: what has to be done, and with which data.
- A **queue** keeps the jobs until somebody has time.
- A **worker** is a program that takes one job after the other.

You gain three things. The user gets an **answer at once**. If the email service is down, the job **waits** and nothing is lost. And if a thousand people sign up in one minute, the queue gets longer for a while, instead of everything breaking down. The queue is a **buffer**.

## Why not simply without `await`?

In Node.js, you could just start the slow function and answer without waiting for it. For something unimportant, that is all right. But if the server is restarted at that moment, for example for a new version, the work disappears, and nobody notices. A queue keeps the job in a safe place **until it is done**.

## Build one with PostgreSQL

You do not need a new system for this. A table is enough for a long time:

```sql title="jobs.sql"
CREATE TABLE jobs (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind       text NOT NULL,
  data       jsonb NOT NULL,
  attempts   integer NOT NULL DEFAULT 0,
  run_after  timestamptz NOT NULL DEFAULT now(),
  status     text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'done', 'failed'))
);

CREATE INDEX jobs_waiting ON jobs (run_after) WHERE status = 'waiting';
```

Adding a job is a normal `INSERT`. And because it is in the same database, you can do it in the **same transaction** as the account. Then there is never an account without the job, or a job without the account:

```sql
BEGIN;
INSERT INTO users (email) VALUES ('amina@example.com');
INSERT INTO jobs (kind, data) VALUES ('email', '{"to": "amina@example.com"}');
COMMIT;
```

The worker is a separate program:

```js title="worker.mjs"
import { pool } from './db.mjs'

const MAX_ATTEMPTS = 3
const name = process.argv[2]

// Pretends to send an email. Some addresses do not work
async function sendEmail({ to }) {
  await new Promise(resolve => setTimeout(resolve, 200))
  if (to.startsWith('broken')) throw new Error('The mail server refused the address')
}

async function runOne() {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    // Take one waiting job. SKIP LOCKED leaves out jobs that another worker is doing
    const { rows: [job] } = await client.query(`
      SELECT * FROM jobs
      WHERE status = 'waiting' AND run_after <= now()
      ORDER BY run_after, id
      LIMIT 1
      FOR UPDATE SKIP LOCKED`)

    if (job) {
      const attempts = job.attempts + 1
      let status = 'done'
      try {
        await sendEmail(job.data)
        console.log(name, 'sent to', job.data.to)
      } catch (error) {
        status = attempts < MAX_ATTEMPTS ? 'waiting' : 'failed'
        console.log(name, `attempt ${attempts} for`, job.data.to, '→', status)
      }
      // After a failure, wait 1 second, then 2, then 4 …
      await client.query(
        `UPDATE jobs SET status = $1, attempts = $2, run_after = now() + $3 * interval '1 second' WHERE id = $4`,
        [status, attempts, 2 ** (attempts - 1), job.id],
      )
    }
    await client.query('COMMIT')
    return Boolean(job)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

while (true) {
  const worked = await runOne()
  if (!worked) await new Promise(resolve => setTimeout(resolve, 500))
}
```

`db.mjs` is the file from the post about PostgreSQL. The most important words are **`FOR UPDATE SKIP LOCKED`**. `FOR UPDATE` reserves the job for this worker. `SKIP LOCKED` says: if somebody else has reserved it, take the next one. So you can start as many workers as you like, and they do not get in each other's way.

With four jobs, one of them with an address that does not work, and two workers called A and B:

```bash
node worker.mjs A & node worker.mjs B
```

```text
A attempt 1 for broken@example.com → waiting
B sent to amina@example.com
A sent to lucia@example.com
B sent to rafael@example.com
A attempt 2 for broken@example.com → waiting
B attempt 3 for broken@example.com → failed
```

```text
SELECT id, data, attempts, status FROM jobs ORDER BY id;
 id |             data             | attempts | status
----+------------------------------+----------+--------
  1 | {"to": "amina@example.com"}  |        1 | done
  2 | {"to": "broken@example.com"} |        3 | failed
  3 | {"to": "rafael@example.com"} |        1 | done
  4 | {"to": "lucia@example.com"}  |        1 | done
(4 rows)
```

The broken address did not stop the others. And after three attempts it was set aside, and not tried forever.

## Try again, but politely

Many failures go away by themselves: a network problem, a service that restarts. So trying again makes sense. But if a service is overloaded and a thousand jobs try again every second, it will never recover.

So the waiting time **doubles** after each attempt: 1 second, 2, 4, 8 and so on. This is called **exponential backoff**. Real systems also add a small random part, so that not all jobs come back in the same second.

And after a certain number of attempts, stop. A job that has finally failed must not simply disappear. Keep it, tell somebody, and make it possible to start it again when the cause is repaired. Many systems have a separate place for this, the **dead letter queue**.

## A job can run twice

A worker sends the email, and one moment later, before it can write "done", the power fails. The job is still waiting, and another worker sends the email again.

You cannot avoid this completely. A queue has to choose what is worse: that a job is perhaps **lost**, or that it perhaps runs **twice**. Almost all choose the second. This is called **at least once**.

So write your jobs in such a way that doing them twice does no harm. They must be **idempotent**:

| Dangerous twice | Harmless twice |
|---|---|
| "Add 10 euros to the account" | "Book payment 4711", if payment 4711 is accepted only once |
| "Send the invoice" | "Send invoice 88, if `sent_at` is still empty" |
| "Make a small picture with a new name" | "Make `photo-7-small.webp`", which overwrites the same file |

Many payment and email services accept a key with each request, and ignore the second one with the same key. Use the id of the job.

## What to write on the slip

- **Ids, not whole objects.** Between now and the moment when the job runs, the name of the user may change. Let the worker read the current data.
- **No secrets.** The queue is read by many tools and people.
- **Little.** Large files go into an [object storage](/en/system-design/object-storage/), and the job gets the key.

## Watch the queue

A queue hides problems well. Users see nothing, while the work piles up. The most useful number is **how old the oldest waiting job is**. If it grows, the workers are too slow or stand still. Then you need more workers, or a faster job.

If more jobs come in than are done **all the time**, no queue will help. It is a buffer, not a solution for too little capacity.

## Which tool?

| Situation | A good choice |
|---|---|
| You have a PostgreSQL database, and up to some hundred jobs per second | A table as here, or a library that works in this way |
| You use Redis or Valkey anyway | A library such as [BullMQ](https://docs.bullmq.io/) for Node.js |
| You do not want to run anything | The queue service of your cloud provider |
| Many systems must read the same events, very many per second | A system such as Kafka |

Our worker is good for understanding. One thing in it does not fit every case: it keeps a transaction open while it works. For jobs that take minutes, mark the job as "running" instead, and take it back if the worker does not report for a while.

## When not to use a queue

If the user needs the result in order to go on, a queue only makes it more complicated. "Is this name still free?" must be answered now. And if a step takes 50 ms and rarely fails, just do it.

If something really takes long and the user waits for it, such as a large report, answer with `202 Accepted` and an address where they can see the progress.

## Common mistakes

- **Jobs that do harm when they run twice.**
- **Trying again at once and forever.**
- **Failed jobs that nobody sees.**
- **Saying "sent" when it is only in the queue.** Say "We are sending you an email".
- **A new worker with an old job.** After a release, there are still jobs from the version before. The new code must understand them.

## Summary

- Do only what is needed for the answer, and put the rest into a queue.
- A table with `SKIP LOCKED` is a good first queue.
- Try again with growing pauses, and set aside what has finally failed.
- Every job can run twice, so make it idempotent.
- Watch the age of the oldest job.

## Check yourself

> [!QUESTION] A worker crashes after sending an email, but before marking the job as done. What happens?
>
> - [ ] The job is lost
> - [x] The email is sent a second time
> - [ ] The queue recognises that the email was sent
>
> The queue knows only that the job is not done, so another worker takes it. That is why a job should check whether its work was already done.

> [!QUESTION] Why does the pause between two attempts get longer?
>
> - [x] So that a service with problems has time to recover
> - [ ] So that the worker saves electricity
> - [ ] So that the job gets a higher priority
>
> If a service is overloaded, constant attempts make it worse. Growing pauses reduce the pressure, and most short problems are over by then.

> [!QUESTION] Which of these tasks should not go into a queue?
>
> - [ ] Sending a monthly newsletter
> - [ ] Making small versions of a picture
> - [x] Checking the password at login
>
> The person cannot go on without the answer, so it must happen now. The other two may take a while without anybody waiting.

> [!QUESTION] The oldest job in your queue is getting older all day long. What does it mean?
>
> - [ ] The queue is working well as a buffer
> - [x] The workers cannot keep up, or are standing still
> - [ ] The users are sending wrong data
>
> A buffer fills up and becomes empty again. If it only grows, more comes in than goes out. Add workers, make the jobs faster, or find out why they are stuck.

**Next:** all these parts can fail. How much failure is acceptable? [Availability: What 99.9% Really Means](/en/system-design/availability/).

**Read more:** the PostgreSQL documentation on [`SKIP LOCKED`](https://www.postgresql.org/docs/current/sql-select.html), and an article from Amazon on [timeouts, retries and backoff](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).
