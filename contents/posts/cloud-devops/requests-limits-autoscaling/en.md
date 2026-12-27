---
title: "Requests, Limits and Autoscaling"
description: "Too little memory and your pod is killed. Too much and you pay for air. How to find the right numbers, why CPU and memory behave differently, and how the number of pods follows the load."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, kubernetes, autoscaling, costs]
draft: true
---

Two numbers per container, and nearly everybody guesses them. If they are too small, pods are killed in the middle of the day. If they are too large, half of the cluster is reserved and nobody uses it, but you pay for it. And if they are missing, one greedy program can pull down all of its neighbours.

You need [Kubernetes Basics](/en/cloud-devops/kubernetes-basics/).

## Two numbers, two meanings

```yaml
resources:
  requests: { cpu: 200m, memory: 256Mi }
  limits:   { memory: 256Mi }
```

- **Request:** "I need at least this much." By it, Kubernetes decides **on which node** the pod has room. It is reserved, whether it is used or not.
- **Limit:** "More than this is not allowed." It counts while the program is running.

`200m` is 200 thousandths of a processor core, so a fifth. `Mi` are mebibytes. (`m` with memory would be thousandths of a byte. This typing mistake really happens.)

The scheduler adds up only the **requests**. If a node has 4 cores and 3.9 are reserved, then a pod with 200m finds no room there, even if the node is bored in reality.

## CPU and memory are different

| | CPU | Memory |
|---|---|---|
| Can be shared? | Yes, everybody waits a little | No, a byte is taken |
| Too little | The program becomes **slower** | The program is **killed** |
| Sign | "Throttling", long response times | `OOMKilled`, exit code 137 |

From this follow two simple recommendations:

**Memory: the request and the limit the same.** So your pod really has what it may use, and does not become a victim when the node gets tight.

**CPU: a request, but usually no limit.** With a limit, the program is slowed down, even though the processor is free. Without one, the pods share what is left in proportion to their requests. There are good reasons for a limit (strangers' programs, exact billing), but then as a decision, and not by habit.

### What does `OOMKilled` look like?

We let a program with a limit of 100 Mi collect memory:

```text
NAME              READY   STATUS      RESTARTS      AGE
too-much-memory   0/1     OOMKilled   2 (28s ago)   33s
```

There is nothing in the log: the program does not get the chance to say goodbye. Look with `kubectl describe pod` under `Last State`. Then the question is: was the limit too small, or does the program have a [leak](/en/programming/memory-stack-heap-gc/)? If the memory grows steadily for days, a larger limit only postpones the crash.

Some programs must know their limit. Node.js and Java notice the limit of a container by now, but look at what value they derive from it, and leave room for memory outside of the heap.

## How do you find the numbers?

Measure, do not guess:

```bash
kubectl top pods --containers      # needs the metrics-server
```

That is only the moment. For a decision, look at a week in [Prometheus](/en/cloud-devops/prometheus-and-grafana/):

- **Memory:** the highest value of the week, plus about 20–30 % in reserve.
- **CPU request:** what it needs in a normal busy hour. (Many take the 95th percentile.)

Look again after a month. The **Vertical Pod Autoscaler** can do the measuring for you. Let it only recommend at first (`updateMode: "Off"`), and enter the values yourself.

Typically, you find pods that reserve ten times as much as they use. This is the simplest way to a smaller bill.

## Without requests

A pod without requests and limits belongs to the class `BestEffort`: when a node runs out of memory, it is thrown out **first**. With requests smaller than limits, it is `Burstable`. If both are the same for CPU and memory, `Guaranteed`, and it goes last.

So that nobody forgets, a `LimitRange` can set default values in each namespace, and a `ResourceQuota` an upper limit for the whole team.

## More pods with more load

The **Horizontal Pod Autoscaler** (HPA) changes the number of pods:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: shop }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: shop }
  minReplicas: 2
  maxReplicas: 6
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: { type: Utilization, averageUtilization: 70 }
```

The calculation is simple:

```text
new number = current number × (current value ÷ target), rounded up
```

70 % refers to the **request**, and not to the node. Without a CPU request, the HPA cannot calculate anything at all.

We put a load on the shop, and looked every 11 seconds:

```text
cpu: <unknown>/70%   2 pods   24 s
cpu: <unknown>/70%   2 pods   35 s
cpu: 359%/70%        2 pods   46 s
cpu: 359%/70%        2 pods   58 s
cpu: 348%/70%        4 pods   69 s
```

Two things can be seen here. First: **it takes time.** From the load to the first new pods, about a minute passed in this fresh cluster, and these must then start. Against a sudden rush, the HPA comes too late. That is why `minReplicas` needs a reserve. Second: by the formula, it would have been 2 × 359 ÷ 70 = 11, so 6 (the maximum). But the HPA climbs in steps, normally at most to double the number at a time (or to 4, if that is more), so that a short peak does not get out of hand.

Going down, it waits: only when 5 minutes have been quiet does it remove pods. Otherwise it would go up and down constantly.

### Is CPU the right signal?

Only if your program calculates. If it is mostly waiting for a database, the CPU stays at 10 %, while the requests are piling up. Then take something better: requests per second for each pod, or the length of a [queue](/en/backend/background-jobs-and-queues/). For queues, **KEDA** is popular, and can go down to zero pods.

And ask what happens **behind** it: 30 pods with 20 connections each are 600 connections. Your [database](/en/databases/connection-pools/) may manage 100. Then scaling does not help, but breaks it.

## More nodes

If there is no more room, the new pods stay `Pending`. For this there is the **Cluster Autoscaler** or **Karpenter**: they order new nodes from the cloud and give them back when they are empty. This takes minutes, and not seconds.

```mermaid title="Two loops, one behind the other"
flowchart LR
  L["More load"] --> H["HPA: more pods"] --> P{"Room on<br/>the nodes?"}
  P -- "yes" --> R["Pods are running<br/>(seconds)"]
  P -- "no" --> N["New node<br/>(minutes)"] --> R
```

## So that not everything is on one node

Three pods on the same node are no safety. In our test, two of three landed on one. Say what you want:

```yaml
topologySpreadConstraints:
  - maxSkew: 1
    topologyKey: topology.kubernetes.io/zone
    whenUnsatisfiable: ScheduleAnyway
    labelSelector: { matchLabels: { app: shop } }
```

And a **PodDisruptionBudget** says how many must remain when nodes are updated:

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata: { name: shop }
spec: { minAvailable: 2, selector: { matchLabels: { app: shop } } }
```

With only 2 replicas, `minAvailable: 2` would mean that **no** node could ever be emptied. It must leave room for at least one.

## Common mistakes

- **Copying numbers from another project.**
- **A tight CPU limit, and wondering about slow answers.**
- **Raising the limit again and again**, although there is a leak.
- **An HPA with a CPU target for a program that waits.**
- **`replicas` in the file as well as an HPA.** With every `apply`, the number jumps back. Leave it out of the file.

## Summary

- Requests decide about the room, limits about the maximum.
- Too little CPU makes it slow, too little memory kills it.
- Memory: request = limit. CPU: a request, usually without a limit.
- The HPA follows a signal, with a delay. Choose the signal that suits, and keep a reserve.
- Measure for a week, instead of guessing.

## Check yourself

> [!QUESTION] A pod is restarted several times a day, exit code 137, and nothing in the log. What is it?
>
> - [ ] The liveness probe has the wrong port
> - [x] It uses more memory than its limit allows
> - [ ] The CPU limit is too small
>
> With too much memory, the process is killed at once. With too little CPU, it would only be slow.

> [!QUESTION] All nodes have only 15 % CPU load, and yet a new pod stays `Pending` because of "Insufficient cpu". Why?
>
> - [x] The requests of the other pods have already reserved everything
> - [ ] The display is wrong
> - [ ] Pods may only use 15 %
>
> The scheduler counts reservations, and not the use. Measure and lower requests that are too high.

> [!QUESTION] An HPA has the target 50 %. 4 pods are running, with 100 % on average. How many does it want?
>
> - [ ] 5
> - [ ] 6
> - [x] 8
>
> 4 × 100 ÷ 50 = 8. With double the number, each has only half as much to do.

> [!QUESTION] Your app is slow because the database is overloaded. The HPA starts 20 more pods. What happens?
>
> - [ ] The app becomes fast
> - [x] The database gets even more connections, and it becomes worse
> - [ ] Nothing, the HPA notices this
>
> More pods only help if the pods are the bottleneck. First find out where the time goes.

**Next:** five YAML files for test, five for production, and they are nearly the same. [Helm and Kustomize](/en/cloud-devops/helm-and-kustomize/) help.

**Read more:** Kubernetes on the [Horizontal Pod Autoscaler](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/).
