---
title: "Get Data from an API with Python"
description: "Fetch data from another service, page by page, and stay calm when it answers slowly, says 'too many requests' or fails. With a small API to practise on."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [python, api, http, data-engineering]
draft: true
---

Your program gets the orders from the online shop every night. It worked for weeks. Then the service was down for two seconds, and in the morning the report was empty. Another day, there were exactly 100 orders. And the day after: again exactly 100.

Getting data from an [API](/glossary/#api) is easy on a good day. This post is about the others: limits, pages, and failures.

You need [Python Basics](/en/programming/python-basics/) and [environments](/en/programming/python-environments/). How HTTP works is explained in [HTTP for Backend Developers](/en/backend/http-for-backend-developers/).

```bash
python -m pip install requests
```

## An API to practise with

So that you can try everything without disturbing anybody, here is a small one. It has seven orders, gives you only three at a time, and causes trouble on purpose: the second request gets "too many requests", and the fourth fails.

```python title="shop_api.py"
import json
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlparse

ORDERS = [{"id": number, "product": "Rice", "quantity": number % 4 + 1} for number in range(1, 8)]
PAGE_SIZE = 3
requests_seen = 0


class ShopApi(BaseHTTPRequestHandler):
    def do_GET(self):
        global requests_seen
        requests_seen += 1
        if self.headers.get("Authorization") != "Bearer practice-key":
            return self.answer(401, {"error": "missing or wrong key"})
        if requests_seen == 2:
            return self.answer(429, {"error": "too many requests"}, {"Retry-After": "1"})
        if requests_seen == 4:
            return self.answer(503, {"error": "try again later"})

        page = int(parse_qs(urlparse(self.path).query).get("page", ["1"])[0])
        start = (page - 1) * PAGE_SIZE
        more = start + PAGE_SIZE < len(ORDERS)
        self.answer(200, {"orders": ORDERS[start : start + PAGE_SIZE], "next_page": page + 1 if more else None})

    def answer(self, status, body, headers={}):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        for name, value in headers.items():
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())

    def log_message(self, *args):
        pass


HTTPServer(("127.0.0.1", 8123), ShopApi).serve_forever()
```

You do not need to understand it. Start it in one window with `python shop_api.py`, and work in a second one.

## The first request

```python
import requests

response = requests.get(
    "http://127.0.0.1:8123/orders",
    headers={"Authorization": "Bearer practice-key"},
    timeout=10,
)
response.raise_for_status()
print(response.json())
```

```text
{'orders': [{'id': 1, 'product': 'Rice', 'quantity': 2}, {'id': 2, 'product': 'Rice', 'quantity': 3}, {'id': 3, 'product': 'Rice', 'quantity': 4}], 'next_page': 2}
```

Three lines in it are important:

- **`timeout=10`**: wait at most 10 seconds for an answer. Without it, `requests` waits **forever**. Your nightly program then hangs, and nobody notices.
- **`raise_for_status()`**: for an answer such as 404 or 500, `requests` gives no error by itself. This line makes one. Otherwise you save an error message as if it were data.
- **`response.json()`** turns the text into dictionaries and lists.

## Where does the key go?

Most APIs want to know who is asking. The key is like a password. So it does not belong in the code, and not in Git. Put it into an environment variable:

```python
import os

key = os.environ["SHOP_API_KEY"]
```

If it is missing, the program stops with a `KeyError`, before it does anything. [Settings and Secrets](/en/cloud-devops/settings-and-secrets/) has more about this.

## Page by page

An API does not give you a million orders at once. It gives you a **page**, and tells you how to get the next one. Here it is `next_page`. When there is none, it is `None`.

Whoever overlooks this has exactly 100 orders every day.

There are several ways: a page number, a mark ("cursor") from the last answer, or a link in the headers. The documentation of the API says which. If you can choose, cursors are safer. With page numbers, everything moves by one if somebody adds an order while you are reading, and then you miss one or get one twice.

## When it fails

Which failures are worth a second try?

| Answer | Meaning | Try again? |
|---|---|---|
| No connection, or time is up | Perhaps only for a moment | Yes, after a pause |
| `429` | Too many requests | Yes, after the time that it tells you |
| `500`, `502`, `503`, `504` | A problem on the other side | Yes, after a pause |
| `400`, `404`, `422` | Your question is wrong | No, it will be wrong again |
| `401`, `403` | Your key is wrong, or you are not allowed to | No |

And the pauses should get longer: 2 seconds, 4, 8. If the service is overloaded, you do not want to make it worse.

## The whole program

```python title="get_orders.py"
import json
import os
import time
from datetime import date
from pathlib import Path

import requests

URL = "http://127.0.0.1:8123/orders"
RETRY = {429, 500, 502, 503, 504}


def get_page(session, page, attempts=5):
    for attempt in range(1, attempts + 1):
        try:
            response = session.get(URL, params={"page": page}, timeout=10)
        except (requests.ConnectionError, requests.Timeout) as error:
            problem, wait = type(error).__name__, 2**attempt
        else:
            if response.status_code not in RETRY:
                response.raise_for_status()
                return response.json()
            problem = f"status {response.status_code}"
            wait = int(response.headers.get("Retry-After", 2**attempt))

        if attempt < attempts:
            print(f"page {page}: {problem}, waiting {wait} s")
            time.sleep(wait)
    raise RuntimeError(f"page {page}: gave up after {attempts} attempts ({problem})")


def get_all_orders(session):
    page = 1
    while page is not None:
        body = get_page(session, page)
        yield from body["orders"]
        page = body["next_page"]


with requests.Session() as session:
    session.headers["Authorization"] = f"Bearer {os.environ['SHOP_API_KEY']}"
    orders = list(get_all_orders(session))

file = Path(f"raw/orders-{date.today()}.json")
file.parent.mkdir(exist_ok=True)
file.write_text(json.dumps(orders, indent=2))
print(f"saved {len(orders)} orders, ids {orders[0]['id']} to {orders[-1]['id']}")
```

```text
$ SHOP_API_KEY=practice-key python get_orders.py
page 2: status 429, waiting 1 s
page 3: status 503, waiting 2 s
saved 7 orders, ids 1 to 7
```

(In PowerShell: `$env:SHOP_API_KEY = "practice-key"`, and then the command.)

Two failures, and still all seven orders. With a wrong key, it stops at once:

```text
requests.exceptions.HTTPError: 401 Client Error: Unauthorized for url: http://127.0.0.1:8123/orders?page=1
```

A few details:

- **`Session`** keeps the connection open for several requests. That is faster, and the header has to be set only once.
- **`yield from`** hands out the orders one after the other, while the function fetches the next page only when it is needed.
- **`Retry-After`** is a header with which the service says how long you should wait. If it is there, follow it. (It can also be a date. Then `int` would fail, so look at what your API sends.)
- **After five attempts, it gives up** with a clear error. An endless loop would be worse.

```mermaid title="What happens to each page"
flowchart TD
  A["Ask for a page"] --> B{"Answer?"}
  B -->|good| C["Keep the orders"]
  C -->|there is a next page| A
  C -->|no more| D["Save the file"]
  B -->|may work later| E["Wait, a bit longer<br/>each time"]
  E --> A
  B -->|wrong question or key| F["Stop with an error"]
```

## Save what you got

The program writes the answer into a file, **before** it changes anything in it. That is a good habit in data work. If you find a mistake in your calculation next week, you can repeat it with the old files. Many APIs do not give you last week again.

And the file is written only when everything is there. Half of the orders in a file that looks complete is worse than no file.

## Be a good guest

- **Read the rules:** how many requests are allowed, and what may you do with the data?
- **Ask only for what is new.** Many APIs have something like `updated_since`. Getting everything every night wastes time on both sides.
- **Say who you are,** if the API asks for it.
- **Do not collect personal data that you do not need.**

And if there is no API? Reading data out of web pages ("scraping") is possible, but it breaks with every change of the page, and it is not always allowed. Look for an API, a download or an open data set first.

## Common mistakes

- **No timeout.**
- **Only the first page.** Compare the number of orders with what the service itself shows.
- **Trying again without a pause,** or forever.
- **Trying again with a wrong key.** Some services lock you out after that.
- **Printing the key** in an error message or a log.
- **Trusting the shape of the answer.** A field can disappear one day. A [check](/en/data-engineering/data-quality-checks/) notices it.

## Summary

- Always set a timeout, and call `raise_for_status()`.
- Go through all pages.
- Try again only if it can help, with growing pauses and an end.
- Keep keys out of the code.
- Save the raw answer before you work with it.

## Check yourself

> [!QUESTION] Your program gets exactly 100 orders every day, although the shop sells more. What is the most likely reason?
>
> - [ ] The shop has a limit for selling
> - [x] You read only the first page
> - [ ] The timeout is too short
>
> A round number that is always the same is a typical sign. Look in the answer for a hint to the next page.

> [!QUESTION] The API answers with `401`. What does your program do?
>
> - [ ] Wait, and try again with growing pauses
> - [ ] Try again immediately
> - [x] Stop with a clear error
>
> The key is missing or wrong, and waiting does not change that. A person has to look at it.

> [!QUESTION] What happens without `timeout` if the other side never answers?
>
> - [x] The program waits forever
> - [ ] It stops after 30 seconds
> - [ ] It gets an empty answer
>
> `requests` has no limit of its own. A nightly run would still hang in the morning, without any error.

> [!QUESTION] Why do you save the raw answer before you change anything?
>
> - [ ] Because JSON must always be saved
> - [ ] So that the API is faster next time
> - [x] So that you can repeat your calculation later, without asking again
>
> If you find a mistake in your own steps, you need the original data. The API may no longer give you the state of that day.

**Next:** you saved JSON. Is that the best format? [File Formats: CSV, JSON and Parquet](/en/data-engineering/file-formats/).

**Read more:** the documentation of [Requests](https://requests.readthedocs.io/en/latest/). For an open API to play with, see [Open-Meteo](https://open-meteo.com/en/docs), which offers weather data without a key.
