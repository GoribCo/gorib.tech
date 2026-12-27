---
title: "Run an Open Model on Your Own Computer"
description: "A language model without an account, without costs and without the internet. What the names mean, which one fits into your memory, and where the limits are."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, llm, ollama, open-source]
draft: true
---

You want to learn, but have no credit card. Or you have texts that must not leave your computer. Or you are in a place where the internet is weak.

For all of this, there are **open models**: files that you can download and run yourself. In this post you set one up, understand the strange names, and find out what your computer can manage.

You need the [command line](/en/operating-systems/command-line-basics/) and about 4 GB of free space.

## Install and start

There are several programs for this. We take [Ollama](https://ollama.com/download), because it runs on Windows, macOS and Linux with few commands:

```bash
ollama pull qwen3.5:2b      # load it once, about 3 GB
ollama run qwen3.5:2b       # talk to it
```

With `/bye`, you leave the conversation. From now on, it works without the internet too. Try it: switch off the network and ask something.

Three more commands:

```bash
ollama list                 # what is on my computer?
ollama ps                   # what is in the memory right now?
ollama rm qwen3.5:2b        # delete it and free the space
```

In the background, a small server runs at `http://localhost:11434`. Your programs talk to it, as in [Call a Language Model](/en/ai/call-a-language-model/).

## What do the names mean?

`qwen3.5:2b` tells you several things:

- **`qwen3.5`** is the family, here from Alibaba. Others are **Gemma** (Google), **Llama** (Meta), **Mistral**, **DeepSeek** and **gpt-oss** (OpenAI).
- **`2b`** means two billion **parameters**, the numbers from the [training](/en/ai/how-a-model-learns/). More usually means better, but also larger and slower.
- Often something like **`q4`** or **`q8`** follows. This is the **quantisation**.

### Quantisation: smaller numbers

A parameter normally needs 16 bits. If one rounds it to 8 or 4 bits, the file becomes much smaller, and the model only a little worse. It is like a photo that is saved with stronger compression.

A rough calculation for the space:

```text
size in GB ≈ billions of parameters × bits ÷ 8

8 billion with 16 bits  →  16 GB
8 billion with 4 bits   →   4 GB
```

A little more is added for the context and the program.

## What can my computer manage?

The whole model must fit into the **memory**, best of all into that of the graphics card. On Macs with an Apple chip, both are the same.

| Memory | A sensible size |
|---|---|
| 8 GB | Up to about 3 billion parameters |
| 16 GB | Up to about 8 billion |
| 32 GB | Up to about 20 billion |
| More, or a large graphics card | The large ones |

These are rough values, with 4 bits, and leave some space for the browser and the rest. If a model does not fit completely, a part is calculated by the normal processor. It still works, but often very slowly. `ollama ps` shows under `PROCESSOR` where it runs.

Choose from the [list](https://ollama.com/library): first the size that fits, and then a **recent** family. A new small model is often better than an old large one.

## How good is it?

Be honest with yourself: a model with 2 billion parameters is **not** what you know from the large chat services. While we wrote this series, the small one

- sorted messages into groups, partly correctly,
- invented a prize and a publisher for a writer who does not exist,
- explained nicely, and wrongly, why a bicycle does not fall over.

For learning, that is even an advantage. You see the weaknesses much more often, and learn to build in such a way that they do no harm.

| Good with small models | Better with large ones |
|---|---|
| Sort and mark texts | Difficult questions with several steps |
| Read fields from texts | Long documents |
| Short summaries | Write larger programs |
| Rewrite sentences | Rare languages |

Test it with **your** language. Many small models are much weaker in Bangla or Swahili than in English.

## Traps

**The window is small.** On computers with less than 24 GB of graphics memory, Ollama starts with 4,096 [tokens](/en/ai/tokens-and-context-windows/), even if the model could manage more. Longer texts are cut off, sometimes without a message. You can raise it, but this needs memory:

```bash
OLLAMA_CONTEXT_LENGTH=16000 ollama serve
```

**It thinks for a long time.** Many newer models write long thoughts for themselves before they answer. On a slow computer, this can take minutes for a simple question. In code, you switch it off with `thinking={"type": "disabled"}`, and in the program with `/set nothink`.

**The first answer takes time**, because the model has to be loaded. After five minutes without a question, it is removed from the memory again.

**The cloud.** Some names in the list end in `cloud`. They do **not** run on your computer, but with the provider.

## Is "open" really open?

You may download the file. That does not mean that you may do everything:

- **Open source** in the strict sense: free licences such as Apache 2.0 or MIT, for companies too.
- **Open weights**: the file is free, but the training data are secret, and the licence can contain conditions, such as limits for large companies or certain uses.

Look at the licence before you use a model in a product. It is on the page of the model.

And only load models from known sources. A model file from strangers can bring dangerous code with it in some old formats. `safetensors` and `GGUF` were made so that they contain only data.

## Local or API?

```mermaid title="Where should it run?"
flowchart TD
  A["What do you need?"] --> B{"May the data<br/>leave the house?"}
  B -->|no| L["Your own computer<br/>or server"]
  B -->|yes| C{"Is a small model<br/>good enough?"}
  C -->|no| P["Paid API"]
  C -->|yes| D{"Very many requests,<br/>all day?"}
  D -->|yes| L
  D -->|no| P
```

"Free" is only true on your own computer. If you want to offer an app to others, a server with a graphics card must run all the time, and this quickly costs more than a cheap API. With few users, the API is almost always cheaper.

## Common mistakes

- **A model that is much too large.** The computer stands still, and you think that something is broken.
- **Comparing it with the large services**, and giving up in disappointment.
- **Overlooking the small window.**
- **Making the port public.** Ollama has no login. Whoever reaches port 11434 can use your computer. Leave it on `localhost`.
- **Not reading the licence.**

## Summary

- Open models run without an account, without costs and without the internet.
- The number with "b" is the size. 4 bits per number make it small enough for normal computers.
- The model must fit into the memory.
- Small models make more mistakes. Test them with your tasks and in your language.
- For an app with few users, a cheap API is usually cheaper than your own server.

## Check yourself

> [!QUESTION] How much space does a model with 7 billion parameters need at 4 bits, roughly?
>
> - [ ] 28 GB
> - [x] 3.5 GB
> - [ ] 0.5 GB
>
> 7 × 4 ÷ 8 = 3.5. A little is added for the context. With 16 bits, it would be four times as much.

> [!QUESTION] You give a small local model 30 pages, and it answers as if it had read only the beginning or the end. What is the most likely reason?
>
> - [x] The context window is too small, and the text was cut off
> - [ ] The model cannot read long words
> - [ ] The internet is too slow
>
> Many programs begin with a small window to save memory. Raise it, or send only the suitable places.

> [!QUESTION] What does "open weights" mean?
>
> - [ ] You may do everything with it
> - [ ] You can see all the training data
> - [x] You can download the model, but the licence can contain conditions
>
> That is the difference from open source in the strict sense. Look at the licence before you build a product with it.

> [!QUESTION] You want to offer a small app with ten users a day. What is probably cheaper?
>
> - [ ] A server of your own with a graphics card
> - [x] A cheap API
> - [ ] Both cost the same
>
> The server costs money around the clock, also when nobody asks. With the API, you pay only for the few questions.

**Next:** models can do more than write. They can also find similar meanings: [Embeddings](/en/ai/embeddings/).

**Read more:** the [documentation of Ollama](https://docs.ollama.com/), and [Hugging Face](https://huggingface.co/models), the largest collection of open models.
