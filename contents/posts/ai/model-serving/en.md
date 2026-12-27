---
title: "How Model Serving Works: Batching, KV Cache and Quantization"
description: "One graphics card, 200 people waiting. Why a naive server uses 37 % of its places, how to work out how many conversations fit into memory, and which numbers to watch."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, serving, vllm, performance, gpu]
draft: true
---

You start an open model on a rented graphics card. For you alone, it writes 60 tokens per second, wonderful. Then you let 50 colleagues use it. The first gets their answer after 5 seconds, the last after four minutes. The card shows "100 % busy". It could do ten times as much. It just has never been asked properly.

A model server such as vLLM or SGLang solves exactly this. You do not have to write one, but to set it up and to choose hardware, you must know the three ideas behind it.

## Two phases

```mermaid title="Two different kinds of work"
flowchart LR
  A["Your input<br/><i>3,000 tokens</i>"] --> B["<b>Prefill</b><br/>all at once<br/><i>limit: calculating</i>"] --> C["first token"] --> D["<b>Decode</b><br/>one token at a time<br/><i>limit: memory speed</i>"] --> E["last token"]
```

- **Prefill:** the whole input is processed at once. This determines how long it takes until the **first** word (*time to first token*, TTFT).
- **Decode:** then one token after another. For each one, all the weights of the model must be read from the memory of the card once. The calculation itself is small, and the card is mostly waiting for its memory. This determines the time **between** the words (*inter-token latency*, ITL).

And here lies the opportunity: if the weights are being read anyway, one can calculate the next token for **many** conversations at the same time. It hardly takes any longer. This is called batching, and is the greatest lever of all.

## Idea 1: Continuous batching

The simple way: eight requests start together, and when all are finished, the next eight. The problem: one wants 20 tokens, another 400. Seven places stand empty, and wait for the longest.

The better way: whoever is finished gets up **immediately**, and the next one sits down. We count the steps:

```python title="batching.py"
import random

random.seed(3)
answers = [random.choice([20, 40, 60, 400]) for _ in range(64)]     # length in tokens
SEATS = 8                                                           # fit in the memory together

def static(lengths):
    """Eight begin together. The next eight only come when all are finished."""
    return sum(max(lengths[i:i + SEATS]) for i in range(0, len(lengths), SEATS))

def continuous(lengths):
    """Whoever is finished gets up, and the next one sits down."""
    waiting, seats, steps = list(lengths), [], 0
    while waiting or seats:
        while waiting and len(seats) < SEATS: seats.append(waiting.pop(0))
        steps += 1
        seats = [left - 1 for left in seats if left > 1]
    return steps

total = sum(answers)
for name, steps in (("static", static(answers)), ("continuous", continuous(answers))):
    print(f"{name:11} {steps:5} steps, seats used {total / (steps * SEATS):4.0%}")
```

```text
static       3200 steps, seats used  37%
continuous   1380 steps, seats used  85%
```

Same card, same requests: less than half the steps. All good model servers do this today. If you write a loop with `model.generate()` yourself, you do not have it. This is the main reason not to build it yourself.

What suffers from it: a very long input (prefill) can briefly hold up everybody else's writing. Servers therefore cut long inputs into pieces (*chunked prefill*). Large installations even separate the two phases on different cards (*disaggregated*). For one or two cards, you do not need this.

## Idea 2: The KV cache is the real limit

So that the model does not calculate everything again for each token, it remembers two vectors per token and layer, key and value. ([Transformers and Attention](/en/ai/transformers-and-attention/)) This KV cache grows with **every** token of **every** conversation.

How much? You can calculate it from the model description:

```python title="kv.py"
layers, heads, size_per_head = 32, 8, 128      # a made-up model with about 8 billion weights
BYTES = {"16 bit": 2, "8 bit": 1}

def kv_gb(tokens, bytes_per_number):
    return 2 * layers * heads * size_per_head * bytes_per_number * tokens / 1e9   # 2: key and value

card, weights = 24, 8                          # GB: the card, and the model in 8 bit
free = card * 0.9 - weights
for name, b in BYTES.items():
    print(f"cache in {name}: {kv_gb(1, b) * 1e6:5.0f} KB per token")
    for tokens in (2_000, 16_000, 100_000):
        print(f"   {tokens:7,} tokens each: {kv_gb(tokens, b):5.1f} GB, so {int(free / kv_gb(tokens, b)):3} conversations at once")
```

```text
cache in 16 bit:   131 KB per token
     2,000 tokens each:   0.3 GB, so  51 conversations at once
    16,000 tokens each:   2.1 GB, so   6 conversations at once
   100,000 tokens each:  13.1 GB, so   1 conversations at once
cache in 8 bit:    66 KB per token
     2,000 tokens each:   0.1 GB, so 103 conversations at once
    16,000 tokens each:   1.0 GB, so  12 conversations at once
   100,000 tokens each:   6.6 GB, so   2 conversations at once
```

Read it as an architect: the model takes up 8 GB. Whether 51 people or a single one can use it at the same time is decided by the **length of their conversations**, and not by the model. "We have to support 100,000 tokens" is a sentence with a price.

(A made-up but typical model. Newer kinds of attention save some of this. Your server prints out the real number of places at start-up.)

Three techniques to make the most of it:

- **Paging:** the memory is given out in small blocks when needed, instead of reserving the maximum for each. That was the original idea of vLLM.
- **Prefix caching:** if 200 conversations begin with the same instruction, it is stored **once**. For agents, which send the same history again and again, this saves most of the prefill. Requirement as always: the beginning must be **identical**.
- **Offloading** to normal memory or disk, if it is worth it: loading is faster than calculating again.

If the memory is full, the server throws out a conversation and calculates it again later. In the metrics, you see *preemptions*. If this number rises, you have too many places or too long conversations.

## Idea 3: Quantization

Weights are usually trained with 16 bits per number. Fewer bits mean less memory **and** more speed, as less has to be read per token.

| Format | Memory for 8 billion weights | Quality |
|---|---|---|
| 16 bit | about 16 GB | the reference |
| 8 bit (FP8, INT8) | about 8 GB | hardly measurable for most tasks |
| 4 bit (AWQ, GPTQ, GGUF Q4 …) | about 4–5 GB | often good, noticeable with difficult tasks |
| below | smaller still | rarely worth it for real use |

A rule that often holds: a **larger** model with 4 bits is better than a smaller one with 16 bits in the same memory. But it is a rule and not a law. Long calculations, code and rare languages suffer first. So: test with your own cases, in the format in which you will operate it. The cache can be made smaller too, usually to 8 bits.

## And: speculative decoding

A small, fast model guesses the next four tokens. The large one checks all four **at once**, which takes about as long as one. If three are right, you have saved three steps. The result has the same quality as without it. It helps with predictable text (code, forms) and at **low** load. With a full card, it can even slow things down. Measure.

## Two goals that fight each other

More places at the same time → more tokens per second **in total**, but slower for each individual.

| Application | Matters | Setting |
|---|---|---|
| Chat | First word in under a second, then faster than one reads (about 10–20 tokens per second are enough) | Limit places |
| Sorting at night | Total throughput | As many places as fit |
| Agent | The whole duration, many short steps with a long, same beginning | Prefix caching |
| Voice | First word very quickly | Small model, few places |

Do not mix chat and night work on the same server, or give the chat priority. Otherwise, somebody starts 10,000 summaries at noon, and everybody else waits.

## Start and set up

```bash
vllm serve your-org/your-model \
  --max-model-len 16384 \
  --gpu-memory-utilization 0.90 \
  --max-num-seqs 64
```

- `--max-model-len`: the longest permitted conversation. The most effective setting. Do not simply take the maximum of the model.
- `--gpu-memory-utilization`: what share of the card it may take. The rest remains free for fluctuations.
- `--max-num-seqs`: how many at the same time, at most.

Prefix caching is on by default in current versions. The server speaks the widespread HTTP format for chats, so your program does not need to know what is behind it. Check the options with `vllm serve --help` for your version. They change often.

> [!WARNING]
> The server has no users and no limits by itself. Never put it directly on the internet. In front of it belongs something that checks who is asking, and how much.

## Measure properly

Measure with **your** lengths. A test with 100 tokens in and 100 out says nothing about an agent with 20,000 in and 300 out.

1. Take 200 real requests, without personal data.
2. Increase the number at the same time: 1, 4, 16, 64.
3. Write down each time: total tokens per second, TTFT and ITL, in the median and for the slowest 5 %.
4. Find the point where the total hardly rises any more, but the waiting time does. A bit **before** it is your limit.

In operation, you watch five numbers: requests waiting, share of the KV cache in use, preemptions, TTFT (95th percentile), hit rate of the prefix cache. The utilisation of the graphics card is **not** one of them: it shows 100 %, even if only one person is being served.

And scaling: add a server when requests are **waiting** or the cache is full. A new one needs minutes until the weights are loaded. So react early, and keep a reserve. How this works on Kubernetes is in [GPU and AI Workloads](/en/ai/gpu-and-ai-workloads/).

With several servers, normal distribution in turn is bad: the conversation lands somewhere else each time, and its cache is lost. Better: always the same conversation, or the same beginning, to the same server. There are gateways that can do this.

## How large a card?

```text
memory needed = weights + (KV per token × average length × people at once) + about 10 % reserve
```

An example with the model above: 8 GB + 131 KB × 6,000 tokens × 20 people = 8 + 15.7 = about 24 GB, plus reserve. So not a card with 24, but the next size up, or the cache in 8 bits, or 12 people at once. That is the whole art: three numbers that you can turn. And **people at once** are not users. 1,000 employees are perhaps 15 at the same time.

## Common mistakes

- **Building the server yourself** with a loop.
- **Setting the maximum context length** "to be on the safe side".
- **Looking at the utilisation** instead of waiting times.
- **Testing with short, identical texts.** The prefix cache makes everything look wonderful.
- **Scaling to zero** and being surprised at five minutes' wait.
- **Measuring quality in 16 bits, operating in 4.**

## Summary

- Prefill determines the first word, and decode the flow. Decode mostly waits for memory, so doing many at the same time is almost free.
- Continuous batching fills empty places at once, and is the largest gain.
- The KV cache, meaning the length of the conversations, determines how many people fit on a card.
- Fewer bits save memory and time. Test the quality in the format that you will operate.
- Measure with real lengths, and scale by waiting requests, not by utilisation.

## Check yourself

> [!QUESTION] Why can a card serve 30 conversations almost as quickly as one?
>
> - [ ] It has 30 processors
> - [x] For each step, the weights are read from memory anyway, and can be used for many at the same time
> - [ ] The answers are shorter
>
> When writing, memory is the bottleneck, and not the calculation. If the weights are read once, the calculation for 30 is hardly more than for one.

> [!QUESTION] In the example, 51 conversations with 2,000 tokens fit on the card. With 100,000 tokens, how many?
>
> - [ ] Also 51, the model is the same
> - [ ] About 25
> - [x] One
>
> The cache grows with every token. Fifty times the length means a fiftieth of the places.

> [!QUESTION] The card shows 100 % utilisation. Do you need a second one?
>
> - [x] That does not say. Look at waiting requests, cache share and time to the first word
> - [ ] Yes, it is full
> - [ ] No, 100 % is ideal
>
> The display only says that something is running. Even a single conversation can cause 100 %.

> [!QUESTION] You have three servers and distribute requests in turn. An agent becomes slow. Why?
>
> - [ ] Three servers are always slower than one
> - [x] Each step lands on another server that does not have the previous history in its cache
> - [ ] The agent sends too few tokens
>
> The long beginning is calculated again every time. If the conversation stays on one server, almost all of it comes from the cache.

**Next:** the servers need cards, and the cards need a place in your cluster. [Run GPU and AI Workloads](/en/ai/gpu-and-ai-workloads/).

**Read more:** the paper on [vLLM and paged attention](https://arxiv.org/abs/2309.06180), readable despite the subject, and the [documentation](https://docs.vllm.ai/en/latest/) on tuning.
