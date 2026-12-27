---
title: "Consensus: How Raft Keeps Servers in Agreement"
description: "Five servers, two fail, and no confirmed entry is lost. How votes and majorities achieve this, played through with 60 lines of Python, and what it means for etcd, Kafka and your database."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [distributed-systems, consensus, raft, system-design]
draft: true
---

You have a database with a leader and a copy. The connection between the two breaks. The copy thinks: "The leader is dead, I am taking over." The leader thinks: "The copy is dead, I carry on." Now there are two leaders, and both accept orders.

With two servers, this problem has **no** solution. Each one sees only that the other does not answer, and cannot know whether it is dead or only unreachable. You need at least three, and a procedure by which they **agree**.

This is called *consensus*, and the procedure that is easiest to understand is **Raft**. It is in etcd (and thus in every Kubernetes cluster), in Consul, in the controller of Kafka, and in many distributed databases.

## The trick: a majority

With five servers, a majority is three. Whatever three servers have stored is safe, even if any two fail. Why?

**Any two majorities have at least one server in common.** 3 + 3 = 6, and there are only 5. So whoever later asks a majority always meets somebody who knows about it. The whole procedure rests on this one sentence.

| Servers | Majority | May fail |
|---|---|---|
| 3 | 2 | 1 |
| 4 | 3 | 1 |
| 5 | 3 | 2 |
| 6 | 4 | 2 |
| 7 | 4 | 3 |

You see why the number is odd: a fourth server brings no more safety than the third, but one more that can fail.

## How does Raft work?

**There is one leader.** All changes go through it. It writes them into its log, sends them to the others, and only when a **majority** has stored them does it say "confirmed". The others only follow.

**Time is divided into terms.** In each term, there is at most one leader. The number only ever grows. It is a counter, and not a clock (see [Time and Order](/en/system-design/time-and-order/)).

**If the leader is silent**, there is an election:

```mermaid title="Each server is always in one of three states"
stateDiagram-v2
  [*] --> Follower
  Follower --> Candidate: hears nothing from the leader
  Candidate --> Leader: gets a majority of votes
  Candidate --> Candidate: nobody has a majority, new term
  Candidate --> Follower: sees a leader with this term or a higher one
  Leader --> Follower: sees a higher term
```

1. Each server waits for a random time (for example 150 to 300 ms). The leader regularly sends a sign of life, and that sets the waiting time back.
2. If nothing comes, the server raises the term by 1, and asks everybody for their vote.
3. Each server has **one** vote per term. And it only gives it to somebody whose log is **at least as complete** as its own.
4. Whoever has the majority is the leader.

The random time makes sure that usually only one begins. The second condition in step 3 is the clever part: a server that has missed something **cannot** become leader.

## Played through

A simplified version of the rules (without a network, and without waiting times):

```python title="raft.py"
import random

class Server:
    def __init__(self, name):
        self.name, self.term, self.voted_for, self.log, self.up = name, 0, None, [], True

    def last(self):
        return (self.log[-1][0] if self.log else 0, len(self.log))     # (term, length)

    def vote(self, term, candidate, candidate_last):
        if not self.up or term < self.term: return False
        if term > self.term: self.term, self.voted_for = term, None
        if self.voted_for not in (None, candidate): return False       # one vote per term
        if candidate_last < self.last(): return False                  # it knows less than I do
        self.voted_for = candidate
        return True

    def append(self, term, log):
        if not self.up or term < self.term: return False               # an old leader
        self.term, self.log = term, list(log)                          # real Raft sends only what is missing
        return True

class Cluster:
    def __init__(self, names):
        self.servers = {n: Server(n) for n in names}
        self.majority = len(names) // 2 + 1

    def elect(self, name):
        me = self.servers[name]
        me.term += 1; me.voted_for = None
        votes = sum(s.vote(me.term, name, me.last()) for s in self.servers.values())
        won = votes >= self.majority
        print(f"{name} asks for votes in term {me.term}: {votes} -> {'leader' if won else 'not elected'}")
        return won

    def write(self, leader, value):
        me = self.servers[leader]
        me.log.append((me.term, value))
        copies = sum(s.append(me.term, me.log) for s in self.servers.values())
        safe = copies >= self.majority
        print(f"{leader} writes {value!r}: on {copies} servers -> {'committed' if safe else 'NOT safe, no confirmation'}")
        return safe
```

Five servers, A to E:

```text
A asks for votes in term 1: 5 -> leader
A writes 'x=1': on 5 servers -> committed
          D and E fail
A writes 'x=2': on 3 servers -> committed
          A fails, D and E are back
D asks for votes in term 2: 2 -> not elected
B asks for votes in term 3: 4 -> leader
B writes 'x=3': on 4 servers -> committed
          A is back, and still believes that it is the leader
A writes 'x=9': on 1 servers -> NOT safe, no confirmation
          C, D and E fail
B writes 'x=4': on 2 servers -> NOT safe, no confirmation
```

Go through it, because everything is in it:

- **`x=2` was only on A, B and C.** A fails. Is it lost? No. D wants to become leader, but B and C say: "You know less than I do." D only gets its own vote and that of E. B is elected, and has `x=2`.
- **The old leader A** comes back and does not know that it was replaced. It still has term 1. The others have term 3, and refuse. So `x=9` never gets a majority. **Two leaders that can both confirm something do not exist.**
- **With two of five servers**, B can confirm nothing any more. It would rather stand still than say something wrong. That is the price. ([CAP](/en/system-design/cap-and-pacelc/): Raft chooses consistency.)

A detail that surprises many: `x=9` and `x=4` are in the log of one or two servers. They may later be overwritten, or, in the case of `x=4`, still be confirmed. The client has received **no** answer, and does not know it. So it has to repeat, with a [key](/en/backend/idempotency/).

> [!NOTE]
> Our code leaves out a lot: real Raft sends only the missing entries, compares the place before each one, may only count entries of its **own** term as confirmed directly, stores the term and the vote on the disk before answering, and can change the group of servers while running. Please do not build your own for real use.

## What does it cost?

- **Every write waits for the majority.** Within a data centre, that is about a millisecond plus the time for writing to the disk. Across continents, it is a hundred. See [Multi-Region](/en/system-design/multi-region/).
- **All writes go through one server.** More servers make it **not** faster, but slightly slower. Large systems therefore divide the data into thousands of groups, each with its own leader.
- **Reading** is tricky as well: an old leader could give out old data. It has to make sure first that it still is one. Many systems let you choose: "certainly up to date" or "quick, but perhaps a little old".
- **An election** takes from a few hundred milliseconds to a few seconds. For this time, nobody can write.

## What does this mean for you?

You will hardly ever implement Raft. But you use it every day, and mistakes in using it are common:

**Distribute correctly.** Three servers in **three** zones. If two of the three are in the same zone, then the failure of this one zone takes away the majority. With only two data centres, you cannot survive the failure of an arbitrary one of them. You need a third place, if only for a small server with a vote.

**The disk matters.** etcd writes every entry safely to the disk before it answers. On a slow or shared disk, signs of life come late, and there are constant new elections. If your Kubernetes control plane "sometimes hangs", look there first.

**Small, important data.** Such systems are for settings, locks, the choice of a leader and lists of members. Not for files, and not for your orders. Values of a few kilobytes, not megabytes.

**Do not build it yourself.** "One of my three workers is supposed to be the leader" sounds simple, and is exactly this problem. Take a lock in a system that can do it (etcd, Kubernetes *Lease*, a lock in PostgreSQL). And think of the number that protects the storage: [fencing](/en/system-design/time-and-order/).

**After losing the majority**, a person has to act. If three of five servers are lost for good, the rest does not begin again by itself. For this, you need a [backup](/en/cloud-devops/backups/) and a tested procedure.

## Do you need it at all?

Often there is something simpler:

- **One** PostgreSQL server that decides, with a copy, and a switch by a tool that itself relies on a majority of three.
- An operation that is [safe to repeat](/en/backend/idempotency/), so that it does no harm if two do it.
- Divided work: worker 1 takes the even numbers, and worker 2 the odd ones.

Consensus is for the few places where **exactly one** answer has to exist, even when things are breaking.

## Common mistakes

- **Two or four servers.**
- **Three servers, two of them in the same zone.**
- **Hoping for more speed through more servers.**
- **Treating "no answer" as "did not happen".**
- **Large data in etcd.**
- **A home-made choice of leader** with a time limit and good hope.

## Summary

- Two servers cannot agree when the connection breaks. It takes a majority of three or more.
- Two majorities always overlap. So nothing that has been confirmed is lost.
- Raft: one leader per term, votes only for those with a complete log, confirmed by a majority.
- Without a majority, it stands still. That is intended.
- Use finished systems, distribute them over three zones, and only put small, important data in them.

## Check yourself

> [!QUESTION] How many of 5 servers may fail, so that a Raft group can still confirm changes?
>
> - [ ] 1
> - [x] 2
> - [ ] 4
>
> The majority of 5 is 3. If 3 are still there, it goes on.

> [!QUESTION] Why could D not become leader in our example, although it was running?
>
> - [ ] It was too slow
> - [ ] It had already been leader
> - [x] It was missing a confirmed entry, and the others only vote for somebody who knows at least as much
>
> This rule makes sure that a new leader always has everything that was ever confirmed.

> [!QUESTION] The old leader comes back after a failure, and wants to write. What prevents a mess?
>
> - [x] Its term is out of date, so the others refuse, and it gets no majority
> - [ ] Its clock is wrong
> - [ ] It is deleted
>
> The higher term always wins. As soon as the old one sees it, it becomes a follower.

> [!QUESTION] You have two data centres and want to survive the failure of either one. Is Raft with 3 servers enough, 2 on the left and 1 on the right?
>
> - [ ] Yes, 3 is an odd number
> - [x] No, if the left one fails, only 1 of 3 is left
> - [ ] Yes, if the connection is fast
>
> For this, you need a third place, so that no single one of them holds the majority.

**Next:** data that spans several services does not need consensus, but a way back: [Sagas](/en/system-design/sagas/).

**Read more:** [raft.github.io](https://raft.github.io/) with the paper, and an animation in which you can switch servers off yourself.
