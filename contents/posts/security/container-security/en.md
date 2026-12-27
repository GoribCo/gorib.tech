---
title: "Container Security Basics"
description: "A container is not a small computer but a process on yours. Which settings lock it in, how an image without a shell has no known holes, and rules that nobody can forget."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, containers, kubernetes, devops]
draft: true
---

"It runs in a container, so it is isolated." This sentence is half true, and the wrong half is dangerous.

A container is **not** a virtual machine. It is a normal process on the server, to which the Linux kernel shows only part of the world. All containers share **one** kernel. If one has too many rights, or if the kernel has a hole, a process gets out and is on the server, next to all the others.

So the question is: when an attacker takes over my app, **what can they do then?** Every setting here makes the answer shorter.

You need [Docker](/en/cloud-devops/docker-basics/) and [A Good Dockerfile](/en/cloud-devops/good-dockerfile/). For the second half, [Kubernetes Basics](/en/cloud-devops/kubernetes-basics/).

## A small image

What is not in it cannot be used, and has no holes. We packed the same program with 20 lines on two bases:

| Base | Known holes with a repair |
|---|---|
| `node:26-alpine` | 40 (28 of them in npm, 12 in BusyBox) |
| `gcr.io/distroless/nodejs26-debian13` | 0 |

(Measured with Trivy in December 2026. The number changes every week, but the direction does not.)

```dockerfile
FROM gcr.io/distroless/nodejs26-debian13:nonroot
WORKDIR /app
COPY package.json server.js ./
CMD ["server.js"]
```

"Distroless" means: Node and what it needs, and no shell, no package manager, no `curl`. An attacker who gets in finds no tools. By the way, it was **not smaller**: 258 MB against 259. It is about what is in it, and not about megabytes.

If your app needs packages, install them in a first step, and copy only the result ([multi-stage build](/en/cloud-devops/good-dockerfile/)). For looking inside, there is [`kubectl debug`](/en/cloud-devops/debug-a-pod/).

## Not as root

By default, many images run as root. Root in the container is, without further measures, the **same** user 0 as on the server. If it breaks out, it may do everything.

```dockerfile
USER node
```

In addition, take a fixed number in Kubernetes. And newer clusters can use **user namespaces** (`hostUsers: false`): then root in the container is a powerless user outside.

## Five settings

```yaml title="safe.yaml"
apiVersion: v1
kind: Pod
metadata: { name: safe }
spec:
  automountServiceAccountToken: false
  securityContext:
    runAsNonRoot: true
    runAsUser: 1000
    seccompProfile: { type: RuntimeDefault }
  containers:
    - name: shop
      image: shop:1
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities: { drop: [ALL] }
      volumeMounts: [{ name: tmp, mountPath: /tmp }]
  volumes: [{ name: tmp, emptyDir: { sizeLimit: 100Mi } }]
```

| Setting | Effect |
|---|---|
| `runAsNonRoot` | Does not start as root |
| `allowPrivilegeEscalation: false` | Nobody becomes root later, through `sudo` or the like |
| `capabilities: drop: [ALL]` | Takes away the special rights of the kernel |
| `readOnlyRootFilesystem` | Nobody can place a program or change one |
| `seccompProfile: RuntimeDefault` | Forbids rare, dangerous calls to the kernel |

Tried out from the inside:

```text
$ id
uid=1000(node) gid=1000(node)
$ touch /app/x
touch: /app/x: Read-only file system
$ touch /tmp/x && echo tmp ok
tmp ok
$ grep CapEff /proc/1/status
CapEff: 0000000000000000
```

Our program did not have to be changed for this. Most only need a place to write, for which there is the `emptyDir` at `/tmp`. If something does need a special right (such as `NET_BIND_SERVICE` for ports below 1024), add this **one** back. It is simpler to use port 3000.

`automountServiceAccountToken: false` belongs to it too: otherwise there is an access token for the Kubernetes API in every pod, and most apps never need it.

## Never do this

- **`privileged: true`**: practically root on the server.
- **Mounting `/var/run/docker.sock`:** whoever can talk to it starts any container, with every right.
- **`hostPath: /`**, `hostNetwork`, `hostPID`: windows into the server.
- **Secrets in the image.** Every layer can be read, even if a later one deletes the file.

With Docker alone, the same applies:

```bash
docker run --read-only --tmpfs /tmp --cap-drop ALL \
  --security-opt no-new-privileges --memory 256m --pids-limit 100 \
  -p 127.0.0.1:3000:3000 shop:1
```

Take care with `-p 3000:3000` without an address: Docker opens the port to the whole world, and often goes past the firewall `ufw`.

## A rule, so that nobody forgets it

Nobody remembers seven settings every time. In Kubernetes, one label on the namespace is enough:

```bash
kubectl label namespace shop pod-security.kubernetes.io/enforce=restricted
kubectl -n shop run bad --image=shop:1 --privileged
```

```text
Error from server (Forbidden): pods "bad" is forbidden: violates PodSecurity "restricted:latest":
privileged (container "bad" must not set securityContext.privileged=true),
allowPrivilegeEscalation != false (…), unrestricted capabilities (…),
runAsNonRoot != true (…), seccompProfile (…)
```

The message says exactly what is missing. There are three levels: `privileged` (everything allowed), `baseline` (the worst is forbidden) and `restricted` (as above). To introduce it, begin with `warn=restricted`: then there are only warnings, and nothing breaks.

If you need more ("only images from our registry", "no container without a memory limit"), use Kyverno, or the policies that are built into Kubernetes.

```mermaid title="Several walls, one behind the other"
flowchart LR
  A["Hole in the app"] --> B["No shell,<br/>no tools"] --> C["Not root,<br/>no special rights"] --> D["Nothing can<br/>be written"] --> E["Network policy:<br/>no way on"] --> F["Kernel up to date"]
```

No single wall is perfect. Together, they turn "one hole and everything is gone" into a lot of work, and work makes noise.

## The network and the kernel

- **Forbid by default** who may talk to whom: [Network Policies](/en/cloud-devops/kubernetes-networking/). Also block the metadata address of the cloud (`169.254.169.254`), if the pods do not need it. Keys can be fetched there.
- **Update the servers.** Nothing in the image protects against a hole in the kernel. With managed clusters, let the nodes be replaced automatically.
- **Do you run code from strangers** (from customers, or from an AI)? Then a normal container is **not enough**. For this, there are gVisor and small virtual machines (Kata, Firecracker).

## Notice it when something happens

Tools such as Falco or Tetragon watch what containers do, and report: "A shell was started in the container `shop`." With an image that has no shell, that is always an alarm. Begin with a few such rules that are never normal.

And do not repair a container that has been taken over: secure the traces, throw it away, start a new one from a clean image, and replace all the secrets that it knew.

## A short checklist

1. Small base, updated every week, scanned
2. Not root, a fixed number
3. The five settings, enforced by `restricted`
4. No token that is not needed
5. A limit for memory
6. Only the necessary ways in the network
7. Up-to-date nodes

## Common mistakes

- **`privileged`, because something did not work.** Find the one right that is missing.
- **Seeing a container as a wall like that of a virtual machine.**
- **Scanning only at the build**, and then letting it run for a year.
- **Hardening the app, and leaving the Docker socket open.**
- **`restricted` everywhere on the first day.** First `warn`, then `enforce`.

## Summary

- A container is a process with a restricted view. The kernel is shared.
- The smaller the image, the fewer the holes and the tools for an attacker.
- Not root, no special rights, nothing to write to: most apps can do that at once.
- A label on the namespace enforces it for everybody.
- Foreign code needs more than a container.

## Check yourself

> [!QUESTION] What is the most important difference between a container and a virtual machine?
>
> - [ ] Containers cannot use the network
> - [x] Containers share the kernel of the server
> - [ ] Virtual machines are always faster
>
> A hole in the kernel therefore concerns all the containers on it. A virtual machine has a kernel of its own.

> [!QUESTION] What does an image without a shell bring?
>
> - [x] An attacker finds no tools, and there are fewer holes to repair
> - [ ] The app becomes twice as fast
> - [ ] Nobody can stop the container
>
> Many attacks begin with starting `sh` or `curl`. What is missing cannot be used, and cannot be out of date either.

> [!QUESTION] An app does not start with `readOnlyRootFilesystem`, because it writes temporary files. What do you do?
>
> - [ ] Remove the setting
> - [ ] Set `privileged: true`
> - [x] Mount an `emptyDir` at the place where it writes
>
> So it gets exactly the one place that it needs, and the program itself remains unchangeable.

> [!QUESTION] Your service runs programs that customers upload. Is a container with all of these settings enough?
>
> - [ ] Yes, those are all the settings
> - [x] No, for that you need stronger isolation, such as small virtual machines
> - [ ] Yes, if the image is small
>
> Here, the attacker is already inside, by design. A hole in the shared kernel would be enough, so each needs one of its own.

**Next:** the end of the roadmap, and the beginning of the conversations: [The Mid-Level DevOps Interview](/en/career/mid-level-devops-interview/).

**Read more:** Kubernetes on the [levels of pod security](https://kubernetes.io/docs/concepts/security/pod-security-standards/).
