---
title: "GitOps with Argo CD or Flux"
description: "The cluster fetches its state from Git by itself. No access keys in the pipeline, an answer to the question 'who changed that?', and a way back with git revert."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, kubernetes, gitops, argo-cd]
draft: true
---

Who set the memory of the shop to 512 MB? When, and why? Nobody knows. Somebody typed `kubectl edit` one evening. With the next release, it is gone again, and the shop crashes.

With **GitOps**, there is one place that says what should be running: a Git repository. A program **in the cluster** looks there all the time, compares, and brings the cluster to that state. Whoever wants to change something opens a pull request.

You need [Helm and Kustomize](/en/cloud-devops/helm-and-kustomize/) and [CI](/en/cloud-devops/ci-basics/).

## Push or pull

```mermaid title="Before: the pipeline has the key to the cluster"
flowchart LR
  A["CI"] -- "kubectl apply" --> B["Cluster"]
```

```mermaid title="GitOps: the cluster fetches it by itself"
flowchart LR
  C["CI: build, test"] --> R["Registry: image"]
  C --> G["Git: which version<br/>should run"]
  G -- "is read every few minutes" --> O["Argo CD or Flux<br/>in the cluster"] --> K["Cluster"]
  R --> K
```

What you gain:

- **No key to the cluster in the CI.** Whoever breaks into the CI does not automatically get production.
- **The history is the log.** Who, when, why, and who agreed to it.
- **The way back** is `git revert`.
- **What is changed by hand gets noticed** and, if you like, undone.
- **A new cluster** gets everything by itself. That also helps in an emergency.

## Two repositories

The code of the app is in `shop`. **What runs where** is in another one, such as `shop-config`:

```text
shop-config/
  base/
  test/kustomization.yaml      newTag: "a1b2c3d"
  prod/kustomization.yaml      newTag: "9f8e7d6"
```

Why separate? Otherwise every change of a number in production would start the tests of the app, and the release would be mixed with the development. Also, other people may be allowed to approve.

For the environments, take **folders** and not branches. With branches, you would have to merge from test to production, and in doing so carry over settings that only belong to test.

## An application in Argo CD

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: shop
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/example/shop-config
    targetRevision: main
    path: prod
  destination:
    server: https://kubernetes.default.svc
    namespace: shop-prod
  syncPolicy:
    automated: { prune: true, selfHeal: true }
    syncOptions: [CreateNamespace=true]
```

The three settings that matter:

| Setting | Effect |
|---|---|
| `automated` | Applies changes by itself. Without it, somebody clicks |
| `selfHeal` | Undoes what was changed by hand in the cluster |
| `prune` | **Deletes** in the cluster what is no longer in Git |

Begin without `prune` and `selfHeal`, and look for a few weeks at what would happen. `prune` is right, but if somebody deletes a folder by mistake, the app is gone. For things with data (PVCs, databases), forbid it individually: `argocd.argoproj.io/sync-options: Prune=false`.

Argo CD then shows for each app: **Synced** (the cluster is like Git) and **Healthy** (it is really running). They are two different things. `Synced` and not `Healthy` means: exactly what you wrote was applied, and it does not work.

## Argo CD or Flux?

Both are mature, and both belong to the CNCF.

- **Argo CD** has a good web page, on which developers see their apps. Good when many teams share a cluster.
- **Flux** consists of small parts without a page of its own, and is all configuration. Good when a platform team likes it lean.

You will be happy with either. Changing later is possible, because the YAML stays the same.

## How does a new version get to production?

1. The CI builds the image, with the commit as the tag.
2. It changes one line in `test/`, by itself. A minute later, it is running in test.
3. For production, the CI opens a **pull request** with the same line in `prod/`.
4. Somebody looks and merges. That is the release.
5. If something is wrong: `git revert`, merge.

There are tools that enter new tags automatically (Argo CD Image Updater, Flux Image Automation). A small step in the CI is often easier to understand.

The CI finishes before the release is done, since it only writes to Git. So "the pipeline is green" does not mean "it is running". Let Argo CD or Flux send a message into the chat when a release has worked or failed.

## Passwords

They do not belong in this repository either. Write only the reference in it (External Secrets), or the encrypted form (SOPS, Sealed Secrets). See [Configuration and Secrets](/en/cloud-devops/kubernetes-config-and-storage/).

## In an emergency

At three in the morning, you need more replicas **now**. With `selfHeal`, your `kubectl scale` is undone after seconds. So agree beforehand:

- The normal way must be **fast**. If a pull request takes five minutes, nobody needs a detour.
- There is a described emergency way: pause the automation for **this one** app, act, and afterwards carry it over into Git, and switch it on again.
- An alarm reports when an app has been paused for longer than a day.

And a common trap: if an [HPA](/en/cloud-devops/requests-limits-autoscaling/) controls the number, then remove `replicas` from Git. Otherwise the two fight with each other.

## What GitOps does not solve

- **Order:** "first the migration, then the app". For this there are waves and hooks, but keep it simple, and make changes that work in [both directions](/en/databases/database-migrations/).
- **Data:** `git revert` brings back the YAML, and not the deleted column.
- **Checking:** wrong YAML in Git becomes wrong YAML in the cluster, only faster. Check in the pull request.
- **Rights:** whoever may merge into `shop-config` may change production. Protect this branch as you would protect the cluster.

## Do you need it?

With one app and one cluster, `kubectl apply` in the CI is all right. GitOps is worth it from about several apps or environments, or when it must be possible to prove who changed what.

## Common mistakes

- **`prune` from the first day.**
- **A branch for each environment.**
- **The tag `latest`.** Git does not change, so nothing happens.
- **Changing by hand all the same.**
- **All apps in one Application.** One mistake then stops everything.

## Summary

- Git says what should be running, and a program in the cluster takes care of it.
- The pipeline no longer needs a key to the cluster.
- The configuration has a repository of its own, with a folder for each environment.
- `Synced` is not the same as `Healthy`.
- The way back is `git revert`, but not for data.

## Check yourself

> [!QUESTION] What does the CI do at the end with GitOps?
>
> - [ ] It runs `kubectl apply` against the cluster
> - [ ] It restarts the pods
> - [x] It writes the new version into the Git repository of the configuration
>
> The cluster fetches the rest by itself. That is why the CI needs no access to it.

> [!QUESTION] Argo CD shows `Synced`, but not `Healthy`. What does that mean?
>
> - [x] The cluster corresponds to Git, but the app is not running properly
> - [ ] Git cannot be reached
> - [ ] Somebody changed something by hand
>
> What is in Git was applied exactly. The mistake is therefore in it, for example a wrong image or a missing Secret.

> [!QUESTION] You use `selfHeal` and scale by hand with `kubectl`. What happens?
>
> - [ ] Git takes over the new number
> - [x] The number is set back to what is in Git
> - [ ] The cluster refuses the command
>
> The command works at first, and is undone shortly afterwards. Change it in Git, or pause the automation.

> [!QUESTION] Why is `prune: true` something to be careful with at the beginning?
>
> - [ ] It makes the cluster slow
> - [ ] It costs extra
> - [x] What disappears from Git is deleted in the cluster
>
> This is intended, but a folder that is deleted or moved by mistake then takes the app with it.

**Next:** the new version should not go to everybody at once. [Canary Releases and Feature Flags](/en/cloud-devops/canary-and-feature-flags/).

**Read more:** the four [principles of OpenGitOps](https://opengitops.dev/).
