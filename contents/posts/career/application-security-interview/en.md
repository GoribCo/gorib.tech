---
title: "The Application Security Interview: What to Expect"
description: "Explain an attack to a developer, find the hole in 30 lines of code, model a threat on the board, and say no without making enemies. The rounds, with good answers."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, interview, security, appsec]
draft: true
---

"What is XSS?" That is an easy question, and everybody who applies can answer it. The next is not: "One of our developers says it is not a problem, because the page is only internal. What do you tell them?"

In application security, knowledge is the entrance ticket. You are hired because you can **get others to build something more secure**. For most companies have one security person for 30, 50, or 100 developers. You will never be able to look at everything yourself.

| Round | What it is about | Length |
|---|---|---|
| Conversation | Why security, what have you done | 30 min |
| Basics of the web | Attacks, and above all, repairs | 45–60 min |
| Reading code | Find the holes, and suggest something | 45–60 min |
| Threat modelling | A design on the board | 45–60 min |
| Working together | Conflicts, priorities, an incident | 45 min |

Sometimes there is a practical part: a practice app and three hours.

## Basics: always up to the repair

The pattern for every question about a weakness:

> **What is it, in one sentence → how does it look → what can happen → how do you repair it → how do you prevent it everywhere?**

For "Explain SQL injection":

> "Input becomes part of the command, and not of the data. If somebody writes `' OR 1=1` into the search, they change the query. With it, one can read other people's data, or change them. The repair is parameters: `query('… $1', [x])`. So that it does not come back, I would add a rule to the pipeline that finds SQL put together from pieces, and give the database user few rights."

Most stop after the second sentence. The last one is what makes the difference.

Frequent questions, and what belongs in the answer:

| Question | It should contain |
|---|---|
| [XSS](/en/security/cross-site-scripting/): what helps? | Escaping by the framework, sanitising for HTML, CSP as a second wall |
| [CSRF](/en/security/csrf-and-cookies/) and SameSite? | Why the browser sends cookies along, what `Lax` covers, and what it does not |
| JWT or session? | Revoking, storage, checking the signature and the algorithm |
| [OAuth](/en/security/oauth-and-openid-connect/): what is PKCE for? | The code is worthless without the secret of the one who started |
| [SSRF](/en/security/ssrf/): how do you prevent it? | A list of targets, check the real address, network, metadata |
| How do you store passwords? | [Argon2id](/en/security/storing-passwords/), and why a fast hash is bad |
| What is worse, XSS or IDOR? | "It depends", and then on what |

## Reading code

They show you 30 lines. For example:

```js
app.post('/api/files/import', requireLogin, async (req, res) => {
  const response = await fetch(req.body.url)
  const name = req.body.name || path.basename(req.body.url)
  await writeFile(path.join('/data/uploads', name), Buffer.from(await response.arrayBuffer()))
  await db.query(`INSERT INTO files (name, owner) VALUES ('${name}', ${req.body.userId})`)
  res.json({ ok: true, path: `/uploads/${name}` })
})
```

Do not jump at the first hole. Say your way aloud: "I follow the input. `url`, `name` and `userId` come from the user."

1. `fetch(url)`: **SSRF**. The server fetches any address, also inside.
2. `path.join` with `name`: `../../app/server.js` **overwrites files** outside of the folder.
3. **SQL** put together from pieces.
4. `userId` from the body: one can create files in **somebody else's name**. It belongs from the session.
5. No **limit** for size and time: a file of 50 GB fills the memory.
6. The kind of file is not checked. If `/uploads` is on the same domain, an HTML file is **XSS**.

Then put them in order: "I would begin with 1 and 2, because one can perhaps take over the server through them." And make a suggestion: a name created by us, the owner from the session, parameters, a limit, a list of targets.

Whoever finds four of the six and explains them well is better than somebody who shouts out six words.

## Threat modelling

> "We are building a function with which customers can invite others to their account. What can go wrong?"

First ask: What can invited people do? Can one take it back? By email or by link? Then a [drawing](/en/security/threat-modelling/), the borders, and go along the arrows:

- Can the link be guessed, does it run out, is it valid once?
- Can an invited person make themselves an admin?
- Can I invite people into an account that is not mine?
- Can somebody send 100,000 emails through our function?
- What about access after somebody has been removed? Do their sessions end?
- Does the form reveal who already has an account?

```mermaid title="An answer has an order"
flowchart LR
  A["Ask about<br/>the business"] --> B["Draw data<br/>and borders"] --> C["Collect<br/>dangers"] --> D["The three<br/>worst first"] --> E["Suggestions,<br/>and what we accept"]
```

At the end, say what you would **accept**. Whoever demands a measure for everything has not yet worked with a team that has a deadline.

## Working together

**"The team wants to go live tomorrow. You find a hole today."**

A good answer: "First I check how bad it is, and whether it can be reached. If foreign data are at risk, I call the people responsible today, and suggest the smallest step: leave out this one function, or switch it off with a flag. If it is something small, then they go live, with a ticket and a date. The decision is made by the person who is responsible for the risk, and I make sure that they know what they are deciding."

So not "I block the release", and not "I write an email".

**"The developers ignore your findings."** Listen first: are there too many? Are they wrong? Do they not know how? Then: fewer and better ones, help with the repair, a building block that solves it by itself. One developer in each team who is interested (*security champion*) achieves more than any rule.

**"How would you spend your first 90 days here?"** Listen, draw a map (which apps, which data, who is responsible), repair two or three things that hurt **together** with the teams, and only then make a plan.

## Your experience

If you have not worked in security yet, show something else:

- A [report](/en/security/security-report/) on a practice app: three findings, well written
- An app of your own, with its threat model and tests for rights
- A rule for Semgrep that finds a real mistake
- A [reported hole](/en/security/coordinated-disclosure/) in an open project
- As a developer: "I found this in our own code, and this is how we closed it for good"

The last is worth more than many people believe. Developers who change over are sought after, because they know how the others think.

Certificates help with some companies to get invited. They do not replace anything of the above.

**And do not talk about systems that you tested without permission.** Nor about secrets of your last employer. Both end the conversation.

## Your questions

- "How many developers are there for each security person?"
- "When was a release last stopped, and by whom?"
- "What happens to findings that nobody repairs?"
- "What was the last incident, and what did you learn from it?"
- "Do I report to the head of technology, or to somebody else?"

## Four weeks

| Week | What |
|---|---|
| 1 | Explain the ten most important weaknesses aloud, always up to the repair |
| 2 | Read code: every day 30 lines from an open project, or old, known holes and their repair |
| 3 | Five threat models, 40 minutes each, for apps that you use |
| 4 | Your four stories, a practice conversation, gaps |

## Common mistakes

- **Only attacks, no repairs.**
- **Calling developers stupid.**
- **"That must be fixed immediately"**, for everything.
- **Listing tools** instead of explaining what you do with the result.
- **Bluffing.** "I don't know. I would test it like this …" is a strong answer in this field.

## Summary

- You are hired so that others build more securely, and not in order to find everything yourself.
- Explain weaknesses up to the repair, and how it never comes back.
- When reading code, follow the input, and then put the findings in order.
- In conflicts: name the risk, offer the smallest step, and let the right person decide.
- Show work of your own, and only what was allowed.

## Check yourself

> [!QUESTION] "What is SQL injection?" What makes a good answer very good?
>
> - [ ] The longest list of attack strings
> - [x] The repair, and how one prevents it permanently in the whole company
> - [ ] The year in which it was first described
>
> Everybody can name the attack. The company needs somebody who gets rid of it.

> [!QUESTION] In the code, `userId` comes from `req.body`. Why is this a problem?
>
> - [x] Everybody can enter the number of somebody else
> - [ ] Numbers do not belong in JSON
> - [ ] It is slower than from the session
>
> Who somebody is must come from the login that the server has checked, and never from a field that the user fills in.

> [!QUESTION] The team wants to release tomorrow, and you find something serious today. What do you do?
>
> - [ ] Lock the pipeline
> - [ ] Write it into the next monthly report
> - [x] Explain the risk to the person responsible, and suggest the smallest step that closes it
>
> A block without a conversation costs you the trust that you need for the next ten years. Silence costs the customers.

> [!QUESTION] You have never worked in security. What do you show?
>
> - [ ] Tests of foreign websites, without having asked
> - [x] A well-written report on a practice app, and a repair from your own code
> - [ ] A list of all the tools that you have installed
>
> It shows how you think and write. Tests without permission show that you must not be trusted.

**Next:** go through the [roadmap](/series/application-security-engineer/) again, and close the gaps. If you would like to build with AI, continue with the [Mid-Level AI Engineer](/series/mid-level-ai-engineer/).

**Read more:** the free [Web Security Academy](https://portswigger.net/web-security), for practising every kind of weakness.
