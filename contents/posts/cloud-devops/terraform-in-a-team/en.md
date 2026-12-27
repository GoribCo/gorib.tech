---
title: "Terraform State, Modules and Reviews"
description: "Alone, Terraform is easy. With five people, somebody destroys the database by renaming something. Shared state, locks, small modules, and how to read a plan."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, terraform, infrastructure-as-code, teamwork]
draft: true
---

You tidy up and rename a module from `shop` to `store`. Only the name, nothing else. The plan says:

```text
Plan: 1 to add, 0 to change, 1 to destroy.
```

You are in a hurry, and type `yes`. The "1 to destroy" was the database.

Alone and with a small project, Terraform is pleasant. In a team, three new questions come up: **where is the state**, **how do we divide the code**, and **who reads the plan**? This post answers them. It assumes [Infrastructure as Code](/en/cloud-devops/infrastructure-as-code/). Everything applies to Terraform and OpenTofu alike. We tested with OpenTofu 1.13, so the command is `tofu`.

## The state belongs in one shared place

The **state** is Terraform's memory: "`module.shop.database` is the thing with the number db-7f3a in the cloud." Without it, it does not know what belongs to it.

If the file is on your laptop, your colleague sees nothing of it and creates everything a second time. If it is in Git, two people overwrite each other. In addition, passwords are often in it in plain text. So it belongs in a **remote backend**:

```hcl
terraform {
  backend "s3" {
    bucket       = "example-tofu-state"
    key          = "shop/prod.tfstate"
    region       = "eu-central-1"
    encrypt      = true
    use_lockfile = true
  }
}
```

- **Lock:** while one person is applying, the others have to wait. (Earlier, you needed a DynamoDB table for this. With `use_lockfile`, a file in S3 is enough.)
- **Versions:** switch on versioning for the bucket. Then you can get yesterday's state back.
- **Rights:** whoever may read the state sees the passwords in it. Restrict it strictly.
- **Encryption:** OpenTofu can also encrypt the state itself before it is stored.

If a lock stays after a crash: first ask whether somebody is really working on it, and only then `force-unlock`.

## Several small states, and not one large one

If network, database and all the apps are in one state, every plan takes minutes, and every mistake can hit everything. Divide by **how often something changes, and how bad it would be**:

```mermaid title="Cut where the risk changes"
flowchart TD
  A["network<br/>(rarely, dangerous)"] --> B["database<br/>(rarely, very dangerous)"]
  A --> C["cluster<br/>(sometimes)"]
  B --> D["apps<br/>(daily)"]
  C --> D
```

And **test and production always separately**, best in accounts of their own. A folder for each environment is easy to understand:

```text
modules/service/
live/test/apps/main.tf
live/prod/apps/main.tf
```

"Workspaces" are in the same place and look the same. It is too easy to be in the wrong one.

## Modules: a building block with few inputs

```hcl title="modules/service/main.tf"
variable "name" { type = string }

variable "replicas" {
  type    = number
  default = 2
  validation {
    condition     = var.replicas >= 1 && var.replicas <= 20
    error_message = "Between 1 and 20 copies."
  }
}

resource "local_file" "config" {
  filename = "${path.root}/out/${var.name}.conf"
  content  = "replicas=${var.replicas}\n"
}

output "file" { value = local_file.config.filename }
```

```hcl title="main.tf"
module "shop" {
  source   = "./modules/service"
  name     = "shop"
  replicas = 3
}
```

(Our example only creates a file, so that you can try it without a cloud.) With `replicas = 50`:

```text
Error: Invalid value for variable
Between 1 and 20 copies.
```

The mistake shows up in seconds, and not in the bill.

When is a module worth it? **When you need the same thing for the third time**, and when it carries a decision: "This is what a database looks like with us: encrypted, with a backup, not public." A module that only passes on 30 variables to one resource is of no use to anybody.

If other teams use it, give it **versions** (`?ref=v1.4.0`). Otherwise your change today breaks their plan tomorrow.

## Rename without destroying

Back to the mistake at the beginning. For Terraform, `module.shop` and `module.store` are two different things: one is gone, the other new. You have to tell it that they are the same:

```hcl
moved {
  from = module.shop
  to   = module.store
}
```

Before and after, from our test:

```text
without  # module.store.local_file.config will be created
         # module.shop.local_file.config will be destroyed
         Plan: 1 to add, 0 to change, 1 to destroy.

with     # module.shop.local_file.config has moved to module.store.local_file.config
         Plan: 0 to add, 0 to change, 0 to destroy.
```

There are two more of this kind: `import` ("this already exists, take it over") and `removed` ("forget it, but do not delete it"). All three are in the code and thus in the review, unlike the old commands `state mv` and `state rm`.

And for things that must **never** disappear:

```hcl
lifecycle { prevent_destroy = true }
```

In addition, switch on the protection against deletion in the cloud itself. It also helps against somebody who clicks.

## Reading a plan

The plan is the most important part of the review. Read it in this order:

1. **The last line.** Is `destroy` not 0? Then stop, and look for each one.
2. **`must be replaced`** (`-/+`). This sounds harmless, and means: destroy and create anew. Next to it is `forces replacement`, with the value that is to blame. With a server, that may be all right. With a database, never.
3. **What did you not expect?** You changed a tag, and the plan wants to change a firewall? Then somebody has changed something by hand (**drift**).
4. **Rights and networks:** `0.0.0.0/0`, `*` in a rule, `public = true`.

## The way of a change

```mermaid title="Nobody applies from the laptop"
flowchart LR
  A["Branch"] --> B["CI: fmt, validate,<br/>check, plan"] --> C["Plan as a comment<br/>in the pull request"] --> D["Review"] --> E["Merge"] --> F["CI: apply<br/>exactly this plan"]
```

```bash
tofu fmt -check
tofu validate
tofu plan -out=plan.bin
tofu apply plan.bin        # exactly what was read, and not newly calculated
```

- The CI gets access to the cloud through **short-lived** tokens (OIDC), and not with a fixed key.
- For the plan, a role that may only **read** is enough. Only `apply` may write, and only from the main branch.
- A checker such as Trivy or Checkov finds open buckets and missing encryption.
- Take care with plans from forks: a plan can already run foreign code.

You can build this with GitHub Actions, or use a tool such as Atlantis.

## Drift

At night, in an emergency, somebody opens a port by hand. That is all right. What is bad is if nobody carries it over. So let a `plan` run every night without applying, and report when it is not empty. Then somebody decides: into the code, or undo it.

## Common mistakes

- **`apply` from the laptop**, with a version of the code that nobody else has.
- **`-auto-approve` without a plan that has been read.**
- **One state for everything.**
- **`-target` as a habit.** It is meant for emergencies.
- **No fixed versions of the providers.** The file `.terraform.lock.hcl` belongs in Git.
- **`count` with a list.** If the first entry is removed, all the others move up, and are created anew. Take `for_each` with names.

## Summary

- The state belongs in a shared, locked, encrypted place with versions.
- Several small states limit the damage. Test and production are separate.
- Modules carry decisions, and have few, checked inputs.
- Rename with `moved`, protect what is important with `prevent_destroy`.
- Read every plan, first of all `destroy` and `replaced`. Applying is done by the CI.

## Check yourself

> [!QUESTION] You rename a resource, and the plan says "1 to add, 1 to destroy". What do you do?
>
> - [ ] Apply, it is only a name
> - [x] Add a `moved` block, and look at the plan again
> - [ ] Delete the state
>
> Without the hint, Terraform sees two different things. With it, the plan shows 0 changes.

> [!QUESTION] Why does the state not belong in Git?
>
> - [x] It often contains passwords, and there is no lock for two people at the same time
> - [ ] It is too large
> - [ ] Git cannot store JSON
>
> A backend with a lock prevents two people from overwriting each other, and the access can be restricted.

> [!QUESTION] In the plan, there is `-/+ database … forces replacement`. What does it mean?
>
> - [ ] It is being updated without an interruption
> - [ ] It gets more storage
> - [x] It is destroyed and created anew
>
> Some properties cannot be changed afterwards. With a database, that means losing the data, so stop here.

> [!QUESTION] The nightly plan shows a change that nobody made in the code. What has probably happened?
>
> - [ ] OpenTofu has a bug
> - [x] Somebody changed something in the cloud by hand
> - [ ] The state is encrypted
>
> That is drift. Either carry it over into the code or undo it, but do not let it lie.

**Next:** the same idea for what runs in the cluster: [GitOps with Argo CD or Flux](/en/cloud-devops/gitops/).

**Read more:** the documentation on the [state](https://developer.hashicorp.com/terraform/language/state).
