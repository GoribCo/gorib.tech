---
title: "Cloud Accounts: Permissions and Spending Alerts"
description: "Set up a new cloud account so that no surprise bill and no stolen key can ruin your month. Four steps before you create the first server."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [cloud, security, iam, costs]
draft: true
---

Somebody follows a tutorial, starts a few machines, and forgets them. Somebody else uploads their project to GitHub, with a key in it. A program finds it, often within minutes, and starts large machines to calculate cryptocurrency. In both cases, the bill at the end of the month is a shock.

Both can be prevented in half an hour, **before** you create anything. This post shows the steps with AWS as an example. At Google Cloud and Azure, the names differ, but the ideas are the same.

You need [Cloud Basics](/en/cloud-devops/cloud-basics/).

## Step 1: protect the main account

When you sign up, you get an account that may do **everything**: delete everything, order everything, close the account. At AWS it is called **root user**.

1. Give it a long password from a password manager that is used nowhere else.
2. Turn on a **second factor**, best of all a passkey or a security key.
3. Do **not** create access keys for it. If some exist, delete them.
4. Then put it away. You need it only for a few things, such as changing the way of payment.

For your daily work, create a user of your own.

## Step 2: a warning about costs

Do this **now**, and not when the first machine is running.

At AWS, it is under **Billing and Cost Management → Budgets**. Create a budget with a small amount, for example 5 dollars a month, and let it write to you:

- when half of it has been spent,
- when all of it has been spent,
- when it is **expected** to be exceeded. This one comes earliest.

> [!IMPORTANT]
> A budget **warns**. It does not switch anything off. And the numbers can be some hours old. A real upper limit does not exist in most cases, so look into it yourself from time to time, especially in the first week.

New customers at AWS can choose a **free plan**. It lasts for up to 6 months or until the credits are used up, and then the account is closed, unless you change to the paid plan. In this plan, no surprise bill is possible, which makes it good for learning. (Checked in December 2026. The [conditions](https://aws.amazon.com/free/) have changed several times, so read them.)

## Step 3: rights, as few as possible

Who may do what is decided by **IAM** (identity and access management). Four words are enough for the beginning:

| Word | Meaning |
|---|---|
| **User** | A person |
| **Group** | Several people with the same rights |
| **Role** | Rights that somebody or something **puts on** for a time, like a jacket |
| **Policy** | A list of what is allowed |

A policy at AWS looks like this:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::shop-pictures/*"
    }
  ]
}
```

Read it as a sentence: "Allowed is: reading and writing files, in the storage `shop-pictures`." Nothing else. Whoever has only this can neither delete the storage nor start a machine. (The strange date is the version of the language, and not of your file.)

What is not allowed is forbidden. This principle is called **least privilege**: everybody gets exactly what they need for their work, and no more.

In reality, one often begins with too much, because one does not know what is needed. Then come back later and tighten it. The provider can show you which rights were really used in the last months.

## Step 4: no keys that live forever

A permanent key is a text that works for everybody who finds it. The best key is one that **does not exist**.

```mermaid title="Rights without a stored key"
flowchart LR
  A["Your app<br/>on a server"] -->|puts on| R["Role: may read<br/>pictures"]
  B["GitHub Actions"] -->|proves who it is| R2["Role: may<br/>release"]
  R --> S[("Storage")]
  R2 --> T["Server"]
```

- **Your app** that runs in the cloud gets a **role**. The program receives short-lived access by itself, and nothing is stored in a file.
- **GitHub Actions** can prove who it is with a short-lived sign (OpenID Connect), instead of a key in the secrets.
- **You** on your laptop sign in through the browser. The access expires after some hours.

If you really need a permanent key, then with very few rights, and with a date on which you replace it.

And if one was in Git? Make it **invalid at once**, at the provider. Deleting the commit is not enough. [Settings and Secrets](/en/cloud-devops/settings-and-secrets/) describes it.

## Keep things apart

An account is also a wall. Many companies have separate accounts (at Google "projects", at Azure "subscriptions") for trying out, for tests and for the real system. If somebody deletes everything in the test account, the shop still runs. And you see at once what each costs.

Also for learning: use an account of its own for it, and not the one of your company.

**Tags** help too: small notes on each thing, such as `project=shop` and `owner=amina`. In half a year, nobody knows what `test-2-new` was for.

## Clean up

After each exercise:

1. Delete what you created. If you made it with [files](/en/cloud-devops/infrastructure-as-code/), one command is enough.
2. Look into **every region** that you used. Things in other regions are easily overlooked.
3. Typical leftovers: disks, saved images, public addresses, load balancers, databases that were only stopped.
4. Look at the costs after two days. Is it still zero?

## If a surprise bill does come

Stay calm and act in this order:

1. Stop what is running, and make the keys invalid.
2. Change passwords, and look for users and roles that you do not know, in all regions.
3. Write to the support of the provider at once and explain what happened. There is no right to a refund, but in cases of misuse or an honest mistake, providers do sometimes help.

## Common mistakes

- **Working with the main account.**
- **`"Action": "*", "Resource": "*"`** because something did not work. Look for the one right that is missing. The error message usually names it.
- **One key for everything**, shared in the chat.
- **A warning to an address that nobody reads.**
- **Thinking that "free" applies to everything.** It applies to certain products up to a certain amount.

## Summary

- Protect the main account with a second factor, and do not use it daily.
- Set a warning before you create the first thing. It does not stop anything.
- Give as few rights as possible.
- Use roles and short-lived access instead of permanent keys.
- Clean up after every exercise, in all regions.

## Check yourself

> [!QUESTION] You have set a budget of 5 dollars. What happens when it is reached?
>
> - [ ] All machines are switched off
> - [x] You get a message, and everything goes on
> - [ ] The provider pays the rest
>
> It is a warning and not a limit. You have to act yourself, so the message must go to an address that you read.

> [!QUESTION] Your app on a server should read files from a storage. What is the best way?
>
> - [ ] A permanent key in the code
> - [ ] The key of the main account in an environment variable
> - [x] A role with the right to read this storage
>
> The app then gets short-lived access by itself. There is nothing that could end up in Git or in a log.

> [!QUESTION] Something does not work: "not authorized to perform s3:PutObject". What do you do?
>
> - [x] Allow exactly this action for exactly this storage
> - [ ] Allow everything, and tidy up later
> - [ ] Use the main account
>
> The message says what is missing. "Later" rarely comes, and with full rights a stolen key can do everything.

> [!QUESTION] You followed a tutorial and deleted the machine. After a week, there are still costs. What do you check first?
>
> - [ ] Whether the provider has made a mistake
> - [x] Disks, addresses and other regions
> - [ ] Whether the password is still right
>
> A machine often leaves something behind that is paid for separately. The overview of costs shows for which product and in which region.

**Next:** describe what you want in files, and one command creates it or removes it: [Infrastructure as Code](/en/cloud-devops/infrastructure-as-code/).

**Read more:** the [recommendations of AWS on access](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html) and on [budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html).
