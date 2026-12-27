---
title: "How Compilers, Interpreters and JITs Run Your Code"
description: "Why the same function gets six times faster while it runs, why it can become slow again, and what happens between your text and the processor. With experiments in Node.js and Python."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, performance, compilers, javascript]
draft: true
---

You measure a function: 0.75 ms. You measure it again: 0.12 ms. Nothing has changed, not the code and not the data. Which number is right?

Both. In between, a machine has **rewritten** your code while it was running. If you do not know this, you measure the wrong thing, optimise the wrong thing, and wonder why a harmless change makes everything slow.

The basics about processor and memory are in [How a Computer Runs Your Program](/en/programming/how-a-computer-runs-your-program/). This post is about the way from text to machine code.

## The same beginning for all

```mermaid title="Up to here, all languages do the same"
flowchart LR
  A["Text<br/>price * count + 5"] --> B["Tokens<br/>price, *, count, +, 5"] --> C["Tree<br/>(+ (* price count) 5)"] --> D["Checked:<br/>names, types"] --> E["Simple steps<br/>(bytecode or IR)"]
```

The text is cut into words, and the words become a tree. In the tree, `*` is below `+`, because it is calculated first. Formatters, linters and tools for renaming also work with this tree, and not with your text.

After that, the ways part.

## Three ways to run it

**Compiler ahead of time (AOT):** everything becomes machine code before the start. C, C++, Rust, Go, Swift. It has a lot of time to think, and at the start, everything is fast. But it only knows the code, and not how it is used.

**Interpreter:** a program reads step after step, and does it. The usual Python works like this. You can look at the steps:

```python
import dis

def total(price, count):
    return price * count + 5

dis.dis(total)
```

```text
LOAD_FAST    0 (price)
LOAD_FAST    1 (count)
BINARY_OP    5 (*)
LOAD_CONST   1 (5)
BINARY_OP    0 (+)
RETURN_VALUE
```

(Python 3.12, shortened.) For each `BINARY_OP`, the interpreter first has to ask: are these whole numbers? Decimal numbers? Texts? Which function multiplies them? The question takes many times longer than the multiplication.

**Just in time (JIT):** begins as an interpreter, watches, and turns the parts that run often into machine code. JavaScript in browsers and Node.js, Java, C# work like this. PHP has one as an option, and Python has an experimental one.

## Watch a JIT at work

```js title="warm.js"
function total(items) {
  let sum = 0;
  for (let i = 0; i < items.length; i++) sum += items[i].price;
  return sum;
}
const time = (f) => { const t = performance.now(); f(); return (performance.now() - t).toFixed(2); };

const same = Array.from({ length: 1000 }, (_, i) => ({ price: i }));
const results = [];
for (let round = 0; round < 6; round++) {
  results.push(time(() => { for (let n = 0; n < 100; n++) total(same); }));
}
console.log('100 calls each, ms:', results.join('  '));
for (let n = 0; n < 20000; n++) total(same);
console.log('after 20,000 calls: ', time(() => { for (let n = 0; n < 100; n++) total(same); }));

const mixed = same.map((o, i) => [{ price: i }, { a: 1, price: i }, { b: 1, price: i }, { c: 1, price: i }, { d: 1, price: i }, { e: 1, price: i }][i % 6]);
for (let n = 0; n < 5000; n++) total(mixed);
console.log('objects of 6 shapes:', time(() => { for (let n = 0; n < 100; n++) total(mixed); }));
```

```text
100 calls each, ms: 0.75  0.12  0.28  0.12  0.12  0.13
after 20,000 calls:  0.13
objects of 6 shapes: 0.56
```

And once more, with the JIT switched off (`node --jitless warm.js`):

```text
100 calls each, ms: 1.93  1.91  1.91  2.60  5.43  2.18
```

The first hundred calls are slow, and the next ones six times faster. Without a JIT, it stays at around 2 ms for ever, about 15 times slower. (The jumps such as 0.28 and 5.43 are disturbances on the computer. That is normal in such short measurements, and a reason to measure often.)

V8, the engine in Node.js and Chrome, has several levels: an interpreter for the start, then two quick compilers that translate with little thought, and finally one that thinks thoroughly. The more often something runs, the higher it climbs.

## Why can a JIT be so fast?

Because it **bets**. In JavaScript, `items[i].price` can mean anything. But the engine has seen: in 100,000 calls, `items[i]` was always an object with the same structure, and `price` always at the same place, and always a small whole number. So it creates machine code that only checks briefly "still the same structure?", and then reads directly.

If the bet is lost, it throws the fast code away and goes back to the slow one (*deoptimisation*). That is correct, but costs time.

That is what you see in the third line. The objects all have a `price`, but **six different structures**:

```js
{ price: 1 }    { a: 1, price: 1 }    { b: 1, price: 1 }    …
```

The same function, the same number of objects, and more than four times slower. The engine remembers a few structures for each place. If there are too many, it gives up, and looks up each time.

So for hot places it helps:

- Give objects always **the same fields in the same order**, even if some are `null`.
- Do not mix numbers and texts in the same field.
- Do not use `delete` on objects that are used often.

But only in places that a [profile](/en/programming/profiling/) has shown to you. In all others, write what is easiest to read.

## What does an optimiser do?

The most important tricks are the same in all compilers:

- **Inlining:** the body of a small function is put in the place of the call. This is the most important one, because it makes the others possible. Therefore small functions usually cost **nothing**.
- **Calculate beforehand:** `60 * 60 * 24` becomes `86400`.
- **Remove what has no effect.** That also hits your measurement: if you never use the result of a calculation, the optimiser may delete the calculation. You then measure nothing, and are pleased about 0 ms.
- **Pull out of the loop** what does not change in it.
- **Several values at once** (SIMD).

What none of them does for you: choose a better algorithm, make fewer queries, use memory in a friendlier way ([CPU Caches](/en/hardware/cpu-caches/)). An optimiser makes your idea faster. It does not have a better one.

> [!WARNING]
> In C and C++, an optimiser may assume that certain mistakes **never** occur (*undefined behaviour*). If they do occur, anything can happen, including that a check disappears that you wrote. This is one of the reasons for [memory-safe languages](/en/programming/memory-safety-and-rust/).

## What follows from this for your work

**Measure correctly.** First let it warm up, then measure many times, take the middle value, and use the result. Take a finished tool for it. And ask which case you have: a server that runs for days is warm. A command-line tool that runs for 80 ms never gets warm.

**Think of the start.** With [serverless functions](/en/system-design/serverless/), small tools and web pages, the cold time counts. There, less code is the best optimisation. Languages compiled beforehand are ahead there, and for Java and C#, there are ways to compile beforehand as well.

**After a release, it is slow for a moment.** New servers have cold code. If all of them start at the same time under full load, it hurts. Let a little traffic in first.

**Do not optimise for the engine of today.** Old tips ("`for` is faster than `forEach`") are often no longer true. Whoever writes ordinary, clear code profits from every new version for free.

## Which language is fast?

| | Start | Long running | Development |
|---|---|---|---|
| Compiled beforehand (Rust, Go, C++) | Very fast | Very fast | Has to be translated |
| JIT (Java, C#, JavaScript) | Medium | Fast to very fast | Quick to try out |
| Interpreter (Python, Ruby) | Fast | Slow | Quick to try out |

And why is Python so popular for calculating with huge amounts of data? Because there, it only gives the orders. The calculation itself happens in libraries written in C, C++ or Rust: one call from Python, a million numbers at once. The interpreter costs almost nothing there. That is also the practical rule: **do not loop over a million numbers yourself, but give the whole array to the library.**

And for most apps, neither matters. If a request waits for the database for 40 ms, it does not matter whether your code needs 0.1 or 0.5 ms.

## Common mistakes

- **Measuring once**, and cold.
- **Not using the result**, so that there is nothing left to measure.
- **Merging small functions by hand** "because of the call". The optimiser does this.
- **Adapting the code to the engine** in places that take 0.1 % of the time.
- **Thinking that a faster language repairs a slow query.**

## Summary

- Text becomes a tree, and then simple steps. After that: compile beforehand, interpret, or compile while running.
- A JIT watches, bets on what it has seen, and goes back if it loses.
- The same structure of objects keeps hot code fast. In our test, it was a factor of four.
- Optimisers speed up your idea, but do not find a better one.
- Measure warm, often, and with a result that is used. And first look at what takes the time at all.

## Check yourself

> [!QUESTION] Why is the first call of a function in Node.js often much slower than the hundredth?
>
> - [ ] The memory first has to warm up
> - [x] At first it is interpreted, and only frequent parts become machine code
> - [ ] The first call downloads the function
>
> The engine first collects what it needs to know. Only when something runs often is the translation worth it.

> [!QUESTION] The same function becomes four times slower because the objects have different structures. Why?
>
> - [x] The fast code was bet on one structure, and now it has to look up each time
> - [ ] The objects need more memory
> - [ ] JavaScript sorts the fields first
>
> With one or a few structures, it can read directly. With many, it gives up the bet.

> [!QUESTION] Your measurement of a calculation shows 0 ms. What is a likely reason?
>
> - [ ] The processor is extremely fast
> - [ ] The clock is broken
> - [x] The result is not used, and the optimiser removed the calculation
>
> What has no effect may disappear. Print the result or add it up, so that it is needed.

> [!QUESTION] Python is slow with loops, and is nevertheless used for large calculations. Why does that work?
>
> - [ ] Python has the best JIT
> - [x] The calculation runs in libraries in C, C++ or Rust, and Python only starts it
> - [ ] Large amounts of data are faster than small ones
>
> One call hands over a whole array. The cost of the interpreter arises once and not a million times.

**Next:** with several threads, the compiler and the processor may even change the **order** of your lines. [Memory Models and Atomics](/en/programming/memory-models-and-atomics/).

**Read more:** the V8 team explains its middle compiler [Maglev](https://v8.dev/blog/maglev) well.
