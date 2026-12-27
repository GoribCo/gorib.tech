---
title: "Kubernetes Networking: Services, Gateway API and Network Policies"
description: "How pods find each other by name, how requests come in from outside, and how you make sure that not everybody can talk to the database. With tested examples."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, kubernetes, networking, security]
draft: true
---

The shop calls `http://payments`, and it works. Why? Nobody has entered an address anywhere. From the internet, on the other hand, nobody reaches the shop. And what is worse: every pod in the cluster can talk to the database, even the small test tool from last year.

These are the three questions of networking in Kubernetes: **inside**, **from outside**, and **who may talk to whom**.

You need [Kubernetes Basics](/en/cloud-devops/kubernetes-basics/), and [HTTP for Backend Developers](/en/backend/http-for-backend-developers/) does no harm.

## The basic rule

Every pod has its own IP address, and every pod can reach every other, also on another node. A network plugin (**CNI**), such as Cilium or Calico, takes care of that. For you, the whole cluster looks like one flat network.

## Inside: Services

A Service gives a changing group of pods a fixed name:

```yaml
apiVersion: v1
kind: Service
metadata: { name: shop }
spec:
  selector: { app: shop }
  ports: [{ port: 80, targetPort: 3000 }]
```

- `port`: on which one others call it. `targetPort`: on which one your program listens.
- The full name is `shop.my-namespace.svc.cluster.local`. In the same namespace, `shop` is enough, and in another, `shop.my-namespace`.

Why does the short name work? Each pod has a list of endings that are tried out:

```text title="/etc/resolv.conf in a pod"
search t2.svc.cluster.local svc.cluster.local cluster.local
nameserver 10.96.0.10
```

If "nothing arrives", ask in this order:

```bash
kubectl get endpointslices -l kubernetes.io/service-name=shop   # are there pods behind it?
kubectl exec web -- wget -qO- -T 3 http://shop                  # can others reach it?
```

If the list is empty, the labels do not match, or no pod is **ready**. This is the reason in most cases.

| Type | For |
|---|---|
| `ClusterIP` (default) | Only inside the cluster |
| `NodePort` | A port on each node. For experiments |
| `LoadBalancer` | The cloud creates a load balancer with a public address. **Each one costs money** |
| Headless (`clusterIP: None`) | No common address, but the list of the pods. For databases |

> [!NOTE]
> A Service distributes **connections**, and not requests. With HTTP/2 or gRPC, one connection stays open for a long time, so everything lands on the same pod. Then you need a proxy that understands HTTP, or distribution in the client.

## From outside: the Gateway API

One load balancer per service would be expensive. Better is **one** entrance that distributes by name and path. For this, there was `Ingress` for years. It still works, but is no longer being developed. Its successor is the **Gateway API**.

> [!WARNING]
> The most widespread Ingress program, `ingress-nginx`, was retired in 2026: no more updates, not even for security holes. If a guide recommends installing it, the guide is old. New clusters should use an implementation of the Gateway API, such as Envoy Gateway, Cilium, Istio, Traefik, or that of your cloud.

The Gateway API divides the work between two roles:

```mermaid title="One team runs the door, the others run their own way"
flowchart LR
  I["Internet"] --> G["Gateway<br/>(platform team:<br/>port, certificate)"]
  G --> R1["HTTPRoute 'shop'<br/>(team shop)"] --> S1["Service shop"]
  G --> R2["HTTPRoute 'blog'<br/>(team blog)"] --> S2["Service blog"]
```

```yaml title="The door"
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata: { name: public }
spec:
  gatewayClassName: eg
  listeners:
    - name: https
      protocol: HTTPS
      port: 443
      tls: { certificateRefs: [{ name: shop-example-com }] }
```

```yaml title="The way of the shop"
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: shop }
spec:
  parentRefs: [{ name: public }]
  hostnames: [shop.example.com]
  rules:
    - matches: [{ path: { type: PathPrefix, value: /api } }]
      backendRefs: [{ name: shop-api, port: 80 }]
    - backendRefs: [{ name: shop-web, port: 80 }]
```

We tested it with Envoy Gateway (without the certificate, on port 80). A route can also divide by **weight**: 95 % to the old version, and 5 % to the new. Of 600 requests, exactly 30 went to the new one. What that is good for is shown in [Canary Releases](/en/cloud-devops/canary-and-feature-flags/).

For the certificates, there is `cert-manager`: it fetches them from Let's Encrypt and renews them in time.

If something does not work: `kubectl describe httproute shop`. At the bottom, under `Conditions`, it says whether the gateway has accepted the route and found the services.

## Who may talk to whom? Network policies

Without rules, everybody may talk to everybody. If an attacker gets into one pod, the whole network is open to them. With a **NetworkPolicy**, you close it:

```yaml title="Only the website may talk to the shop"
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: shop-only-from-web }
spec:
  podSelector: { matchLabels: { app: shop } }     # whom it protects
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: web } } }]
      ports: [{ port: 3000 }]
```

Before and after, tested with two pods, `web` and `other`:

```text
before   web: Hello from shop-6cf9ff7f57-tks4d     other: Hello from shop-6cf9ff7f57-s6g96
after    web: Hello from shop-6cf9ff7f57-s6g96     other: (no answer)
```

Three rules that you have to know:

1. **As soon as one policy applies to a pod, everything that is not allowed is forbidden** (in the direction that it names).
2. Policies only ever **allow**. Several are added together, and there is no "forbid" in the normal ones.
3. The port is that of the **pod** (3000), and not that of the Service (80).

A good beginning for each namespace: forbid everything that comes in, and then allow what is necessary.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: nothing-comes-in }
spec: { podSelector: {}, policyTypes: [Ingress] }
```

If you also close the way **out** (`Egress`), do not forget DNS (port 53), otherwise no pod finds a name any more. That is the most frequent mistake here, and it looks like a completely different problem.

> [!WARNING]
> Not every network plugin enforces policies. If yours cannot do it, Kubernetes accepts the file without an error, and **nothing happens**. So test every rule as above: one that may, and one that may not.

## A service mesh?

A mesh (Istio, Linkerd) adds more: encryption between all the pods, rules by identity instead of by address, repetitions, measurements. That is powerful, and one more system that you must understand and operate. Begin without one. If you only want encryption, look at what your network plugin can do.

## When something does not get through

From the inside to the outside:

1. Does the program answer in the pod? `kubectl exec shop-… -- wget -qO- localhost:3000`
2. Does it listen on `0.0.0.0`, and not only on `127.0.0.1`?
3. Does the Service have pods? (`endpointslices`)
4. Does it answer from another pod?
5. Does a policy forbid it?
6. Has the route been accepted? Is the hostname right?
7. Does the domain point to the load balancer?

At the first step that fails, you have found the place.

## Common mistakes

- **Mixing up `port` and `targetPort`.**
- **A program that listens only on `localhost`.**
- **A `LoadBalancer` for every service.**
- **Closing the way out without allowing DNS.**
- **Writing policies and never testing whether they work.**

## Summary

- Pods reach each other directly. Services give them a fixed name.
- An empty list of endpoints means: labels are wrong, or nobody is ready.
- From outside, requests come through the Gateway API: a Gateway as the door, HTTPRoutes as the ways.
- Without a NetworkPolicy, everybody may talk to everybody.
- Look for mistakes from the pod outwards.

## Check yourself

> [!QUESTION] The Service `shop` does not answer, and its endpoint list is empty. What do you check?
>
> - [x] Whether the labels match, and whether the pods are ready
> - [ ] Whether the domain has been paid for
> - [ ] Whether the node has enough disk space
>
> A Service only sends to pods that match its selector and whose readiness probe is satisfied.

> [!QUESTION] You create a policy that allows `web` to reach the shop. What about the pod `other`?
>
> - [ ] It may do so as before
> - [ ] It may only read
> - [x] It gets no answer any more
>
> As soon as a policy applies to a pod, only what is allowed goes through. `other` is mentioned nowhere.

> [!QUESTION] A new cluster is being built. What do you use for requests from outside?
>
> - [ ] `ingress-nginx`, as most guides describe
> - [x] An implementation of the Gateway API
> - [ ] A NodePort for each service
>
> `ingress-nginx` no longer gets security updates. The Gateway API is the successor of Ingress.

> [!QUESTION] After an `Egress` policy, nothing works any more: "name could not be resolved". What did you forget?
>
> - [ ] The port of the Service
> - [ ] The certificate
> - [x] To allow DNS on port 53
>
> Without DNS, the pod cannot turn `payments` into an address. This affects every connection by name.

**Next:** where do passwords and data belong, if pods are disposable? [Configuration, Storage and Secrets](/en/cloud-devops/kubernetes-config-and-storage/).

**Read more:** the documentation of the [Gateway API](https://gateway-api.sigs.k8s.io/).
