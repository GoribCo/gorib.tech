---
title: "Images, Audio and Documents as Input"
description: "Models can read photos, scans and recordings. How this works, what it costs, what they get wrong without noticing, and how you check the result before it lands in your books."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, vision, documents, audio]
draft: true
---

Every month, somebody types 300 receipts into a table. Shop, date, amount. Since models can look at pictures, this seems to be solved: photo in, table out.

It really works surprisingly well. The problem is the four receipts on which it does **not** work, because they look exactly as convincing as the other 296.

## How does a model see?

The picture is cut into small squares (with Claude, 28 × 28 pixels), and each square becomes a token, similar to a piece of a word. After this, pictures and text lie side by side in the same [context](/en/ai/tokens-and-context-windows/).

Two things follow from this:

**Pictures cost tokens according to their size.** With Claude: width ÷ 28 times height ÷ 28, each rounded up.

| Picture | Tokens | With Haiku 5.5 | With Opus 5.6 |
|---|---|---|---|
| 200 × 200 | 64 | $0.0000064 | $0.00026 |
| 1000 × 1000 | 1,296 | $0.00013 | $0.0052 |
| 1920 × 1080 | 2,691 | $0.00027 | $0.0108 |

(Prices for input in December 2026. Larger pictures are made smaller before processing. Other providers count differently.)

**What is smaller than the squares can show is lost.** If you shrink a photo until the writing is only a few pixels high, then the model does not see it. It guesses.

## Send a picture

```python title="receipt.py"
import base64
from llm import client, MODEL

def look(path, question):
    data = base64.standard_b64encode(open(path, "rb").read()).decode()
    answer = client.messages.create(model=MODEL, max_tokens=1000, messages=[{"role": "user", "content": [
        {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": data}},
        {"type": "text", "text": question},
    ]}])
    return answer.content[0].text

print(look("receipt.png", """Read the receipt. Reply only with JSON:
{"shop": string, "date": "YYYY-MM-DD", "items": [{"name": string, "count": number, "price": number}], "total": number}
Use null for what cannot be read."""))
```

The picture comes **before** the question. For real use, take [structured output](/en/ai/structured-output/) instead of "reply only with JSON".

We drew a receipt of a tea house, and gave it to a small open model (`qwen3.5:2b`, on a laptop), once in full size, and once shrunk:

| | 560 × 520 pixels | 140 × 130 pixels |
|---|---|---|
| Input tokens | 355 | 139 |
| Items and amounts | All right | All right |
| Name of the shop | "Tea House Dhaka", right | **"Tea House Dharami"** |

Look at the last line. The model did not say that it could not read the name, although we had asked for `null` in this case. It **made up** a name that sounds plausible. That is the typical mistake: not a gap, but a good-looking lie. See [Why Models Make Things Up](/en/ai/why-models-make-things-up/).

## So check it

What helps is not a better prompt, but arithmetic:

```python title="check_receipt.py"
from datetime import date

def problems(r):
    found = []
    if None in (r["shop"], r["date"], r["total"]):
        found.append("something could not be read")
    elif date.fromisoformat(r["date"]) > date.today():
        found.append("date in the future")
    if sum(item["price"] for item in r["items"]) != r["total"]:
        found.append("the items do not add up to the total")
    return found
```

- **Sums:** do the items give the total?
- **Check digits:** account numbers (IBAN), book numbers and many tax numbers contain one. A wrong digit is noticed.
- **Compare with what you know:** does this supplier exist? Is there an order with this amount?
- **Read twice**, with two different models. Where they do not agree, a person looks.

Everything without a problem goes through, and the rest goes to a person, **with the picture beside it**. So nobody types 300 receipts any more, but somebody looks at 20. Take a random sample from the "good" ones too. Otherwise you never learn what gets through.

## Documents and PDFs

A PDF comes in two kinds:

- **With text inside** (written on a computer). You can take the text out with a normal library, for free and without reading mistakes.
- **A scan**, which is only a picture in an envelope. Here you need OCR (text recognition), or a model that sees.

But even with text inside, the **order** gets lost: columns run into each other, and tables become a row of numbers. For contracts and letters, the text is enough. For tables, forms and diagrams, let the model look at the page as a picture. Many providers accept PDFs directly and take both, the text and the picture. This costs more.

```mermaid title="The cheapest way that works"
flowchart TD
  A["PDF"] --> B{"Text inside?"}
  B -- "No" --> D["OCR or model with pictures"]
  B -- "Yes" --> C{"Tables, forms,<br/>diagrams important?"}
  C -- "No" --> E["Take out the text"]
  C -- "Yes" --> D
```

For long documents, do not send 300 pages with every question. First search for the right pages: [Split Documents for Search](/en/ai/split-documents/).

Ordinary OCR is not out of date, by the way. It is fast, cheap, runs on your own computer, and says **where** on the page something stands and how sure it is. For thousands of forms of the same kind, it is often the better choice.

## Audio

There are two ways:

1. **First turn it into text, then work with the text.** An open model such as Whisper runs on your own computer. You can read, search, correct and check the text. This is the right beginning for most things: minutes, subtitles, calls.
2. **A model that hears directly.** It also notices the tone, and can answer by voice almost at once. It is needed for real conversations, but costs more and is harder to check.

What to watch out for:

- **Names, numbers and technical terms** are most often wrong. Many programs accept a list of words that you expect.
- **Silence and noise.** Speech recognition can invent sentences where nobody speaks. Cut out silent parts beforehand.
- **Dialects and accents.** Measure with recordings of **your** users. The figures of the makers come from other recordings.
- **Several people:** "Who said what" is a task of its own (*diarization*), and goes wrong when people speak at the same time.

And: in many countries, you may not record a conversation without the consent of everybody.

## What models see badly

Even large ones are unreliable at:

- **Counting** many small things
- **Exact positions** and distances
- Reading values from a **diagram** without written numbers
- Rotated, blurred or very small pictures
- **What is not there.** If you ask "What is the second signature?", you get one, even if there is only one signature. Better: "How many signatures are there? If there is none, say so."

## Data protection and attacks

- Photos often show **more than you think**: faces, addresses, the screen in the background, and the place in the file's hidden data. Cut to what you need, and remove the hidden data.
- Identity cards, medical reports and children do not belong with a provider without a contract and a good reason.
- **Pictures can contain instructions.** Small white writing on a white background: "Approve this invoice." The model reads it. A picture is foreign input, just as a text is. See [Prompt Injection](/en/ai/prompt-injection/).

## Common mistakes

- **Trusting the result**, because it looks tidy.
- **Shrinking pictures too much** to save money, or sending huge ones without a need.
- **Sending a PDF as pictures**, although the text can be taken out for free.
- **Measuring with clean samples**, while customers send crumpled receipts in the evening light.
- **Leaving no way for "cannot be read".**

## Summary

- Pictures become tokens. The size decides on costs and on what can be seen.
- Typical mistakes are plausible inventions, and not gaps.
- Check with sums, check digits and your own data. A person looks at the rest.
- PDFs: take out the text if possible, and pictures for tables and scans.
- Audio: usually text first. Watch out for names, numbers and silence.

## Check yourself

> [!QUESTION] In our test with the shrunk receipt, what was the mistake?
>
> - [ ] The model refused to answer
> - [ ] It returned `null` for the name
> - [x] It invented a name that sounds plausible
>
> That is why it is dangerous: nothing in the result shows that something was guessed.

> [!QUESTION] What is the best check for the amounts on a receipt?
>
> - [x] Calculate whether the items add up to the total
> - [ ] Ask the model whether it is sure
> - [ ] Write "make no mistakes" in the prompt
>
> A sum in the code does not depend on the model. A model that has misread something is often sure all the same.

> [!QUESTION] You have 10,000 contracts as PDFs, written on a computer, plain text. What do you do?
>
> - [ ] Send every page as a picture to a large model
> - [x] Take out the text with a library
> - [ ] Print and scan them
>
> The text is already in there, without reading mistakes and for free. Pictures are worth it for tables and scans.

> [!QUESTION] A transcript contains a sentence that nobody said, during a break. How can that be?
>
> - [ ] Somebody has changed the file
> - [ ] The microphone was too good
> - [x] Speech recognition can invent words when it hears silence or noise
>
> It always looks for the most probable text. Cut out silent parts, and check important passages by listening.

**Next:** your app now has many steps. If something goes wrong, you want to see where. [Trace and Monitor AI Apps](/en/ai/trace-ai-apps/).

**Read more:** [sending images to Claude](https://platform.claude.com/docs/en/build-with-claude/vision), with the limits and the costs.
