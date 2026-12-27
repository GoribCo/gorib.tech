---
title: "Service Mesh: When You Need One and When You Do Not"
description: "Encryption, retries and measurements between services, without a line of code in them. How a mesh works with and without sidecars, what it costs, and the simpler solutions that you should try first."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [kubernetes, networking, microservices, platform]
draft: true
---

You have twelve services in five languages. Security wants all connections between them to be encrypted. Operations wants to know which service calls which, and how often it fails. And every team has built its own retries, each a little differently, and two of them wrongly.

You can solve this in twelve programs. Or once, **in the network between them**. That is the idea of a *service mesh*.

It is a good idea. It is also one of the most frequent examples of something that was introduced before it was needed. This post shows both sides. You need [Networking in Kubernetes](/en/cloud-devops/kubernetes-networking/).

## What does a mesh do?

Next to or below each service sits a small program, a **proxy**, through which every connection runs. The service notices nothing. The proxies are controlled from one place.

```mermaid title="The services talk normally, the proxies do the rest"
flowchart LR
  subgraph P1["Pod: orders"]
    A["orders"] --> X["Proxy"]
  end
  subgraph P2["Pod: stock"]
    Y["Proxy"] --> B["stock"]
  end
  X == "encrypted, measured,<br/>with retries" ==> Y
  C["Control plane:<br/>rules, certificates"] -.-> X
  C -.-> Y
```

What you get from it:

- **Encryption with identity (mTLS):** both sides show a certificate. `stock` knows for certain that `orders` is calling, and not just some address. Certificates are renewed automatically.
- **Rules:** "Only `orders` may call `stock`, and only `POST /reserve`."
- **Measurements:** requests, errors and response times for each pair of services, the same for all languages.
- **Traffic:** 5 % to the new version, retries, timeouts, taking broken instances out.

What you do **not** get: it does not know what your service does. Whether an order may be repeated without harm, only you know. A mesh that repeats a `POST` without an [idempotency key](/en/backend/idempotency/) books twice.

## With or without a sidecar

**Sidecar:** each pod gets its own proxy as a second container. That is the classic way. Well understood, but with 500 pods, there are 500 proxies. Each needs memory, has to be updated, and every pod must be restarted for this.

**Without a sidecar:** the work is divided. A small program on each **node** takes over encryption and identity. Only if you need rules for HTTP (paths, retries, division of traffic) is there an additional proxy for the services concerned. With Istio, this is called *ambient mode*.

| | Sidecar | Per node ("ambient") |
|---|---|---|
| Memory | Grows with the pods | Grows with the nodes |
| Update of the mesh | Restart the pods | Pods keep running |
| Separation | Each pod for itself | The node program serves several |
| Only encryption, no HTTP rules | You carry everything all the same | Cheap |

If you begin today, look at the way without a sidecar first. Besides Istio, there is Linkerd, which is deliberately small, and Cilium, which solves much of it in the kernel of the operating system.

## What it looks like

Encryption for a whole namespace, with Istio:

```yaml title="mtls.yaml"
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: only-encrypted
  namespace: shop
spec:
  mtls:
    mode: STRICT
```

Who may call whom:

```yaml title="stock-access.yaml"
apiVersion: security.istio.io/v1
kind: AuthorizationPolicy
metadata:
  name: stock-only-from-orders
  namespace: shop
spec:
  selector:
    matchLabels:
      app: stock
  action: ALLOW
  rules:
    - from:
        - source:
            principals: ["cluster.local/ns/shop/sa/orders"]
```

As soon as there is one `ALLOW` rule for a service, everything else is forbidden. The name at the end is the *service account* of the caller. So each service needs its own, and not all of them `default`.

(Rules about paths and methods need, in ambient mode, the additional HTTP proxy.)

## What does it cost?

- **Time:** each call goes through one or two more programs. Usually less than a few milliseconds. But if one request makes 40 inner calls, it adds up. Measure it.
- **Memory and computing power**, with sidecars in every pod.
- **One more part that can fail.** If the certificates are not renewed, **nobody** talks to anybody any more.
- **Harder searching for faults.** A `503`: is it from the service, or from the proxy? From mine or from the other one?
- **Knowledge.** Somebody has to understand it at 3 o'clock at night. That is the largest item, and it is on no bill.

Count realistically on half to one person who looks after it permanently, including an update every few months.

## Try these first

Most wishes can be fulfilled more simply:

| Wish | Simpler way |
|---|---|
| Not everybody may talk to everybody | [NetworkPolicy](/en/cloud-devops/kubernetes-networking/) in Kubernetes |
| Encryption between the computers | Many network plugins can encrypt between nodes with one setting |
| Measurements and traces | [OpenTelemetry](/en/cloud-devops/opentelemetry-in-practice/) with automatic instrumentation |
| Retries and timeouts | A small shared library, if you have one or two languages |
| Division of traffic for a new version | At the entrance: gateway or [canary releases](/en/cloud-devops/canary-and-feature-flags/) |
| Rules for access from outside | [API gateway](/en/system-design/api-gateway/) |

A NetworkPolicy works with addresses and labels, and does not prove an identity. That is enough for many. If an examination or a contract explicitly demands encryption with identity between **all** services, a mesh is the shortest way.

## When is it worth it?

Say yes if **several** of these are true:

- More than about 20 to 30 services, in more than two or three languages
- Encryption with identity between services is a requirement (payment, health, [zero trust](/en/security/zero-trust/))
- Several teams, and rules are to apply to all of them without each building them
- There is a platform team that runs it

And no if one of these is true:

- Fewer than ten services, or one team
- Kubernetes itself is still new to you
- The real reason is "others have one too"
- You hope that it will repair bad borders between services. It will only make them visible

## Introduce it without a big bang

1. **Write down the goal**, for example "all connections in `payments` are encrypted by March". No goal, no mesh.
2. **One harmless namespace.** Encryption in the mode that also accepts unencrypted connections (`PERMISSIVE`).
3. **Watch** who is still calling unencrypted. There is always something that nobody knew about: an old job, a check by the monitoring.
4. **Then `STRICT`**, namespace by namespace.
5. **Then rules** for access. First record what would be refused, and only then refuse it.
6. Retries and division of traffic last, and only where they are missing.

Practise the bad day as well: what happens if the control plane fails? (Existing connections usually go on, but new pods get no certificates.) How do you get one service out of the mesh quickly?

> [!WARNING]
> Never have retries in two places. If the program tries three times and the mesh three times, then a struggling service gets nine requests instead of one. With a chain of three services, there can be hundreds. Decide on one place.

## Common mistakes

- **Beginning with the mesh, not with a problem.**
- **Switching on everything at once.**
- **`STRICT` on Friday**, without looking at who is still unencrypted.
- **One service account for all.** Then there is no identity.
- **Retries in the mesh for requests that must not be repeated.**
- **Nobody is responsible**, and the update is two years old.

## Summary

- A mesh moves encryption, identity, rules and measurements out of the services into the network.
- With sidecars, each pod has a proxy. Without, a program for each node does the basic work.
- It costs time, memory, and above all knowledge.
- First try NetworkPolicy, OpenTelemetry, a gateway and a shared library.
- If you introduce it, then with a goal, step by step, and with permissive mode first.

## Check yourself

> [!QUESTION] You have six services in one language and one team. Security wants to limit who may talk to whom. What do you take first?
>
> - [ ] A service mesh with sidecars
> - [x] NetworkPolicies in Kubernetes
> - [ ] A new programming language
>
> They are already there, and cost no additional operation. The mesh becomes interesting with proven identity and many services.

> [!QUESTION] What does a mesh **not** know about your services?
>
> - [ ] How many requests fail
> - [ ] Which service calls which
> - [x] Whether a request may be repeated without harm
>
> It only sees connections. Whether a second "book" is dangerous depends on your logic.

> [!QUESTION] The program tries each call up to 3 times, and so does the mesh. How many requests can one call become?
>
> - [x] 9
> - [ ] 6
> - [ ] 3
>
> Each of the three attempts of the program is tried three times by the proxy. This is how an overloaded service gets even more load.

> [!QUESTION] How do you switch on encryption without breaking anything?
>
> - [ ] `STRICT` for the whole cluster at once
> - [x] First accept both and watch who is still calling unencrypted, then `STRICT` step by step
> - [ ] First delete all NetworkPolicies
>
> There is almost always a forgotten caller. You want to find it in a list, and not through a failure.

**Next:** the services are separated and secured. Now the data has to be right across all of them. [Consistency Models](/en/system-design/consistency-models/).

**Read more:** how Istio works [without sidecars](https://istio.io/latest/docs/ambient/architecture/).
