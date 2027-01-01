---
title: "Network Layers: OSI and TCP/IP"
description: "Why networks are built in layers, what each one does, what 'layer 4' and 'layer 7' mean, and how the layers help you find a fault."
author: gorib-tech
date: 2027-01-01
level: beginner
tags: [networking, osi, tcp, interview]
draft: true
---

"Is it a layer 4 or a layer 7 problem?" somebody asks in a meeting. In an interview, it is "Name the seven layers of the OSI model". You can learn the list by heart. But then it is only a list, and a week later it is gone.

The layers answer a practical question: **who takes care of what?** If you know that, you also know where to look when something does not work.

You need [How the Web Works](/en/networking/how-the-web-works/) and [IP Addresses, Ports and Firewalls](/en/networking/ip-addresses-ports-firewalls/).

## The idea: envelopes in envelopes

You send a letter to a friend abroad. You write the text, and put it into an envelope with an address. The post office puts the envelope into a sack, and the sack into a lorry. Nobody at the post office reads your letter, and you do not care which lorry it is.

A network works in the same way. Each layer does **one** job, trusts the layer below, and does not look into the content of the layer above:

```mermaid title="Each layer packs the one above into its own envelope"
flowchart TD
  A["Application<br/>GET /products"] --> B["Transport<br/>+ ports: from 51234 to 443"]
  B --> C["Internet<br/>+ IP addresses"]
  C --> D["Link<br/>+ address of the next device"]
  D --> E["Cable or Wi-Fi<br/>electric, light or radio signals"]
```

At the other end, the envelopes are opened in reverse order. This packing is called **encapsulation**.

Because of it, you can change one layer without touching the others. You walk from Wi-Fi to the mobile network, and your browser is still the same. HTTP knows nothing about radio waves.

## TCP/IP: the layers that are really used

The internet works with four layers, as described in [RFC 1122](https://www.rfc-editor.org/rfc/rfc1122.html):

| Layer | Its question | Examples | Its address |
|---|---|---|---|
| **Application** | What do we say to each other? | HTTP, DNS, SSH, email | A name, a URL |
| **Transport** | Which program, and does everything arrive? | [TCP, UDP](/en/networking/tcp-and-udp/) | [Port](/glossary/#port) |
| **Internet** | Which computer, and which way? | IP | [IP address](/glossary/#ip-address) |
| **Link** | How do I get to the next device? | Ethernet, Wi-Fi | MAC address |

The last column is the best help for remembering. Each layer has its own kind of address.

A **MAC address** belongs to a network card, for example `a4:83:e7:2b:10:9c`. It matters only as far as the next device, usually your router. The IP address, on the other hand, names the destination at the far end.

## OSI: the seven layers that everybody talks about

The **OSI model** is a description with seven layers. Real networks were not built exactly like this, but its **numbers** have stayed in the language:

| No. | OSI layer | What it does | In TCP/IP |
|---|---|---|---|
| 7 | Application | The language of the programs: HTTP, DNS | Application |
| 6 | Presentation | Form of the data: encoding, encryption | Application |
| 5 | Session | Start, keep and end a conversation | Application |
| 4 | Transport | From program to program: TCP, UDP | Transport |
| 3 | Network | From computer to computer: IP | Internet |
| 2 | Data link | To the next device: Ethernet, Wi-Fi | Link |
| 1 | Physical | Cable, light, radio | Link |

(Strictly speaking, TCP/IP says little about the cable itself.)

And where does [TLS](/en/networking/https-and-tls/) belong, the encryption of HTTPS? It sits between 4 and 7, and people like to argue about it. In an interview, say exactly that: "Between transport and application. In the OSI model, it is often put at layer 6." It shows more understanding than a single number.

## "Layer 4" and "layer 7" in everyday work

You will mostly hear two numbers:

| | Layer 4 | Layer 7 |
|---|---|---|
| Sees | IP addresses and ports | The whole HTTP request: path, headers, cookies |
| Can decide | "Port 443 to server B" | "`/api` to server B, pictures to server C" |
| [Load balancer](/en/system-design/load-balancing/) | Fast, knows nothing about the content | Flexible, has to open the encryption |
| Firewall | Blocks ports and addresses | Recognises suspicious requests (a *web application firewall*) |

The higher the layer, the more a device understands, and the more it has to do.

## See the layers

`curl` shows how long each layer takes:

```bash
curl -so /dev/null -w 'DNS %{time_namelookup}
TCP %{time_connect}
TLS %{time_appconnect}
First byte %{time_starttransfer}
Total %{time_total}
' https://example.com
```

```text
DNS 0.002737
TCP 0.018406
TLS 0.045770
First byte 0.064237
Total 0.064400
```

The numbers are seconds since the start, and not the length of each step. So here, finding the name took 3 ms, connecting 16 ms more, encryption 27 ms more, and then 18 ms until the first byte of the answer.

That is already a small diagnosis. If the jump is large before `TCP`, the way is long or the network is slow. If it is large before `First byte`, the network is fine, and the **program** on the server is slow.

## Find a fault with the layers

Something does not work, and you have no idea why. Go from the bottom to the top, and stop at the first layer that fails:

| Layer | Question | Command |
|---|---|---|
| Link | Am I connected at all? | `ip link`, or look at the Wi-Fi symbol |
| Internet | Do I reach the computer? | `ping 1.1.1.1` |
| DNS | Is the name found? | `dig example.com` |
| Transport | Is the door open? | `nc -zv example.com 443` |
| TLS and HTTP | Does the program answer properly? | `curl -v https://example.com` |

Two examples:

- `ping 1.1.1.1` works, but `dig example.com` finds nothing. Cable, Wi-Fi and router are fine. It is [DNS](/en/networking/dns/).
- `nc` says that port 443 is open, but `curl` shows `502`. The network has done its work. Look into the logs of the app.

> [!NOTE]
> No answer to `ping` does not prove that a computer is off. Many firewalls block `ping` on purpose. Then go on with `nc`.

## How much do you need to know?

As a web developer: the four layers of TCP/IP, the numbers 4 and 7, and the order for searching. That is enough for almost every day.

For an interview: also the seven names. A well-known English sentence for remembering, from 1 to 7, is "**P**lease **D**o **N**ot **T**hrow **S**ausage **P**izza **A**way" (Physical, Data link, Network, Transport, Session, Presentation, Application). But give an example for each. The list alone says little.

## Common mistakes

- **Only learning the list**, without being able to say what a layer does.
- **Starting the search at the top.** You read code for an hour, and the cable was out.
- **Mixing up MAC and IP address.** One is for the next device, the other for the destination.
- **Thinking that the internet is built exactly like OSI.** It is a way of speaking, and not a building plan.

## Summary

- Each layer has one job and packs the layer above into an envelope.
- TCP/IP has four: link, internet, transport, application.
- OSI has seven. Its numbers 4 (ports) and 7 (HTTP) are used every day.
- Search for a fault from the bottom to the top, and stop at the first layer that fails.

## Check yourself

> [!QUESTION] A load balancer sends `/api` to one group of servers and `/images` to another. On which layer does it work?
>
> - [ ] Layer 3
> - [ ] Layer 4
> - [x] Layer 7
>
> The path is a part of the HTTP request. At layer 4, only addresses and ports can be seen, and both requests go to port 443.

> [!QUESTION] `ping 1.1.1.1` works. `ping example.com` says that the name is unknown. Where is the fault?
>
> - [ ] In the cable or the Wi-Fi
> - [x] In DNS
> - [ ] In the web server of example.com
>
> You reach the internet, so the lower layers work. Only the translation from the name to an address fails. You have not even got as far as the web server.

> [!QUESTION] What does the transport layer add to the data?
>
> - [x] The ports, so that the right program gets it
> - [ ] The IP addresses of both computers
> - [ ] The path, such as `/products`
>
> IP brings the data to the computer. The port says which program there is meant. The path belongs to HTTP, far above.

> [!QUESTION] Why can you change from Wi-Fi to a cable without a new browser?
>
> - [ ] The browser knows both
> - [x] Each layer only relies on the one below, and not on how that one works
> - [ ] Both use the same signals
>
> The browser speaks HTTP and gives the rest away. Whether it travels by radio or by cable is the business of the lowest layer.

**Next:** the layer where it is decided whether everything arrives: [TCP or UDP?](/en/networking/tcp-and-udp/)

**Read more:** [RFC 1122](https://www.rfc-editor.org/rfc/rfc1122.html), section 1.1.3, describes the four layers in the original.
