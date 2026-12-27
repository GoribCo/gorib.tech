---
title: "The Junior Backend Interview: What to Expect"
description: "Typical questions for a first backend job with short, good answers, an SQL task and a coding task solved aloud, and a small design question."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [career, interview, backend, beginners]
draft: true
---

You are invited to an interview for your first backend job. You can build an API, but can you explain it? In your head it is clear. Then somebody asks "What is an index?", and out comes a sentence that you do not understand yourself.

That is normal, because explaining is a different skill from building. It can be practised in a few evenings. This post has the questions that often come up in **backend** interviews, with answers of the right length.

How such interviews usually go, what to say when you do not know something, and which questions **you** should ask is in [The Junior Frontend Interview](/en/career/junior-frontend-interview/). All of that is the same for backend jobs, so it is not repeated here.

## What they want to know

For a first job, nobody expects you to have run a system with a million users. They want to see:

1. **Do you understand what happens** between a request and an answer?
2. **Are you careful with data?** A mistake on a page is annoying. A mistake with data can be permanent.
3. **How do you search** when something does not work?

## Questions about the basics

Say these answers aloud, in your own words. If you can add an example from your project, do it.

### HTTP and APIs

**What is the difference between `GET` and `POST`?**
`GET` only reads, so it can be repeated and cached. `POST` sends something to be processed, often to create something, and sending it twice can create it twice.

**What does idempotent mean?**
Doing it twice has the same effect as doing it once. `PUT` and `DELETE` are meant to be like that. It matters when a connection breaks and the client tries again.

**When do you use `400`, `401`, `403`, `404` and `500`?**
`400` for a wrong request, `401` if I do not know who it is, `403` if they are not allowed, `404` if it does not exist, and `500` if my server failed.

([The long version](/en/backend/http-for-backend-developers/).)

### Databases

**What is a primary key, and what is a foreign key?**
A primary key identifies each row. A foreign key points to a row in another table, and the database makes sure that this row exists.

**What is an index, and why not put one on every column?**
A sorted structure that helps the database find rows without reading the whole table. Each one takes space and makes writing slower, so I add them for the queries that need them. ([More](/en/databases/database-indexing/).)

**What is a transaction?**
Several changes that succeed or fail together. If I move money from one account to another, both changes must happen, or none.

**What is the difference between `JOIN` and `LEFT JOIN`?**
`JOIN` keeps only rows with a partner. `LEFT JOIN` keeps all rows of the first table, also those without one.

### Security

**How do you store passwords?**
Never in readable form. I store a slow, salted hash, for example with Argon2id. ([More](/en/security/storing-passwords/).)

**What is SQL injection, and how do you prevent it?**
Text from outside becomes part of the SQL command. I always send values as parameters.

**What is the difference between authentication and authorization?**
The first asks who you are, the second what you may do.

### Working with code

**What happens in your server when two requests arrive at the same time?**
In Node.js, my JavaScript handles one step at a time. While one request waits for the database, the other can go on. A long calculation would block both.

**An address of your API is slow. What do you do?**
I measure first: I look in the log to see which request it is and how long it takes. Often it is a query, so I look at its plan and check for a missing index, or for a query inside a loop.

That last question comes up very often. The best answers begin with **measuring**, not with a solution.

## An SQL task

> There are two tables, `customers (id, name)` and `orders (id, customer_id, total)`. Show the three customers who have spent the most.

Say what you are thinking: "I need names from one table and sums from the other. So I join them, group by customer, sort by the sum, and take three."

```sql
SELECT c.name, sum(o.total) AS spent
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id
ORDER BY spent DESC
LIMIT 3;
```

Then ask the question that shows experience: "Should customers without orders appear too? Then I would use a `LEFT JOIN`. And what should happen if two have the same sum?"

If you want to practise, [Joins and Grouping](/en/databases/sql-joins-and-grouping/) has everything that you need for most tasks of this kind.

## A coding task, solved aloud

> A room can be booked. You get a list of bookings, each with a start and an end. Find out whether any two of them overlap.

**1. Ask.** Is it all right if one ends at 10:00 and the next begins at 10:00? Can the list be empty? Is it sorted? Suppose the answers are: yes, yes, no.

**2. Plan.** "I could compare each with every other one. That is simple, but slow for long lists. If I sort them by start first, I only have to compare each with the one before."

**3. Write.**

```js title="overlap.mjs"
function hasOverlap(bookings) {
  const sorted = bookings.toSorted((a, b) => a.start.localeCompare(b.start))
  return sorted.some((booking, i) => i > 0 && booking.start < sorted[i - 1].end)
}

const at = (start, end) => ({ start: `2027-02-14T${start}Z`, end: `2027-02-14T${end}Z` })

console.log(hasOverlap([at('09:00', '10:00'), at('10:00', '11:00')])) // false
console.log(hasOverlap([at('10:30', '12:00'), at('09:00', '11:00')])) // true
console.log(hasOverlap([])) // false
```

**4. Explain what could go wrong.** "I compare the times as text. That works because they are all in the same ISO 8601 format and in UTC. If they came with different time zones, I would convert them first."

**5. Say how it grows.** "Sorting takes the most time. For *n* bookings, that is about *n* times log *n* steps. Comparing all pairs would be *n* times *n*."

If you only find the simple solution with two loops, write that. A correct simple solution is far better than a clever one that is not finished.

## A small design question

Some companies ask something like: "How would you build a service that shortens web addresses?" From a junior, nobody expects a perfect answer. They want to see whether you can begin.

Go in this order:

1. **Ask what it has to do.** Create a short address, and forward visitors. Do we need statistics? Do addresses expire?
2. **Name the requests.** `POST /links` creates one. `GET /{code}` answers with a redirect.
3. **Draw the table.** `links (code, target, created_at)`, where `code` is the primary key.
4. **Find the difficult part.** How do we make a code? A random one, and if it exists already, try again. The database protects us with the primary key.
5. **Say what you would do with many visitors.** Most requests only read, and a link hardly changes, so a [cache](/en/system-design/caching/) would help.

Stop there and ask whether they want to know more about one of the points.

## Talk about your own project

This is your strongest part, because you know the answers. Prepare a sentence or two for each of these questions:

- Why did you design the tables like this?
- What happens if somebody sends nonsense?
- How do you know that it still works after a change?
- What was the most difficult bug, and how did you find it?
- What would break first with a thousand users at once?
- Did you use AI tools, and how did you check the result?

To the last question, an honest answer is best. Many developers use such tools, and rules differ from company to company. What counts is that you **understand and can explain every line** that you show. Before an interview or a task at home, ask whether they are allowed.

Read your own code the day before. It is embarrassing to be surprised by it.

## A plan for the last week

| Day | What to do |
|---|---|
| 1 | HTTP questions, aloud |
| 2 | Database questions, and three SQL tasks |
| 3 | Security questions |
| 4 | Two small coding tasks, while you speak |
| 5 | Your own project: read the code, prepare the two minutes |
| 6 | Practise with another person, or record yourself |
| 7 | Rest. Prepare your own questions |

## Common mistakes

- **Learning definitions by heart.** "What did you use it for?" comes next.
- **Naming technology instead of reasons.** "I would use Kafka and Kubernetes" for a small app shows that you do not see the size of the problem.
- **Not asking about unclear points**, especially in tasks.
- **Saying nothing about errors.** Mention by yourself what happens with wrong input or when the database is away. For backend work, this is what stands out.
- **Pretending.** "I have not used that yet, but I would guess …" is a good answer.

## Summary

- They test whether you understand a request from beginning to end, and whether you are careful with data.
- Short answers with an example from your project are the strongest.
- In tasks: ask, plan aloud, write it simply, and say what could go wrong.
- For slow things, measure first.
- Know every line of the code that you show.

## Check yourself

> [!QUESTION] "An address of your API has become slow. What do you do?" How do you begin?
>
> - [ ] "I would add a cache"
> - [ ] "I would rent a larger server"
> - [x] "I would measure where the time goes"
>
> A cache or a larger server may be right in the end. But without measuring, you do not know what the problem is, and you may hide it instead of repairing it.

> [!QUESTION] You see only a slow solution with two loops. What do you do?
>
> - [x] Write it, say that it is slow for long lists, and think about a better one
> - [ ] Say nothing until you have found the best one
> - [ ] Say that the task cannot be solved in the time
>
> A working solution is a good base, and showing that you know its limit is worth almost as much as the better one. Often you then get a hint.

> [!QUESTION] What is a good answer to "How do you prevent SQL injection"?
>
> - [ ] "I remove all apostrophes"
> - [x] "I send values as parameters, separate from the command"
> - [ ] "I use HTTPS"
>
> Removing characters damages real names and does not stop every attack. HTTPS protects the way to the server, but an attacker is simply a client who sends a request.

> [!QUESTION] You are asked for a design for a small service. What comes first?
>
> - [ ] The names of the technologies
> - [ ] The table with all columns
> - [x] Questions about what it has to do
>
> The answers decide everything else. Whoever begins with technology may build the right thing for the wrong problem.

**Next:** when it has worked, [Your First Weeks at Work](/en/career/first-weeks-at-work/) helps you with the beginning. And if you do not have your documents ready yet: [Your CV and GitHub Profile](/en/career/cv-and-github-profile/).

**Read more:** the whole path that leads here is in the series [Become a Junior Backend Developer](/series/junior-backend-developer/).
