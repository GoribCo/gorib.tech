---
title: "Memory Safety and Why Languages Like Rust Exist"
description: "A harmless-looking program prints an empty line instead of a name, and nobody complains. What memory errors are, why they cause so many security holes, and how Rust makes them impossible while compiling."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, rust, security, cpp]
draft: true
---

Look at this program for a moment. Do you find the mistake?

```cpp title="names.cpp"
#include <iostream>
#include <string>
#include <vector>

int main() {
  std::vector<std::string> names = {"Amina Rahman, Dhaka", "Jonas Berg, Oslo"};
  const std::string& first = names[0];
  names.push_back("Priya Nair, Kochi");      // may move everything to a new place
  std::cout << first << "\n";                // the old place no longer belongs to us
}
```

It is translated without a complaint. It runs without an error message. On our laptop, it prints an **empty line** instead of "Amina Rahman, Dhaka". On another computer, perhaps the right name, on a third something from another part of the memory, for example a password.

This kind of mistake is responsible for a large part of the serious security holes in browsers, operating systems and phones. Microsoft and the Chromium project have each reported, for their large codebases in C and C++, that about 70 % of the serious holes were memory errors. And that is not because of bad programmers. They are among the best in the world.

## What went wrong?

`first` points to the first name in the list. Then a third name is added. The list has no more room, so it takes a larger piece of memory, moves everything there, and gives the old one back. `first` still points to the **old** place.

```mermaid title="The pointer remains, the memory is gone"
flowchart LR
  F["first"] --> A["old place<br/>given back"]
  V["names"] --> B["new place<br/>Amina, Jonas, Priya"]
```

A tool finds it at run time (`clang++ -fsanitize=address`):

```text
ERROR: AddressSanitizer: heap-use-after-free on address 0x604000000427
READ of size 1 at 0x604000000427 thread T0
    … in main names.cpp:9
```

But only if a test runs exactly this path.

## The family of memory errors

| Error | What happens | What an attacker makes of it |
|---|---|---|
| **Out of bounds** | Element 10 of a list with 5 | Reads foreign data, or overwrites foreign data |
| **Use after free** | As above | Puts their own data in the place that has become free |
| **Double free** | Giving back twice | Brings the management of the memory into disorder |
| **Not initialised** | Reading before writing | Sees what was there before |
| **Data race** | Two threads, one place, no protection | Unpredictable |

They have one thing in common: the language does not check it, and the program does **not stop**. It carries on with wrong data. That is worse than a crash.

## Three ways to prevent it

**1. Garbage collection.** Java, Go, C#, Python, JavaScript. Nothing is given back as long as somebody is still pointing to it. Every access to a list is checked. Safe, comfortable, and right for most programs. The price: more memory, short pauses, and less control over when something is freed. ([Stack, Heap and Garbage Collection](/en/programming/memory-stack-heap-gc/))

**2. Discipline and tools** in C and C++: smart pointers, checked containers, sanitizers, [fuzzing](/en/programming/property-based-testing/), strict rules. That helps a great deal. But it finds mistakes, and does not rule them out.

**3. Let the compiler prove it.** No garbage collection, no costs at run time, and all the same no such mistake. That is the idea of **Rust**.

## How does Rust do it?

With two rules that the compiler checks in every line.

**Ownership:** each value has exactly **one** owner. When the owner disappears, the value is freed. If you hand it over, you no longer have it.

**Borrowing:** others may look at a value (`&`) or change it (`&mut`), without owning it. The rule: **either any number who read, or exactly one who writes. Never both at the same time.** And nobody may borrow for longer than the owner exists.

The same program:

```rust title="main.rs"
fn main() {
    let mut names = vec![String::from("Amina Rahman, Dhaka"), String::from("Jonas Berg, Oslo")];
    let first = &names[0];
    names.push(String::from("Priya Nair, Kochi"));
    println!("{first}");
}
```

```text
error[E0502]: cannot borrow `names` as mutable because it is also borrowed as immutable
 --> main.rs:4:5
  |
3 |     let first = &names[0];
  |                  ----- immutable borrow occurs here
4 |     names.push(String::from("Priya Nair, Kochi"));
  |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ mutable borrow occurs here
5 |     println!("{first}");
  |                ----- immutable borrow later used here
```

The program does **not come into being**. The message says exactly what the problem is: somebody is still looking at `names` (line 3, needed until line 5), and in between you want to change it.

The compiler knows nothing about lists that move. It only knows the rule. And that is enough to rule out the whole kind of mistake. If you print `first` **before** the `push`, or make a copy with `.clone()`, everything is fine.

The nice thing: the same rule also prevents **data races**. Two threads, one of which writes, are nothing other than two people borrowing at the same time. The mistake with 192,204 cases from [Memory Models](/en/programming/memory-models-and-atomics/) cannot be written by accident in ordinary Rust.

## What else does it bring?

- **No `null`:** what may be missing has the type `Option`, and you have to deal with it. ([Types](/en/programming/types-that-prevent-mistakes/))
- **Errors are values** (`Result`) that you cannot simply overlook.
- **Speed** like C and C++.
- **Good tools** from one source: `cargo` builds, tests and loads libraries.

## What does it cost?

Honestly:

- **Learning it takes time.** The first weeks are a fight with the compiler. Many report that it becomes a help after one to three months. Plan for it.
- **Some structures are awkward:** graphs, lists linked in both directions, everything in which several point to the same thing.
- **Translating takes longer** than with Go.
- **`unsafe`:** in marked places, you may switch the rules off, for example to talk to C. There, you are responsible again. The advantage: these places can be **found**.
- And Rust does not prevent **mistakes in logic**. Wrong prices, missing [checks of rights](/en/security/broken-access-control/) and SQL injections can be written in any language.

## When do you need it?

| Situation | Suggestion |
|---|---|
| Web app, API, tools inside a company | A language with garbage collection. Memory-safe, and quicker to write |
| Reads foreign data in a complicated format (images, video, fonts, network) | A memory-safe language, so Rust, or Go if pauses are fine |
| No garbage collection possible: operating system, microcontroller, audio, library for others | Rust |
| Small, hot part in a Python or Node.js program | Rust as an extension |
| Large existing code in C or C++ | Do not rewrite. See below |

If you write in Java, Go, C#, Python or TypeScript, you **already have** memory safety. Rust is not "safer" for you, but above all faster, and with other strengths.

## Existing code

Nobody rewrites 20 million lines. What works:

1. **Write new things in a safe language**, connected to the old through a clear border.
2. **Replace the most dangerous parts first:** whatever reads data from the internet.
3. In the rest: sanitizers in the CI, fuzzing, checked containers, compiler hardening switched on.

Google has reported about Android that the share of memory errors among the security holes fell considerably over a few years, mainly because **new** code was written in safe languages. The old code was hardly touched. The reason: most holes are in new and recently changed code. Old code matures.

Authorities such as the American CISA also ask makers for a plan for memory safety by now. If you write software for states or infrastructure, you will be asked about it.

## If you want to get to know Rust

You do not have to change your job for this. Write a small command-line tool that you need anyway: something that reads a file, counts and prints. After a weekend, you will have understood ownership better than after ten articles. And you will take something back into **your** language: the question "Who does this value belong to, and who may change it?"

## Common mistakes

- **"We are careful."** So were the others.
- **Trusting tests alone.** Memory errors usually do no harm in tests.
- **Rewriting everything**, instead of doing new things in a safe way.
- **Rust for every web form.**
- **`unsafe` to silence the compiler.**
- **Thinking that memory-safe means secure.**

## Summary

- Memory errors do not stop a program. It carries on with wrong or foreign data.
- They are a main cause of serious holes in C and C++, even with the best people.
- Garbage collection prevents them at run time, and Rust while translating.
- Rust's rule: many readers or one writer. It prevents use after free and data races.
- For most apps, a language with garbage collection is right. For new, close-to-the-machine code, take a safe language.

## Check yourself

> [!QUESTION] Why did the C++ program print an empty line instead of crashing?
>
> - [ ] The name was empty
> - [x] The memory had been given back, but the access is not checked
> - [ ] The compiler repaired the mistake
>
> The program reads whatever is there now. This is exactly what makes such mistakes so dangerous: nobody notices them.

> [!QUESTION] What is Rust's basic rule for borrowing?
>
> - [ ] Only one thread may exist
> - [ ] Everybody may write at any time
> - [x] Either several who read, or exactly one who writes
>
> With this, nobody can change something while somebody else is still looking at it. That prevents dangling pointers and data races.

> [!QUESTION] You are building a web shop in Go. Would Rust make it memory-safe?
>
> - [x] It already is, since Go checks accesses and has garbage collection
> - [ ] Yes, Go is as unsafe as C
> - [ ] Only with `unsafe`
>
> Your more likely problems are in the logic: rights, prices, inputs. No language takes these away from you.

> [!QUESTION] A company has 5 million lines of C++. What brings the most safety for the least effort?
>
> - [ ] Rewrite everything in Rust within a year
> - [x] Write new parts in a safe language, and replace first what reads foreign data
> - [ ] Change nothing
>
> New and changed code contains most of the holes. So the effect begins at once, without touching old, proven code.

**Next:** the compiler can prove more than memory. [Use Types to Make Wrong States Impossible](/en/programming/types-that-prevent-mistakes/).

**Read more:** the chapter [Understanding Ownership](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html) from the free Rust book, and CISA's [case for memory-safe roadmaps](https://www.cisa.gov/resources-tools/resources/case-memory-safe-roadmaps).
