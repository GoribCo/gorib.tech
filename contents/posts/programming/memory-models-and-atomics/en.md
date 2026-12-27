---
title: "Memory Models and Atomics"
description: "One thread writes the data and then the flag. The other sees the flag, but not the data. How this is possible, how often it happened on our laptop, and what atomics really promise."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, concurrency, cpp, performance]
draft: true
---

One thread prepares data, and then sets a flag: `ready = true`. Another one waits for the flag, and then reads the data. The order in the code is clear: first data, then flag. So whoever sees the flag must also see the data.

We tried it out. On an ordinary laptop, the second thread saw the flag **without** the data 192,204 times in 20 million attempts.

There was no mistake in the logic. The mistake is the belief that a computer does things in the order in which they are written. This post explains what you can really rely on. You need [Race Conditions](/en/programming/race-conditions/).

## Who changes the order?

Everybody, and with good reason:

- The **compiler** moves lines if the result is the same for **one** thread.
- The **processor** does not wait for a slow write, but already carries on with the next one.
- Each core has its own [caches](/en/hardware/cpu-caches/) and a small buffer for writing. What one core has written, the others see later, and not necessarily in the same order.

```mermaid title="Written in order, seen in a different order"
sequenceDiagram
  participant A as Core A
  participant M as Shared memory
  participant B as Core B
  A->>A: data = 1 (waits in the buffer)
  A->>M: flag = 1 (gets there first)
  B->>M: reads flag → 1
  B->>M: reads data → 0 (!)
  A->>M: data = 1 arrives
```

For a single thread, all of this is invisible. That is the promise: within **one** thread, everything looks as if it ran in order. Between threads, there is no such promise, unless you ask for it.

## The experiment

```cpp title="order.cpp"
// Two threads. One writes data, then sets a flag. The other sees the flag and reads the data.
#include <atomic>
#include <cstdio>
#include <thread>

constexpr int N = 2'000'000;
struct alignas(128) Cell { std::atomic<int> value{0}; };
Cell* data_ = new Cell[N];
Cell* flag_ = new Cell[N];

long run(std::memory_order store, std::memory_order load) {
  for (int i = 0; i < N; i++) { data_[i].value = 0; flag_[i].value = 0; }
  std::atomic<int> start{0};
  long wrong = 0;
  std::thread writer([&] {
    start++; while (start < 2) {}
    for (int i = 0; i < N; i++) {
      data_[i].value.store(1, std::memory_order_relaxed);
      flag_[i].value.store(1, store);
    }
  });
  std::thread reader([&] {
    start++; while (start < 2) {}
    for (int i = 0; i < N; i++) {
      int flag = flag_[i].value.load(load);
      int data = data_[i].value.load(std::memory_order_relaxed);
      if (flag == 1 && data == 0) wrong++;          // flag seen, but the data is missing
    }
  });
  writer.join(); reader.join();
  return wrong;
}

int main() {
  long relaxed = 0, ordered = 0;
  for (int n = 0; n < 10; n++) {
    relaxed += run(std::memory_order_relaxed, std::memory_order_relaxed);
    ordered += run(std::memory_order_release, std::memory_order_acquire);
  }
  std::printf("relaxed:          %ld times flag without data\n", relaxed);
  std::printf("release/acquire:  %ld times flag without data\n", ordered);
}
```

```text
relaxed:          192204 times flag without data
release/acquire:  0 times flag without data
```

(Apple M1, clang with `-O2`, 20 million attempts each.) Both versions use *atomics*. The only difference is **how** they are written and read.

On an Intel or AMD processor, the first line would probably show 0. These keep a stricter order. That makes it worse, and not better: the mistake is still in the code, and first shows up when the program runs on an ARM server, a phone or a newer laptop, or when a new compiler moves something.

## What a memory model is

A **memory model** is a contract between you and the language. It says: if you do this and that, then you can rely on this. The most important sentence in it is almost the same in all languages:

> If a program has no *data races*, it behaves as if everything ran in some order, one after another.

A **data race** is: two threads access the same place at the same time, at least one writes, and at least one of the accesses is **not** synchronised. What happens then?

- **C, C++, Rust (unsafe):** anything. The behaviour is undefined.
- **Java, Go, C#:** limited, but surprising. You can see old or half-prepared things.
- **JavaScript:** a thread shares nothing with others, except through `SharedArrayBuffer`. This is why hardly anybody has to think about this there.
- **Python:** the interpreter protects its own structures. `count += 1` is still not safe, and since there are versions without the global lock (*free-threaded*), even less so.

## What synchronises?

If one thread does something, and another one is supposed to see **everything** before it, you need a *happens-before* relation. It comes into being through:

- unlocking a **mutex** → locking the same mutex later
- sending into a **channel** or a queue → receiving from it
- starting a thread, and waiting for its end
- writing an **atomic** with `release` → reading this value with `acquire`

The last is what happens in the experiment. `release` means: "Everything that I have done before this must be visible first." `acquire` means: "Everything that I do afterwards must see what was before it." Only as a **pair** do they have an effect.

## The levels

| Order | Promise | For what? |
|---|---|---|
| `relaxed` | Only: this one value is not torn, and no change is lost | Counters |
| `acquire` / `release` | Whoever sees the value also sees everything before it | Handing something over, building locks |
| `seq_cst` (default) | In addition: all threads see all such operations in the same order | If you are not sure |

**Leave it at the default** unless you have measured that it is too slow, and somebody who knows about it checks it. In Java, `volatile` corresponds roughly to the last line, and in Go, all operations in `sync/atomic`. In C and C++, `volatile` means something completely different, and does **not** help with threads.

## What atomics can do, and what they cannot

An atomic operation is indivisible. `counter.fetch_add(1)` reads, adds and writes, without anybody getting in between. An ordinary `counter++` is three steps.

But only **one** operation is indivisible. This is wrong, although each line by itself is atomic:

```cpp
if (balance.load() >= amount) {      // enough there?
  balance.fetch_sub(amount);         // somebody else was faster in between
}
```

For this, there is *compare and swap* (CAS): "Set the value to `next`, but only if it is still `old`":

```cpp
int old = balance.load();
while (old >= amount && !balance.compare_exchange_weak(old, old - amount)) {
  // failed: somebody has changed it. `old` now contains the new value, try again
}
```

Does this look familiar? It is the same as `UPDATE … WHERE version = $1` in a [database](/en/databases/locks-and-deadlocks/).

And as soon as **two** values have to fit together (balance and history), atomics no longer help. Then you need a lock.

## How fast is it?

Four threads, each counts to 2 million:

| | Time | Result |
|---|---|---|
| Ordinary variable | 8 ms | **4,284,763** of 8,000,000 |
| Mutex | 404 ms | Right |
| One atomic | 90 ms | Right |
| One atomic **per thread**, added up at the end | 8 ms | Right |

The first line is fast and wrong. The last one is just as fast, and right. Why? Because nobody has to **share**. Each core keeps its own number in its cache. With a common one, the cache line wanders from core to core, millions of times.

This is the most useful lesson of the whole post: **the fastest synchronisation is the one that you do not need.** Divide the work, let each thread collect its own, and bring it together once at the end. (Make sure that the values are not in the same cache line. In the test, each one had 128 bytes to itself.)

## What do you do in practice?

In this order:

1. **Share nothing.** Copies, or each thread its own part.
2. **Hand over** through a channel or a queue. Whoever has sent something does not touch it any more.
3. **Do not change** what is shared.
4. **A mutex.** Simple, easy to check, and fast enough almost always.
5. **Finished structures:** counters, maps and queues for several threads from the library.
6. **Atomics:** for counters, a flag for "stop", a pointer to a new configuration. In the default order.
7. **Your own order** with `acquire`/`release`: only with a reason, a measurement and a second pair of eyes.

And let a machine check. Tests almost never find such mistakes, since they appear one in a million times. Tools do: *ThreadSanitizer* (`-fsanitize=thread` in clang and gcc) and `go test -race` report a data race even if it did no harm this time. Run your tests with it regularly.

## Common mistakes

- **"It works on my computer."** Especially with a different kind of processor, that says nothing.
- **`volatile` in C++ for threads.**
- **Several atomic operations** treated as one.
- **Protecting only the writing**, and reading without a lock.
- **Choosing `relaxed` because it sounds faster.**
- **Sharing first**, and thinking about protection afterwards.

## Summary

- Compilers and processors change the order. Within one thread, you notice nothing of it, and between threads, you do.
- Only synchronisation gives a guarantee: locks, channels, `release` and `acquire`.
- A data race is always a mistake, even if nothing happens.
- Atomics protect one operation on one value. For more, take CAS in a loop, or a lock.
- What is not shared is right, and the fastest.

## Check yourself

> [!QUESTION] Thread A writes `data`, then `flag` (both `relaxed`). Thread B sees `flag == 1`. What do you know about `data`?
>
> - [ ] It has certainly been written
> - [x] Nothing. B may still see the old value
> - [ ] It is torn
>
> `relaxed` promises nothing about other places in memory. In our experiment, the data was missing 192,204 times.

> [!QUESTION] What is right about `if (balance.load() >= amount) balance.fetch_sub(amount);`?
>
> - [ ] It is safe, since both operations are atomic
> - [ ] It is safe on Intel processors
> - [x] It is wrong, since another thread can get in between
>
> Each one is indivisible, but both together are not. It needs a comparison and a change in one step.

> [!QUESTION] Which of the four counters was right **and** the fastest?
>
> - [x] One per thread, added up at the end
> - [ ] The ordinary variable
> - [ ] The mutex
>
> Nobody shares anything during the counting. So no cache line has to wander between the cores.

> [!QUESTION] How do you find data races most reliably?
>
> - [ ] With an ordinary test that runs once
> - [ ] By reading the code quickly
> - [x] With a tool such as ThreadSanitizer or `go test -race`
>
> It observes all accesses, and reports a missing synchronisation even if the result happened to be right.

**Next:** can you build whole data structures without locks, and should you? [Lock-Free Data Structures](/en/programming/lock-free-data-structures/).

**Read more:** Russ Cox's series on [memory models](https://research.swtch.com/mm), the clearest explanation that we know.
