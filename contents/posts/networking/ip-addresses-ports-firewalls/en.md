---
title: "IP Addresses, Ports and Firewalls"
description: "Why 'connection refused' and 'timed out' mean different things, who can reach your server, and how to open only the doors that you need."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [networking, firewall, linux, beginners]
draft: true
---

Your app runs on the server. You open its address in the browser, and nothing happens. Is the app dead? Is the address wrong? Does something stand in between? You try things at random, and after an hour you switch off the firewall. Now it works, and so does your database, for the whole internet.

With three ideas, you can find the cause in minutes: **address**, **port** and **firewall**.

You need [How the Web Works](/en/networking/how-the-web-works/) and a little [Linux](/en/operating-systems/linux-basics/).

## Address: which computer?

Each device in a network has an [IP address](/glossary/#ip-address):

- **IPv4**: `203.0.113.7`, four numbers from 0 to 255. There are about 4 billion of them, and that is not enough.
- **IPv6**: `2001:db8::7`, much longer. There are enough for everything.

Not every address can be reached from the internet. Some are only for use at home or inside a company, and are used again in every house:

| Address | Meaning |
|---|---|
| `10.…`, `172.16.…` to `172.31.…`, `192.168.…` | **Private**: only inside a network |
| `127.0.0.1` (name: `localhost`) | This computer itself |
| `0.0.0.0` | For a server: "on all addresses of this computer" |
| Most others | Public |

Your phone at home probably has something like `192.168.1.23`. To the outside, the whole house appears with **one** public address, and the router translates. This is called **NAT**. Therefore, nobody can simply call your laptop from outside.

### What does `/24` mean?

You will see things like `192.168.1.0/24`. It is a **range**. The number says how much at the front is fixed: `/24` means the first three numbers. So it is all addresses from `192.168.1.0` to `192.168.1.255`, 256 of them. The smaller the number, the larger the range:

| Range | Addresses |
|---|---|
| `203.0.113.7/32` | 1, exactly this one |
| `192.168.1.0/24` | 256 |
| `192.168.0.0/16` | 65,536 |
| `10.0.0.0/8` | 16,777,216 |
| `0.0.0.0/0` | All of them: the whole internet |

Remember the first and the last one. In a firewall, they are the difference between "only me" and "everybody".

## Port: which program?

On one computer, many programs wait for visitors. The **port**, a number from 0 to 65535, says which one is meant. The address is the house, and the port is the door.

| Port | Usually |
|---|---|
| 22 | SSH |
| 53 | DNS |
| 80, 443 | HTTP, HTTPS |
| 5432 | PostgreSQL |
| 6379 | Redis, Valkey |

What is listening on your server?

```text
$ ss -ltn
State  Recv-Q Send-Q Local Address:Port Peer Address:Port
LISTEN 0      5            0.0.0.0:8081      0.0.0.0:*
LISTEN 0      5          127.0.0.1:8080      0.0.0.0:*
LISTEN 0      128          0.0.0.0:22        0.0.0.0:*
```

(With `sudo ss -ltnp`, you also see the names of the programs. On macOS, use `lsof -nP -iTCP -sTCP:LISTEN`.)

Look at the **Local Address**. It is the most important column:

- `0.0.0.0:8081` answers on all addresses, so others can reach it too.
- `127.0.0.1:8080` answers only calls from this computer.

The proof, from the address of the same computer in the network:

```text
$ curl http://192.168.1.50:8080
curl: (7) Failed to connect to 192.168.1.50 port 8080 after 0 ms: Could not connect to server
$ curl http://192.168.1.50:8081
only for this computer
```

The second page should have been private, as its text says. One wrong word in the settings, and it was open. So databases and internal tools should listen on `127.0.0.1` whenever possible.

## Firewall: who may come in?

A **firewall** decides which connections are let through. The usual rule is: **everything is closed, and I open what is needed.**

```mermaid title="Three doors, one after the other"
flowchart LR
  A["Visitor"] --> B{"Firewall of<br/>the cloud"}
  B -->|port open| C{"Firewall of<br/>the server"}
  C -->|port open| D{"Is a program<br/>listening there?"}
  D -->|yes| E["Answer"]
```

For a normal web server, this is enough:

| Port | From where | Why |
|---|---|---|
| 80 and 443 | Everywhere (`0.0.0.0/0`, and `::/0` for IPv6) | Visitors |
| 22 | Only from your address, if possible | You |
| Everything else | Nobody | |

On Ubuntu and Debian, `ufw` is the simple way:

```bash
sudo ufw allow OpenSSH      # first, or you lock yourself out
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

In the cloud, there is usually a second firewall in front of the server, for example "security group" at AWS. A connection must be allowed by **both**.

> [!WARNING]
> Docker opens ports past `ufw`. If you write `ports: "5432:5432"`, the database can be reached from outside, although `ufw` does not show it. This is described in the [Docker documentation](https://docs.docker.com/engine/network/packet-filtering-firewalls/). Write `127.0.0.1:5432:5432`, or leave out `ports` completely.

## Read the error

The two most common messages mean different things:

```text
$ curl http://localhost:9999
curl: (7) Failed to connect to localhost port 9999 after 0 ms: Could not connect to server
```

It came **at once**. This is "connection refused": the computer was reached, but nobody is listening there. (Or a firewall refuses politely.)

```text
$ curl -m 3 http://10.255.255.1
curl: (28) Connection timed out after 3001 milliseconds
```

It took the **whole time**. There was no answer at all. Usually a firewall throws the request away silently, or the address is wrong.

| What you see | Look here first |
|---|---|
| Refused, at once | Is the program running? On which port? On `127.0.0.1`? |
| Timed out | Firewall, address, network |
| `Could not resolve host` | [DNS](/en/networking/dns/), or a typing mistake in the name |
| `502` from a web server | The network is fine. The app behind it does not answer |

## Search from the inside out

When your app cannot be reached, go one step at a time:

1. **On the server:** `curl http://localhost:4000`. No answer? Then it is the app.
2. **On which address?** `ss -ltn`. Is it only on `127.0.0.1`?
3. **From another computer:** `nc -zv shop.example 443` only tries the door, and says `succeeded` if it is open.
4. **Does it not get through?** Now look at the firewalls, first that of the cloud, then that of the server.
5. **By name?** If it works with the address but not with the name, it is DNS.

At the step where it stops working, you have the place.

## Common mistakes

- **Switching off the firewall "to test"**, and forgetting it.
- **A database that is open to the internet.** Such servers are found by automatic searches, often within hours.
- **Closing port 22 while you are connected through it.** Test a second connection before you close the first.
- **Forgetting IPv6.** The rules for IPv4 do not apply to it by themselves.
- **`localhost` in a [container](/en/cloud-devops/docker-basics/).** There, it means the container.

## Summary

- The address says which computer, and the port says which program.
- `127.0.0.1` is only for this computer, `0.0.0.0` for everybody who can get there.
- Close everything, and open only what is needed.
- "Refused" means that nobody is listening. "Timed out" usually means that something blocks.
- Search from the inside out.

## Check yourself

> [!QUESTION] `ss -ltn` shows your database at `0.0.0.0:5432`. The app runs on the same server. What do you change?
>
> - [ ] Nothing, the database needs this
> - [x] Let it listen only on `127.0.0.1`
> - [ ] Take a port that nobody knows
>
> The app is on the same computer, so nobody else needs access. Another port does not help: searches go through all of them.

> [!QUESTION] A connection fails immediately with "refused". What is the most likely cause?
>
> - [x] No program is listening on this port
> - [ ] The firewall throws the request away silently
> - [ ] The name could not be found
>
> The computer has answered, but there is nobody behind this door. A silent firewall would let you wait until the time is up.

> [!QUESTION] What does a rule for port 22 with `0.0.0.0/0` mean?
>
> - [ ] Nobody may connect
> - [ ] Only this server may connect
> - [x] Everybody on the internet may try to connect
>
> `/0` means that nothing is fixed, so it is every address. If you always work from the same address, allow only that one, with `/32`.

> [!QUESTION] The app answers on the server with `curl localhost:4000`, but not from outside. What do you check next?
>
> - [ ] Whether the app has enough memory
> - [x] On which address it listens, and then the firewalls
> - [ ] Whether the code has a bug
>
> The app works, so the problem is on the way. Go from the inside out: first the address on which it listens, and then each door.

**Next:** nobody wants to remember numbers: [DNS](/en/networking/dns/).

**Read more:** Docker's explanation of [ports and firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/). The private addresses are defined in [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918.html).
