---
title: "Property-Based Testing and Fuzzing"
description: "Your tests check the examples that you thought of. The mistakes are in the others. How a machine finds them, how it reduces them to the smallest case, and how you come up with properties in the first place."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [testing, programming, quality, security]
draft: true
---

Somebody divides a bill among several people:

```ts title="split.ts"
export function split(cents: number, people: number): number[] {
  const each = Math.round(cents / people);
  return Array.from({ length: people }, () => each);
}
```

There are tests: 100 cents for 4 people, 90 for 3. Both green. Do you see the mistake?

The tests were written by the same person as the code. What they did not think of when writing it, they did not think of when testing either. This is the weakness of all tests with examples. So let a **machine** choose the examples.

## Properties instead of examples

You do not say "for 100 and 4, 25 comes out". You say what must **always** be true:

> No matter how much and for how many people: the parts together give exactly the amount, and nobody pays more than one cent more than somebody else.

```ts title="split.test.ts"
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { split } from './split.ts';

test('no cent is lost or invented', async () => {
  await fc.assert(fc.property(
    fc.integer({ min: 0, max: 1_000_000 }),     // cents
    fc.integer({ min: 1, max: 50 }),            // people
    (cents, people) => {
      const parts = split(cents, people);
      assert.equal(parts.reduce((a, b) => a + b, 0), cents);
      assert.ok(Math.max(...parts) - Math.min(...parts) <= 1);
    },
  ));
});
```

```text
✔ examples
✖ no cent is lost or invented
  Property failed after 1 tests
  Counterexample: [1,2]
  Shrunk 8 time(s)
```

(fast-check 5 for Node.js. In version 5, `fc.assert` needs an `await`. Without it, the test appeared as passed in our run, and the error only came afterwards.)

The very first attempt fails. **1 cent for 2 people:** `Math.round(0.5)` is 1, so both pay 1 cent, and 2 come in. One cent has been invented. With a million bills, that is a real amount, and accounting will ask.

The corrected version gives the remaining cents to the first ones:

```ts
export function split(cents: number, people: number): number[] {
  const each = Math.floor(cents / people);
  const rest = cents - each * people;
  return Array.from({ length: people }, (_, i) => each + (i < rest ? 1 : 0));
}
```

Now it passes, with 100 different cases per run, and different ones each time.

## The best part: making it smaller

The machine surely did not begin with `[1,2]`, but with something like 733,217 cents for 38 people. That fails too, but it helps nobody.

After a hit, it searches for a **smaller** case that still fails, eight times here (*shrinking*). In the end, there is the smallest example that shows the mistake. It almost explains itself.

If the test fails in the CI, the message contains a **seed**. With it, you can repeat exactly this run. And afterwards: put the case found as an ordinary example into your tests. Then it is checked every time.

## How do you come up with properties?

This is the hard part. "What is always true?" is an unusual question. These patterns help:

| Pattern | Example |
|---|---|
| **There and back** | `parse(print(x))` is `x`. Compress and decompress. Save and load |
| **Something is preserved** | The sum stays the same. No element is lost when sorting |
| **Twice is like once** | Formatting formatted code changes nothing |
| **The order does not matter** | Filters in a different order give the same result |
| **Compare with the simple one** | The fast search finds the same as a loop over everything |
| **Compare with the old one** | The new version gives the same as the previous one |
| **Never crashes** | With any text, the result is a value or a clean error |
| **Bounds** | A discount never makes the price negative |

"There and back" is the best one to begin with. Almost every program has two functions that belong together like this. And "compare with the old one" is excellent for a [refactoring](/en/programming/refactoring/).

> [!TIP]
> Do not write the same calculation again in the test. `assert.equal(split(c, p)[0], Math.round(c / p))` would confirm the mistake. A property describes the **result**, not the way there.

## A sequence of actions

Many mistakes only appear after several steps: put in, delete, put in again, undo. Here, you let the machine invent a whole **sequence**, and compare your program with a very simple model:

```mermaid title="The same random steps on both sides"
flowchart LR
  G["Random steps:<br/>add A, remove A,<br/>add B, undo"] --> P["Your shopping basket<br/>(database, cache)"]
  G --> M["Model:<br/>a simple list"]
  P --> V{"Same?"}
  M --> V
```

In fast-check, this is called *model-based testing*, and in Hypothesis for Python *stateful testing*. It finds things that no human would think of: "Remove something that is not there, then undo, and the item appears twice."

## Fuzzing: with random bytes

**Fuzzing** is the rougher relative. A program gets millions of random inputs, and you watch whether it crashes, hangs or eats up the memory. Modern fuzzers are not blind: they observe **which code** an input reaches, and change those that reach something new. So from random bytes, a valid image file gradually comes into being.

Go has it built in:

```go title="split_test.go"
func FuzzParseAmount(f *testing.F) {
	f.Add("12.50")                       // examples to begin with
	f.Add("-0")
	f.Fuzz(func(t *testing.T, text string) {
		cents, err := ParseAmount(text)
		if err != nil {
			return                       // refusing is allowed, crashing is not
		}
		again, err := ParseAmount(FormatAmount(cents))
		if err != nil || again != cents {
			t.Fatalf("%q -> %d -> %d (%v)", text, cents, again, err)
		}
	})
}
```

```bash
go test -fuzz=FuzzParseAmount -fuzztime=60s
```

You see: that is also "there and back". The two worlds have grown together.

Fuzzing is worth it above all for everything that **reads foreign data**: file formats, network protocols, your own small languages, decompressing. In C and C++, together with [AddressSanitizer](/en/programming/memory-safety-and-rust/), it has found tens of thousands of mistakes in open software. With Google's OSS-Fuzz, important open projects get this for free.

| | Property tests | Fuzzing |
|---|---|---|
| Runs | Seconds, with every change | Minutes to days, in the background |
| Inputs | Meaningful: numbers, lists, orders | Bytes or texts |
| Finds | Wrong **results** | Crashes, hanging, security holes |
| Begin with it | Calculations, conversions, structures | Parsers |

## What it is not good for

- **"Is the button blue?"** For this, there are other tests.
- When you **cannot name a property**. Then examples are more honest.
- Against slow things. 100 runs with a real database each time take long. Test the rules separately ([Hexagonal Architecture](/en/system-design/hexagonal-architecture/)).
- As a **replacement** for examples. A good example explains to the reader what the function does. A property protects it. You need both.

And randomness in tests can annoy: today green, tomorrow red, although nobody changed anything. That is not a fault of the test. It **found** something. But for the CI, you can set a fixed seed and let the random run happen at night.

## Begin tomorrow

1. Look for a pair `encode`/`decode`, `parse`/`format`, `save`/`load` in your code.
2. Write "there and back" with random values. Ten lines.
3. Wait. In surprisingly many cases, it fails in the first minute: empty text, a zero, an emoji, a negative number, 29 February.
4. Decide: is it a mistake, or an input that is not allowed? If it is the latter, limit the generator, and **check this at the edge** of your program.

Step 4 is the real benefit. The machine asks questions that nobody has answered: "What should happen with 0 people?"

## Common mistakes

- **Repeating the calculation in the test.**
- **Limiting the inputs until it is green.**
- **Throwing the case found away**, instead of keeping it as an example.
- **Only properties that are too weak:** "The result is a number."
- **Waiting for the result forgotten** (`await`), so that the test never fails.

## Summary

- Examples check what you thought of. Properties also check the rest.
- Say what is always true: there and back, preserved, twice like once, same as the simple version.
- The machine makes the case found smaller, until it explains the mistake.
- Fuzzing does the same with bytes, and is worth it for everything that reads foreign data.
- Keep the cases found as ordinary tests.

## Check yourself

> [!QUESTION] Why did the two examples not find the mistake in `split`?
>
> - [ ] They were written wrongly
> - [x] In both cases, the division has no remainder
> - [ ] Two tests are always too few
>
> The person who wrote the code did not think of the remainder, and so not when testing either. The machine tries things without such a preference.

> [!QUESTION] What is "shrinking"?
>
> - [x] Looking for a smaller input that still shows the mistake
> - [ ] Making the test faster
> - [ ] Compressing the code
>
> From "733,217 cents for 38 people", it becomes "1 cent for 2 people". That can be understood at once.

> [!QUESTION] You have written a new, fast search. What is a good property?
>
> - [ ] It takes less than 1 ms
> - [ ] It gives back a list
> - [x] It finds the same as a simple loop over everything
>
> The simple version is easy to check, and serves as the truth. Slow does not matter in the test.

> [!QUESTION] For what is fuzzing particularly worth it?
>
> - [ ] The colours of a website
> - [x] A program that reads image files from strangers
> - [ ] A function that adds two numbers
>
> Complicated formats have endless special cases, and attackers look for exactly these.

**Next:** testing shows mistakes. Can you also **prove** that there are none? [Formal Methods with TLA+](/en/programming/formal-methods-tla/).

**Read more:** [fast-check](https://fast-check.dev/) for JavaScript, [Hypothesis](https://hypothesis.readthedocs.io/en/latest/) for Python, and [fuzzing in Go](https://go.dev/doc/security/fuzz/).
