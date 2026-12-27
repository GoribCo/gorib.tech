---
title: "Package Apps with Helm and Kustomize"
description: "The same app for test and production, without copying YAML files. Two tools with two different ideas, both tried out on the same small shop."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, kubernetes, helm, kustomize]
draft: true
---

`shop-test.yaml` and `shop-prod.yaml`, each 120 lines, and only four of them differ. Somebody adds a readiness probe to one and forgets the other. Two months later, production fails, and test was always fine.

Copying is the problem. There are two well-known answers to it, and they think in completely different ways:

- **Kustomize:** one normal file as the base, and small **changes** on top of it.
- **Helm:** a **template** with gaps that are filled in, and packed as a package that others can install.

You need [Kubernetes Basics](/en/cloud-devops/kubernetes-basics/).

## Kustomize: a base and changes

It is built into `kubectl`, so you have it already.

```text
base/
  shop.yaml              normal YAML, as you know it
  kustomization.yaml
prod/
  kustomization.yaml     only what is different
```

```yaml title="base/kustomization.yaml"
resources: [shop.yaml]
```

```yaml title="prod/kustomization.yaml"
resources: [../base]
namespace: shop-prod
images:
  - name: shop
    newTag: "2"
replicas:
  - name: shop
    count: 5
configMapGenerator:
  - name: shop-config
    literals: [GREETING=Welcome]
patches:
  - target: { kind: Deployment, name: shop }
    patch: |-
      - op: add
        path: /spec/template/spec/containers/0/envFrom
        value: [{ configMapRef: { name: shop-config } }]
```

```bash
kubectl kustomize prod          # only show what comes out
kubectl diff  -k prod           # compare with the cluster
kubectl apply -k prod
```

What we got from it (shortened):

```text
name: shop-config-bf657m9ct9
namespace: shop-prod
replicas: 5
configMapRef: name: shop-config-bf657m9ct9
image: shop:2
```

Look at the name of the ConfigMap: it contains a checksum of the content. If the greeting changes, the name changes, and with it the Deployment. So the pods are renewed properly. The [problem with the old setting](/en/cloud-devops/kubernetes-config-and-storage/) has disappeared without you doing anything.

**Good about it:** the base is real, valid YAML. Everybody can read it. **Less good:** with many differences, the patches become hard to follow, and there are no conditions or loops.

## Helm: a template with values

A Helm package is called a **chart**:

```text
chart/
  Chart.yaml             name and version
  values.yaml            the default values
  values-prod.yaml       what is different in production
  templates/shop.yaml    the templates
```

```yaml title="chart/values.yaml"
replicas: 2
image: { name: shop, tag: "1" }
greeting: Hello
```

```yaml title="chart/templates/shop.yaml"
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ .Release.Name }}
data:
  GREETING: {{ .Values.greeting | quote }}
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}
spec:
  replicas: {{ .Values.replicas }}
  selector:
    matchLabels: { app: {{ .Release.Name }} }
  template:
    metadata:
      labels: { app: {{ .Release.Name }} }
      annotations:
        checksum/config: {{ .Values.greeting | sha256sum }}
    spec:
      containers:
        - name: shop
          image: "{{ .Values.image.name }}:{{ .Values.image.tag }}"
          envFrom: [{ configMapRef: { name: {{ .Release.Name }} } }]
```

The line `checksum/config` does the same as the checksum in Kustomize: if the setting changes, so does the pod.

```bash
helm lint chart
helm template shop chart -f chart/values-prod.yaml        # only show
helm upgrade --install shop chart -f chart/values-prod.yaml --rollback-on-failure --timeout 3m
```

`upgrade --install` works the first time and every other time. `--rollback-on-failure` goes back by itself if the new pods do not become ready. (Before Helm 4, this was called `--atomic`. You still find it in many guides.)

Helm remembers every version:

```text
$ helm rollback shop 1
$ helm history shop
REVISION  STATUS      DESCRIPTION
1         superseded  Install complete
2         superseded  Upgrade complete
3         deployed    Rollback to 1
```

Going back is a new version too. (But only the YAML goes back, and not your database.)

**Good about it:** packages can be passed on, versioned and undone. **Less good:** templates are text and do not know what YAML is. A wrong indentation gives strange errors, and a chart with 40 switches is a programming language without tests.

> [!NOTE]
> `quote` matters. In YAML, `1.10` without quotation marks becomes the number 1.1, and `no` can become `false`. Put quotation marks around every text and every version.

## Installing other people's software

This is where Helm shines. Databases, monitoring, gateways: nearly everything comes as a chart.

```bash
helm install eg oci://docker.io/envoyproxy/gateway-helm --version v1.10.1 \
  -n envoy-gateway-system --create-namespace
```

- **Always give a version.** Otherwise you get something else tomorrow.
- **Look at it first:** `helm template …` shows what will be created. A chart from a stranger may create anything, also with full rights in the cluster.
- **Keep your values file in Git.**
- With large updates, read the notes. New definitions (CRDs) are often not updated by Helm itself.

## Which one?

| Situation | Take |
|---|---|
| Your own app, a few environments | **Kustomize**, or a very small chart |
| Something that others should install | **Helm** |
| Other people's software | **Helm** |
| 30 similar services of your own | **One** common chart, with few values |
| A chart by others that lacks one line | Helm, and Kustomize on top of the result |

Do not mix both without need. And whichever you take: `helm template` or `kubectl kustomize` belongs in the pull request or in the CI, so that the reviewer sees what **comes out**, and not only the template.

```mermaid title="Look at the result before it reaches the cluster"
flowchart LR
  A["Change"] --> B["CI: create the YAML"] --> C["Check:<br/>valid? rules kept?"] --> D["Show the difference<br/>in the pull request"] --> E["Merge"]
```

For checking, there are `kubeconform` (is this valid for my Kubernetes version?) and tools with rules, such as Kyverno or Conftest ("no container without a memory limit").

## Few switches

Every value that can be set is a promise, and doubles the number of cases. So begin with what **really** differs: the version, the number, the hostname, the memory. If somebody needs more, add it then. A chart whose `values.yaml` is as long as the Kubernetes documentation helps nobody.

Test and production should be as **similar** as possible. The best values file for production is ten lines long.

## Passwords

They belong neither in `values.yaml` nor in a patch. Helm also stores the values in the cluster, where everybody with the right to read Secrets sees them. Give only the **name** of a Secret, and let it come [from outside](/en/cloud-devops/kubernetes-config-and-storage/).

## Common mistakes

- **Copying YAML for each environment.**
- **`helm install` by hand from the laptop**, with values that nobody has. See [GitOps](/en/cloud-devops/gitops/).
- **Changing something with `kubectl edit`** that Helm manages. The next `upgrade` may overwrite it.
- **A chart for one app with 50 values.**
- **Forgetting the checksum**, so that a new setting does not arrive.

## Summary

- Kustomize changes a normal base. Helm fills in templates and makes packages of them.
- Your own app: usually Kustomize or a tiny chart. Other people's: Helm.
- A checksum of the settings makes sure that the pods are renewed.
- Always look at the result before it goes into the cluster.
- Few differences between the environments are worth more than any tool.

## Check yourself

> [!QUESTION] What is the difference in the way of thinking?
>
> - [x] Kustomize changes finished YAML, and Helm fills gaps in templates
> - [ ] Kustomize is for test and Helm for production
> - [ ] Helm works without YAML
>
> Both produce normal YAML in the end. The way there is different, and with it what is easy to read.

> [!QUESTION] Why does Kustomize append `-bf657m9ct9` to the name of the ConfigMap?
>
> - [ ] For protection against strangers
> - [ ] So that names are never double
> - [x] So that new content leads to a new name, and the pods are renewed
>
> The Deployment points to the name. If that changes, a normal rolling update begins.

> [!QUESTION] You want to install a monitoring system by somebody else. What do you do first?
>
> - [ ] `helm install` without a version, in order to get the newest
> - [x] Fix a version, and look at the result with `helm template`
> - [ ] Copy the YAML by hand
>
> A chart may create anything in your cluster. So look at what comes, and make sure that it is the same tomorrow.

> [!QUESTION] A colleague changes the number of replicas with `kubectl edit`. What will probably happen?
>
> - [ ] Helm takes over the change into the values
> - [x] Later, nobody knows of it, and the next release may undo it
> - [ ] Kubernetes forbids it
>
> The truth is in the files. What is changed only in the cluster gets lost or surprises somebody.

**Next:** the YAML is right, and the pod still does not start. [Find Out Why a Pod Does Not Start](/en/cloud-devops/debug-a-pod/).

**Read more:** the [documentation of Helm](https://helm.sh/docs/).
