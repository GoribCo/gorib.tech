---
title: "DNS: How Names Become Addresses"
description: "Follow a name from the root of the internet to an IP address, read real answers with dig, and learn why a change to a domain takes time."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [dns, networking, system-design, beginners]
draft: true
---

You move your website to a new server and change the address of your domain. You see the new site at once. Your friend still sees the old one, an hour later. Did you do something wrong?

Probably not. You have met **DNS**, the Domain Name System. It turns names such as `example.com` into numbers such as `104.20.23.154`, which computers use to find each other. Every visit to every website begins with it. When it does not work, it looks as if the whole internet is broken.

## A phone book that nobody owns alone

There are hundreds of millions of domains, and they change all the time. No single computer could hold them all. So the work is divided. Read a name **from right to left**:

```text
www . example . com .
                    └ the root, usually not written
                └ top-level domain
      └ the domain that somebody registered
└ a name that the owner of the domain chose
```

Each level knows only who is responsible for the next one:

```mermaid title="Who knows where example.com is?"
sequenceDiagram
  participant Y as Your computer
  participant R as Resolver
  participant A as Root server
  participant B as Server for .com
  participant C as Server for example.com
  Y->>R: Where is example.com?
  R->>A: Where is example.com?
  A-->>R: Ask the servers for .com
  R->>B: Where is example.com?
  B-->>R: Ask hera.ns.cloudflare.com
  R->>C: Where is example.com?
  C-->>R: 104.20.23.154
  R-->>Y: 104.20.23.154
```

Your computer does not do all that walking. It asks a **resolver**, usually from your internet provider or a public one, and the resolver does the work. The last server in the chain, which really knows the answer, is called **authoritative**.

You can watch it. `dig` is available on macOS and Linux:

```bash
dig +trace example.com
```

```text
.			479432	IN	NS	k.root-servers.net.
com.			172800	IN	NS	f.gtld-servers.net.
example.com.		172800	IN	NS	hera.ns.cloudflare.com.
example.com.		300	IN	A	104.20.23.154
```

(Shortened to one line for each step.) These are exactly the steps from the drawing.

## Why it is fast anyway

If every visit began with this journey, the web would be slower. So the resolver **remembers** the answer. Each answer says for how many seconds this is allowed. This number is the **TTL** (time to live). Ask twice, with three seconds in between:

```text
$ dig +noall +answer example.com
example.com.		136	IN	A	172.66.147.243
example.com.		136	IN	A	104.20.23.154

$ dig +noall +answer example.com
example.com.		133	IN	A	172.66.147.243
example.com.		133	IN	A	104.20.23.154
```

The number went from 136 to 133. We are looking at a copy whose time is running out. At 0, the resolver asks again.

Now you know what happened with your friend: their resolver still had the old answer. DNS does not "spread" a change to anybody. Old copies simply have to expire.

### Move without a break

1. **Some days before**, lower the TTL, for example to 300 seconds. Wait until the **old** TTL has passed.
2. Change the address.
3. Let the **old server run** for a while. Some visitors will still arrive there.
4. When everything works, raise the TTL again.

A short TTL lets you change quickly, but causes more questions. A long one is efficient, but you wait longer. It is a typical trade-off.

## Kinds of records

An entry in DNS is called a **record**. These are the ones you will meet:

| Type | What it says | Example |
|---|---|---|
| `A` | The name has this IPv4 address | `104.20.23.154` |
| `AAAA` | The name has this IPv6 address | `2606:4700:10::ac42:93f3` |
| `CNAME` | This name is another name for that one | `www.github.com` → `github.com` |
| `MX` | Email for this domain goes to this server | `10 mx-in1001.wikimedia.org.` |
| `TXT` | Any text, often to prove that a domain is yours | Rules against forged email |
| `NS` | These servers are responsible for this domain | `hera.ns.cloudflare.com.` |

A `CNAME` in real life:

```text
$ dig +noall +answer www.github.com
www.github.com.		1758	IN	CNAME	github.com.
github.com.		46	IN	A	140.82.121.3
```

It is practical when a hosting service gives you a name instead of a number. If the service changes the address behind it, you do not have to do anything. But a `CNAME` is not allowed for the domain itself, such as `example.com` without anything in front. Many providers have their own solution for that, often called `ALIAS` or `ANAME`.

## DNS as a tool in system design

DNS is the first place where you can influence where a visitor goes:

- **Several addresses.** `example.com` answered with two above. Clients can use either of them, so the load is shared a little. But DNS does not know whether a server is alive.
- **By place.** Some providers give a visitor in Dhaka another address than one in São Paulo, so that each reaches a server nearby. A [CDN](/en/system-design/cdn/) works like this, or with one address that many places share.
- **When something fails.** A provider can check your servers and take a broken one out of its answers. Because of the TTL, this does not work at once for everybody.

For sharing the work precisely, and reacting within seconds, you use a [load balancer](/en/system-design/load-balancing/). DNS then only has to point to it.

## A quiet single point of failure

If the servers for your domain do not answer, new visitors cannot find you, even if your website runs perfectly. So:

- Every domain should have at least two name servers. Your provider usually does this for you.
- **Do not forget to pay for the domain.** It sounds silly, but many sites have disappeared that way. Turn on automatic renewal.
- **Protect the account** at your registrar with a second factor. Whoever controls it can send all your visitors and your email somewhere else.

## Common mistakes

- **Lowering the TTL at the moment of the move.** Copies with the old, long TTL are already out there. Do it earlier.
- **Switching off the old server at once.**
- **Looking for the problem in the server** when the name does not resolve. Check with `dig` first. If the answer is empty, the server never got a request.
- **Forgetting your own computer.** Browser and operating system keep copies too.
- **Changing the name servers and losing records.** When you move a domain to another provider, copy **all** records, also those for email.

## Summary

- DNS turns names into addresses, step by step from right to left.
- A resolver does the work and keeps the answers for as long as the TTL allows.
- A change is not spread. Old copies expire.
- `A` and `AAAA` point to addresses, `CNAME` to another name, `MX` to a mail server.
- DNS can direct visitors, but it reacts slowly.

## Check yourself

> [!QUESTION] You changed the address of your domain. Some people still reach the old server. Why?
>
> - [ ] Their browser is too old
> - [x] Their resolver still has a copy of the old answer
> - [ ] The new server is too slow
>
> The copy may be used until its TTL has passed. That is why the old server should go on running for a while.

> [!QUESTION] The TTL of your record is one day. You want to move on Friday. When do you lower it?
>
> - [ ] On Friday, just before the move
> - [ ] After the move
> - [x] At least a day before
>
> On Thursday, resolvers may still hold a copy that is valid for a whole day. Only when all of these have expired do all resolvers know the short TTL.

> [!QUESTION] What does a root server answer to the question about `example.com`?
>
> - [x] Which servers are responsible for `.com`
> - [ ] The IP address of `example.com`
> - [ ] That it does not know this domain
>
> Each level only knows the next one. This is how the work can be shared among many, and no computer has to know every name.

> [!QUESTION] Why is DNS alone not a good way to avoid a broken server?
>
> - [ ] Because a name can have only one address
> - [x] Because clients go on using the old answer until it expires
> - [ ] Because DNS works only within one country
>
> Even if the provider removes the broken server at once, copies of the old answer are still in use. A load balancer reacts within seconds.

**Next:** a name leads to one address, but you have three servers. Who shares the work? [Load Balancing](/en/system-design/load-balancing/).

**Read more:** the original standard, [RFC 1034](https://www.rfc-editor.org/rfc/rfc1034.html), is surprisingly readable. The [list of root servers](https://www.iana.org/domains/root/servers) shows who runs them.
