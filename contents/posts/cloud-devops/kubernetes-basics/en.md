---
title: "Kubernetes Basics: Pods, Deployments and Services"
description: "You say what should run, and Kubernetes keeps it that way. Start a cluster on your computer, delete a running program on purpose, and release without a single failed request."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, kubernetes, containers, deployment]
draft: true
---

Your container runs on one server. Then it crashes at night, and nobody starts it again. Or the server needs an update. Or one server is no longer enough, and you copy commands to three machines and forget something on the second.

**Kubernetes** takes over this work. You write down: "Three copies of this program should always be running." Kubernetes looks again and again at whether this is true, and repairs it if not. That is the whole idea. Everything else is details.

You need [Docker](/en/cloud-devops/docker-basics/) and, best of all, some [YAML](/en/cloud-devops/docker-compose/) that you have already written.

## Do you need it?

Often not. For one app with a few thousand users, a server with Docker Compose or a service of the cloud that runs containers for you is enough, and much less work. Kubernetes is worth it with many services, several teams, or when you need its possibilities. But you should understand it, because you will meet it.

## A cluster on your computer

`kind` starts a whole cluster in Docker containers.

```bash
brew install kind kubectl            # or see kind.sigs.k8s.io
kind create cluster --name lab
kubectl get nodes
```

A cluster consists of a **control plane**, which decides, and **nodes**, which do the work. With `kubectl`, you talk to the control plane.

```mermaid title="You say what you want, Kubernetes takes care of it"
flowchart LR
  Y["You: 3 copies"] --> A["Control plane:<br/>compares wish and reality"]
  A --> N1["Node 1:<br/>pod, pod"]
  A --> N2["Node 2:<br/>pod"]
  N1 -. "state" .-> A
  N2 -. "state" .-> A
```

## Three words

- **Pod:** the smallest unit. Usually one container, with its own IP address. Pods are **disposable**: they come and go, and with each new one, the name and address change.
- **Deployment:** "I want 3 of these pods, in this version." It replaces what is missing and carries out updates.
- **Service:** a fixed name and address in front of the pods that change.

## Your first app

The program answers on port 3000 with its name and its version, and has two extra addresses, `/healthz` and `/readyz`. Build it as `shop:1`, and bring it into the cluster with `kind load docker-image shop:1 --name lab`.

```yaml title="shop.yaml"
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 3
  selector:
    matchLabels: { app: shop }
  template:                          # this is what each pod looks like
    metadata:
      labels: { app: shop }
    spec:
      containers:
        - name: shop
          image: shop:1
          ports: [{ containerPort: 3000 }]
          env: [{ name: VERSION, value: "1" }]
          lifecycle:
            preStop: { sleep: { seconds: 5 } }
          readinessProbe:
            httpGet: { path: /readyz, port: 3000 }
            periodSeconds: 2
          resources:
            requests: { cpu: 50m, memory: 64Mi }
            limits: { memory: 128Mi }
---
apiVersion: v1
kind: Service
metadata:
  name: shop
spec:
  selector: { app: shop }
  ports: [{ port: 80, targetPort: 3000 }]
```

```bash
kubectl apply -f shop.yaml
kubectl get pods -o wide
kubectl port-forward service/shop 8080:80     # then open localhost:8080
```

What holds it all together are the **labels**. The Deployment and the Service both look for pods with `app: shop`. A typing mistake there is the most frequent reason why "nothing arrives".

## Delete one on purpose

```bash
kubectl delete pod shop-6cf9ff7f57-fqpkl
kubectl get pods
```

In our test, one second later:

```text
shop-6cf9ff7f57-fqpkl   0/1   Completed           0     10s
shop-6cf9ff7f57-mccrs   0/1   ContainerCreating   0     2s
shop-6cf9ff7f57-n5twl   1/1   Running             0     10s
shop-6cf9ff7f57-zcr8q   1/1   Running             0     10s
```

The replacement was already being created. Nobody gave an order. The wish was 3, the reality 2, so something was done. If a whole node fails, the same thing happens, only later: it takes some minutes until Kubernetes gives it up.

So from now on, you never change a pod. You change the **wish**.

## A new version

Change `image` or `VERSION` in the file, and run `kubectl apply` again:

```bash
kubectl rollout status deployment/shop
kubectl rollout undo deployment/shop          # and back
```

Kubernetes starts new pods, waits until they are **ready**, and only then takes away old ones. If the new one never becomes ready, the update stops, and the old ones keep running.

### The 80 failed requests

We sent requests all the time while an update was running. The result of the first attempt:

```text
{ n: 1089, bad: 80, v: { '1': 859, '2': 148 } }
```

80 failed, although "everything was done right". The reason: when a pod is to end, two things happen **at the same time**. The program gets the signal `SIGTERM`, and the Service learns that it should send nothing more there. The program was faster. For a moment, requests still arrived at a door that was already locked.

The remedy is the line with `preStop`: first wait for 5 seconds, and only then send the signal. The second attempt:

```text
{ n: 1122, bad: 0, v: { '1': 325, '2': 797 } }
```

Two things belong to a release without failures: **`preStop`** (or a program that waits itself), and a program that finishes running requests at `SIGTERM`. More on this in [Zero-Downtime Deployments](/en/cloud-devops/zero-downtime-deployments/).

## Two questions to your program

| Probe | Question | If no |
|---|---|---|
| `readinessProbe` | Can you take requests right now? | The pod gets none, but keeps running |
| `livenessProbe` | Are you stuck beyond help? | The container is **restarted** |

A readiness probe is nearly always useful. Take care with the liveness probe: if it asks the database, and the database is slow, Kubernetes restarts **all** your pods at once, and makes a small problem into a large one. It should only check whether the program itself still answers. If you are not sure, leave it out.

(For programs that start slowly, there is also the `startupProbe`.)

## The most important commands

```bash
kubectl get pods,svc,deploy
kubectl describe pod NAME          # events at the end: read these first
kubectl logs NAME -f
kubectl logs NAME --previous       # what the crashed one said
kubectl exec -it NAME -- sh
kubectl diff -f shop.yaml          # what would change?
kubectl explain deployment.spec    # documentation in the terminal
```

And `kubectl config current-context`. Look at it **before** you delete something, so that you do not hit production.

**Namespaces** divide a cluster into areas: `kubectl -n shop-test get pods`. They are for order and rights, and are not a wall by themselves.

## Only with files

You can create everything with commands too. Do not do that in earnest, because nobody knows later what runs there and why. Files in Git, with a review. How they get into the cluster by themselves is shown in [GitOps](/en/cloud-devops/gitops/).

Tidy up: `kind delete cluster --name lab`.

## Common mistakes

- **The tag `latest`.** Nobody knows which version is running, and `undo` brings nothing back. Use a version or the commit.
- **Labels that do not match.**
- **One replica, and expecting no interruption.**
- **No `requests`.** Why that is dangerous: [Requests, Limits and Autoscaling](/en/cloud-devops/requests-limits-autoscaling/).
- **A pod without a Deployment.** Nobody replaces it when it dies.

## Summary

- You describe the wish, and Kubernetes compares it with reality again and again.
- A pod is disposable, a Deployment keeps the number, a Service gives a fixed name.
- Labels connect the parts.
- For updates without failures, you need a readiness probe, `preStop` and a clean ending.
- Kubernetes is a lot of work. Take it when you need it.

## Check yourself

> [!QUESTION] You delete one of three pods of a Deployment. What happens?
>
> - [ ] From now on, two are running
> - [x] Kubernetes creates a new one, with a new name
> - [ ] The Deployment is deleted too
>
> The wish is still 3. For two pods, you change `replicas`, and not the pods.

> [!QUESTION] Why does nobody use the IP address of a pod directly?
>
> - [ ] It is secret
> - [ ] It is too long
> - [x] It changes with every new pod
>
> That is what the Service is for: a name that stays, in front of pods that come and go.

> [!QUESTION] The database is slow, and all your pods are being restarted. What is probably the reason?
>
> - [x] The liveness probe asks the database
> - [ ] There are too few nodes
> - [ ] The Service has the wrong port
>
> A restart does not help against a slow database. The liveness probe should only check the program itself.

> [!QUESTION] During an update, some requests fail, although new pods are there in time. What is missing?
>
> - [ ] More replicas
> - [x] A short wait before the program ends
> - [ ] A second Service
>
> The message "send nothing more there" takes a moment. With `preStop`, the old pod still answers for that long.

**Next:** how does a request from the internet find its way to a pod? [Kubernetes Networking](/en/cloud-devops/kubernetes-networking/).

**Read more:** Kubernetes on the [life of a pod](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/).
