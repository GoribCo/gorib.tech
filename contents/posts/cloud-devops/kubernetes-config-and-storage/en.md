---
title: "Configuration, Storage and Secrets in Kubernetes"
description: "The same image in test and production, passwords that are not in Git, and data that survive when the pod does not. What a Secret really protects, and why a change did not arrive."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, kubernetes, configuration, secrets]
draft: true
---

You change the greeting text in the ConfigMap. `kubectl apply`, done. The app shows the old one. You wait five minutes. Still the old one. You start to doubt yourself.

You did nothing wrong. A running program simply does not notice a change to its environment variables. That is one of the things that nobody tells you about configuration in Kubernetes.

You need [Settings and Secrets](/en/cloud-devops/settings-and-secrets/) and [Kubernetes Basics](/en/cloud-devops/kubernetes-basics/).

## ConfigMap: settings outside of the image

```yaml
apiVersion: v1
kind: ConfigMap
metadata: { name: shop-config }
data:
  GREETING: Hi
  banner.txt: "Free delivery on Friday"
```

A pod can use it in two ways:

```yaml
spec:
  containers:
    - name: shop
      image: shop:1
      envFrom:                                  # 1: as environment variables
        - configMapRef: { name: shop-config }
      volumeMounts:                             # 2: as files
        - { name: config, mountPath: /config, readOnly: true }
  volumes:
    - { name: config, configMap: { name: shop-config } }
```

We changed both values while the pod was running:

| | After the change |
|---|---|
| File `/config/banner.txt` | New, but only after 83 seconds |
| Environment variable `GREETING` | Still the old one. It stays that way until a restart |

Environment variables are set when a program **starts**, and never again. Files are renewed after a while (and your program has to read them again). An exception: files that are mounted with `subPath` are never renewed.

### Better: a new name for each content

Relying on "after a while" is not good: for a minute, some pods have the old and others the new setting, and when you go back, the setting does not go back with it. So change the settings like a new version:

- **Kustomize** appends a checksum to the name: `shop-config-bf657m9ct9`. New content, new name, and thus a proper rolling update.
- **With Helm**, you write the checksum into an annotation of the pod. The effect is the same.

Both are in [Helm and Kustomize](/en/cloud-devops/helm-and-kustomize/). Then you can also set `immutable: true`, and nobody changes anything by mistake.

## Secret: less secret than the name

```yaml
apiVersion: v1
kind: Secret
metadata: { name: shop-secret }
stringData:
  DATABASE_URL: postgres://shop:not-a-real-one@db/shop
```

```bash
kubectl get secret shop-secret -o jsonpath='{.data.DATABASE_URL}' | base64 -d
```

```text
postgres://shop:not-a-real-one@db/shop
```

**Base64 is not encryption.** It is only another way of writing. A Secret differs from a ConfigMap mainly in that rights can be granted for it separately, and that it is not shown so easily. What does protect it:

1. **Not in Git.** Neither as YAML nor in base64.
2. **Encrypted in the store of the cluster** (`etcd`). With managed clusters, this is often a switch, so check it.
3. **Rights:** who may read Secrets? And who may **start pods**? Whoever can do that can also mount every Secret in the namespace and read it.
4. **As a file instead of a variable**, where possible. Environment variables easily end up in error reports.

### Where do they come from, then?

```mermaid title="The real place is outside of the cluster"
flowchart LR
  V["Secret store<br/>of the cloud, Vault"] --> E["External Secrets<br/>in the cluster"] --> S["Secret"] --> P["Pod"]
  G["Git: only the name<br/>of the entry"] --> E
```

- **External Secrets Operator:** in Git, there is only "fetch the entry `shop/db`". The operator creates the Secret from it, and renews it when it changes.
- **Sealed Secrets or SOPS:** the secret is in Git, but really encrypted. Only the cluster has the key.

Best of all is **no password**: in the large clouds, a pod can identify itself with its service account and gets short-lived access ("workload identity"). What does not exist cannot be stolen.

## Data that should stay

What a container writes is gone when it ends. For data that must survive, there is the **PersistentVolumeClaim** (PVC): "I need 10 GB."

```yaml title="A StatefulSet with storage"
apiVersion: apps/v1
kind: StatefulSet
metadata: { name: db }
spec:
  serviceName: db
  replicas: 1
  selector: { matchLabels: { app: db } }
  template:
    metadata: { labels: { app: db } }
    spec:
      containers:
        - name: db
          image: postgres:19
          env:
            - name: POSTGRES_PASSWORD_FILE
              value: /secrets/password
            - name: PGDATA
              value: /data/pg
          volumeMounts:
            - { name: data, mountPath: /data }
            - { name: secrets, mountPath: /secrets, readOnly: true }
      volumes:
        - { name: secrets, secret: { secretName: db } }
  volumeClaimTemplates:
    - metadata: { name: data }
      spec:
        accessModes: [ReadWriteOnce]
        resources: { requests: { storage: 10Gi } }
```

The cluster creates the storage by itself (with the **StorageClass**), and connects it with the pod.

A **StatefulSet** is a Deployment for things with a memory. Each pod has a fixed name (`db-0`, `db-1`) and **its own** storage, which it gets back after a restart. We tried it with a small program that writes a line into a file on starting, and deleted the pod:

```text
started 11:53:24
started 11:53:29
```

The second one knows the line of the first.

What you should know:

- `ReadWriteOnce` means: only **one node** at a time. With a Deployment and a rolling update, the new pod therefore sometimes hangs, because the old one still holds the storage.
- If you delete the StatefulSet, the PVC stays. That is intended, to protect you.
- If you delete the **PVC**, then with the usual setting (`reclaimPolicy: Delete`) the data are gone too.
- Storage is **not** a [backup](/en/cloud-devops/backups/).

## Does the database belong in the cluster?

The StatefulSet restarts the pod. It makes no backups, no failover, and no update to a new main version. For these, you need an operator (such as CloudNativePG) and somebody who understands it. For most teams, the better answer is a **managed database** of the cloud, outside of the cluster. In the cluster, there is then only what may disappear.

## Common mistakes

- **Secrets in Git, because "they are encoded".**
- **Changing a ConfigMap and wondering** why nothing happens.
- **Different images for test and production.** The image is the same, and the settings are different.
- **Uploading files into the container.** After the next release, they are gone. They belong in an [object storage](/en/system-design/object-storage/).
- **Deleting a PVC when tidying up.**

## Summary

- Settings come from a ConfigMap, as a variable or a file.
- Variables only change with a restart. Best is a new name for each content.
- A Secret is only encoded. Rights, encryption in the store and an outside source protect it.
- Data that should stay need a PVC, and programs with a memory a StatefulSet.
- A managed database is usually the better choice.

## Check yourself

> [!QUESTION] You have changed a ConfigMap that the pod uses as an environment variable. When does the program see the new value?
>
> - [ ] At once
> - [ ] After about one minute
> - [x] Only when the pod is started anew
>
> Environment variables are fixed at the start. Only mounted files are renewed, with a delay.

> [!QUESTION] Somebody puts the YAML of a Secret into Git: "It is not readable, after all." What do you say?
>
> - [x] Base64 can be decoded by anybody, so the password must be replaced now
> - [ ] That is all right as long as the repository is private
> - [ ] That is all right if the file has a different name
>
> It counts as leaked, because Git keeps everything. Replace the password and fetch it from a secret store in future.

> [!QUESTION] Why does a database get a StatefulSet, and not a Deployment?
>
> - [ ] It is faster
> - [x] Each pod keeps its name and its own storage
> - [ ] Only so can it have a password
>
> After a restart, `db-0` gets exactly its data back. With a Deployment, all pods would be interchangeable.

> [!QUESTION] What protects a password best?
>
> - [ ] Base64, twice
> - [ ] A long name for the Secret
> - [x] That there is none: the pod identifies itself and gets short-lived access
>
> Short-lived access runs out by itself. A fixed password works for whoever has it, until somebody notices.

**Next:** how much memory does your pod need, and what happens if you guess wrong? [Requests, Limits and Autoscaling](/en/cloud-devops/requests-limits-autoscaling/).

**Read more:** Kubernetes on [Secrets](https://kubernetes.io/docs/concepts/configuration/secret/) and their protection.
