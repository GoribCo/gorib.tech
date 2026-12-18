---
title: "Processes and Threads: How a Computer Does Many Things at Once"
description: "What processes and threads are, what they share, why shared data goes wrong, and how to choose between them, with small Python programs you can run."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [operating-systems, concurrency, python, performance]
draft: true
---

You start a program that downloads 100 files one after another. It takes ten minutes, and during almost all of that time your computer is doing nothing: it is waiting for the network. Surely it could download several at once?

It can. To do that, you need to know the two ways a program can do several things at the same time: **processes** and **threads**.

## A process is a running program

A program on your disk is only a file. When you start it, the **operating system** (Windows, macOS, Linux, Android) creates a **process**: the running program, with its own memory and its own list of open files.

Start the same program twice and you get two processes. Each has its own **process ID** (PID), a number the operating system uses to tell them apart. You can see them all in Task Manager on Windows, Activity Monitor on macOS, or with `ps aux` in a Linux or macOS terminal.

The important part is **isolation**. One process cannot normally read or change the memory of another. If one crashes, the others keep running.

## A thread is a worker inside a process

Every process has at least one **thread**: a line of work that runs your code step by step. A process can start more of them, and they all work **inside the same memory**.

```mermaid title="Processes have their own memory; threads share it"
flowchart TD
  OS[Operating system] --> A
  OS --> B
  A["Process A<br/>Thread 1<br/>Thread 2"] --> MA[("Memory of A,<br/>shared by its threads")]
  B["Process B<br/>Thread 1"] --> MB[("Memory of B")]
```

Think of a process as a kitchen and of threads as the cooks in it. Cooks in the same kitchen share the fridge, so they work together easily, and they can also get in each other's way. Two kitchens share nothing.

This program shows the difference. A thread and then a process each add a message to the same list:

```python title="memory.py"
import os
from multiprocessing import Process
from threading import Thread

messages = []

def work(name):
    messages.append(name)
    print(f"{name}: process {os.getpid()}, sees {messages}")

if __name__ == "__main__":
    print(f"main: process {os.getpid()}")

    t = Thread(target=work, args=("thread",))
    t.start()
    t.join()  # wait until it has finished
    print("main, after the thread: ", messages)

    p = Process(target=work, args=("process",))
    p.start()
    p.join()
    print("main, after the process:", messages)
```

```text
main: process 98865
thread: process 98865, sees ['thread']
main, after the thread:  ['thread']
process: process 98867, sees ['process']
main, after the process: ['thread']
```

(Your process numbers will be different.)

The thread runs in the same process, 98865, so the main program sees its message. The new process has another number and **its own** `messages` list. Its message never reaches the main program.

> [!NOTE]
> On Linux with Python 3.13 or older, the line of the process shows `['thread', 'process']`. There, a new process starts as a **copy** of the old one, with the list as it was at that moment. It is still a copy: the main program does not see the new message.

## Who runs when: the scheduler

A processor has a small number of **cores**, often 4 to 16 in a laptop. Each core runs one thread at a time (some cores can take two). Your computer has hundreds or thousands of threads, so how do they all run?

The operating system's **scheduler** gives each thread a very short turn on a core, then stops it, saves where it was and lets another one run. Changing from one thread to another is a **context switch**. It happens so often that everything seems to run at once.

Two words describe this, and they are often mixed up:

- **Concurrency:** several tasks are in progress during the same period. One core can do this by taking turns.
- **Parallelism:** several tasks run at the same instant, on different cores.

A thread that is **waiting**, for the network, a disk or a timer, does not need a core at all. The scheduler lets others run until the answer arrives. That is why 100 downloads can share one core without trouble.

## Shared memory goes wrong easily

Because threads share memory, two of them can change the same value at the same time. Here 100 threads each add one item to the stock of a shop:

```python title="race.py"
import time
from threading import Lock, Thread

stock = 0
lock = Lock()

def add_one_unsafe():
    global stock
    current = stock      # 1. read
    time.sleep(0.001)    # 2. something else happens in between
    stock = current + 1  # 3. write

def add_one_safe():
    with lock:           # only one thread at a time may be in here
        add_one_unsafe()

def run(task):
    global stock
    stock = 0
    threads = [Thread(target=task) for _ in range(100)]
    for t in threads: t.start()
    for t in threads: t.join()
    return stock

print("without a lock:", run(add_one_unsafe))
print("with a lock:   ", run(add_one_safe))
```

```text
without a lock: 3
with a lock:    100
```

Without a lock, the result should be 100, but here it is 3. You may get another small number. Many threads read the same number before any of them wrote the new one back:

```mermaid title="Two threads lose one update"
flowchart TD
  S["stock = 5"] --> A["Thread A reads 5"]
  S --> B["Thread B reads 5"]
  A --> A2["Thread A writes 6"]
  B --> B2["Thread B writes 6"]
  A2 --> R["stock = 6, not 7"]
  B2 --> R
```

This is a **race condition**: the result depends on who happens to run first. The `sleep` in the example makes it happen every time. In real code it may happen once in a million times, which is worse, because your tests will pass.

A **lock** fixes it. Only one thread can hold the lock at a time, and the others wait. Use locks for as little code as possible: while one thread holds the lock, nobody else can do that work.

## Which one is faster?

It depends on what your program spends its time on. This program runs two kinds of task four times each: one only waits, the other keeps the [CPU](/glossary/#cpu) busy.

```python title="speed.py"
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

def wait(_):       # like waiting for a website or a disk
    time.sleep(0.5)

def calculate(_):  # keeps the CPU busy
    return sum(i * i for i in range(10_000_000))

def seconds(run):
    start = time.perf_counter()
    run()
    return time.perf_counter() - start

def in_pool(pool, task):
    with pool(max_workers=4) as p:
        list(p.map(task, range(4)))

if __name__ == "__main__":
    for task in (wait, calculate):
        print(task.__name__)
        print(f"  one by one:  {seconds(lambda: [task(i) for i in range(4)]):.2f} s")
        print(f"  4 threads:   {seconds(lambda: in_pool(ThreadPoolExecutor, task)):.2f} s")
        print(f"  4 processes: {seconds(lambda: in_pool(ProcessPoolExecutor, task)):.2f} s")
```

On a laptop with an Apple M1 processor (8 cores) and Python 3.12:

```text
wait
  one by one:  2.01 s
  4 threads:   0.51 s
  4 processes: 0.65 s
calculate
  one by one:  2.21 s
  4 threads:   2.20 s
  4 processes: 0.73 s
```

- **Waiting:** threads are four times faster, because all four wait at the same time. Processes work too, but starting them takes longer.
- **Calculating:** threads do not help at all. Processes do, because they run on different cores. They are about three times faster here, and not four, since starting them and sharing out the work also costs time.

> [!NOTE]
> Threads not helping with calculations is special to some languages. Standard Python has a **global interpreter lock** (GIL) that lets only one thread run Python code at a time. In Java, Go, C++ or Rust, threads do run calculations in parallel. Python has also had a [separate build without the GIL](https://docs.python.org/3/howto/free-threading-python.html) since version 3.13.

## How to choose

| | Threads | Processes |
|---|---|---|
| Memory | Shared | Separate |
| Starting one | Fast | Slower |
| Passing data | Easy, but needs care | Data must be sent across |
| One crashes | The whole process can go down | The others keep running |
| Good for | Many tasks that wait | Heavy calculations in Python; keeping things isolated |

Web browsers show why isolation matters: they run web pages in separate processes, so a page that crashes does not take the whole browser with it.

There is a third way. **Asynchronous** code, such as `async`/`await` in JavaScript or Python, handles many waiting tasks with a single thread. It suits programs that wait for thousands of network connections.

And sometimes the answer is neither. If your program is already fast enough, one thread is the easiest to write, to test and to fix.

## Common mistakes

- **Changing shared data without a lock.** It works on your computer and fails on a busy server.
- **Starting a thread per task, without a limit.** Ten thousand threads use a lot of memory and spend their time switching. Use a **pool**, like the examples above: a fixed number of workers that share the tasks.
- **Two locks in a different order.** Thread A holds lock 1 and waits for lock 2, while thread B holds lock 2 and waits for lock 1. Both wait forever. This is a **deadlock**. Always take locks in the same order.
- **Adding threads to a slow calculation in Python.** Measure first. You probably need processes, or a faster algorithm.

## Summary

- A process is a running program with its own memory. A thread is a worker inside a process, and threads share memory.
- The scheduler gives threads short turns on the cores. Waiting threads use no core.
- Shared data needs a lock, or updates get lost.
- Use threads for work that waits, and processes for heavy Python calculations or isolation.

## Check yourself

> [!QUESTION] Two threads of one program change the same list. What is true?
>
> - [x] Both work on the same list, so they can get in each other's way
> - [ ] Each has its own copy of the list
> - [ ] The operating system puts their changes in the right order
>
> Threads share the memory of their process. That makes sharing easy, and it is why changes to shared data need a lock.

> [!QUESTION] A Python program downloads 50 web pages. What speeds it up most simply?
>
> - [ ] 50 processes, because processes are always faster
> - [x] A pool with a few threads
> - [ ] A faster processor
>
> Nearly all the time is spent waiting for the network. Threads can wait at the same time, and they start quickly. The processor has little to do.

> [!QUESTION] A race condition never showed up in your tests. Does that mean that it is not there?
>
> - [ ] Yes, tests would find it
> - [ ] Yes, if the tests ran on a fast computer
> - [x] No, it may depend on rare timing
>
> The result depends on who is faster at that moment. It can go well a million times, and fail on a busy server. Look for shared data without a lock.

> [!QUESTION] A web page crashes, and the other tabs of the browser go on working. Why?
>
> - [ ] Each page runs in its own thread
> - [x] Pages run in separate processes, with separate memory
> - [ ] The browser restarts quickly enough
>
> If one process crashes, the operating system cleans up after it, and the others are not affected. A crash in one thread can take its whole process with it.

**Next:** threads wait for the network, but the processor itself waits too, for memory. [Why Memory Order Matters](/en/hardware/cpu-caches/) shows how much time that costs.

**Read more:** the Python documentation on [`threading`](https://docs.python.org/3/library/threading.html), [`multiprocessing`](https://docs.python.org/3/library/multiprocessing.html) and [`concurrent.futures`](https://docs.python.org/3/library/concurrent.futures.html), and Microsoft's [About Processes and Threads](https://learn.microsoft.com/en-us/windows/win32/procthread/about-processes-and-threads).
