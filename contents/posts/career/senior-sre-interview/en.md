---
title: "The Senior SRE and Platform Interview"
description: "'The checkout is slow. You have the keyboard.' Then 40 minutes begin in which it is not about commands, but about how you search. The rounds, a complete example, and the stories that count."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [career, interview, sre, platform-engineering]
draft: true
---

"The checkout has been slow for ten minutes. You have the keyboard. What do you do?" The candidate begins: "I would look at the pods." – "They are running." – "Then the logs." – "There are a lot of them." – "Then I'd restart it." – "Now it's fast. In 20 minutes, it is slow again."

The person knows all the tools. What the other side was looking for is something else: a **path**. How do you narrow it down? What do you tell the others? When do you stop?

What applies to every senior interview is in [The Senior Engineer Interview](/en/career/senior-engineer-interview/). Here is what is particular to this role.

## The rounds

| Round | They look at |
|---|---|
| **Troubleshooting,** live or as a conversation | Order, hypotheses, calm |
| **Designing a system** with a focus on operation | What fails, how do you notice, how do you go back? |
| **Platform:** "20 teams need …" | Users, first version, limits |
| **Linux, network, Kubernetes in depth** | How far down do you really understand it? |
| **Code** | A small tool, cleanly, with error handling |
| **Incidents and people** | Leading, learning, influence |

SRE jobs differ a lot. In some companies, you write software, in others you operate it. Ask beforehand: "What did the last person in this role do in a normal week?"

## Troubleshooting: an example

What a strong answer sounds like. Notice that almost nothing in it is a command.

**1. First the damage.** "How many customers are affected, and is it getting worse? Can they pay at all?" – *About 30 % wait more than 5 seconds, some give up.* – "Then this is an incident. I inform the channel and support, and ask somebody to write along."

**2. What has changed?** "Was there a release, a switch, a campaign?" – *A release at 13:50. The problem began at 14:05.* – "This is suspicious, but does not fit exactly. Can we go back quickly? If it is harmless, **I will do that now**, in parallel to searching." – *Rolled back, no change.* – "Good, then it wasn't that. That is also a result."

**3. Narrow down.** "Is it all customers or a group? All pages or one step?" – *Only the step 'Pay'.* – "What does this step call? I look at a trace of a slow request." – *4.8 of 5 seconds in the call to the payment provider.*

**4. A hypothesis that can be checked.** "Either the provider is slow, or we are waiting before we even get through to them. If it is the provider, their time in our metric is high. If it is us, the connection pool is full." – *Provider: 300 ms. Pool: 20 of 20.* – "So **we** are waiting for a free connection. Why now? More requests, or does each hold it for longer?" – *Since 14:05, a marketing campaign: three times as many.*

**5. Stop the bleeding.** "20 connections × 1 / 0.3 s is about 67 a second. We need about 90. I raise the pool to 40, but first check whether the provider allows it. Otherwise, we would only move the problem there." – *Allowed.* – "I do it for one instance first, and watch."

**6. Afterwards.** "An alarm on the waiting time for the pool, not on CPU. Marketing announces campaigns to us. And a load test for 'Pay' in the pipeline."

What was visible here: **damage before cause, one hypothesis after another, calculating instead of guessing, small steps, and talking**. If you say nothing for two minutes, the other side sees nothing. Think aloud.

And say when you **do not** know something: "I don't know this metric. I would look in the documentation for what it counts exactly." In an emergency, that is exactly right.

## Designing with an eye on operation

You get the usual tasks (see [System Design Interview](/en/career/system-design-interview/)), but the questions go somewhere else. For each box that you draw, have three answers ready:

- **What happens if it is gone? And if it is slow?**
- **How do we notice, before the customers call?**
- **How do we get a change in and out again?**

Add numbers: an [SLO](/en/cloud-devops/slos-and-error-budgets/), and what it costs. "99.99 % means 4 minutes a month. For this, nobody may have to do anything by hand. Is this worth it to us for this service?" Asking this counts more than drawing five regions.

## The platform question

"We have 25 teams, and each deploys differently. What do you do?" A weak answer begins with Backstage. A strong one with:

1. "I would accompany three teams, and measure where they lose time."
2. "I would take **one** way, with one team as a partner."
3. "Success would be if the next team comes by itself."
4. "Compulsory would only be this and that, because …"
5. "What I would **not** do in the first year: …"

It is a question about product and people, in disguise. ([Internal Developer Platforms](/en/cloud-devops/internal-developer-platforms/))

## Depth

A chain of questions down to the ground. The classic: "What happens when I type `curl https://example.com`?" DNS, TCP, TLS, HTTP, load balancer, and wherever you get deeper, they follow you.

Good topics to be able to explain down to the bottom:

- A pod is `Running`, but gets no traffic. All possible reasons, in order.
- What exactly happens at `OOMKilled`? Who decides, and whom does it hit?
- Why can a CPU limit make a service slow, although the machine is idle? ([Linux Performance](/en/operating-systems/linux-performance/))
- What does Kubernetes do from `kubectl apply` to the running container?
- Why does a DNS change take effect at different speeds for different people?

You do not have to know everything. Choose **two** areas in which you are really deep, and say so.

## Code

Usually a tool, not an algorithm: read a log file and find the ten slowest paths. Call an API for 500 servers, with a limit, retries and a clean exit. What counts: does it cope with an empty file, a timeout, a cancellation halfway? Is there a dry run? That is what distinguishes an operations tool from a finger exercise.

## The stories

Prepare these. Real ones, with your part:

1. **The worst incident** that you led. The timeline, a wrong turn, what was changed afterwards.
2. **An incident that you caused.** Everybody has one. Whoever has none either did not do much or is not telling.
3. **Toil that you got rid of.** Before and after, in hours.
4. **"No" to a release** or to a wish, and how it went on.
5. **A team that did not want** your tool. What did you do?
6. **People who burned out** or nearly did. What did you change about the on-call duty?

With 1 and 2, they listen for whether you speak about **systems** or about guilty people. "Then a colleague forgot to …" is a warning sign. "It was possible to do this without a check" is right. ([Blameless Postmortems](/en/cloud-devops/blameless-postmortems/))

## What you ask

- "How often was the rota woken last month? May I speak to somebody who is in it?"
- "What happens when the error budget is used up? When was the last time?"
- "Show me a postmortem. Which measures have been completed?"
- "What share of the time is toil?"
- "Who can say no to a release?"
- "How many people are on call, and what do you get for it?"

These answers decide about your nights. If "It depends" comes to the first question, then dig deeper.

## Ten days

| Days | What |
|---|---|
| 1–2 | Write down six stories, with times and numbers |
| 3–5 | Troubleshooting aloud: somebody plays the system, with a real old incident |
| 6 | Two depth topics, down to the bottom |
| 7–8 | Two designs, each with "gone", "slow" and "back" |
| 9 | A small tool in your language, with error handling |
| 10 | Rest. Really |

For the third row: public postmortems from other companies are perfect. Read only the first paragraph, let a friend answer your questions, and compare at the end.

## Common mistakes

- **Reciting commands** instead of saying what you want to know.
- **Searching for the cause while customers cannot pay.**
- **Restarting, and being satisfied.**
- **Silence.**
- **Every service at 99.99 %.**
- **Blaming colleagues or the last company.**

## Summary

- When troubleshooting, they look at the path: damage, change, narrow down, hypothesis, small step, learning.
- Think aloud, calculate, and admit what you do not know.
- For each part of a design: gone, slow, notice, back.
- Platform questions are questions about users and people.
- Six real stories, one of them about your own mistake. And ask about the nights.

## Check yourself

> [!QUESTION] "The checkout is slow." What comes first?
>
> - [ ] Reading the logs of all the pods
> - [x] Finding out how many are affected, and informing the others
> - [ ] Restarting everything
>
> The extent decides on everything else: who has to help, how much risk is appropriate, and what customers are told.

> [!QUESTION] You roll back the suspicious release, and it stays slow. What is that?
>
> - [x] A result: this was not the cause, so go on with the next hypothesis
> - [ ] A failure
> - [ ] Proof that nobody can find it
>
> Every hypothesis that is ruled out makes the search smaller. It only matters that you say it aloud, and write it down.

> [!QUESTION] How do you answer "Tell me about an incident that you caused"?
>
> - [ ] "I have never caused one"
> - [ ] "A colleague gave me the wrong instructions"
> - [x] With a real one: what happened, why it was possible, and what is different today
>
> They want to know whether you can look at mistakes calmly. Whoever hides them will also do so in the new job.

> [!QUESTION] "25 teams deploy differently." What does a strong answer begin with?
>
> - [ ] With a tool that everybody has to use from March
> - [x] With watching a few teams, and one way built with a partner
> - [ ] With a comparison of CI systems
>
> A platform needs users before it needs functions. That is what this question tests.

**Next:** reliable is good, but is it also safe? The next role looks at everything through the eyes of an attacker. [Become a Security Architect](/series/security-architect/).

**Read more:** Google's [Site Reliability Engineering book](https://sre.google/sre-book/table-of-contents/), free to read, with many of the terms used in such interviews.
