---
title: "Stream Answers to Your User"
description: "Nobody likes to look at an empty page for six seconds. Show the text while it is being written: in the terminal, on your server and in the browser."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, llm, streaming, fastapi]
draft: true
---

You ask your app a question. Nothing happens. After six seconds, a whole paragraph suddenly appears. In between, you have already clicked three times.

In a chat window, the text begins at once and grows word by word. That is not decoration. The model really does write one piece after another, and you can pass each one on immediately. This is called **streaming**.

You need `llm.py` from [Call a Language Model](/en/ai/call-a-language-model/), and for the second half a little [HTTP](/en/backend/http-for-backend-developers/) and [JavaScript](/en/frontend/fetching-data/).

## In the terminal

```python title="stream.py"
import time
from llm import client, MODEL

start = time.perf_counter()
first = None
with client.messages.stream(
    model=MODEL, max_tokens=1000, thinking={"type": "disabled"},
    messages=[{"role": "user", "content": "Explain in about 120 words how a bicycle stays upright."}],
) as stream:
    for text in stream.text_stream:
        first = first or time.perf_counter() - start
        print(text, end="", flush=True)
    answer = stream.get_final_message()

print(f"\n\nfirst text after {first:.1f} s, complete after {time.perf_counter() - start:.1f} s,",
      answer.usage.output_tokens, "tokens,", answer.stop_reason)
```

At the end, there is a line like this:

```text
first text after 0.2 s, complete after 5.7 s, 98 tokens, end_turn
```

The answer takes just as long as before. But the first words are there after 0.2 seconds, and people read along while the rest is being written. For them, it feels fast.

- **`messages.stream`** instead of `messages.create`.
- **`text_stream`** gives you piece after piece.
- **`flush=True`** makes Python show each piece at once and not collect them.
- **`get_final_message()`** gives you the complete answer at the end, with `usage` and `stop_reason`. **Always look at it.** With streaming too, an answer can be cut off.

Two numbers belong to it, which you will meet everywhere: **time to first token** (here 0.2 s) and **tokens per second** (here about 18).

## Through your server to the browser

The browser must not have the key. So the text goes through your server, and this passes each piece on at once:

```mermaid title="Each piece goes through at once"
sequenceDiagram
  participant B as Browser
  participant S as Your server
  participant M as Model
  B->>S: Question
  S->>M: Question, stream please
  M->>S: "Once"
  S->>B: "Once"
  M->>S: " upon a time"
  S->>B: " upon a time"
  M->>S: finished
  S->>B: finished
```

We use **FastAPI**, a popular framework for APIs in Python:

```bash
pip install fastapi uvicorn
```

```python title="web.py"
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from llm import client, MODEL

app = FastAPI()

@app.get("/story")
def story():
    def pieces():
        with client.messages.stream(
            model=MODEL, max_tokens=1000, thinking={"type": "disabled"},
            messages=[{"role": "user", "content": "Tell a story of three sentences about a kettle."}],
        ) as stream:
            yield from stream.text_stream
    return StreamingResponse(pieces(), media_type="text/plain; charset=utf-8")
```

```bash
uvicorn web:app --port 8000
```

`pieces` is a **generator**: a function that does not return everything at the end, but hands over one thing after another with `yield`. `StreamingResponse` sends each of them on immediately.

Try it with `curl`. The `-N` is important, because otherwise `curl` collects the pieces itself:

```bash
curl -N http://localhost:8000/story
```

## In the browser

`fetch` can also read an answer piece by piece:

```js title="page.js"
const response = await fetch('/story')
if (!response.ok) throw new Error('Please try again')

const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
while (true) {
  const { value, done } = await reader.read()
  if (done) break
  output.textContent += value
}
```

`TextDecoderStream` turns bytes into text. It also makes sure that a letter such as `é` or `আ`, which consists of several bytes, is not torn apart between two pieces. This is a mistake that English speakers often do not notice.

And note `textContent` instead of `innerHTML`. What a model writes is **foreign text**. If you put it into the page as HTML, it can bring a script with it. [Cross-Site Scripting](/en/security/cross-site-scripting/) explains why. If you want to show Markdown, use a library that does not let HTML through.

## Server-Sent Events

For plain text, the way above is enough. Many APIs send something more: "now a tool is being used", "here is a source", "finished, 98 tokens". For this, there is a simple format, **Server-Sent Events**:

```text
event: text
data: {"text": "Once"}

event: done
data: {"tokens": 98}
```

Each message ends with an empty line. The large model APIs themselves send in this format, and the package translates it for you. For your own app, begin with plain text, and change only when you need it.

## What gets more difficult

**1. An error in the middle.** The answer has already begun with status `200`. You cannot change it to `500` any more. So you have to write in the text that something went wrong, or send a special event.

**2. Stopping.** The user closes the page. Does your server notice, or does it go on collecting tokens that you pay for? Test it. And give the user a **Stop** button. In the browser, you do this with an `AbortController`.

**3. Something in between collects.** It works on your computer, and in operation everything arrives at once at the end. Usually a proxy or a compression in between is collecting the pieces. With nginx, the header `X-Accel-Buffering: no` helps.

**4. Checking afterwards.** With a finished answer, you can check it **before** you show it. With streaming, the user has already read it. So for texts that must be checked first, do not use streaming.

## Do not forget people who cannot see the text

A screen reader would read out each piece, one after the other. Give the area the attribute `aria-live="polite"`. Then it waits for a pause. And show with a word ("Writing …") that something is happening, and not only with a moving dot.

## When not?

- If a **program** reads the answer. Half a JSON is of no use.
- For very short answers.
- For work in the background, such as 500 emails at night.
- If the answer has to be checked first.

And before you build all this: is the answer perhaps simply too long? "At most three sentences" makes it faster and cheaper, and for many users better too.

## Common mistakes

- **Not looking at the end**, whether the answer is complete.
- **`innerHTML` for the text of a model.**
- **Decoding bytes piece by piece yourself**, and destroying letters.
- **Trying it only on your own computer**, without the proxy.
- **Moving the page all the time**, while somebody is reading further up.

## Summary

- Streaming does not make the answer faster, but the waiting shorter.
- Your server passes on each piece at once. The key stays there.
- In the browser, you read with a reader and write with `textContent`.
- Think of errors in the middle, of stopping, and of proxies that collect.
- If a program reads the answer, or it has to be checked, wait for all of it.

## Check yourself

> [!QUESTION] What does streaming improve?
>
> - [ ] The quality of the answer
> - [ ] The total time until the last word
> - [x] The time until the user sees something
>
> The model writes just as fast as before. But people can begin to read at once, and see that something is happening.

> [!QUESTION] In the middle of the answer, the model breaks off with an error. Can your server still send the status 500?
>
> - [x] No, the status was already sent with the first piece
> - [ ] Yes, status codes can be sent at any time
> - [ ] Yes, but only over HTTPS
>
> The status is at the very beginning of the answer. So you have to report the error in another way, such as with a sentence at the end.

> [!QUESTION] It works on your computer. Online, the whole text appears at once at the end. What is probably the reason?
>
> - [ ] The model is slower there
> - [x] Something in between, such as a proxy, is collecting the pieces
> - [ ] The browser does not support streaming
>
> Proxies often collect answers in order to send them more efficiently. For this address, it has to be switched off.

> [!QUESTION] Your app sorts emails with a model and saves the group in a database. Do you use streaming?
>
> - [ ] Yes, it is always better
> - [ ] Yes, because it costs less
> - [x] No, nobody reads along, and the program needs the whole answer
>
> Streaming is for people who wait. A program can do nothing with half a result, and it costs the same number of tokens.

**Next:** the examples have already run on your computer. What is really happening there? [Run an Open Model on Your Own Computer](/en/ai/run-an-open-model/).

**Read more:** MDN on [reading streams](https://developer.mozilla.org/en-US/docs/Web/API/Streams_API/Using_readable_streams) and on [Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events).
