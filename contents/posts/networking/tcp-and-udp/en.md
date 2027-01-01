---
title: "TCP or UDP?"
description: "One makes sure that everything arrives, the other just sends. What that means in practice, with small programs that show it, and why the newest HTTP uses UDP."
author: gorib-tech
date: 2027-01-01
level: intermediate
tags: [networking, tcp, udp, http]
draft: true
---

On a video call, the picture freezes for half a second and then goes on. Nobody would want to wait until the missing half second has been sent again. But if half a second is missing from a bank transfer, that is a disaster.

The internet itself promises neither. It transports small **packets**, and some get lost, arrive twice or overtake each other. On top of it, there are two ways to deal with that: **TCP** and **UDP**.

You need [IP Addresses, Ports and Firewalls](/en/networking/ip-addresses-ports-firewalls/) and [Network Layers](/en/networking/network-layers/).

## The difference in one picture

- **TCP** is a phone call. You dial, the other one answers, and then you talk. If you did not understand something, you ask again.
- **UDP** is a postcard. You write it and throw it into the box. Whether it arrives, you do not find out.

| | TCP | UDP |
|---|---|---|
| Before sending | Build a connection | Nothing |
| Lost packets | Are sent again | Are gone |
| Order | As sent | As they arrive |
| If the receiver or the network is too slow | Sends more slowly | Sends on |
| What the program receives | A stream of bytes | Single messages |
| Header of each packet | At least 20 bytes | 8 bytes |
| Typical | Websites, email, databases, SSH | DNS, calls, games, HTTP/3 |

## The handshake

Before TCP sends any data, both sides greet each other, in three steps:

```mermaid title="The three-way handshake"
sequenceDiagram
  participant C as Client
  participant S as Server
  C->>S: SYN: I want to talk, my counter starts at 100
  S->>C: SYN-ACK: fine, I have your 100, mine starts at 300
  C->>S: ACK: I have your 300
  C->>S: Now the data
```

After that, both know that the other one is there and can hear them. And they have agreed on numbers, with which each byte is counted.

The price is **time**. Before the first byte of your request, the message has to go there and back once. If the server is 100 ms away (there and back), you wait 100 ms for nothing but the greeting. With encryption, at least one more round is added with TLS 1.3. So opening a connection once and using it again is worth a lot. Browsers do this, and so does a [connection pool](/en/databases/connection-pools/).

## See it: is somebody there?

Port 4999 on this computer is empty. Both send something there:

```js title="nobody.mjs"
import dgram from 'node:dgram'
import net from 'node:net'

const udp = dgram.createSocket('udp4')
udp.send('hello', 4999, '127.0.0.1', error => {
  console.log('UDP:', error ?? 'sent, no error')
  udp.close()
})

net.connect(4999, '127.0.0.1')
  .on('connect', () => console.log('TCP: connected'))
  .on('error', error => console.log('TCP:', error.code))
```

```text
UDP: sent, no error
TCP: ECONNREFUSED
```

TCP notices at once that nobody is there. UDP reports success, because its job was only to **send**. If you need an answer with UDP, your own program has to wait for it, with a [time limit](/en/backend/timeouts-retries-backoff/), and ask again.

## See it: where does a message end?

Now we send three short messages in each way, `one`, `two` and `three`:

```js title="borders.mjs"
import dgram from 'node:dgram'
import net from 'node:net'

const tcpServer = net.createServer(socket =>
  socket.on('data', data => console.log('TCP received:', JSON.stringify(data.toString()))))
tcpServer.listen(4001, '127.0.0.1', () => {
  const client = net.connect(4001, '127.0.0.1', () => {
    client.write('one')
    client.write('two')
    client.end('three')
  })
  client.on('close', () => tcpServer.close())
})

const udpServer = dgram.createSocket('udp4')
let received = 0
udpServer.on('message', message => {
  console.log('UDP received:', JSON.stringify(message.toString()))
  if (++received === 3) udpServer.close()
})
udpServer.bind(4002, '127.0.0.1', () => {
  const client = dgram.createSocket('udp4')
  client.send('one', 4002, '127.0.0.1')
  client.send('two', 4002, '127.0.0.1')
  client.send('three', 4002, '127.0.0.1', () => client.close())
})
```

```text
UDP received: "one"
UDP received: "two"
UDP received: "three"
TCP received: "onetwothree"
```

This surprises many people. TCP does not know messages. It is a **stream of bytes**, like water from a tap. All bytes arrive, in the right order, but the borders between your `write` calls are lost. Next time, it might be `onet` and `wothree`.

So every protocol on top of TCP has to say itself where something ends. HTTP/1.1 does it with an empty line after the headers and with `Content-Length`. If you build something of your own, for example send one JSON object per line.

(With UDP, the order here was right only because everything stayed on one computer. Do not rely on it.)

## How TCP repairs losses

The receiver confirms what has arrived. If a confirmation is missing, the sender sends the packet again. And everything that came after the gap has to **wait**, because TCP promises the order.

Also, TCP is polite. It starts slowly and sends faster and faster until packets get lost. Then it slows down. This is called **congestion control**, and it is the reason why the internet does not collapse when everybody is watching films in the evening. It is also the reason why a new connection is slower at the beginning than after some seconds.

## Why HTTP/3 uses UDP

A page has 50 files. HTTP/2 sends them mixed through **one** TCP connection. If one packet with a piece of a picture is lost, TCP stops everything behind it, including the finished style sheet that has nothing to do with it. This is called **head-of-line blocking**, and on bad mobile networks, you feel it.

TCP is built into the operating systems and into many devices along the way, so it can hardly be changed any more. Therefore, a new protocol was built on top of UDP: **QUIC** ([RFC 9000](https://www.rfc-editor.org/rfc/rfc9000.html)). It repairs losses itself, but for each file separately. It also joins the greeting and the encryption into one round, and survives a change from Wi-Fi to the mobile network. HTTP over QUIC is **HTTP/3** ([RFC 9114](https://www.rfc-editor.org/rfc/rfc9114.html)).

So "UDP is unreliable" is only half the truth. UDP **leaves reliability to you**. QUIC shows that one can do it well. It also shows how much work it is.

> [!TIP]
> For HTTP/3, the firewall has to let **UDP** through on port 443, and not only TCP. If it does not, browsers simply use HTTP/2, and nobody notices that the faster way is closed.

## Which one do you take?

Usually, you do not have to choose, because the protocol has already done it. If you do:

- **TCP**, if everything has to arrive. That is almost always so.
- **UDP**, if something old is worth nothing: voice, video, positions in a game, measured values every second.
- **UDP**, if question and answer fit into one packet each, as with DNS.
- **WebSockets or WebRTC** in the browser. There, you do not get at TCP and UDP directly. See [Polling, SSE and WebSockets](/en/system-design/polling-sse-websockets/).

If you find yourself building numbering, confirmation and repetition on top of UDP, stop. Take TCP or a finished library for QUIC.

## Common mistakes

- **"One `write` is one `data`."** It works on your computer and fails in real life.
- **Believing that `send` without an error means "arrived"**, with UDP.
- **Believing that TCP guarantees that the work was done.** It only says that the bytes arrived at the other computer. Whether the program saved the order, only its answer tells you.
- **A new connection for each request.** You pay for the greeting every time.
- **"UDP is faster", full stop.** It starts sooner and does not wait. On a good line, a large file does not arrive any faster.

## Summary

- TCP: connection, order, repetition, polite speed. UDP: just send.
- The handshake costs one way there and back before the first byte.
- TCP is a stream without borders between messages. UDP keeps them.
- HTTP/3 uses QUIC on top of UDP, so that one lost packet does not stop everything.
- If you are not sure, take TCP.

## Check yourself

> [!QUESTION] Your program calls `write` twice. How often does `data` come at the other end?
>
> - [ ] Exactly twice
> - [ ] Once at most
> - [x] One cannot know: once, twice or more often
>
> TCP guarantees the bytes and their order, but not the borders. Your own protocol has to say where a message ends.

> [!QUESTION] Why does a voice call usually use UDP?
>
> - [x] A piece of sound that arrives too late is useless
> - [ ] UDP loses fewer packets
> - [ ] UDP encrypts the call
>
> TCP would stop everything until the lost piece has been sent again. In a conversation, a tiny crackle is better than a pause.

> [!QUESTION] A UDP `send` reports no error. What do you know?
>
> - [ ] The message arrived
> - [ ] Somebody is listening on this port
> - [x] Only that the message was sent off
>
> UDP expects no confirmation. In our example, nobody was there at all, and there was still no error.

> [!QUESTION] Which problem of HTTP/2 does HTTP/3 solve by leaving TCP?
>
> - [ ] The pages were not encrypted
> - [x] One lost packet held up all files of the connection
> - [ ] Only one file could be fetched at a time
>
> HTTP/2 can already send many files at once. But to TCP, they are one single stream, so a gap stops all of them. QUIC treats each one separately.

**Next:** how does a packet find its way? [Subnets, Routing and NAT](/en/networking/subnets-routing-nat/).

**Read more:** the definitions of [TCP (RFC 9293)](https://www.rfc-editor.org/rfc/rfc9293.html) and [UDP (RFC 768)](https://www.rfc-editor.org/rfc/rfc768.html). The one for UDP is only three pages long.
