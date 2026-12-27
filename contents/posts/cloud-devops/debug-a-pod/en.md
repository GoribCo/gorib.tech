---
title: "Find Out Why a Pod Does Not Start"
description: "Pending, ImagePullBackOff, CrashLoopBackOff, OOMKilled: every status points to a different place. Six pods broken on purpose, with their real messages and the way to the cause."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, kubernetes, debugging, containers]
draft: true
---

It is 17:30. `kubectl get pods` shows `CrashLoopBackOff`. You restart it. Again. You delete it. Again. Somebody in the chat suggests: "Increase the memory?"

Stop. Kubernetes nearly always tells you what is wrong. You only have to know **where to look**, and that depends on the word under `STATUS`.

We have broken six pods on purpose, so that you see the real messages:

```text
NAME              READY   STATUS                       RESTARTS      AGE
too-big           0/1     Pending                      0             33s
wrong-image       0/1     ErrImagePull                 0             33s
no-config         0/1     CreateContainerConfigError   0             33s
crashes           0/1     Error                        2 (29s ago)   33s
too-much-memory   0/1     OOMKilled                    2 (28s ago)   33s
not-ready         0/1     Running                      0             33s
```

You need [Kubernetes Basics](/en/cloud-devops/kubernetes-basics/).

## A pod's way

```mermaid title="Where it stops tells you where to look"
flowchart LR
  A["Find a node"] --> B["Fetch the image"] --> C["Prepare settings<br/>and storage"] --> D["Start"] --> E["Keep running"] --> F["Ready"]
  A -.-> A1["Pending"]
  B -.-> B1["ImagePullBackOff"]
  C -.-> C1["CreateContainer-<br/>ConfigError"]
  D -.-> D1["CrashLoopBackOff"]
  E -.-> E1["OOMKilled"]
  F -.-> F1["Running, 0/1"]
```

Two commands answer nearly everything:

- Before the start: `kubectl describe pod NAME`, and there **the events at the bottom**.
- After the start: `kubectl logs NAME --previous`, so the last words of the crashed one.

## 1. Pending: there is no place

```text
Warning  FailedScheduling  0/3 nodes are available: 1 node(s) had untolerated taint(s), 2 Insufficient cpu.
```

Read it like a sentence: three nodes; one is reserved (the control plane), and two do not have enough CPU. Our pod asked for 64 cores.

Possible reasons: the `requests` are too large, the cluster is full, a rule for the place (`nodeSelector`, taints) fits nowhere, or the storage (PVC) cannot be created. In the last case, `kubectl describe pvc` helps.

Remember that it is about the **reserved**, and not the used. See [Requests and Limits](/en/cloud-devops/requests-limits-autoscaling/).

## 2. ErrImagePull, ImagePullBackOff: the image does not come

```text
Warning  Failed  Failed to pull image "node:26-alpin": … not found
```

`alpin` instead of `alpine`. The other reasons: the version was never pushed, the registry needs a login (`imagePullSecrets`), or the image exists only for another processor (`no match for platform`: built on a Mac with ARM, and the server is x86).

`BackOff` means: Kubernetes tries again, but with growing pauses. After you have repaired it, you may wait for up to five minutes, or delete the pod.

## 3. CreateContainerConfigError: something is missing

```text
Warning  Failed  Error: configmap "shop-config" not found
```

The ConfigMap or the Secret does not exist, is in another **namespace**, or lacks the key. This often happens in a new environment, where somebody once created the Secret by hand.

## 4. CrashLoopBackOff: it starts and ends again

`CrashLoopBackOff` is not a reason, but means only: "It keeps ending, and I am waiting before the next attempt." The reason is in the log of the **last** attempt:

```bash
kubectl logs crashes --previous
```

```text
connecting
Error: DATABASE_URL is missing
```

Without `--previous`, you may see the new attempt, which has not said anything yet.

If the log is empty, look at the exit code (`kubectl describe pod`, `Last State`):

| Code | Meaning |
|---|---|
| 0 | The program was **finished**. A Deployment expects one that keeps running |
| 1 | An error of its own: read the log |
| 126, 127 | The command cannot be executed, or does not exist |
| 137 | Killed (128 + 9), usually because of memory |
| 139 | Access to forbidden memory |
| 143 | Ended politely (128 + 15), often after a failed liveness probe |

With 143 and 137, also look for `Liveness probe failed` in the events. Then it is not the program that is broken, but the check is too strict, or it starts too early.

## 5. OOMKilled: too much memory

Exit code 137 and `Reason: OOMKilled`. There is nothing in the log. The two questions: limit too small, or a [leak](/en/programming/memory-stack-heap-gc/)? Look at the course of the memory: a high, straight line speaks for the limit, and a slope for a leak.

## 6. Running, but 0/1

The most treacherous one, because "Running" looks good:

```text
Warning  Unhealthy  Readiness probe failed: Get "http://10.244.1.7:8080/readyz":
         dial tcp 10.244.1.7:8080: connect: connection refused
```

The program is running, but listens on 3000, and the check asks 8080. As long as the check fails, the pod gets **no** requests, and a release hangs. Other reasons: the program listens only on `127.0.0.1`, it is still starting, or the check asks for a database that is gone.

## If the log is silent

Go in:

```bash
kubectl exec -it NAME -- sh
```

If there is no shell in the image (which is [good](/en/security/container-security/)), or if the container crashes at once, attach a second one with tools:

```bash
kubectl debug -it NAME --image=busybox:1.37 --target=shop
```

It sees the processes and the network of the first one. Or make a copy with another command, so that it does not crash and you can look around:

```bash
kubectl debug NAME -it --copy-to=lab --container=shop -- sh
```

Delete the copy afterwards.

## The order of questions

1. **Which status?** That gives you the place.
2. **What do the events say?** `kubectl events --for pod/NAME`, sorted by time.
3. **What did it say last?** `logs --previous`
4. **What has changed?** `kubectl rollout history deployment/shop`. If it worked an hour ago, then the answer is in the last change.
5. **Only this one, or all?** All pods on one node: the node. All pods of a version: the version. Everything everywhere: something shared, such as DNS or the database.

If users are affected, **first go back** (`kubectl rollout undo`), and look for the reason afterwards. The broken pod can still be looked at in test.

> [!NOTE]
> Events disappear after about an hour. If you want to know in the morning what happened at night, you have to collect them, just like the logs.

## So that it happens less often

- In the CI: check the YAML against the version of the cluster, and start the image once.
- Let the program check its settings at the start, and end with a **clear** sentence. `DATABASE_URL is missing` saves an hour, compared with `undefined is not a function`.
- `kubectl rollout status` with a time limit in the pipeline. Then the release turns red, instead of hanging silently.

## Common mistakes

- **Deleting the pod**, and with it the traces, before you have read the log.
- **Restarting and hoping.**
- **Increasing the memory for every error.**
- **Looking in the wrong namespace** or the wrong cluster.
- **Reading only the first line.** The reason is usually in the last one.

## Summary

- The status tells you at which step it stops.
- Before the start: events. After the start: the log of the last attempt.
- `CrashLoopBackOff` is a consequence. The reason is in the log or in the exit code.
- `Running` with `0/1` means: the readiness probe fails.
- Do users notice it? First go back, then investigate.

## Check yourself

> [!QUESTION] A pod shows `CrashLoopBackOff`. What is your first command?
>
> - [ ] `kubectl delete pod`
> - [x] `kubectl logs NAME --previous`
> - [ ] `kubectl top nodes`
>
> The last attempt said why it ended. Deleting removes exactly this trace.

> [!QUESTION] `ImagePullBackOff`, only in the new cluster. The same file works in the old one. What is likely?
>
> - [ ] The program has a bug
> - [ ] There is too little memory
> - [x] The new cluster has no login for the registry
>
> The image has not even been fetched, so the program does not play a role yet. The name is evidently right, so the access remains.

> [!QUESTION] The pod is `Running`, `0/1`, and the release does not go on. What do you check?
>
> - [x] The path and the port of the readiness probe
> - [ ] The size of the node
> - [ ] The name of the image
>
> It runs but does not count as ready. The events say what the check got as an answer.

> [!QUESTION] A container always ends after 3 seconds with code 0, and starts again. What is wrong?
>
> - [ ] Too little memory
> - [x] The program is simply finished, but a Deployment expects one that keeps running
> - [ ] The Secret is missing
>
> Code 0 means success. For tasks that end, there are `Job` and `CronJob`.

**Next:** the cluster itself was created by somebody too. How does a team work on that together? [Terraform State, Modules and Reviews](/en/cloud-devops/terraform-in-a-team/).

**Read more:** Kubernetes on [debugging applications](https://kubernetes.io/docs/tasks/debug/debug-application/).
