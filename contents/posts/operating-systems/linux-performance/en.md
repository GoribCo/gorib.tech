---
title: "Linux Performance: CPU, Memory, Disk and Network"
description: "The server is slow, and the CPU shows 20 %. Four resources, three questions each, and ten commands for the first minute. With an example in which a container is slowed down without any dashboard showing it."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [operating-systems, linux, performance, sre]
draft: true
---

"The server is slow." You look: CPU at 20 %, enough memory free. So it isn't the server, you say. But it is slow.

20 % of **what**? On average over how long? Of 64 cores, one of which is at 100 % and on which everything is waiting? Performance analysis is less about commands than about asking the right questions in a fixed order. Then every tool will do.

## Four resources, three questions

The *USE method* by Brendan Gregg: for each resource, ask

- **Utilisation:** how busy is it?
- **Saturation:** is anything **waiting** for it?
- **Errors:** does something go wrong?

| | Busy | Waiting | Errors |
|---|---|---|---|
| **CPU** | `mpstat -P ALL 1` | `vmstat 1`, column `r` greater than the number of cores | – |
| **Memory** | `free -m`, column *available* | `vmstat 1`, `si`/`so` not 0. PSI | `dmesg`: "Out of memory" |
| **Disk** | `iostat -xz 1`, `%util` | `iostat`, `aqu-sz` and `await` | `dmesg`, SMART |
| **Network** | `sar -n DEV 1` | `ss -ti`, retransmissions | `ip -s link`, drops |

The middle column is the most important one, and the one almost everybody forgets. A resource at 70 %, for which nobody waits, is fine. One at 40 %, for which many wait in bursts, is not.

## The first minute

Always the same order, on every machine. After ten times, you see what is unusual:

```bash
uptime                    # load over 1, 5 and 15 minutes: rising or falling?
dmesg -T | tail           # did the kernel report something?
vmstat 1 5                # waiting (r), swap (si/so), CPU divided up
mpstat -P ALL 1 3         # is a single core full?
pidstat 1 3               # which process?
iostat -xz 1 3            # disks: how long does a request take?
free -m                   # memory
sar -n DEV 1 3            # network
ss -s                     # number of connections
top                       # overview
```

(`sysstat` contains `mpstat`, `pidstat`, `iostat` and `sar`. Install it **before** you need it.)

### Load is not CPU

`load average: 12` on 4 cores. Overloaded? Perhaps. In Linux, load also counts processes that wait for the **disk**. So it says "a lot wants to go on and cannot". Why, you see in `vmstat`: is `r` high, it is the CPU. Is `b` high, something is waiting for the disk or a network drive.

## The wait, measured directly: PSI

Newer Linux systems tell you directly how much time was lost by waiting (*pressure stall information*):

```bash
cat /proc/pressure/cpu
```

```text
some avg10=22.05 avg60=4.52 avg300=0.96 total=325937247
```

Read: in the last 10 seconds, for 22 % of the time, at least one process **wanted** to calculate and could not. There is the same for `memory` and `io`, and also for each container in its cgroup. If you only have one number per machine on the dashboard, take this one instead of "CPU %".

## An example: slow without a reason

The same small calculation, in two containers. One may use a whole core, the other a fifth:

```text
cpus=1      median 17 ms, slowest  26 ms, throttled in  0 of 24 periods
cpus=0.2    median 77 ms, slowest 167 ms, throttled in 64 of 64 periods
```

The machine had enough to spare the whole time. In no overview of the host would you have seen anything. What happened: the kernel divides time into periods of 100 ms. With a limit of 0.2, the container may calculate for 20 ms in each, and then it is **stopped** until the next one.

You only see this here:

```bash
grep nr_throttled /sys/fs/cgroup/cpu.stat
```

```text
nr_throttled 64
```

That is one of the most common causes of "sometimes slow" in Kubernetes. With several threads it is even worse: eight threads use up the 100 ms of a full core in 12 ms, and then **all** stand still for 88. Whether you should set CPU limits at all is discussed in [Requests, Limits and Autoscaling](/en/cloud-devops/requests-limits-autoscaling/).

## Memory

"Only 200 MB free!" is no problem. Linux uses unused memory as a cache for files, and gives it back when it is needed. Look at **available**, not at *free*.

It becomes serious when:

- `si` and `so` in `vmstat` are not zero for a longer time: memory is being swapped to disk and back. Everything becomes a thousand times slower.
- `/proc/pressure/memory` rises.
- In `dmesg`, it says `Out of memory: Killed process …`. In a container, this happens at **its** limit, while the host still has plenty. The program ends with code 137.

If memory rises for days without falling: a leak. Compare it with the number of requests. A cache that has no upper limit looks exactly the same.

## Disk

`%util` at 100 % means little with modern SSDs, since they can do many things at the same time. Look at **`await`**: how many milliseconds does a request take, waiting included? A local SSD: well under one. A cloud disk: around one to a few. If it is 40, something is wrong.

In the cloud, disks have a **limit** on the number of operations and throughput, that you have ordered. If you are at the limit, `await` rises suddenly, although nothing is broken. Often there is a credit for short bursts, and when it is used up, it becomes slow. After 30 minutes, every day at the same time.

And a trap that has nothing to do with speed: disk full, though `df -h` shows space. Look at `df -i` (the number of files is used up), or `lsof +L1` (deleted, but still open).

## Network

- `ss -ti` shows retransmissions and the delay for each connection. More than about 1 % retransmitted: look for the reason.
- `ss -s`: tens of thousands in `TIME-WAIT`? The app opens a new connection for each request. ([Connection Pools](/en/databases/connection-pools/))
- Cloud machines have a limit for the network too, often lower the smaller they are, and also with a credit for bursts.
- Slow DNS looks like a slow network. `dig` shows the time.

## Into the process

If you know **which** process, look at **what** it does:

```bash
perf top -p 1234                       # where does the time go, live
perf record -F 99 -g -p 1234 -- sleep 30
perf script > out.txt                  # for a flame graph
strace -c -p 1234                      # which system calls. Careful, slows it down a lot!
```

A *flame graph* shows from it where the time goes: wide is expensive. Most languages have their own tools for this, which know the names of your functions. ([Profile a Slow Program](/en/programming/profiling/))

But beware: this shows the time in which something is **calculated**. If the process is slow because it **waits** (for the database, a lock, a different service), there is almost nothing to be seen. In this case, CPU is low and the answer is slow. Then a [trace](/en/cloud-devops/opentelemetry-in-practice/) helps, or eBPF, in the [next post](/en/operating-systems/ebpf/).

## A way of working

```mermaid title="From the whole to the detail, not by feeling"
flowchart TB
  A["What exactly is slow?<br/>Since when? For whom?"] --> B["Does the service wait for<br/>something else?"]
  B -->|"yes"| C["Go there"]
  B -->|"no"| D["USE: which resource<br/>has a queue?"]
  D --> E["Which process?"] --> F["What in it?"]
  F --> G["Change one thing,<br/>measure again"]
```

The first box saves the most time. "Slow" for whom? Only one customer? Only since the release at 14:00? Often, the answer is already there: **what has changed?**

And write down measured values **while everything is fine**. `await` of 4 ms: good or bad? You only know if you know yesterday.

## Common mistakes

- **Averages over five minutes**, in which a second of standstill disappears.
- **"CPU is low, so it isn't the server."**
- **Interpreting *free* as free memory.**
- **Copying kernel settings from the internet.**
- **`strace` on a busy production process.**
- **Changing several things at the same time.**
- **Buying a larger machine** before knowing what it is waiting for.

## Summary

- For each resource, ask: how busy, does something wait, are there errors? Waiting is the most important.
- The same ten commands in the first minute, on every machine.
- PSI measures lost time directly, for the machine and for each container.
- Containers have their own limits. Throttling and OOM are not visible in the overview of the host.
- First ask what has changed. Then from the whole to the detail, one change after another.

## Check yourself

> [!QUESTION] A container is slow. The host has 20 % CPU. What do you check?
>
> - [ ] Nothing, the CPU is free
> - [x] `cpu.stat` in the cgroup of the container: is it being throttled?
> - [ ] The temperature of the server
>
> The limit applies to the container, no matter how much is free next to it. On the host, nothing unusual can be seen.

> [!QUESTION] `free -m` shows 150 MB in *free*, and 9,000 in *available*. What does that mean?
>
> - [ ] The memory is almost full
> - [ ] There is a leak
> - [x] All is well, the rest is used as a cache and can be freed
>
> Unused memory would be wasted. What counts is how much can be made available if needed.

> [!QUESTION] The load is 12 on 4 cores, but the CPU is hardly busy. What is likely?
>
> - [x] Processes are waiting for the disk or a network drive
> - [ ] The display is wrong
> - [ ] There are 12 users
>
> In Linux, load also counts those that are waiting for input and output. `vmstat` shows it in column `b`, and `iostat` shows which disk.

> [!QUESTION] What is the first question when somebody says "It is slow"?
>
> - [ ] "How many cores does the machine have?"
> - [x] "What exactly, since when, for whom, and what has changed?"
> - [ ] "Have you restarted it?"
>
> The answers often lead straight to the cause. Without them, you search in the whole system for something that you do not know.

**Next:** sometimes the usual tools are not enough. Then you look into the kernel itself. [eBPF: See Inside a Running System](/en/operating-systems/ebpf/).

**Read more:** [Linux Performance](https://www.brendangregg.com/linuxperf.html) by Brendan Gregg, with the famous picture of all the tools, and his [USE method](https://www.brendangregg.com/usemethod.html).
