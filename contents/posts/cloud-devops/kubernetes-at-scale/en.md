---
title: "Many Clusters, Many Teams: Kubernetes at Scale"
description: "One large cluster for everybody, or one for each team? Both can hurt. How to divide, how to keep twelve clusters the same, and how to survive three updates a year."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud-devops, kubernetes, platform-engineering, architecture]
draft: true
---

It began with one cluster. Then team B wanted its own, because team A had brought everything down with a faulty job. Then one for testing, one for Europe, one "only for a short time" for the trade fair. Now there are twelve. Four of them run a version that is no longer supported, and nobody knows what the one with the trade fair is still doing.

The other company has only one, very large. On the day of the update, 60 teams hold their breath.

Both have the same question to answer: **what may fail together?**

## One, a few, or many?

| | One large one | Many small ones |
|---|---|---|
| Failure or bad update | Hits everybody | Hits one part |
| Separation of teams | Soft, by rules | Hard |
| Costs | Well used | Each has a basic load and reserves |
| Updates | One, with great risk | Many, each with a small one |
| Effort | Small | Only bearable with automation |

For most companies, it comes down to **a few**, divided along lines where a separation is really needed:

1. **Test and production.** Always. This is the first and most important cut.
2. **Regions**, if you need them for customers or for reliability.
3. **Different trust:** foreign code, payment data, strict rules. ([Secure Multi-Tenant Systems](/en/security/multi-tenant-systems/))
4. **Different needs:** GPUs, very large batch jobs.
5. **Two of the same kind in production**, if the service has to survive the failure or the update of a cluster.

"One per team" is not on the list. For this, there are namespaces, and they are nearly free.

## Sharing a cluster

Kubernetes is not made for teams that do not trust each other. But for colleagues, it works well if **every** team gets this:

- A **namespace** per service or team and environment
- **Rights** only in there, via groups from the company's directory
- A **quota**, so that nobody takes everything
- Default **limits** for containers without any
- A **network rule** that first forbids everything from outside, and then allows single things
- The **security level** *restricted* or at least *baseline* (Pod Security Admission)

```yaml title="team-checkout.yml"
apiVersion: v1
kind: Namespace
metadata:
  name: checkout
  labels:
    owner: team-checkout
    pod-security.kubernetes.io/enforce: restricted
---
apiVersion: v1
kind: ResourceQuota
metadata: { name: quota, namespace: checkout }
spec:
  hard: { requests.cpu: "20", requests.memory: 64Gi, limits.memory: 96Gi, pods: "100" }
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: only-from-own-namespace, namespace: checkout }
spec:
  podSelector: {}
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: {} }]
```

This comes from **one** template, when somebody creates a team, and not from a wiki page.

What namespaces do **not** separate: the nodes, the kernel, the API server, and everything that exists only once in the cluster, above all the *custom resource definitions* (CRDs). If team A needs version 1 of an operator and team B version 2, that does not work in the same cluster. This is the most common technical reason for a second one. (Virtual clusters are a way in between: each team has its own API server, on shared nodes.)

> [!NOTE]
> A network rule only has an effect if the network plugin of the cluster supports it. Without support, it is accepted and does **nothing**. Test it: a pod in another namespace must not get through.

## Twelve that are the same

With more than two clusters, there is an iron rule: **nobody changes anything by hand.** Each one is described in Git, and a tool such as Argo CD or Flux makes sure that it is so. ([GitOps](/en/cloud-devops/gitops/))

```text
platform/
├─ base/                 what every cluster has
│  ├─ ingress/  cert-manager/  monitoring/  policies/
├─ classes/
│  ├─ production/        more replicas, stricter rules
│  └─ test/
└─ clusters/
   ├─ prod-eu-1.yml      class: production, region: eu, version: 1.38
   ├─ prod-eu-2.yml
   └─ test-1.yml
```

`clusters/` should contain almost nothing. Every speciality there is a reason why one day something works in one and not in the other. Keep a list of the differences, and make it shorter.

A test that shows a lot: **set up a completely new cluster**, only from Git. How long does it take, and what do you have to do by hand? If this takes under an hour or two, then clusters are replaceable, and many problems get smaller: a damaged one is replaced instead of repaired.

## Updates

Kubernetes publishes about three versions a year, and each is supported for around 14 months. Many providers offer longer support, for a price. So you will update at least once a year, better two or three times. Whoever skips it has to go through several versions one after another, since jumping is not possible for the control plane.

So that it becomes boring:

1. **Look for what falls away.** Every version removes old APIs. There are tools that search for them in your files and in the cluster. Do this weeks before.
2. **In stages:** test → a small production one → the others, with a few days in between.
3. First the control plane, then the nodes, in groups.
4. The workloads must survive it when their pods are moved: at least two copies, a *PodDisruptionBudget*, a clean stop, a readiness probe. **Check this in advance.** A budget of "0 may be missing" blocks the update of the node for ever.
5. **Add-ons too:** network, ingress, certificates, monitoring. They break more often than Kubernetes itself. Keep a table of which version fits which.

Two ways:

- **In place:** convenient, but the way back is difficult. A control plane usually cannot be set back.
- **A new one beside it**, and move the traffic over: more effort, but you can go back at any time. This only works if services can be in two clusters, and if the data is **outside**.

This is a strong reason to keep databases outside, or in a separate cluster.

## Traffic across several

If a service runs in two clusters, somebody has to distribute it: a global load balancer in front, or DNS. ([Multi-Region](/en/system-design/multi-region/)) Keep the clusters **independent**. If a service in cluster 1 calls one in cluster 2, both must be up, and the separation has gained nothing.

Service meshes can connect clusters. It is impressive, and one more thing that can break everywhere at once. First ask whether you can keep each request in one cluster.

## Limits and costs

A cluster is officially tested up to about 5,000 nodes. In practice, other things bring it down much earlier: controllers that ask for everything every second, hundreds of thousands of objects (often old `Jobs` and `Events`), very large ConfigMaps. Observe the API server: response time and number of requests **per client**.

And costs: many small clusters mean many half-empty nodes. Look at **requested** against **really used**. In many clusters, the requests are several times as high as the use. The greatest saving is almost never a different machine, but honest requests. ([Requests, Limits and Autoscaling](/en/cloud-devops/requests-limits-autoscaling/))

## Do you need it at all?

Three services and five people? A managed container service without a cluster saves you this entire post. Kubernetes is worth it if you have **many** services, and somebody whose job is looking after it. One person is not enough, because of holidays.

## Common mistakes

- **One cluster per team**, without automation.
- **Test and production in the same one.**
- **Small changes by hand**, "only this once".
- **Skipping updates** until it is urgent.
- **Databases in the cluster**, that then cannot be replaced.
- **Network rules that nobody has tested.**

## Summary

- Decide by what may fail together. For most: a few clusters, and namespaces for teams.
- Every team gets rights, a quota, limits, network rules and a security level, from a template.
- All clusters are described in Git, with as few differences as possible.
- Clusters should be replaceable. Practise setting one up from nothing.
- Update several times a year, in stages, and check beforehand that workloads survive the move.

## Check yourself

> [!QUESTION] Eight teams of the same company want to use Kubernetes. What is a good beginning?
>
> - [ ] Eight clusters
> - [x] One for tests and one for production, with a namespace, rights and a quota per team
> - [ ] One for everything, tests included
>
> Colleagues can share. Separating tests and production is the most important cut, and more only comes with a reason.

> [!QUESTION] Two teams need different versions of the same operator with the same CRDs. What does this mean?
>
> - [x] They do not fit in the same cluster, as CRDs exist only once
> - [ ] Separate namespaces solve it
> - [ ] It is not a problem
>
> A namespace does not separate what belongs to the whole cluster. One of the two has to adapt, or you need a second cluster.

> [!QUESTION] A node update has been hanging for hours. What is a frequent reason?
>
> - [ ] Too little memory in the API server
> - [ ] Too many namespaces
> - [x] A PodDisruptionBudget that does not allow a single pod to be missing
>
> The node may not be emptied, because one copy would be missing. Two copies and a budget of "one may be missing" solve it.

> [!QUESTION] How do you notice that your clusters are really described in Git?
>
> - [ ] The repository is large
> - [x] You can set up a new one from it in a short time, without steps by hand
> - [ ] Argo CD shows green
>
> Green only means that what is in Git is there. Whether everything is in Git is shown when you begin from nothing.

**Next:** clusters lie in accounts and networks. Who arranges those? [Landing Zones: Organise Accounts and Networks](/en/cloud-devops/landing-zones/).

**Read more:** [Multi-tenancy](https://kubernetes.io/docs/concepts/security/multi-tenancy/) in the Kubernetes documentation, on all the degrees of separation.
