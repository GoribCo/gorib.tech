---
title: "Server-Side Request Forgery (SSRF)"
description: "Your server fetches a picture from an address that a user gives it. The address points to your own inner network. Why simple filters fail, and a function that really checks."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, ssrf, nodejs, cloud]
draft: true
---

A practical function: the user pastes a link, and your app shows a preview with a title and a picture. For this, your **server** fetches the page.

Then somebody pastes this: `http://169.254.169.254/latest/meta-data/`. In many clouds, this is the address at which a server can ask about itself, including for temporary access keys. From the internet, nobody reaches it. But your server does. And it kindly shows the answer in the preview.

That is **SSRF**: an attacker makes your server send a request to where they cannot get themselves. In 2019, the data of about 100 million people were stolen from a large American bank in this way.

You need [HTTP](/en/backend/http-for-backend-developers/) and a little about [networks in the cloud](/en/cloud-devops/cloud-basics/).

```mermaid title="The server is inside, and so is its request"
flowchart LR
  A["Attacker"] -- "preview of<br/>http://10.0.0.5/admin" --> S["Your server"]
  A -. "blocked" .-x I["Inner services,<br/>metadata, database"]
  S -- "allowed!" --> I
```

## Where does it hide?

Wherever your server takes an address, or a part of it:

- Previews of links, importing a picture by address
- [Webhooks](/en/backend/webhooks/): "Send the messages to this address"
- Creating a PDF from HTML (`<img src="http://…">` in the text!)
- Import of a file from a URL, RSS readers
- SVG and XML files, which can load others
- An AI assistant that can open pages

Even if the answer is **not** shown, it is dangerous: from the time and the error message, one can find out which inner services exist, and some already do something with a simple call.

## Why simple filters fail

First idea: forbid `localhost` and `127.0.0.1`. We tried out what else leads to the same computer:

```text
http://127.0.0.1:18301/
http://localhost:18301/
http://2130706433:18301/               the same address as one number
http://0x7f.1:18301/                   in hexadecimal, shortened
http://[::1]:18301/                    IPv6
http://[::ffff:127.0.0.1]:18301/       IPv4 dressed up as IPv6
```

And two ways without any strange address:

- **A redirect:** `https://harmless.example` answers "301, go to `http://127.0.0.1/`". Your filter saw only the first address. In our test, a normal `fetch` followed at once, and returned `SECRET of the inner service`.
- **DNS:** `cute-cats.example` is a normal name. Its owner can let it point to `127.0.0.1`. Or, more cunningly: at the check, it points to a public address, and one second later, when fetching, to an inner one (*DNS rebinding*).

So you must not check the **text**, but the address to which the connection is **really** made.

## A function that checks

```js title="safe-fetch.js"
import dns from 'node:dns'
import net from 'node:net'
import { Agent, fetch } from 'undici'

const inner = new net.BlockList()
for (const [address, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]])
  inner.addSubnet(address, bits, 'ipv4')

const isPublic = (address, family) =>
  family === 4 ? !inner.check(address, 'ipv4')
    : /^[23]/.test(address) && !address.startsWith('2002:')     // only ordinary public IPv6

// Runs for every connection, so the address that is checked is the address that is used
function lookup(host, options, done) {
  dns.lookup(host, { ...options, all: true }, (error, found) => {
    if (error) return done(error)
    if (!found.every(a => isPublic(a.address, a.family))) return done(new Error('inner address'))
    options.all ? done(null, found) : done(null, found[0].address, found[0].family)
  })
}
const agent = new Agent({ connect: { lookup } })

export async function fetchPublic(input) {
  const url = new URL(input)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('only http and https')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (net.isIP(host) && !isPublic(host, net.isIP(host))) throw new Error('inner address')

  const answer = await fetch(url, { dispatcher: agent, redirect: 'error', signal: AbortSignal.timeout(5000) })
  if (Number(answer.headers.get('content-length')) > 1_000_000) throw new Error('too large')
  return answer.text()
}
```

The core is `lookup`. It runs when the connection is made. So the address that is checked is the same as the one that is used, and the trick with DNS comes to nothing. Addresses without a name (`http://10.0.0.5`) do not go through `lookup`, so they are checked separately before.

The result with all of the tricks:

```text
http://127.0.0.1:18301/                      refused: inner address
http://localhost:18301/                      refused: inner address
http://2130706433:18301/                     refused: inner address
http://0x7f.1:18301/                         refused: inner address
http://[::1]:18301/                          refused: inner address
http://[::ffff:127.0.0.1]:18301/             refused: inner address
http://169.254.169.254/latest/meta-data/     refused: inner address
file:///etc/passwd                           refused: only http and https
https://example.com/                         ok, 577 characters
```

`new URL()` helps with this: it turns `2130706433` and `0x7f.1` into `127.0.0.1`, before we look.

What is still missing for real use: the size is only checked by the header, which a server can leave out. So count while reading, and stop at the limit. And if you **need** redirects, then follow them yourself: at most three, and each through the same check.

## Better: a list of what is allowed

If you know where the requests are to go, all of this becomes simple:

```js
const allowed = new Set(['api.partner.example', 'images.partner.example'])
if (!allowed.has(url.hostname)) throw new Error('unknown target')
```

A list of allowed ones always beats a list of forbidden ones. Compare the **whole** hostname. `url.includes('partner.example')` also matches `partner.example.attacker.example`.

And still better: do you need the address of the user at all? For "choose a picture", an upload is enough. For a connection to a known service, its number is enough, and you know the address.

## The second wall: the network

No code is perfect. So make sure that a request that slips through reaches nothing:

1. **Fetch from a separate place.** A small service of its own does the fetching, without access to the inner network, without rights in the cloud. An outgoing proxy (such as Smokescreen) works too.
2. **Close the way to the metadata.** On AWS, require version 2 (IMDSv2), which needs a header that is hard to forge, and set the hop limit to 1. In Kubernetes, block `169.254.169.254` with a [network policy](/en/cloud-devops/kubernetes-networking/).
3. **Few rights** for the server. A stolen key that may only read one bucket is bad, and not a catastrophe.
4. **A login for inner services too.** "Nobody gets in there" is exactly the assumption that SSRF breaks.

## Test your own function

With a small inner service on your computer (as above), and all the spellings from the list, as an automatic test. If you want to know whether anything is fetched **at all** without the answer being shown, take an address of your own that records visits.

In a code review, search for `fetch(`, `axios`, `requests.get`, `HttpClient`, `curl`, and for libraries that render pages or PDFs. At each place: **can a user influence the address?** Also only a part, such as `https://api.example/${path}` with `path = '../admin'`.

## Common mistakes

- **Checking the text of the address** with a regular expression.
- **First resolving the name, checking, and then fetching by name.** In between, it can change.
- **Forgetting redirects and IPv6.**
- **Showing the complete error message** ("connection refused to 10.0.0.5:5432"). It is a map of your network.
- **Following webhooks inwards.** The address of a customer is input, too.

## Summary

- With SSRF, your server sends requests to places that the attacker cannot reach.
- Everything that takes an address is suspicious, including PDFs, webhooks and AI tools.
- Check the real address at the moment of the connection, and not the text.
- A list of allowed targets is the best solution.
- The network must be a second wall: a separate place, few rights, no metadata.

## Check yourself

> [!QUESTION] Your filter refuses `127.0.0.1` and `localhost`. Is that enough?
>
> - [ ] Yes, those are the only inner addresses
> - [x] No, there are other spellings, redirects and names that point inside
> - [ ] Yes, if the filter ignores upper and lower case
>
> `2130706433` and `[::1]` lead to the same computer, and any domain can point to an inner address.

> [!QUESTION] You resolve the name, check the address, and then call `fetch(url)`. What is still open?
>
> - [ ] Nothing, the address was checked
> - [ ] The port
> - [x] `fetch` resolves the name again, and it can point elsewhere by then
>
> Between checking and using, the answer of the DNS can change. The check must therefore be done with the address that the connection uses.

> [!QUESTION] What is the strongest protection if the targets are known?
>
> - [x] A list of allowed hostnames
> - [ ] A longer list of forbidden addresses
> - [ ] A captcha before the function
>
> You can never list everything that is forbidden. A few allowed targets can be listed completely.

> [!QUESTION] The answer of the fetched page is never shown to the user. Is SSRF then harmless?
>
> - [ ] Yes, nobody sees anything
> - [x] No, time and errors give away inner services, and a call alone can trigger something
> - [ ] Yes, as long as HTTPS is used
>
> This is called "blind" SSRF. It is more laborious for the attacker, but it has already been enough for serious attacks.

**Next:** other input that does more than it should: [Unsafe Deserialization and Parser Bugs](/en/security/unsafe-deserialization/).

**Read more:** OWASP's [advice against SSRF](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
