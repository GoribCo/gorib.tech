---
title: "eBPF: See Inside a Running System"
description: "Which program deletes this file every night? Which connection waits for 40 ms? Questions that no log answers. How small, checked programs in the kernel do it, without restarting or changing anything."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [operating-systems, linux, ebpf, observability]
draft: true
---

Every night, a file disappears. Nobody knows who deletes it. There is no log. Or: one in 1,000 requests takes 200 ms longer, and every program involved says that it wasn't it.

The answer is in the kernel. **Every** program that opens a file, sends a packet or starts another one goes through it. You only have to be able to watch there. In the past, you needed a kernel module for this, and a mistake in it brought down the machine. With *eBPF*, it is a line in the terminal.

## What is it?

A way to run small programs of your own **in the Linux kernel**, safely and while it is running. They are attached to an event: "if somebody opens a file", "if a packet arrives", "if this function returns".

```mermaid title="Nothing gets into the kernel unchecked"
flowchart LR
  A["Small<br/>program"] --> B["Verifier<br/><i>does it end?<br/>does it only read<br/>what it may?</i>"]
  B -->|"no"| X["Rejected"]
  B -->|"yes"| C["Translated into<br/>machine code"] --> D["Attached to<br/>an event"]
  D --> E["Maps<br/><i>counters, tables</i>"] --> F["Your program<br/>reads them"]
```

Three things make it special:

- **Checked:** before it runs, the *verifier* makes sure that it ends and does not read any foreign memory. If it cannot prove that, the program is rejected.
- **Fast:** it is translated into machine code, and runs where the event happens.
- **Summarised there:** instead of copying a million events out, it counts in the kernel and only hands over the result. That is why it costs little.

Comparison: JavaScript made it possible to extend a finished web page without rebuilding the browser. eBPF does something similar for the kernel.

## Ask questions with bpftrace

*bpftrace* is a small language for one-line questions. It needs root on the machine.

**Who deletes files?**

```bash
bpftrace -e 'tracepoint:syscalls:sys_enter_unlinkat {
  printf("%s (%d) deletes %s\n", comm, pid, str(args.pathname)); }'
```

Leave it running overnight, with the output in a file. (Some programs use the older call `unlink`. Watch it in the same way with `sys_enter_unlink`, if your machine has it.)

**Which programs are being started?** (Good for short ones that no `top` ever shows.)

```bash
bpftrace -e 'tracepoint:syscalls:sys_enter_execve { printf("%s → %s\n", comm, str(args.filename)); }'
```

**How long do read operations take, as a distribution?**

```bash
bpftrace -e '
tracepoint:syscalls:sys_enter_read { @start[tid] = nsecs; }
tracepoint:syscalls:sys_exit_read /@start[tid]/ {
  @microseconds[comm] = hist((nsecs - @start[tid]) / 1000);
  delete(@start[tid]);
}'
```

At the end (Ctrl+C), it shows a diagram for each program. This is the great advantage over an average: you see **two humps**. Most take 5 microseconds (from the cache) and a few 8,000 (from the disk). The average would be a number that never occurs.

The pattern is always the same: *event / condition / { what to do }*. `@name[key]` is a table, `count()` counts, `hist()` makes a distribution.

> [!NOTE]
> The examples need Linux with root rights, and run on the **host**, not in an ordinary container. A tracepoint is a fixed place in the kernel, that rarely changes. With `kprobe`, you can attach to almost any function, but its name can be different in the next version.

## Ready tools

You will rarely write something yourself. The collection *bcc* and bpftrace bring dozens of finished tools with them:

| Question | Tool |
|---|---|
| Which programs are started? | `execsnoop` |
| Who opens which file? | `opensnoop` |
| How long do disk requests take? | `biolatency`, `biosnoop` |
| Which connections come into being? | `tcpconnect`, `tcplife` |
| Where are packets sent again? | `tcpretrans` |
| How long do processes wait for a CPU? | `runqlat` |
| What does a process **wait** for? | `offcputime` |

The last one completes what is missing in [Linux Performance](/en/operating-systems/linux-performance/): an ordinary profiler shows where calculations are made. `offcputime` shows where the program **sleeps**, and on whose behalf. For "slow, but the CPU is free", this is the right question.

## Where you already use it

Perhaps without knowing it. eBPF is the engine in many tools today:

- **Network:** Cilium distributes traffic in Kubernetes, and enforces rules, without long lists of iptables. Large providers fend off attacks with it before the packet reaches the normal network path (XDP).
- **Observation without changing code:** agents that recognise HTTP and SQL from the outside, and produce metrics and traces from them. For old programs that nobody can touch any more, this is a gift. OpenTelemetry has tools for this too.
- **Continuous profiling:** 20 to 100 times a second, look at what is running, on **all** machines, always. For about 1 % CPU, you can later ask: "What did the service do on Tuesday at 14:03?"
- **Security:** Tetragon and Falco notice when a web server suddenly starts a shell. ([Detection](/en/security/detection-and-monitoring/))

So for most, the answer is: do not learn to program eBPF, but know what it can do, and choose good tools.

## Limits and price

It is not magic:

- **Costs per event.** An event 100 times a second: not measurable. A million times a second, on every packet or memory allocation: you will feel it. Begin with rare events, and filter **in** the program.
- **Encrypted traffic:** in the kernel, HTTPS is only noise. Tools therefore attach to the encryption library in the program. That depends on language and version, and does not work everywhere.
- **Meaning is missing.** It sees "SQL query, 40 ms". It does not know that it was for customer 4711. For that, you need traces that your program writes. Both complement each other.
- **Versions:** many functions need a newer kernel. With BTF and CO-RE, a program runs on different versions without being translated again. On old company systems, some things are missing.
- **Containers:** the kernel knows processes, not pods. Good tools translate this.

### Safety

Whoever may load eBPF programs sees **everything** on the machine: files, network, in part memory, for all containers. Attackers use it too, to hide themselves. So:

- For normal users, loading should be switched off (`kernel.unprivileged_bpf_disabled`, mostly the default).
- An agent with these rights is one of the most powerful programs in your cluster. Check who makes it, keep it up to date, and have as few of them as possible.
- The verifier protects the **kernel from crashing**. It does not protect you from a program that reads and passes on secrets.

## An example from everyday life

"Payment takes 200 ms longer in one in 1,000 cases." How you would go about it:

1. The trace says: the time is lost **before** the database answers. The database says: 2 ms.
2. So something in between. `tcpretrans` on the machine: again and again retransmissions to **one** of three database addresses.
3. 200 ms is exactly the usual minimum waiting time in Linux before a packet is sent again. It fits.
4. `ip -s link` on this machine: dropped packets. A faulty network card.

Four steps, no change to any program, no restart. That is what it is made for.

## How to begin

1. A test machine with a current Linux. (On a Mac or on Windows: a virtual machine.)
2. Install `bpftrace` and the `bcc` tools, and start `execsnoop`. Watch what your machine starts all by itself. You will be surprised.
3. `opensnoop` while your app is starting: which configuration files does it look for, and which does it not find?
4. Only then write a line of your own.

## Common mistakes

- **Reaching for eBPF first.** The [ten normal commands](/en/operating-systems/linux-performance/) solve most of it.
- **Attaching to very frequent events in production** without having tried it out.
- **Printing every event**, instead of counting in the kernel.
- **Many agents with full rights** side by side.
- **Expecting it to replace traces.**

## Summary

- eBPF runs small, checked programs in the kernel, attached to events, without a restart.
- It answers questions that no log knows: who deletes, who waits, how are the times distributed?
- bpftrace is for questions of your own, and bcc has ready tools. `offcputime` shows waiting.
- You mostly use it through tools for network, observation, profiling and security.
- Mind the costs with frequent events, and the great power of whoever may load programs.

## Check yourself

> [!QUESTION] Why can an eBPF program not simply hang the kernel?
>
> - [ ] It runs in a container
> - [x] Before starting, it is checked whether it ends and only accesses permitted memory
> - [ ] It is written in Python
>
> The verifier rejects everything that it cannot prove to be safe. That is the difference from a kernel module.

> [!QUESTION] A service is slow, but its CPU is almost idle. Which question fits?
>
> - [ ] Where does it calculate the most?
> - [ ] How large is the program?
> - [x] What is it waiting for? (`offcputime`, traces)
>
> A normal profiler only sees calculating. If the time is lost while waiting, it shows almost nothing.

> [!QUESTION] Why is `hist()` better than an average for read times?
>
> - [x] You see if there are two groups, for example cache and disk
> - [ ] It is calculated faster
> - [ ] It needs no root rights
>
> With 5 and 8,000 microseconds, the average is a value that never occurs. The distribution shows what is really happening.

> [!QUESTION] What do you check before installing an agent with eBPF on all servers?
>
> - [ ] Whether it has a dark mode
> - [x] Who makes it, which rights it gets, and what it costs with your load
> - [ ] Nothing, the verifier protects against everything
>
> It can see everything on the machine. The verifier prevents crashes, and not the misuse of what has been read.

**Next:** a kind of machine to which the usual rules do not apply. [Run GPU and AI Workloads](/en/ai/gpu-and-ai-workloads/).

**Read more:** [What is eBPF?](https://ebpf.io/what-is-ebpf/), and the [bpftrace](https://github.com/bpftrace/bpftrace) project with a tutorial in one-liners.
