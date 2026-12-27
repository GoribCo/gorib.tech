---
title: "Cloud Basics: Compute, Storage and Networks"
description: "What you really rent when you rent 'the cloud', the few building blocks behind hundreds of product names, and who is responsible for what."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [cloud, aws, networking, beginners]
draft: true
---

You open the page of a cloud provider for the first time. There are more than two hundred products, with names that say nothing. Where is the thing that runs your app?

Behind all these names, there are only a few ideas. If you know them, you can find your way at every provider. In this post you learn them without opening an account.

You should know [ports and firewalls](/en/networking/ip-addresses-ports-firewalls/) and [Docker](/en/cloud-devops/docker-basics/).

## What is the cloud?

Somebody else's computers, which you rent by the hour or second, and which you can order **with a command** and not with a letter.

The last part is the important one. In your own cellar, a new server takes weeks. In the cloud it takes a minute, and you give it back when you no longer need it. That is useful if

- you do not know how much you will need,
- you need a lot for a short time,
- you do not want to look after hardware.

It is not automatically **cheaper**. A server that runs with the same load for years often costs less elsewhere. What you pay for is flexibility and work that others do for you.

## Four building blocks

| Block | Question | AWS | Google Cloud | Azure |
|---|---|---|---|---|
| **Compute** | Where does my program run? | EC2, ECS, Lambda | Compute Engine, Cloud Run | Virtual Machines, Container Apps, Functions |
| **Storage** | Where do files lie? | S3 | Cloud Storage | Blob Storage |
| **Database** | Where are the tables? | RDS | Cloud SQL | Azure Database |
| **Network** | Who can reach whom? | VPC | VPC | Virtual Network |

Smaller providers such as Hetzner, DigitalOcean or OVHcloud have fewer products, but the same blocks. Often they are simpler and cheaper for a start.

### Compute: how much do you want to do yourself?

```mermaid title="From left to right, less work and less control"
flowchart LR
  A["Virtual machine<br/>a whole Linux"] --> B["Containers<br/>you bring the image"] --> C["Functions<br/>you bring the code"]
```

- **Virtual machine:** a computer with an operating system. You install, update and protect it. Fits everything.
- **Container service:** you hand over an image, and it runs. It starts more copies when more people come.
- **Function** (serverless): a piece of code runs when something happens, for example when a file arrives. You pay only for the time in which it runs. It must finish quickly, and the first call after a pause can be slow.

For most web apps, a container service is a good beginning.

### Storage: three kinds

- **[Object storage](/en/system-design/object-storage/)** for files: pictures, backups. Practically endless and cheap.
- **Block storage:** a disk for one virtual machine.
- **File storage:** a folder that several machines share.

If you are not sure, it is usually object storage.

### Database as a service

You get an address and a password. The provider takes care of updates, backups and a [replica](/en/databases/replication/). It costs more than installing PostgreSQL on a machine yourself, and for most teams it is worth the money, because a lost database costs much more.

### Network: your own piece

A **virtual network** (VPC) is an area that belongs only to you. Inside it, you make parts, called **subnets**:

```mermaid title="Only the entrance is public"
flowchart TD
  I["Internet"] -->|443| L
  subgraph V["Your virtual network"]
    subgraph P["Public part"]
      L["Load balancer"]
    end
    subgraph Q["Private part"]
      A["App"] --> D[("Database")]
    end
    L --> A
  end
```

Only the entrance has a public address. The app and the database can be reached only from inside. Who may talk to whom is decided by firewall rules, at AWS called **security groups**: "The database accepts port 5432 only from the app."

If you remember one picture from this post, take this one.

## Regions and zones

A **region** is a place, for example Mumbai or São Paulo. In it, there are several **zones**: buildings with their own power and network, near each other.

- **Which region?** Near your users, because [distance costs time](/en/system-design/latency-and-throughput/). And where the law allows your data to be. Not all products exist in every region, and prices differ.
- **Several zones** protect against the failure of a building. This is the normal way for important things.
- **Several regions** protect against the failure of a whole region. That is expensive and complicated, and only few need it.

A disk in one zone cannot be used in another one. Many learn this only when the zone fails.

## Who is responsible?

The provider protects the building, the machines and its own software. **You** protect what you put in and how you set it up. This is called **shared responsibility**, and all providers [describe it](https://aws.amazon.com/compliance/shared-responsibility-model/).

| | Virtual machine | Container service | Function |
|---|---|---|---|
| Building, power, hardware | Provider | Provider | Provider |
| Operating system | **You** | Provider | Provider |
| Your code and its packages | **You** | **You** | **You** |
| Who has access, what is public | **You** | **You** | **You** |
| Your data | **You** | **You** | **You** |

Look at the last three rows: they are always yours. Most data leaks in the cloud do not happen because somebody broke into the provider. A storage was public, or a key lay in Git.

## How you pay

There are many small amounts:

- **Time:** a machine costs money as long as it exists, also when nobody uses it.
- **Amount:** gigabytes stored per month, number of requests.
- **Traffic going out:** data to the internet often cost money, data coming in usually do not. This surprises many people.
- **Forgotten things:** a disk that belongs to nobody, an address without a server, an old test.

Before you order, use the price calculator of the provider. And before you create anything at all, read [Cloud Accounts](/en/cloud-devops/cloud-accounts/), which shows how to set a warning.

## Three ways to use it

1. **The web page** (console): good for looking around and learning.
2. **The command line** (`aws`, `gcloud`, `az`): good for single tasks and scripts.
3. **Files that describe everything:** good for everything that should stay. See [Infrastructure as Code](/en/cloud-devops/infrastructure-as-code/).

Learn with the first, and work with the third. What was clicked together by hand, nobody can build again after a year.

## Which provider should I learn?

It hardly matters for understanding. If job adverts in your area name one, take that. In many places it is AWS, in companies with a lot of Microsoft it is Azure. Learn **one** properly. The second takes a fraction of the time, because the blocks are the same.

You will also hear about **lock-in**: how hard would it be to leave? With a container and PostgreSQL, it is easy. With products that only one provider has, it is hard. Both can be right. Only decide it on purpose.

## Common mistakes

- **Everything public**, because then it works at once.
- **The most complicated solution first**, such as Kubernetes for a page with a hundred visitors.
- **App and database in different regions.** Every query travels.
- **Believing that the provider makes backups of everything.** Look it up for each product.
- **Forgetting to clean up after trying something.**

## Summary

- The cloud is rented computers that you order with a command.
- Compute, storage, database, network: that is behind almost all the names.
- Only the entrance is public. App and database are in the private part.
- Zones protect against the failure of a building.
- What you put in, who has access and your data are always your responsibility.

## Check yourself

> [!QUESTION] Where does the database belong in your virtual network?
>
> - [ ] In the public part, so that the app can reach it
> - [x] In the private part, and only the app may talk to it
> - [ ] In another region, because that is safer
>
> The app is in the same network and reaches it there. Nobody on the internet needs access, and so nobody should have it.

> [!QUESTION] A storage with customer data was public by mistake. Who is responsible?
>
> - [x] You, because you decide who has access
> - [ ] The provider, because the storage belongs to them
> - [ ] Nobody, that is the risk of the cloud
>
> The provider protects the machines. What is open to whom is your setting, for every product.

> [!QUESTION] You run a virtual machine for tests and use it one hour a week. What does it cost?
>
> - [ ] Only one hour a week
> - [ ] Nothing, as long as nobody visits it
> - [x] Every hour in which it is running, also without use
>
> You pay for having it. Switch it off after the test, and check whether the disk still costs something.

> [!QUESTION] Why do you put two copies of your app into two zones?
>
> - [ ] So that visitors far away get faster answers
> - [x] So that one building can fail without your app being down
> - [ ] Because one zone allows only one copy
>
> Zones have their own power and network. They are close to each other, so for faster answers far away you need another region or a [CDN](/en/system-design/cdn/).

**Next:** before you open an account: [Cloud Accounts: Permissions and Spending Alerts](/en/cloud-devops/cloud-accounts/).

**Read more:** Google's [overview of its cloud](https://cloud.google.com/docs/overview) explains regions, zones and projects, and is short.
