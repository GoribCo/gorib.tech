---
title: "Formal Methods: A Gentle Introduction with TLA+"
description: "Two clicks on 'Pay', and the balance is negative. A model of 25 lines finds the order in which this happens, by trying out all of them. What TLA+ is, how to read it, and when it is worth it."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, correctness, concurrency, design]
draft: true
---

There are mistakes that no test finds. Not because the tests are bad, but because the mistake only happens in **one** particular order: A reads, B reads, A writes, B writes. In the test, A is always faster. In production, once in 100,000 cases, it is not.

You cannot test all the orders. But you can **calculate** them. You describe the idea of your program in a small model, and a machine goes through every possible sequence. All of them, and not a random selection.

This is a *formal method*. It sounds like mathematics at university. In practice, it is a page of text and one command. Teams at Amazon Web Services have described how they found serious mistakes in this way in services such as S3 and DynamoDB, which had passed all reviews and tests.

## What do you describe?

Not your code. The **idea**: which states are there, and which steps lead from one to the next?

```mermaid title="Two processes, and each step can happen at any time"
flowchart LR
  A["Both have<br/>only started"] --> B["first has read"] & C["second has read"]
  B --> D["both have read"] & E["first has written"]
  C --> D & F["second has written"]
  D --> G["…"]
  E --> H["…"]
  F --> I["…"]
```

For this, there is TLA+, a language by Leslie Lamport (the one with the [clocks](/en/system-design/time-and-order/)). A program, the *model checker* TLC, visits all the states, and checks a rule in each one.

## The example

An account has 100 euros. Somebody clicks "Pay 80 euros" twice. Each of the two requests first reads the balance, and then writes the new one:

```tla title="Transfer.tla"
------------------------------ MODULE Transfer ------------------------------
EXTENDS Integers

CONSTANT Requests            \* e.g. two clicks on "Pay"
VARIABLES balance, step, seen

Init == /\ balance = 100
        /\ step = [r \in Requests |-> "read"]
        /\ seen = [r \in Requests |-> 0]

Read(r) == /\ step[r] = "read"
           /\ seen' = [seen EXCEPT ![r] = balance]
           /\ step' = [step EXCEPT ![r] = "write"]
           /\ UNCHANGED balance

Write(r) == /\ step[r] = "write"
            /\ balance' = IF seen[r] >= 80 THEN balance - 80 ELSE balance
            /\ step' = [step EXCEPT ![r] = "done"]
            /\ UNCHANGED seen

Next == \/ \E r \in Requests : Read(r) \/ Write(r)
        \/ (\A r \in Requests : step[r] = "done") /\ UNCHANGED <<balance, step, seen>>

NeverNegative == balance >= 0
=============================================================================
```

You do not have to learn the characters by heart to read it:

- **`VARIABLES`**: the state of the world. Here: the balance, how far each request is, and what it has seen.
- **`Init`**: how it begins.
- **`Read(r)` and `Write(r)`**: two steps. The first line says **when** it may happen. A `'` at the end means: the value **afterwards**. `/\` is "and", and `\/` is "or".
- **`Next`**: one of the requests does any step that is possible for it. In **which** order is not said. That is the point: TLC tries all of them.
- **`NeverNegative`**: the rule that must be true in every state.

In a second file, there is what is to be checked:

```text title="Transfer.cfg"
CONSTANT Requests = {first, second}
INIT Init
NEXT Next
INVARIANT NeverNegative
```

## Let it run

You need Java and one file (`tla2tools.jar`):

```bash
java -cp tla2tools.jar tlc2.TLC -config Transfer.cfg Transfer.tla
```

```text
Error: Invariant NeverNegative is violated.
State 1: balance = 100   first: read     second: read
State 2: <Read(first)>   first has seen 100
State 3: <Read(second)>  second has seen 100
State 4: <Write(first)>  balance = 20
State 5: <Write(second)> balance = -60
12 distinct states found. Finished in 00s
```

(Shortened.) This is no mere "wrong". It is the **exact sequence** that leads to the mistake, and always a shortest one. You can go through it with your finger in the team.

Now the correction. The check has to look at the current balance at the moment of writing, and not at the one it has seen:

```tla
balance' = IF balance >= 80 THEN balance - 80 ELSE balance
```

In the database, this corresponds to `UPDATE … SET balance = balance - 80 WHERE balance >= 80`.

```text
Model checking completed. No error has been found.
18 states generated, 13 distinct states found, 0 states left on queue.
```

"0 states left" means: it has seen **everything**. For two requests, this is no longer a hope but proven, within this model.

## What it finds, and what it does not

The limits are important:

- It checks the **model**, and not your code. If you write something different from what you have described, nobody notices.
- It checks a **small world**: two requests, three servers, four messages. Not a thousand. In practice, that is usually enough, since almost all such mistakes already show up with two or three.
- It only finds what you **ask** about. "Never negative" was right, but does the second customer get an explanation?
- The number of states **grows explosively**. With one more process and a few more values, it is millions. The art is in leaving things out.

So a model is like a [diagram](/en/system-design/c4-model/) that can be calculated: deliberately simplified, but without gaps in the logic.

And the greatest benefit often comes **before** the machine has run. When writing it down, you notice: "What actually happens if the answer gets lost **after** the charge?" The language forces you to say it.

## Two kinds of rules

- **Something bad never happens** (*safety*): the balance is never negative. Two processes never have the lock at the same time.
- **Something good happens at some point** (*liveness*): every order is eventually paid or cancelled. No request waits for ever.

The first are easier, and you should begin with them. The second find other things: a system that never does anything makes no mistakes either.

## When is it worth it?

A few hours to days for a model is a lot, or very little. It is worth it if

- several things happen **at the same time**, and the order matters,
- a mistake would be **expensive or silent**: money, lost data, double bookings,
- you are inventing a procedure of your own: a protocol, a lock, a [migration](/en/databases/large-data-migrations/) while running, a [saga](/en/system-design/sagas/) with special cases.

And not for: a form, a report, an app that stores and shows. And not if you are using a finished, proven procedure. Then read its documentation instead.

A sentence that shows you that it is time: **"I think that can't happen, because …"**, and then it takes longer than a minute.

## There are gentler relatives

- **PlusCal:** looks more like ordinary code, and is translated into TLA+. Easier for many programmers to begin with.
- **Alloy:** strong for questions about structures: "Can there be somebody with rights without a role?"
- **P** and **Quint:** newer languages, closer to programming, with the same basic idea.
- **[Property tests](/en/programming/property-based-testing/) with a model:** checks your real code, but only a random sample.
- **Database constraints** are a small formal method that you already use: `CHECK (balance >= 0)` proves the rule for every single change.

The last point is not a joke. In our example, one line in the database would have prevented the damage. Use the simplest thing that is sufficient.

And AI assistants help here noticeably: they write a first version of a model from a description. Then check whether it really describes **your** system. A model in which the mistake was forgotten is always green.

> [!TIP]
> Always break your model once on purpose. Put the mistake back in, and look whether TLC finds it. If not, your rule or your model is empty. This is the same trick as with an ordinary test: first see it red.

## Begin

1. Install the extension for TLA+ in your editor. It brings everything with it.
2. Type in the example above, and let it run. Then a third request: `{first, second, third}`.
3. Take a small thing from your work with two processes at the same time. Write down only three things: the state, the steps, the rule.
4. Keep it under 50 lines. If it becomes longer, you are describing too much.

Put the model next to the [design document](/en/career/technical-design-document/). In two years, it will still say what was thought of.

## Common mistakes

- **Describing the whole code.** Then it is never finished.
- **Only the good way:** the model needs steps for "message is lost" and "process dies".
- **Green without ever having been red.**
- **Believing that the code is now proven.**
- **Large numbers.** Two or three of everything are enough at the beginning.

## Summary

- A model describes states, steps and a rule. The machine tries out all the orders.
- In our example, it found the way to −60 euros, in five steps.
- It checks the idea and not the code, and only in a small world.
- Worth it for things at the same time with expensive consequences.
- Break it on purpose, so that you know that it can find something.

## Check yourself

> [!QUESTION] What does TLC do with your model?
>
> - [ ] It translates it into fast code
> - [x] It goes through all states that can be reached, and checks the rule in each one
> - [ ] It tries out 100 random sequences
>
> That is the difference from tests: not a selection, but everything, within the size that you have given.

> [!QUESTION] The model has been checked without an error. What do you know now?
>
> - [ ] That the program is free of mistakes
> - [ ] That it is fast enough
> - [x] That the idea, as described, does not break the rule in this small world
>
> The code can still deviate from the idea. But a mistake in the thinking itself has been ruled out for this case.

> [!QUESTION] Your model is green right away. What do you do before you are pleased?
>
> - [x] Put a mistake in on purpose, and see whether it is found
> - [ ] Delete the rule
> - [ ] Take a larger computer
>
> A model without the critical step is always green. Only when it can turn red does green mean something.

> [!QUESTION] For which task is a model worth it the most?
>
> - [ ] A contact form
> - [x] Moving accounts from one database to another, while people are paying
> - [ ] The colours of a chart
>
> Several things at once, an order that matters, and silent, expensive mistakes: these are the three signs.

**Next:** your code is right. Now others are to use it. [Design a Library API That People Can Use](/en/programming/design-a-library-api/).

**Read more:** [Learn TLA+](https://learntla.com/) by Hillel Wayne, a free and friendly introduction.
