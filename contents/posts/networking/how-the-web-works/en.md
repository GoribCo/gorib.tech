---
title: "How the Web Works: From Typing an Address to Seeing a Page"
description: "What happens between typing a web address and seeing the page: URLs, DNS, HTTPS, HTTP requests and responses, and how the browser draws the result."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [web, http, dns, beginners]
draft: true
---

You type `example.com` into the browser, press Enter, and less than a second later a page appears. If you build websites, the [frontend](/glossary/#frontend) is what appears in that second. When a page is slow, blank or broken, you need to know which step went wrong.

This post walks through every step, in order, and shows you commands to see each one for yourself.

## Clients and servers

The web is a conversation between two kinds of programs:

- A **client** asks for something. Your browser is a client.
- A **server** answers. It is a program running on a computer that is always on and connected to the internet, waiting for requests.

The client sends a **request** ("please give me the home page"), and the server sends back a **response** (the page, or an error). Everything below is about how that request finds the right server, travels there safely, and turns into a page on your screen.

## What is in a web address

A web address is called a **URL** (Uniform Resource Locator). Take this one:

```text
https://www.example.com:443/blog/first-post?lang=en#comments
```

| Part | Example | What it means |
|---|---|---|
| Scheme | `https` | How to talk to the server. `https` is HTTP with encryption. |
| Host | `www.example.com` | Which server. This is the **domain name**. |
| Port | `443` | Which "door" on the server. Usually left out: `443` is the default for `https`, `80` for `http`. |
| Path | `/blog/first-post` | Which page or file on that server. |
| Query | `?lang=en` | Extra information for the server, as `name=value` pairs. |
| Fragment | `#comments` | A place inside the page. It is never sent to the server; the browser uses it to scroll. |

## The journey of one request

```mermaid title="From an address to a page"
flowchart TD
  A[You type example.com] --> D[1. DNS: the name becomes<br/>an IP address]
  D --> T[2. Connect and encrypt<br/>with TLS]
  T --> R[3. The browser sends<br/>an HTTP request]
  R --> S[4. The server sends<br/>an HTTP response]
  S --> P[5. The browser draws the page<br/>and fetches CSS, JS, images]
```

### Step 1: DNS turns the name into a number

Computers on the internet find each other by **IP address**, a number such as `104.20.23.154`. People prefer names. **DNS** (Domain Name System) is the internet's address book: it turns a domain name into an IP address.

Your computer asks a **DNS resolver**, usually run by your internet provider or a public service. If the resolver does not already know the answer, it asks other DNS servers until it finds the one responsible for that domain. The answer is then cached for a while, so the next lookup is instant.

You can do the lookup yourself. On macOS and Linux, `dig` is usually installed; `nslookup` also works on Windows:

```bash
dig +short example.com
```

```text
104.20.23.154
172.66.147.243
```

A domain can have several addresses, which lets the owner spread visitors over several servers. The numbers you see may differ: they can change over time and from place to place.

### Step 2: connect and encrypt

With the IP address, the browser opens a connection to the server. On top of that connection it sets up **TLS** (Transport Layer Security), the "S" in HTTPS:

- The server proves who it is with a **certificate**, a digital document signed by an organisation that browsers trust.
- Both sides agree on keys, so everything sent after this is **encrypted**: someone on the same Wi-Fi or at your internet provider cannot read or change it. They can usually still see which site you visit, but not which page or what you send.

If the certificate is wrong or expired, the browser shows a full-page warning instead of the site.

### Step 3: the HTTP request

Now the browser speaks **HTTP** (HyperText Transfer Protocol), the language of the web. A request has a **method**, a **path** and **headers** (extra information in `Name: value` lines). In simplified form:

```text
GET / HTTP/1.1
Host: example.com
Accept: text/html
```

The methods you will meet first:

- `GET`: give me something. Opening a page or an image is a GET.
- `POST`: here is some data. Sending a form is usually a POST.
- `PUT`, `PATCH`, `DELETE`: replace, change or delete something, mostly used by [APIs](/glossary/#api).

### Step 4: the HTTP response

The server answers with a **status code**, headers and usually a **body**, the content itself. `curl -I` asks for a page and shows only the status and headers:

```bash
curl -I https://example.com
```

```text
HTTP/2 200
date: Fri, 18 Dec 2026 00:52:51 GMT
content-type: text/html; charset=utf-8
server: cloudflare
last-modified: Sat, 12 Dec 2026 13:58:34 GMT
allow: GET, HEAD
accept-ranges: bytes
age: 6943
cf-cache-status: HIT
cf-ray: a6ba2ff0bdcf5c50-TXL
alt-svc: h3=":443"; ma=86400
```

- `HTTP/2 200`: the version of HTTP used, and the status code. `200` means OK.
- `content-type`: what the body is. Here, an HTML page.
- `age` and `cf-cache-status: HIT`: this copy came from a cache close to you, not from the original server. How that works is the subject of [Caching](/en/system-design/caching/).

Your output will be different in the details: dates, cache values and server names change. In the older Windows PowerShell, type `curl.exe` instead of `curl`, because there `curl` is the name of [another command](https://learn.microsoft.com/en-us/windows/curl/).

The status codes you will see most, grouped by their first digit:

| Code | Meaning | Example |
|---|---|---|
| `2xx` Success | It worked. | `200 OK` |
| `3xx` Redirect | Look somewhere else. | `301 Moved Permanently` |
| `4xx` Client error | The request was wrong. | `404 Not Found`, `403 Forbidden` |
| `5xx` Server error | The server failed. | `500 Internal Server Error` |

Here is a real redirect: GitHub sends everyone who uses plain `http` to the `https` address.

```bash
curl -I http://github.com
```

```text
HTTP/1.1 301 Moved Permanently
Content-Length: 0
Location: https://github.com/
```

The browser follows the `Location` header automatically and makes a new request.

### Step 5: the browser draws the page

The HTML that came back is only text. The browser now:

1. **Reads the HTML** and builds the **DOM** (Document Object Model), a tree of every element on the page.
2. **Finds links to other files** (stylesheets, scripts, images, fonts) and requests each of them, starting again from step 1 for any new domain.
3. **Reads the CSS** and works out the style of every element.
4. **Runs the JavaScript**, which can change the DOM.
5. **Lays out and paints** the page: it calculates where every box goes and draws the pixels.

A single page often needs dozens of requests. This is why large images and many scripts make pages slow.

## See it in your own browser

Every browser has **developer tools** (DevTools). Open them with `F12`, or `Cmd + Option + I` on a Mac, and choose the **Network** tab. Then reload the page. In Safari, first turn on [Show features for web developers](https://developer.apple.com/documentation/safari-developer-tools/enabling-developer-features) under **Settings → Advanced**.

You will see one row for every request: the HTML first, then the CSS, scripts and images. Click a row to see its request and response headers, the status code, and a **Timing** section that shows how long DNS, connecting, TLS and waiting for the server took. This is the same journey as above, measured on a real page.

## A server is just a program

"Server" can sound mysterious. It is not. If you have [Node.js](https://nodejs.org/) installed, these lines are a complete web server:

```js title="server.mjs"
import { createServer } from 'node:http'

// A server is just a program that waits for requests and sends back responses
createServer((req, res) => {
  console.log(req.method, req.url)
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end('<h1>Hello from my own server</h1>')
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not found')
  }
}).listen(3000, () => console.log('Open http://localhost:3000'))
```

Run it with `node server.mjs` and open `http://localhost:3000` in your browser. `localhost` means "this computer", and `3000` is the port. Then try `http://localhost:3000/about`. With curl (the `Date` and connection headers are left out):

```text
$ curl -i http://localhost:3000/
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Transfer-Encoding: chunked

<h1>Hello from my own server</h1>

$ curl -i http://localhost:3000/about
HTTP/1.1 404 Not Found
Content-Type: text/plain; charset=utf-8
Transfer-Encoding: chunked

Not found
```

And the server's terminal shows each request it received:

```text
Open http://localhost:3000
GET /
GET /about
```

If you open the page in a browser, you will probably also see `GET /favicon.ico`. The browser asks for the small icon in its tab by itself.

Every website you visit works the same way: a program receives a method and a path and decides what to send back. Real servers are bigger, but not different in kind.

## Common misunderstandings

- **"The internet and the web are the same thing."** The internet is the global network that connects computers. The web is one thing that runs on it, using HTTP. Email, video calls and online games also use the internet without being the web.
- **"HTTPS only matters for banks and shops."** Without HTTPS, anyone on the network can read and change the page, including adding ads or malware. Browsers mark plain HTTP pages as "Not secure". Use HTTPS everywhere.
- **"A 404 means the server is down."** A 404 is a working server telling you that this path does not exist. A server that is down gives no answer at all, or a `5xx` error from something in front of it.
- **"The fragment is sent to the server."** Everything after `#` stays in the browser.

## Summary

- The browser (client) sends requests; servers send responses.
- DNS turns a domain name into an IP address.
- TLS encrypts the connection: that is the S in HTTPS.
- An HTTP request has a method, a path and headers. A response has a status code, headers and a body.
- The browser builds the DOM from HTML, fetches the other files, applies the CSS, runs the JavaScript and paints the page.
- The Network tab in DevTools shows all of this for any page.

## Check yourself

> [!QUESTION] What does DNS do when you open `example.com`?
>
> - [ ] It encrypts the connection to the server
> - [x] It finds the IP address for the name
> - [ ] It downloads the page and keeps a copy
>
> Computers find each other by IP address, and people prefer names. DNS translates one into the other before the browser can connect.

> [!QUESTION] You open a page on the Wi-Fi of a café, and its address starts with `https`. What can someone on the same Wi-Fi see?
>
> - [ ] Everything, because the Wi-Fi is shared
> - [ ] Nothing at all, not even which site you visit
> - [x] Usually which site you visit, but not what you read or send there
>
> TLS encrypts the request and the response. The name of the site is usually still visible while the connection is being set up.

> [!QUESTION] A page appears without any styling. In the Network tab, the HTML has status `200` and `style.css` has status `404`. What is the likely cause?
>
> - [x] The page asks for the CSS file at the wrong address
> - [ ] The server is down
> - [ ] The browser could not find the server's IP address
>
> The server answered both requests, so DNS and the server work. `404` means that there is nothing at the path that was asked for.

> [!QUESTION] You open `https://example.com/blog?lang=en#comments`. Which part never reaches the server?
>
> - [ ] `/blog`
> - [ ] `?lang=en`
> - [x] `#comments`
>
> The path and the query are part of the request. The browser keeps the fragment for itself and uses it to scroll to a place in the page.

**Next:** you now know how a page travels to the browser. The next step is to write one yourself: [HTML Fundamentals](/en/frontend/html-fundamentals/).

**Read more:** MDN's [How the web works](https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works), [What is a URL?](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL), [Overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview), [HTTP response status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) and [How browsers work](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work).
