---
title: "The Mid-Level DevOps Interview: What to Expect"
description: "A broken cluster, a design on the board, an incident told honestly. The five rounds, questions with good answers, and what separates mid-level from junior."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, interview, devops, kubernetes]
draft: true
---

"The site is slow. What do you do?" In a junior interview, you say: "I look at the CPU." At the mid-level, they wait for something else: "Slow for whom, and since when? And is it slow at the moment, so do we first have to stop the damage?"

That is the difference. You are no longer expected only to know the tools, but to **keep calm, ask in a sensible order, and decide what is not worth it**.

Every company asks differently. The rounds below come up again and again.

| Round | What it is about | Length |
|---|---|---|
| Conversation | Your work so far, why you want to change | 30 min |
| Finding a fault | A broken system, live or told | 45–60 min |
| Technology in depth | Kubernetes, Linux, network, Terraform | 60 min |
| Design | A platform or a pipeline on the board | 60 min |
| Working together | Incidents, conflicts, on call | 45 min |

## Finding a fault

You get a terminal, or somebody plays the system: "You see this. What do you do next?"

> "After a release, the pods are `Running`, but users get 503."

A good answer goes from the outside to the inside, and says why:

1. "Are users affected? Then I **go back first**, and investigate afterwards." (Say this. Many forget it.)
2. "`Running` says nothing about `Ready`. I look at `0/1` or `1/1`."
3. "If they are not ready: the events. The [readiness probe](/en/cloud-devops/debug-a-pod/) probably asks the wrong port."
4. "If they are ready: does the Service have any endpoints? Do the labels match?"
5. "Then the route and the gateway."

And afterwards: "To prevent it, I would let the pipeline wait for `rollout status`. Then the release would have turned red by itself."

While doing so, **talk**. If you are silent for three minutes, they only see that nothing happens. "I am checking whether the pod answers from inside, to exclude the network" is worth points, even if it leads nowhere.

Other favourites:

| Fault | What they want to hear |
|---|---|
| Exit code 137 | Memory: is the limit too small, or is there a leak? How do I tell them apart? |
| The disk is full, but `du` finds nothing | A deleted file that a process still holds open (`lsof +L1`) |
| It works by IP and not by name | DNS, perhaps an egress rule without port 53 |
| Slow only sometimes | Percentiles, one bad pod of several, a CPU limit |
| "It works on my computer" | Another architecture, another version, missing settings |

## Technology in depth

Short questions with follow-ups. Do not learn sentences by heart, but be able to explain **why**.

- **What happens at `kubectl apply`?** The wish is stored, controllers compare it with reality, the scheduler chooses a node, and the kubelet starts the container.
- **Request or limit?** The [request](/en/cloud-devops/requests-limits-autoscaling/) decides about the place, the limit about the maximum. Too much memory: killed. Too much CPU: slowed down.
- **How do you release without failed requests?** Readiness, `preStop`, a clean ending, and a database that fits both versions.
- **Is a Secret encrypted?** Only [base64](/en/cloud-devops/kubernetes-config-and-storage/). Then: encryption in etcd, rights, an outside store.
- **Terraform wants to replace the database. Why, and what do you do?** A property that cannot be changed, or a rename. Do not apply. [`moved`](/en/cloud-devops/terraform-in-a-team/), `prevent_destroy`.
- **What does GitOps bring?** No key in the CI, a history, notice of changes by hand. And the disadvantage: one more system, and the emergency way must be clear.
- **What is an SLO?** A goal for what users experience, with a budget for errors. And [how do you alert on it](/en/cloud-devops/good-alerts/)?

If you do not know something: "I have not used that. I would guess …, because …, and look it up there." That is better than any bluff.

## Design

> "Six teams, 20 services, releases every two weeks with a night shift. How would you change that?"

First ask: What hurts the most? How large are the teams? What is there already? What may it cost? Which rules (data protection, audits) apply?

Then a way in **steps**, and not the finished castle:

```mermaid title="An answer in steps"
flowchart LR
  A["1. Every change<br/>is built and tested"] --> B["2. One image, the same<br/>for test and production"] --> C["3. Release at the push<br/>of a button, and back"] --> D["4. Small and often,<br/>during the day"] --> E["5. Canary,<br/>measure"]
```

- Begin with **one** team and one service. If that works, the others come by themselves.
- The most important part is the **way back**. With it, the fear disappears, and with the fear the night shift.
- Say how you will see that it helps: [lead time and fail rate](/en/cloud-devops/dora-metrics/), before and after.
- Say what you leave out: "Kubernetes? With 20 services and six teams, it can be worth it. But it is not the first step, and I would first ask who operates it."

The last sentence distinguishes you. Whoever puts Kubernetes, a mesh and three clusters on the board immediately shows that they like tools. Whoever begins with the pain shows that they solve problems.

## The incident

It is nearly certain: **"Tell us about an incident."** Prepare one that really happened. In two or three minutes:

1. **What did the users notice**, and for how long?
2. **What was your role?** Say "I" where it was you, and "we" where it was the team.
3. **What did you do first**, and why? ([Damage before cause](/en/cloud-devops/incident-response/))
4. **What was behind it?** Usually, several things.
5. **What has been different since?** Something specific.

Best of all, one in which you made a mistake yourself. How you talk about it shows them how it will be to work with you. If somebody else was to blame, talk about the system, and not about the person ([blameless](/en/cloud-devops/blameless-postmortems/)).

Have you not experienced a large incident yet? Then say so, and take a small one, or one from your own project.

## Working together

- "A team wants to go live on Friday evening. You have a bad feeling."
- "The developers find your pipeline annoying."
- "Security wants a rule that breaks 30 services."

They look for the middle way: you listen, you name the risk in numbers, you offer a way (`warn` before `enforce`), and in the end you support the decision. A mid-level engineer does not say "no", but "yes, like this".

## Your questions

- "What was the last incident, and what did you change because of it?"
- "How often does the phone ring at night? What about time off afterwards?"
- "How long does it take from a commit to production?"
- "Who may change production, and how?"
- "What would be my first task?"

If nobody can answer the first two, that is an answer too. On call will determine your life. So ask exactly: how many people are in the rota, and is it paid?

## Four weeks

| Week | What |
|---|---|
| 1 | Break a cluster with `kind`: every day one fault, and find it again |
| 2 | Fill gaps: Linux, DNS, TLS, whatever you avoid |
| 3 | Three designs aloud, 40 minutes each |
| 4 | Your incident and three other stories, one conversation for practice |

And one project that you can show: a small service with a pipeline, monitoring, and a page that says **why** you decided so. Remove everything you cannot explain.

## Common mistakes

- **Searching for the cause while the users are waiting.**
- **Naming tools instead of reasons.**
- **Being silent while thinking.**
- **An incident in which you were the hero** and the others were stupid.
- **Claiming that everything ran well.** Then you were not there.

## Summary

- What counts is the order: first the users, then the cause, then prevention.
- Go from outside to inside, and say aloud what you are checking and why.
- A design is a way in steps, and names what is left out.
- Tell of a true incident with your own part in it.
- Ask about on call before you sign.

## Check yourself

> [!QUESTION] "After the release, users get errors." What do you say first?
>
> - [ ] "I read the logs of all the pods."
> - [x] "If users are affected, I go back, and then I investigate."
> - [ ] "I scale up the pods."
>
> The damage comes before the cause. Afterwards, you can search in peace, and often reproduce it in test.

> [!QUESTION] In the design round, you are to modernise a platform. With what do you begin?
>
> - [ ] With Kubernetes and a service mesh
> - [ ] With a comparison of cloud providers
> - [x] With the question of what hurts the most today
>
> The answer decides about the first step. A finished picture without a question fits another company.

> [!QUESTION] You are asked about a tool that you have never used. What is best?
>
> - [x] Say so openly, and explain how you would go about it
> - [ ] Say something general and hope
> - [ ] Praise a different tool
>
> The next question would show it anyway. How you deal with the unknown is part of the job.

> [!QUESTION] `du` shows 20 GB, but the disk with 100 GB is full. What is a good guess?
>
> - [ ] The disk is broken
> - [x] A deleted log file is still held open by a process
> - [ ] The CPU is overloaded
>
> The space only becomes free when the process closes the file. `lsof +L1` shows such files.

**Next:** go through the [roadmap](/series/mid-level-devops-engineer/) once more and close the gaps. If security interests you, continue with [Application Security Engineer](/series/application-security-engineer/).

**Read more:** practise with the [real incident rules](https://sre.google/workbook/incident-response/) of Google.
