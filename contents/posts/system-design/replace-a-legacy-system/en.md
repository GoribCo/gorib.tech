---
title: "Move Off a Legacy System Step by Step"
description: "Rewriting everything sounds clean, and usually ends badly. How to replace an old system piece by piece while it runs, how to prove that the new one does the same, and why switching off is the most important step."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, legacy, migration, system-design]
draft: true
---

The old system is 14 years old. Nobody from back then still works there. The tests take a night, or there are none. Every new wish takes months. Somebody says the sentence that every developer has said once: "It would be quicker to write it new."

So a new one is planned: "18 months, then we switch over." After 18 months, 60 % of it is done. In the meantime, the old one has got 200 changes that are missing in the new one. After three years, the project is stopped. The old one is still running.

The better way is less exciting: replace it **piece by piece**, with something useful for users every few weeks, and with the possibility of stopping at any time.

## Why does the big rewrite fail?

- **Nobody knows what the old one really does.** The strange special case in line 4,000 is the agreement with the largest customer.
- **The target moves.** The business does not stop for 18 months.
- **All the risk is on one day.**
- **For a long time, nothing useful comes out.** Then the budget is cut.
- And the new one becomes old again as well, if the reasons for it are still there.

First check whether you have to replace it at all. An old system that runs, and hardly has to be changed, is not a problem. "The technology is old" is not a reason. "We need four months for each change, and the last three failed" is one.

## The strangler fig

A strangler fig grows around a tree, slowly takes over its tasks, and one day the tree in the middle is gone. As a pattern for software:

```mermaid title="A facade in front, and the share of the new one grows"
flowchart LR
  U["Users"] --> F["Facade<br/>decides for each path"]
  F -- "/search: new" --> N["New system"]
  F -- "/orders: still old" --> O["Old system"]
  F -- "/invoices: still old" --> O
```

1. **Put a facade in front:** a proxy or [gateway](/en/system-design/api-gateway/) through which everything runs. At first, it passes everything on to the old system. It changes nothing, and that is the point: you release it, and nobody notices.
2. **Take one piece out,** build it new, and direct its path to the new one.
3. **If something is wrong:** change the path back. Minutes, not months.
4. **Delete the piece in the old system.** Then the next one.

If there is no web interface that can be divided by paths, do the same **inside the code**: put an interface around the part, let everybody call it, build a second implementation behind it, and switch over with a [flag](/en/cloud-devops/canary-and-feature-flags/) (*branch by abstraction*).

## Which piece first?

Not the most important one, and not the easiest one either. A good first piece

- has a clear [border](/en/system-design/domain-driven-design/) and few connections,
- is **useful** to somebody, so that the project has friends,
- and is real enough for you to learn the whole way: data, login, release, operation.

Search and display (reading) are often good beginnings, since nothing can be broken in the data. Payments come late.

Write down for each part: how often is it changed? How much trouble does it make? How is it connected? What changes often and causes trouble comes first. What never changes may come last, or stay for ever.

## Find out what the old one does

Documentation is usually missing or wrong. The truth is in how it behaves:

- **Record real requests and answers** (without personal data) and use them as tests: whatever comes out today is "right" for now, even if it looks strange. These are *characterisation tests*.
- **Look at what is really used.** Logs of the past year. Often a third of the functions have not been called by anybody for ages. They do not have to be rebuilt.
- **Talk to the people who work with it.** They know all the detours. "If the number starts with 9, you have to save twice."

How to read such code: [Read Unfamiliar Code](/en/programming/read-unfamiliar-code/).

## Let both run, and compare

Before the new one is allowed to answer, let it calculate **in secret** (*shadow traffic*, *parallel run*):

```ts title="compare.ts"
export async function price(order: Order): Promise<number> {
  const old = await oldSystem.price(order);              // this one counts
  if (Math.random() < 0.1) {                             // compare every tenth request
    newSystem.price(order)
      .then((fresh) => { if (fresh !== old) log.warn({ order: order.id, old, fresh }, 'price differs'); })
      .catch((error) => log.warn({ order: order.id, error }, 'new system failed'));
  }
  return old;
}
```

The user always gets the old answer, and notices nothing, even if the new one crashes. You go through the differences each day. Three kinds come up:

1. **The new one is wrong.** Repair it.
2. **The old one is wrong**, and has been for years. Now you have to ask: does somebody rely on it?
3. **Both are right**, only different: rounding, order, time zone.

When there have been no unexplained differences for two weeks, you are ready. This beats every feeling, and it also convinces the people who are afraid of the change.

> [!WARNING]
> The secret run must not have any effects: no emails, no bookings, no messages to others. For writing, the new system needs its own database, or a mode in which it only calculates what it **would** do. And watch whether the additional load slows down the old one.

## The data is the hard part

Moving code is comparatively easy. But as long as both are running, both need the data. The most important rule: **for every piece of data, there is exactly one place at any time that may change it.**

- **Phase 1:** the old one writes. The new one gets a copy, for example through [change data capture](/en/data-engineering/change-data-capture/), and only reads.
- **Phase 2:** you switch over: from now on, the new one writes. The old one gets a copy in return, as long as other parts of it still need the data.
- **Phase 3:** nobody reads in the old one any more. Switch off the copy.

What you should avoid: the program writes "simply to both". If one of the two fails, they are different, and nobody knows which one is right. More: [Large Data Migrations](/en/databases/large-data-migrations/).

And protect the new model from the old terms. A translation layer between the two makes sure that `KDNR_ALT_2` does not get into the new code.

## Switch off

The project is not done when the new one runs. It is done when the old one is **gone**. Until then, you pay for both: servers, licences, two places for each change, and people who have to know both.

Many projects stop at 80 %, because the rest is boring and the next idea is calling. Then you have, for ever, two systems and the facade. That is worse than before. So:

- For each piece, "delete the old one" is part of the task, and not a later one.
- Count publicly what is **still in the old one**, and not what is in the new one.
- Before you switch off: block it for a day and see who complains. There is always a report that only runs at the end of the year.
- Keep data that has to be kept by law, in a form that can still be read in ten years without the old program.

## Convince people

Nobody pays for "the code is old". Speak about what others notice:

- "A new payment method takes five months. After the first step, two weeks."
- "The operating system will get no more security updates from June."
- "Two of three failures last year came from this part."

Ask for the first piece, and not for the whole budget. Eight weeks, with a visible result. Then decide again. If a project can be stopped at any time without damage, it gets a yes much more easily.

And new wishes in the meantime? Do not refuse all of them. Rule of thumb: what belongs to a piece that is being moved is built in the new system. Everything else in the old one, but only what is really urgent.

## Common mistakes

- **The big switch on one weekend.**
- **Rebuilding everything**, including what nobody uses.
- **Improving everything along the way.** First the same behaviour, then better. Otherwise you cannot compare.
- **Writing to both systems at the same time.**
- **Never deleting anything.**
- **Beginning with the most difficult part.**

## Summary

- Replace piece by piece, behind a facade, with a way back.
- First ask whether, and then where it hurts most.
- Learn the behaviour from real requests, and compare old and new in secret.
- Every piece of data has exactly one place that may change it, at any time.
- It is done when the old one has been switched off.

## Check yourself

> [!QUESTION] What does the facade do in the first step?
>
> - [x] It passes everything on to the old system, and changes nothing
> - [ ] It translates the old code into a new language
> - [ ] It blocks half of the users
>
> This way, you can release it without risk. Only afterwards do you direct single paths to the new system.

> [!QUESTION] The secretly running new system gives a different price from the old one in 0.3 % of cases. What do you do?
>
> - [ ] Switch over, that is accurate enough
> - [ ] Stop the project
> - [x] Look at the differences one by one, and explain each kind
>
> Some are mistakes in the new one, some are old mistakes, and some are harmless. Only when all of them are explained do you know what you are switching to.

> [!QUESTION] Both systems are running. Who may change the customer's address?
>
> - [ ] Both, for safety
> - [x] Exactly one of them, and the other gets a copy
> - [ ] Neither, until the end of the project
>
> Two places that write drift apart sooner or later. Who the one is can change during the move, but it is always only one.

> [!QUESTION] When is a move finished?
>
> - [ ] When the new system has all the functions
> - [ ] When 80 % of the users are on the new one
> - [x] When the old system has been switched off and deleted
>
> Until then, you pay for two systems. The last 20 % are the ones for which many projects run out of strength.

**Next:** the hardest part in detail: billions of rows, without stopping. [Large Data Migrations Without Downtime](/en/databases/large-data-migrations/).

**Read more:** [Strangler Fig](https://martinfowler.com/bliki/StranglerFigApplication.html), the text by Martin Fowler that gave the pattern its name.
