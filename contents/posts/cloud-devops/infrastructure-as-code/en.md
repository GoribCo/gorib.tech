---
title: "Infrastructure as Code with Terraform and OpenTofu"
description: "Describe servers in a file, see what will change before it happens, and remove everything with one command. Try it on your own computer, without a cloud account."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [terraform, opentofu, infrastructure, devops]
draft: true
---

Two years ago, somebody clicked a server together: a machine, three firewall rules, a storage. They have left the company. Now you need the same thing a second time, and nobody knows which boxes were ticked.

With **infrastructure as code**, you write down what you want in a file. A program creates it. The file is in Git, so everybody can read it, suggest changes, and build it a second time.

You need [Docker](/en/cloud-devops/docker-basics/) for the example. A cloud account is **not** necessary: we create a web server on your own computer. The steps are the same as in the cloud.

## Terraform or OpenTofu?

**Terraform** by HashiCorp is the best known tool. In 2023, its licence was changed. As a result, **OpenTofu** was created, a version with an open licence, under the Linux Foundation. For what you learn here, both are the same: the same language, nearly the same commands. This post was tested with OpenTofu 1.13. If you use Terraform, type `terraform` instead of `tofu`.

How to install it is on the page of [OpenTofu](https://opentofu.org/docs/intro/).

## Say what, not how

A script says: "Create a server. Then open the port." If you run it twice, you have two servers.

Here you describe the **result**: "There should be one server with this port." The program compares this with what exists, and does only what is missing.

```hcl title="main.tf"
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.7"
    }
  }
}

provider "docker" {}

variable "port" {
  description = "Port on this computer"
  type        = number
  default     = 4680
}

resource "docker_image" "web" {
  name         = "nginx:1.31-alpine"
  keep_locally = true
}

resource "docker_container" "web" {
  name  = "shop-web"
  image = docker_image.web.image_id

  ports {
    internal = 80
    external = var.port
    ip       = "127.0.0.1"
  }
}

output "address" {
  value = "http://localhost:${var.port}"
}
```

Read it as follows:

- **`required_providers`**: a **provider** is the connection to a system. There is one for AWS, for Google Cloud, for GitHub, for DNS, and here for Docker. `~> 4.7` means: 4.7 or newer, but not 5.
- **`variable`**: a value that can be set from outside.
- **`resource`**: one thing that should exist. After it come the type and a name that is valid only in this file.
- **`docker_image.web.image_id`**: the container uses the image from above. So the program knows the order by itself.
- **`output`**: what you want to see at the end.

## Three commands

```bash
tofu init
```

fetches the provider. You do this once, and again when something in the providers changes.

```bash
tofu plan
```

shows what **would** happen, and changes nothing:

```text
  # docker_container.web will be created
  + resource "docker_container" "web" {
      + name = "shop-web"
      + ports {
          + external = 4680
          + internal = 80
          + ip       = "127.0.0.1"
          + protocol = "tcp"
        }
    }

Plan: 2 to add, 0 to change, 0 to destroy.
```

(Strongly shortened.) **Read this list every time.** `+` creates, `~` changes, `-` deletes, and `-/+` deletes and creates again.

```bash
tofu apply
```

shows the plan again, asks, and then does it:

```text
Apply complete! Resources: 2 added, 0 changed, 0 destroyed.

Outputs:

address = "http://localhost:4680"
```

Open the address. There is a web server.

## The interesting part: what happens afterwards

**Run it again.** Nothing happens:

```text
No changes. Your infrastructure matches the configuration.
```

**Change something.** With another port, `tofu plan -var port=4682` says:

```text
  # docker_container.web must be replaced
          ~ external = 4680 -> 4682 # forces replacement

Plan: 1 to add, 0 to change, 1 to destroy.
```

A port of a running container cannot be changed. So it will be **deleted and created again**. For a web server, that is harmless. For a database, it would be a disaster. The words **`forces replacement`** and **`destroy`** are the most important ones in the whole output.

**Somebody deletes it by hand:** `docker rm -f shop-web`. The next plan notices it:

```text
Plan: 1 to add, 0 to change, 0 to destroy.
```

Such a difference between the file and reality is called **drift**. The next `apply` repairs it.

**Remove everything:**

```bash
tofu destroy
```

```text
Destroy complete! Resources: 2 destroyed.
```

After an exercise in the cloud, this command is worth money.

## The state

How does the program know that `docker_container.web` is the container `shop-web`? It writes it down in a file, `terraform.tfstate`. This is the **state**.

```mermaid title="Three things are compared"
flowchart LR
  A["Your file<br/>what should be"] --> P{"plan"}
  B["State<br/>what I created"] --> P
  C["Reality<br/>what exists"] --> P
  P --> D["What must<br/>be changed"]
```

You should know three things about it:

1. **It can contain secrets in plain text**, for example the password of a database. So it does **not** go into Git.
2. **If it is lost**, the program no longer knows its things, and would create everything a second time.
3. **In a team, it must be in a common place**, for example an object storage, encrypted, with a lock so that two people do not change it at the same time. This is called a **backend**.

| File | Into Git? |
|---|---|
| `main.tf` and others | Yes |
| `.terraform.lock.hcl` (exact versions of the providers) | Yes |
| `terraform.tfstate`, and its `.backup` | **No** |
| `.terraform/` | No |
| Files with values that contain secrets | No |

## In a cloud

Only the blocks are different. A storage at AWS, for example:

```hcl
resource "aws_s3_bucket" "pictures" {
  bucket = "amina-shop-pictures"

  tags = {
    project = "shop"
  }

  lifecycle {
    prevent_destroy = true
  }
}
```

`prevent_destroy` is a safety catch: a plan that would delete this storage fails. Use it for everything that contains data. (This block was not run for this post, because it needs an account.)

## How a team works with it

1. Change the file in a branch.
2. The pipeline runs `plan` and writes the result into the pull request.
3. Somebody else reads the **plan**, and not only the file.
4. After it is accepted, the pipeline runs `apply`.

And the most important rule: **no more changes by hand** in the web page. Otherwise the next `apply` undoes them, usually at the worst moment.

## When not

- **You are getting to know a product:** click around first. Write it down when you know what you want.
- **What runs inside the server** is not the task of this tool. For that, use a container image, or tools such as Ansible.
- **One small project on a platform** such as Render needs none of this.

## Common mistakes

- **Typing `yes` without reading the plan.**
- **The state in Git.**
- **Everything in one state:** network, database and test page. A mistake can then hit everything. Divide it by things that change together.
- **No fixed versions of the providers.**
- **Copying blocks from the internet** without knowing whether they open something to the world.

## Summary

- You describe the result in a file, and the program does what is missing.
- `plan` shows it, `apply` does it, `destroy` removes it.
- Watch out for "destroy" and "forces replacement".
- The state connects the file with reality. Keep it safe and secret.
- After that, change nothing by hand.

## Check yourself

> [!QUESTION] You run `tofu apply` twice without changing anything. What happens the second time?
>
> - [ ] Everything is created a second time
> - [ ] Everything is deleted and created again
> - [x] Nothing, because reality already matches the file
>
> You describe a result and not steps. The program compares and finds no difference.

> [!QUESTION] The plan shows `-/+` and "forces replacement" for your database. What does that mean?
>
> - [x] It will be deleted and created again, and the data are gone
> - [ ] It is moved to a faster machine
> - [ ] Only its name changes, the data stay
>
> Stop here. Find out which change causes it, and whether there is another way. For such things, `prevent_destroy` is worthwhile.

> [!QUESTION] Why does the state not belong in Git?
>
> - [ ] It is too large
> - [x] It can contain passwords, and two people could overwrite it
> - [ ] Git cannot store JSON
>
> It belongs in a common, encrypted place with a lock. Git has no lock, and what was once in it stays in its history.

> [!QUESTION] A colleague changes a firewall rule by hand in the web page. What happens at the next `apply`?
>
> - [ ] The program takes over the new rule into the file
> - [ ] The rule is added a second time
> - [x] The program puts back what the file says
>
> For the program, the file is right. If the change was good, write it into the file. The plan shows such differences beforehand.

**Next:** your server is running. How do you find out that it is still running tomorrow? [Monitoring Basics](/en/cloud-devops/monitoring-basics/).

**Read more:** the documentation of [OpenTofu](https://opentofu.org/docs/) and of [Terraform](https://developer.hashicorp.com/terraform/docs).
