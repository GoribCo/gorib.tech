---
title: "Use Types to Make Wrong States Impossible"
description: "An order that is 'shipped' without a payment date should not be a mistake that a test finds, but something that cannot be written down. Four techniques in TypeScript, with the messages of the compiler."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, typescript, types, design]
draft: true
---

```ts
type Order = {
  state: string;
  paidAt?: Date;
  trackingCode?: string;
  cancelReason?: string;
};
```

What is an order with `state: 'open'`, a tracking code and a reason for cancelling? Nonsense. But the type allows it. And because it is allowed, there are checks for it in twelve places: `if (order.paidAt && !order.cancelReason …)`. In the thirteenth, it was forgotten.

You can write better checks and more tests. Or you can change the type so that the nonsense **cannot be expressed**. Then nobody needs a check, and nobody can forget it. The compiler does this work, every time, for free.

The examples are in [TypeScript](/en/programming/typescript-basics/). The idea works in every language with good types: Rust, Kotlin, Swift, F#, Java since it has *sealed* and *records*, Python with a type checker.

## Count the possibilities

A useful question for every type: **how many different values are possible, and how many of them make sense?**

Three fields that may each be missing give 2 × 2 × 2 = 8 combinations, for each state. With four states, that is 32. Four of them make sense. So 28 kinds of nonsense are waiting for somebody to create them.

The aim is: as many possibilities as there are real cases.

## 1. One of several, instead of many optional fields

```ts title="order.ts"
type Order =
  | { state: 'open';      items: string[] }
  | { state: 'paid';      items: string[]; paidAt: Date }
  | { state: 'shipped';   items: string[]; paidAt: Date; trackingCode: string }
  | { state: 'cancelled'; reason: string };
```

Now there are exactly four. A shipped order **has** a payment date. Whoever wants to create one without gets an error. And inside `if (order.state === 'shipped')`, TypeScript knows that `order.trackingCode` is there, without a question mark.

This is called a *discriminated union*. Read it aloud: "An order is open, **or** paid, **or** …" As soon as you hear "or" in a conversation with an expert, think of this form.

## 2. Forget nothing

Next year, a fifth state is added. Where do you have to think about it? Let the compiler tell you:

```ts
function text(order: Order): string {
  switch (order.state) {
    case 'open':    return `${order.items.length} items, not paid yet`;
    case 'paid':    return `paid on ${order.paidAt.toISOString().slice(0, 10)}`;
    case 'shipped': return `on the way: ${order.trackingCode}`;
    default: {
      const forgotten: never = order;
      return forgotten;
    }
  }
}
```

```text
error TS2322: Type '{ state: "cancelled"; reason: string; }' is not assignable to type 'never'.
```

`never` means: "Nothing must arrive here." But `cancelled` arrives here, since we have forgotten it. The message even says **what** is missing. A new state thus leads you like a list from place to place.

Without this trick, a `default: return ''` would swallow the new state silently. So avoid `default` for such types, except in this form.

## 3. Not every text is the same

```ts
cancel(customer, orderId('4711'));      // swapped!
```

Both ids are texts. The compiler sees nothing wrong with it if the function says `(order: string, by: string)`. So give them different types that only exist for the compiler:

```ts title="ids.ts"
declare const brand: unique symbol;
type Id<Name extends string> = string & { readonly [brand]: Name };

type CustomerId = Id<'customer'>;
type OrderId = Id<'order'>;

function orderId(text: string): OrderId {
  if (!/^\d{4,}$/.test(text)) throw new Error(`not an order number: ${text}`);
  return text as OrderId;
}

declare function cancel(order: OrderId, by: CustomerId): void;
```

```text
error TS2345: Argument of type 'CustomerId' is not assignable to parameter of type 'OrderId'.
```

At run time, it is still an ordinary text, without any costs. The same is worth it for amounts (`Cents` and `Euros`), for units, and for "text from the user" and "cleaned HTML".

## 4. Check once, then know it

Look at `orderId` again. It checks the text, **and gives back a different type**. That is the difference between *checking* and *parsing*:

- Checking: `isValid(text)` says yes, and forgets it. Afterwards, `text` is still any text. The next function checks again, or hopes.
- Parsing: `orderId(text)` gives you an `OrderId`. Whoever has one **knows** that it was checked. The proof is in the type.

So the check belongs at the **edge**: where data comes in, from a form, the network, a file. Inside, there are only types that have already been checked:

```mermaid title="Check at the edge, and be certain inside"
flowchart LR
  A["Outside:<br/>text, JSON,<br/>unknown"] --> B["Parse<br/>at the edge"] -- "Order" --> C["Inside:<br/>no more checks"]
  B -- "error" --> D["400 with<br/>an explanation"]
```

This is important, since TypeScript's types **disappear at run time**. `const order = (await response.json()) as Order` checks nothing. It is only a claim. Use a library that creates the check and the type from one description: see [Validating Input](/en/backend/validating-input/).

## Functions that cannot be called wrongly

With these types, a function can say what it needs:

```ts
function ship(order: Extract<Order, { state: 'paid' }>, trackingCode: string): Order {
  return { ...order, state: 'shipped', trackingCode };
}

ship(someOrder, 'X1');
```

```text
error TS2345: Argument of type 'Order' is not assignable to parameter of type
'{ state: "paid"; items: string[]; paidAt: Date; }'.
```

Only a **paid** order can be shipped. This is no longer a rule in a comment, a test or somebody's head. Whoever calls it must have made sure beforehand.

A few more small ones of the same kind:

- **A list that must not be empty:** `[string, ...string[]]`. Then `items[0]` is certainly there.
- **Either or:** `{ email: string } | { phone: string }`, instead of two optional fields and a comment "one of them is required".
- **Loading:** `{ state: 'loading' } | { state: 'error'; message: string } | { state: 'done'; data: T }`, instead of `isLoading`, `error` and `data`, that can all be set at the same time.
- **Result instead of exception**, if the error is to be expected: `{ ok: true; value: T } | { ok: false; reason: 'declined' | 'expired' }`. The caller sees that it can go wrong.

## Where is the limit?

Types can prove a lot, and at some point it is no longer worth it.

- **Clever types that nobody understands** are worse than a test. If the error message is 40 lines long, you have gone too far.
- **What only shows at run time**, no type can know: is the email address already taken? Is there enough money?
- **Data at the border** (database, API) often needs a simpler form. Translate, instead of forcing your inner type onto everybody.
- **When data is stored**, a new state is also a question of [migration](/en/databases/database-migrations/) and of [old readers](/en/system-design/event-schema-evolution/).

Good value for the effort: technique 1 and 2 everywhere. Technique 3 for ids and money. Everything beyond that where a mistake was expensive.

## Bring it into existing code

1. Switch on `strict` if it is not on yet. In parts, if necessary.
2. Look for objects with **several optional fields** and a field `state` or `type`. That is your first candidate.
3. Rewrite the type. The compiler now shows you all the places that rely on nonsense. Some of them are real mistakes that nobody knew about.
4. Look for `as` and `!`. Each one is a place where somebody has silenced the compiler.

It is a nice piece of work for an afternoon, and in contrast to many other tidying-up jobs, it often finds something real.

## Common mistakes

- **Everything optional**, "to be flexible".
- **`string` for states.**
- **`as Order`** on data from outside.
- **`default` that swallows new cases.**
- **Checking the same thing again everywhere**, instead of once at the edge.
- **Art with types**, that only one person in the team can read.

## Summary

- Count the possible values of a type. The aim is only those that make sense.
- "One of several" instead of many optional fields removes the most nonsense.
- `never` in the `default` branch shows every place that a new case affects.
- Own types for ids and amounts prevent mix-ups.
- Parse at the edge, and rely on the types inside.

## Check yourself

> [!QUESTION] A type has four optional fields. How many combinations of "there" and "missing" are possible?
>
> - [ ] 4
> - [ ] 8
> - [x] 16
>
> 2 to the power of 4. If only three of them make sense, a type with three variants is the better description.

> [!QUESTION] What does `const forgotten: never = order` in the `default` branch achieve?
>
> - [x] The compiler reports every case that has not been handled
> - [ ] The program stops when it gets there
> - [ ] It deletes the order
>
> If all cases have been handled, nothing can arrive there. If a new one is added, it does not fit `never`, and it is reported.

> [!QUESTION] `const user = (await response.json()) as User;` What do you know about `user`?
>
> - [ ] It has been checked, and it is a `User`
> - [x] Nothing certain. `as` is only a claim
> - [ ] It is certainly not empty
>
> Types do not exist at run time. Data from outside has to be really checked, for example with a schema.

> [!QUESTION] What is the difference between checking and parsing?
>
> - [ ] Parsing is slower
> - [ ] None
> - [x] Parsing gives back a more precise type that contains the proof of the check
>
> After a mere check, the next function knows nothing about it. With the new type, nobody has to check again.

**Next:** types rule out nonsense. And how do you find mistakes in what is left over? [Property-Based Testing and Fuzzing](/en/programming/property-based-testing/).

**Read more:** [Parse, don't validate](https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/) by Alexis King, the text that made this idea known.
