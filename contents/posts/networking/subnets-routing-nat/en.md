---
title: "Subnets, Routing and NAT"
description: "How a packet finds its way from your phone to a server and back, why every home uses the same addresses, and how to divide a network in the cloud."
author: gorib-tech
date: 2027-01-01
level: intermediate
tags: [networking, subnets, nat, cloud]
draft: true
---

Your phone has the address `192.168.1.23`. So has a phone at your neighbour's. Both open the same website at the same time, and each gets its own page. How does the answer find the right phone?

Later, in the cloud, you are asked: "Which range for the network? How many subnets? Public or private?" These are the same ideas, and you find them all in the little box at home: the router.

You need [IP Addresses, Ports and Firewalls](/en/networking/ip-addresses-ports-firewalls/), especially the part about ranges like `/24`.

## Subnet: who is my neighbour?

A **subnet** is a range of addresses that belong together. Within it, devices talk to each other directly. Everything else goes through a **router**.

So for each packet, your device asks one question: is the destination in my range?

```js title="subnet.mjs"
const toNumber = address => address.split('.').reduce((n, part) => n * 256 + Number(part), 0)

export function inRange(address, range) {
  const [start, bits] = range.split('/')
  const size = 2 ** (32 - bits)
  return Math.floor(toNumber(address) / size) === Math.floor(toNumber(start) / size)
}

console.log(inRange('10.0.1.77', '10.0.1.0/24'))
console.log(inRange('10.0.2.77', '10.0.1.0/24'))
console.log(inRange('10.0.2.77', '10.0.0.0/16'))
```

```text
true
false
true
```

An IPv4 address is simply a number with 32 bits. `/24` says that the first 24 are the same for all in the range. So 8 bits remain, which gives 2⁸ = 256 addresses. Each step in the number halves or doubles the range:

| Range | Addresses |
|---|---|
| `/16` | 65,536 |
| `/20` | 4,096 |
| `/24` | 256 |
| `/26` | 64 |
| `/28` | 16 |

Not all of them can be used. In an ordinary network, the first address stands for the network itself, and the last one means "to everybody". Cloud providers keep a few more: AWS, for example, [reserves five in each subnet](https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html). So a `/28` there has 11 free addresses, and not 16.

You often see the same thing written as a **subnet mask**: `255.255.255.0` is `/24`.

## Routing: which way?

Each device has a small list, the **routing table**. In a container, it is so short that you can read it in full:

```text
$ ip route
default via 172.17.0.1 dev eth0
172.17.0.0/16 dev eth0 scope link  src 172.17.0.2
```

Read from the bottom to the top:

- To `172.17.0.0/16`: directly, through the network card `eth0`. Those are the neighbours.
- **To everything else** (`default`): give it to `172.17.0.1`. This is the **default gateway**, the door to the world.

You can also ask for a single address:

```text
$ ip route get 172.17.0.9
172.17.0.9 dev eth0  src 172.17.0.2
$ ip route get 1.1.1.1
1.1.1.1 via 172.17.0.1 dev eth0  src 172.17.0.2
```

If several lines fit, the **most exact** one wins: `/24` beats `/16`, and `default` (`/0`) comes last. (On macOS, `netstat -rn` shows the table.)

The router does the same thing with its own table, and so does the next one. No router knows the whole way. Each knows only the next step. `traceroute example.com` shows the stations.

## DHCP: where does my address come from?

You join a Wi-Fi network, and everything works. Nobody typed in an address. **DHCP** did that, in four short messages:

```mermaid title="A new device gets an address"
sequenceDiagram
  participant P as Phone
  participant R as Router (DHCP)
  P->>R: Discover: is there anybody who gives out addresses?
  R->>P: Offer: you could have 192.168.1.23
  P->>R: Request: yes, I take it
  R->>P: Ack: it is yours for 24 hours
```

(The time is an example. Each network decides it.)

Together with the address come the other things that a device needs: the range, the default gateway and a [DNS](/en/networking/dns/) server.

The address is only **lent**. Later, the device may get another one. So a printer or a server at home should have a fixed one: in the router, you can reserve an address for a device.

And if a device has an address that begins with `169.254.`? Then it has got no answer from DHCP and has helped itself. The fault lies between the device and the router.

## NAT: one address for the whole house

Private addresses, such as `192.168.…`, are [used again everywhere](https://www.rfc-editor.org/rfc/rfc1918.html), and no router on the internet passes them on. So the router at home **replaces** the sender. This is **NAT** (Network Address Translation):

```mermaid title="The router remembers who asked"
flowchart LR
  A["Phone<br/>192.168.1.23 : 51000"] --> R{"Router<br/>203.0.113.7"}
  B["Laptop<br/>192.168.1.40 : 51000"] --> R
  R -->|"from 203.0.113.7 : 62001<br/>from 203.0.113.7 : 62002"| S["Web server"]
```

In its table, it writes down:

| Outside | Belongs to |
|---|---|
| Port 62001 | `192.168.1.23:51000` |
| Port 62002 | `192.168.1.40:51000` |

The answer comes to port 62002, so it is for the laptop. This is the solution of the riddle from the beginning. Your neighbour has another router with another public address, and so the answers never get mixed up.

Three consequences that you will meet:

- **Nobody can call in from outside** without being asked. There is no line for it in the table. If you want it, you need **port forwarding**, a fixed line in the table. Many mobile and some home providers do NAT for many customers together. Then not even that works.
- **Many visitors share one address.** A school or a whole mobile network can look like a single visitor. So a [rate limit](/en/backend/rate-limiting/) only by IP address hits the wrong people.
- **Silent connections die.** The router deletes lines that have not been used for some time. Long connections therefore send a small sign of life now and then.

> [!IMPORTANT]
> NAT is not a firewall. It blocks calls from outside only as a side effect. With IPv6, there are enough addresses, and NAT is usually not needed. Then only a real firewall protects the devices.

## VPN: a tunnel

You are at a café and need the internal server of your company, `10.0.2.15`. From the internet, this address cannot be reached.

A **VPN** (Virtual Private Network) builds an encrypted tunnel. Your laptop gets an additional network card that exists only in software, and a new line in the routing table: "`10.0.0.0/16` through the tunnel". The packet is encrypted, put into another packet, and sent to the VPN server. That one unpacks it and passes it on.

You see that it is nothing new: an envelope in an envelope, plus a route. A modern and simple program for it is [WireGuard](https://www.wireguard.com/).

Two things that are often misunderstood:

- A VPN does not make you anonymous. It only moves the trust: now the operator of the VPN sees where you go, instead of the café.
- Whoever is inside is not automatically trustworthy. More about this is in [Zero Trust](/en/security/zero-trust/).

## The same in the cloud

In the cloud, you draw this network yourself. For example `10.0.0.0/16`, divided into four equal parts:

| Subnet | From | To | Addresses |
|---|---|---|---|
| `10.0.0.0/18` | `10.0.0.0` | `10.0.63.255` | 16,384 |
| `10.0.64.0/18` | `10.0.64.0` | `10.0.127.255` | 16,384 |
| `10.0.128.0/18` | `10.0.128.0` | `10.0.191.255` | 16,384 |
| `10.0.192.0/18` | `10.0.192.0` | `10.0.255.255` | 16,384 |

What makes a subnet "public" or "private"? Only its routing table:

- **Public subnet:** `default` goes to the gateway to the internet. The load balancer belongs here.
- **Private subnet:** there is no way in from the internet. The app and the database belong here. If they have to call out, for example for updates, this goes through a **NAT gateway**. It costs money for each gigabyte, which [surprises many people](/en/cloud-devops/cloud-costs/).

Two rules that save trouble later:

1. **Choose ranges that do not overlap**, not even with those of the office or of other projects. If two networks both use `10.0.0.0/16`, you cannot simply connect them. And changing the addresses later is hard work.
2. **Do not plan too tightly.** Kubernetes, for example, often needs an address for each pod.

## Common mistakes

- **Overlapping ranges.** At home `192.168.1.0/24`, in the office too, and the VPN does not work.
- **The database in a public subnet.**
- **A subnet that is too small.** Suddenly no new server can start, and the message does not say why.
- **Forgetting the way back.** A packet arrives, but the answer has no route. It looks like a firewall problem.
- **Taking NAT for protection.**

## Summary

- Neighbours in a subnet talk directly. Everything else goes to the default gateway.
- In the routing table, the most exact line wins.
- DHCP lends each device an address, and tells it the gateway and DNS.
- NAT lets many devices share one public address, with the help of ports.
- In the cloud, public or private is a question of the routing table. Choose ranges that do not overlap.

## Check yourself

> [!QUESTION] Your computer has `10.0.1.5/24` and sends something to `10.0.2.9`. What happens?
>
> - [ ] It sends it directly, because both begin with `10.0`
> - [x] It gives it to the default gateway
> - [ ] It is an error, because private addresses cannot talk
>
> With `/24`, the first three numbers have to be the same. `10.0.2.9` is therefore not a neighbour, and the router has to help.

> [!QUESTION] Two phones in the same house open the same website. How does the router know which answer belongs to whom?
>
> - [x] By the port that it chose itself for each connection
> - [ ] By the name of the phone in the answer
> - [ ] The web server knows the private addresses
>
> The server only sees the public address and a port. In the table of the router, this port belongs to exactly one device and one connection.

> [!QUESTION] A laptop has the address `169.254.12.8` and no internet. What do you check?
>
> - [ ] The DNS server
> - [ ] The website that it wants to open
> - [x] Whether it reaches the router that gives out the addresses
>
> Such an address means that no answer came from DHCP. Without a proper address and a gateway, nothing else can work either.

> [!QUESTION] Two projects each have a network `10.0.0.0/16`, and now they are to be connected. What is the problem?
>
> - [ ] Private networks can never be connected
> - [x] The same address exists on both sides, so the route is not clear
> - [ ] `/16` is too large for it
>
> For `10.0.3.7`, no router could say which side is meant. So plan different ranges from the beginning, even if nobody is thinking of connecting them yet.

**Next:** names instead of numbers: [DNS](/en/networking/dns/).

**Read more:** private addresses are defined in [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918.html), ranges like `/24` in [RFC 4632](https://www.rfc-editor.org/rfc/rfc4632.html), and DHCP in [RFC 2131](https://www.rfc-editor.org/rfc/rfc2131.html).
