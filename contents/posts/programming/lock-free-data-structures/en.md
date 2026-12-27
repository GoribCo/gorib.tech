---
title: "Lock-Free Data Structures: When They Are Worth It"
description: "Three times faster than a lock, and a hundred times easier to get wrong. How a lock-free queue works in 25 lines, what the ABA problem is, and why the right answer is usually: take a finished one."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, concurrency, performance, cpp]
draft: true
---

In the profile, it says: 30 % of the time, threads are waiting for a lock. Somebody has read an article: "Let's build a lock-free queue!" It takes a week, all the tests are green. Three months later, one message in ten million disappears, only on some servers, and nobody can reproduce it.

Lock-free structures are fascinating, and they are in almost everything that you use: in databases, networks, languages. This post shows how they work, so that you can **judge** them. For whether you should build your own, it has a clear opinion.

You need [Memory Models and Atomics](/en/programming/memory-models-and-atomics/).

## What does "lock-free" mean?

Not "without waiting", and not automatically "faster". It is a promise about **progress**:

| | Promise |
|---|---|
| With a **lock** | If the thread that holds the lock is stopped, everybody waits |
| **Lock-free** | No matter who is stopped, **somebody** always gets on |
| **Wait-free** | **Everybody** gets on in a limited number of steps |

So the real advantage is not the average speed. It is that a thread that is interrupted in the middle does not hold up anybody else. That matters where a pause is not acceptable: in audio processing, in the operating system, in trading, or if a signal handler has to write something.

## A queue without a lock

The simplest useful case: exactly **one** thread puts in, and exactly **one** takes out. For example a thread that reads from the network, and one that processes.

```cpp title="ring.hpp"
#include <array>
#include <atomic>
#include <cstddef>

// For exactly ONE thread that puts in, and ONE that takes out.
template <class T, std::size_t Size>          // Size: a power of two
class Ring {
  std::array<T, Size> place{};
  alignas(128) std::atomic<std::size_t> written{0};   // only the writer changes this
  alignas(128) std::atomic<std::size_t> read{0};      // only the reader changes this

 public:
  bool put(T value) {
    auto w = written.load(std::memory_order_relaxed);
    if (w - read.load(std::memory_order_acquire) == Size) return false;     // full
    place[w % Size] = value;
    written.store(w + 1, std::memory_order_release);                        // now it is visible
    return true;
  }

  bool take(T& value) {
    auto r = read.load(std::memory_order_relaxed);
    if (r == written.load(std::memory_order_acquire)) return false;         // empty
    value = place[r % Size];
    read.store(r + 1, std::memory_order_release);                           // the place is free
    return true;
  }
};
```

It is a ring of fixed size, with two counters. Look at why this works:

- **Each counter has only one writer.** So nobody can get in between, and no loop with "try again" is needed.
- **First the value, then the counter with `release`.** The reader reads the counter with `acquire`. If it sees the new number, it also sees the value. If the order were `relaxed`, it could take out an old value.
- **`alignas(128)`** puts the two counters into different cache lines. Otherwise, the line would constantly wander between the two cores (*false sharing*).
- **A fixed size.** `put` can say "full". That is not a weakness: every queue needs a limit. See [Load Shedding](/en/system-design/load-shedding/).

```mermaid title="Two counters that chase each other in a ring"
flowchart LR
  W["Writer<br/>written = 7"] --> S5["place 7<br/>free"]
  subgraph R["Ring"]
    S3["place 4<br/>value"] --- S4["place 5<br/>value"] --- S6["place 6<br/>value"] --- S5
  end
  S3 --> L["Reader<br/>read = 4"]
```

How fast? 5 million values, from one thread to the other, compared with an ordinary queue with a mutex:

```text
ring    121 ms,  41 million per second, all there, in order
mutex   386 ms,  13 million per second, all there, in order
```

Three times as fast. And now the other side of it: **13 million per second with a perfectly ordinary lock**. If your work for each value takes only one microsecond, the queue is no longer noticeable in either case.

## As soon as there are several writers

Now it gets difficult. A stack onto which any number of threads can put something, the classic with *compare and swap*:

```cpp
void push(Node* node) {
  node->next = top.load();
  while (!top.compare_exchange_weak(node->next, node)) {}      // somebody was faster: again
}

Node* pop() {
  Node* old = top.load();
  while (old && !top.compare_exchange_weak(old, old->next)) {}  // here are two traps
  return old;
}
```

`push` is right. `pop` looks just as good, and is broken in two ways.

**Trap 1: reading what has been deleted.** Between `load()` and `old->next`, another thread can take the node out and **delete** it. Then you read from memory that no longer belongs to you.

**Trap 2: ABA.** You see A at the top, with B below it. You are interrupted. Another thread takes out A, takes out B, deletes B, and puts **A** back. You wake up and compare: "Is A still at the top? Yes!" The swap succeeds. And now B is at the top, which no longer exists.

```mermaid title="The comparison is right, and the result is wrong all the same"
sequenceDiagram
  participant T1 as Thread 1
  participant S as Stack
  participant T2 as Thread 2
  Note over S: A → B → C
  T1->>S: sees A, notes: next is B
  Note over T1: interrupted
  T2->>S: takes A, takes B, deletes B
  T2->>S: puts A back
  Note over S: A → C
  T1->>S: "still A? then B to the top"
  Note over S: B (deleted!)
```

*Compare and swap* checks whether the **value** is the same, and not whether **nothing has happened** in between.

There are solutions for both: a counter next to the pointer that grows with every change. Or methods that only delete when certainly nobody is looking any more (*hazard pointers*, *epochs*, *RCU*). Each of them is its own field of knowledge, and in each of them, experts have made mistakes in published work.

Languages with **garbage collection** (Java, Go, C#) take both traps away from you in the simple case: as long as somebody still has a pointer to a node, it is not deleted, and its address is not given to another. This is why such structures are far more common there.

## Is it worth it?

Before you even think about it, go through this list:

1. **Is the lock really the problem?** A [profile](/en/programming/profiling/) shows waiting times. Often, it is only held for too long.
2. **Make the locked part smaller.** Calculate **before** it, and only put the result in while inside. Never call a network or a disk inside.
3. **Bundle.** Take 100 values under one lock, instead of a lock for each value. This often brings a factor of ten in five lines.
4. **Divide:** 16 locks for 16 parts of the map, chosen by the hash.
5. **Do not share:** each thread its own part, brought together at the end. In our counter test, that was fifty times faster than the lock.
6. **Read mostly, write rarely?** Then replace a pointer to an unchangeable copy: the readers need no lock at all.
7. **A finished structure** from the library: `ConcurrentHashMap` in Java, `sync.Map` and channels in Go, `crossbeam` in Rust, `moodycamel` or `folly` in C++.

Step 7 is where most people should stop. These structures are tested by thousands of programs on all kinds of processors. Yours is not.

> [!IMPORTANT]
> Under high contention, lock-free structures are not a miracle either. If eight threads try the same *compare and swap*, one wins and seven repeat. The cache line wanders just the same. The only thing that really scales is **not to share**.

## If you have to after all

There are cases: a language library, a special device, an audio engine. Then:

- **Limit the case.** One writer and one reader is easy. Several of both is research.
- **Take a published algorithm**, with a proof, and not your own idea.
- **First with the strictest order** (`seq_cst`). Weaker only with a reason, line by line, in the comment.
- **ThreadSanitizer** over all tests. (Our ring runs through it without a report.)
- **Test on ARM**, and not only on Intel. The latter hides mistakes.
- **A model checker**: tools such as *loom* for Rust try out all the possible orders. Or describe the algorithm in [TLA+](/en/programming/formal-methods-tla/).
- **Measure against the simple version with a lock**, under real load. And keep the simple one if the difference is small.

## Common mistakes

- **"Lock-free" = "fast".** It is about progress, and not about speed.
- **Building your own**, because of an article.
- **Using a queue for one writer with two writers.** It works for a long time.
- **Forgetting that memory has to be freed.**
- **Testing for a minute, on one computer**, and being satisfied.
- **Optimising the lock** when the work inside it is the problem.

## Summary

- Lock-free means: nobody can hold up everybody. That can be faster, but does not have to be.
- With one writer and one reader, a ring with two counters is enough. In our test, three times as fast as a lock.
- With several, there are traps such as ABA and memory that has been deleted.
- First shorten the lock, bundle, divide, do not share. Then a finished structure.
- Building your own is for special cases, with a proven algorithm and strict tests.

## Check yourself

> [!QUESTION] What does "lock-free" promise?
>
> - [ ] It is always faster than a lock
> - [ ] Threads never have to repeat anything
> - [x] Even if one thread is stopped, some other one gets on
>
> It is a promise about progress. The speed depends on the case, and under high contention, it can even be worse.

> [!QUESTION] Why does the ring do without a loop with "try again"?
>
> - [x] Each counter is changed by only one thread
> - [ ] It is protected by the operating system
> - [ ] It only has one place
>
> With exactly one writer per counter, nobody can get in between. With two writers, this is no longer true, and it breaks.

> [!QUESTION] What is the ABA problem?
>
> - [ ] Two threads wait for each other for ever
> - [x] A value is the same as before, although something has happened in between, and the comparison does not notice it
> - [ ] The memory is full
>
> *Compare and swap* only sees that A is there again. It does not see that everything below it has changed.

> [!QUESTION] The profile shows a lot of waiting for a lock. What do you try first?
>
> - [ ] Write a lock-free queue
> - [ ] Start more threads
> - [x] Do less inside the locked part, and take several values at once
>
> This is changed in minutes, easy to check, and often brings the most.

**Next:** many of these traps only exist because a program may use memory that no longer belongs to it. [Memory Safety and Why Languages Like Rust Exist](/en/programming/memory-safety-and-rust/).

**Read more:** Jeff Preshing's [introduction to lock-free programming](https://preshing.com/20120612/an-introduction-to-lock-free-programming/).
