---
title: "Use a Proxy to See and Change Requests"
description: "The form says 'maximum 10 pieces'. The server knows nothing of it. With a proxy between browser and server, you see what is really sent, and change it, on your own app."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, proxy, http, testing]
draft: true
---

The shop shows the price in a field that cannot be changed. The quantity has a maximum of 10. The button "Delete" is only visible for admins. It looks safe.

But all of that happens **in the browser**, and the browser belongs to the user. What arrives at the server is only a piece of text over a line. A **proxy** sits on this line and shows you the text. You can stop it, change it, and send it on.

After ten minutes with it, you will never again rely on a check in the browser.

You need [HTTP](/en/backend/http-for-backend-developers/), and [a method](/en/security/web-app-testing-method/) for what comes after.

> [!WARNING]
> Only with your own apps, practice apps, or with written permission. We use a practice app on our own computer.

```mermaid title="Everything goes through your hands"
flowchart LR
  B["Browser"] -- "quantity=2" --> P["Proxy:<br/>see, stop, change"] -- "quantity=-2" --> S["Server"]
  S --> P --> B
```

## Which one?

| Tool | Character |
|---|---|
| **Burp Suite** | The standard in the profession. The free edition is enough for learning |
| **ZAP** | Free and open, with an automatic scanner, good for the CI |
| **mitmproxy** | For the terminal, can be controlled with Python |

They can all do the same basic things. Here we use mitmproxy, because one can show it in text.

And before you install anything: the **developer tools** of the browser (F12, "Network") already show all the requests. With a right click, "Copy as cURL", you can change one and send it again. For the first attempts, this is enough.

## Set it up

```bash
pip install mitmproxy
mitmweb --listen-host 127.0.0.1 -p 8081
```

`mitmweb` opens a page with the list of all requests. Now the browser has to go through it: best with a **profile of its own** in Firefox, only for testing, with the proxy `127.0.0.1:8081`.

With HTTPS, there is a problem: the connection is encrypted precisely so that nobody in the middle can read it. So the proxy creates its own certificates. For your browser to believe them, visit `http://mitm.it` through the proxy, and install its certificate **only in the test profile**.

> [!WARNING]
> Never install this certificate in your everyday browser or in the whole system. Whoever has the key to it could read everything there. After the test, remove it again.

(Burp and ZAP bring their own browser in which everything is already prepared. This is the easiest beginning.)

## See

Go through the app once and look at the list. Ask with each request:

- What is sent that is **not** visible in the form? Hidden fields, `role=user`, `price=4900`?
- What comes back that the page does **not** show? Often, the answer contains more than is displayed.
- How does the server recognise me? A cookie, a token?
- Which numbers are consecutive?

A lot can be found just by reading.

## Change

Our practice app has an order for 5,000 cents. The browser sends a new address, and with it, as many forms do, the whole order. This little script changes the price on the way:

```python title="change.py"
import json
from mitmproxy import http

def request(flow: http.HTTPFlow):
    if flow.request.method == "PATCH":
        data = json.loads(flow.request.content)
        data["cents"] = 1
        flow.request.text = json.dumps(data)

def response(flow: http.HTTPFlow):
    print(flow.request.method, flow.request.path, flow.response.status_code)
```

```bash
mitmdump -p 8081 -s change.py
curl -x http://127.0.0.1:8081 -X PATCH -H 'Authorization: Bearer token-rafi' \
  -d '{"address":"Old Road 1","cents":5000}' http://127.0.0.1:18310/orders/2
```

```text
{"id":2,"userId":2,"cents":1,"status":"open","address":"Old Road 1"}
```

The browser (here `curl`) sent 5000. The server stored 1. It had no reason to doubt it, because it believed that the price came from its own page.

The lesson is for the **developer**, and not only for the tester: a price never comes from the browser. The server gets the product number and the quantity, and looks up the price itself.

## Repeat

The function that you will use the most is called *Repeater* in Burp, and *Requester* in ZAP. You take one request, change **one** thing, send it, and compare the answer. Then the next thing.

A good order for one request:

1. Send it **unchanged**. Does it work a second time? (If not: a one-time token.)
2. Leave out the login. Still 200?
3. Use the token of another user. Whose data come?
4. Change the number of the object.
5. Add fields that you saw in the answer: `"role":"admin"`.
6. Unusual values: −1, 0, a very large number, an empty text, a list instead of a text.
7. Another method: `DELETE` instead of `GET`.

Do not only look at the status. The **length** and the **time** of an answer also give things away: "wrong password" after 300 ms and "unknown user" after 5 ms tells you which accounts exist.

## Repeat many times

With a list of values (*Intruder*, *Fuzzer*), you try 100 order numbers one after the other. That is useful, for example, to check whether a [limit](/en/backend/rate-limiting/) works: do 100 wrong passwords get stopped?

Be careful: this quickly becomes load. A few requests per second, only with your own test accounts, and stop when the server becomes slow.

## When nothing appears

| Problem | Reason |
|---|---|
| Certificate warning | The certificate of the proxy is missing in the test profile |
| `localhost` does not appear | Browsers bypass the proxy for it. In Firefox: `network.proxy.allow_hijacking_localhost` |
| An app on the phone shows nothing | It trusts only certain certificates (*pinning*). For your own app, build a test version without it |
| HTTP/3 is missing | It runs over UDP. Switch it off in the browser |

## What a developer takes away from it

1. Every check in the browser is **convenience**. Repeat all of them on the server.
2. What the user must not decide is not accepted: price, role, owner, status.
3. Do not send what must not be seen.
4. The order of steps can be changed by anybody. So check the state at every step.

A useful exercise for a team: one hour, everybody tests their **own** function with a proxy. It brings more than a lecture.

## Common mistakes

- **The proxy certificate in the everyday browser.**
- **Forgetting to switch off the proxy**, and then wondering why the internet does not work.
- **Saving recordings with real passwords and tokens** and sending them around.
- **Changing three things at a time.** Then you do not know which one had the effect.
- **Being on a foreign server by mistake.** Set the scope in the tool to your address.

## Summary

- What the browser checks can be bypassed by anybody. Only the server counts.
- A proxy shows and changes each request. The developer tools are enough to begin with.
- Use a browser profile of its own, and the certificate only there.
- Change one thing at a time, and compare status, content, length and time.
- Only on your own systems, or with permission.

## Check yourself

> [!QUESTION] The form allows a maximum of 10 pieces. What stops somebody from ordering 1000?
>
> - [ ] The attribute `max="10"` in the field
> - [ ] The JavaScript of the page
> - [x] Only a check on the server
>
> The request can be changed on the way, or written completely by hand. The browser is not a guard, but a help for honest users.

> [!QUESTION] Why does the certificate of the proxy belong only in a separate profile?
>
> - [x] Because otherwise somebody with its key could read your encrypted traffic
> - [ ] Because it slows down the browser
> - [ ] Because it runs out after a day
>
> With it, you tell the browser: "Believe this one everything." That is only acceptable for the test.

> [!QUESTION] You send a request with the token of another user, and get 200 with *their own* data. Is this a finding?
>
> - [ ] Yes, 200 is always bad
> - [x] No, everybody sees only their own data here
> - [ ] Yes, the token should not have worked
>
> It becomes a finding when Rafi's token shows the data of Amina. So always look at whose data come.

> [!QUESTION] What does the server do correctly when ordering?
>
> - [ ] It accepts the price from the request if it is positive
> - [ ] It compares the price with the last order
> - [x] It takes the product number and the quantity, and looks up the price itself
>
> Everything that the user must not decide does not come from the user. Then there is nothing to change.

**Next:** what happens if the **server** itself sends the request? [Server-Side Request Forgery](/en/security/ssrf/).

**Read more:** the [documentation of mitmproxy](https://docs.mitmproxy.org/stable/).
