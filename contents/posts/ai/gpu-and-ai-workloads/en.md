---
title: "Run GPU and AI Workloads"
description: "The GPU costs as much as twenty ordinary servers, and does nothing for 80 % of the time. How to calculate which one you need, how to share it, and why starting a model takes minutes instead of seconds."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, gpu, kubernetes, operations]
draft: true
---

The team has got a GPU server. On the dashboard: "GPU utilisation 95 %". Great! Until somebody calculates that it answers three requests a second and could answer forty. The number was right. It only says that **something** was running, and not whether it was sensible.

GPUs turn almost all habits from running normal services upside down. They are expensive, scarce, start slowly, and are hard to divide. This post is about operation. How a model serves its answers from the inside is explained in [How Model Serving Works](/en/ai/model-serving/).

## First: do you need your own?

An honest question before everything else. With an API, you pay per token and have no trouble. A GPU of your own costs around the clock, whether anybody asks or not.

It is worth it if at least one of these is true:

- The data may not leave the building.
- You have a **constantly** high load.
- You need a model of your own that nobody offers.
- You are training.

At 200 requests a day, no calculation comes out in favour of a GPU of your own. More about this in [Buy, Host or Train](/en/ai/buy-host-or-train/).

## The memory decides

With a normal service, you ask: how many cores? With a GPU: **does it fit in the memory (VRAM)?** If not, it doesn't run.

**The model:** number of parameters × bytes per parameter.

| Model | 16 bit (2 bytes) | 8 bit | 4 bit |
|---|---|---|---|
| 8 billion | 16 GB | 8 GB | 4 GB |
| 70 billion | 140 GB | 70 GB | 35 GB |

**The conversations:** for each token of a running conversation, the server keeps intermediate results (*KV cache*). For a model like Llama 3.1 8B, this is:

> 32 layers × 8 heads × 128 numbers × 2 (key and value) × 2 bytes = **131 kB per token**

A conversation with 8,000 tokens therefore occupies about 1 GB. On a card with 24 GB, after the model there are about 6 GB left over, so roughly **six** such conversations at the same time. For more, you need more memory, shorter conversations or tricks.

This is the calculation that most people forget. "The model fits" is not the same as "20 people can use it".

## Which one?

For answers (*inference*), three numbers matter: memory size, memory **speed** (it limits how quickly tokens are produced) and the price per hour. The computing power that is in large letters in the advert matters more for training.

- If a small card is enough, take the small one. Two small ones are often cheaper than one large one, and more reliable.
- If the model is too large for one, it is divided over several in the **same** machine. The connection between them then becomes important.
- Try it out by the hour before you sign for a year.
- Pay attention to the **availability**. In many regions, there simply are none. For anything planned, reserve early.

## In Kubernetes

A GPU is registered by a plugin and requested as a whole number:

```yaml title="model.yml"
apiVersion: apps/v1
kind: Deployment
metadata: { name: assistant-model }
spec:
  replicas: 2
  selector: { matchLabels: { app: assistant-model } }
  template:
    metadata: { labels: { app: assistant-model } }
    spec:
      tolerations:
        - { key: nvidia.com/gpu, operator: Exists, effect: NoSchedule }
      containers:
        - name: server
          image: registry.example.com/model-server:1.4
          resources:
            limits: { nvidia.com/gpu: 1 }
          startupProbe:                      # loading takes minutes
            httpGet: { path: /health, port: 8000 }
            periodSeconds: 10
            failureThreshold: 60
          readinessProbe:
            httpGet: { path: /health, port: 8000 }
          volumeMounts:
            - { name: models, mountPath: /models, readOnly: true }
      volumes:
        - name: models
          persistentVolumeClaim: { claimName: models }
```

Three details from practice:

- **A taint on the GPU nodes** (and the *toleration* here), so that no ordinary pod settles there and blocks the most expensive machine in the building.
- **`startupProbe` with ten minutes.** Otherwise, Kubernetes kills the server while it is still loading, again and again.
- **The model is not in the image.** An image of 40 GB makes every start a torture.

Newer, and more flexible, is *Dynamic Resource Allocation* (DRA), stable since Kubernetes 1.34. With it, you describe **what** you need ("a GPU with at least 40 GB") instead of only how many. Dividing cards through DRA was still beta in mid-2026. If you begin today, look at whether your provider supports it.

## Sharing

A whole card for an experiment that calculates for two minutes an hour? There are three ways:

| Way | Separation | Suits |
|---|---|---|
| **MIG** (card divided in hardware) | Strong: own memory, own computing units | Several small models in production |
| **Time slicing** | None: they see each other's memory use, and one can take everything | Notebooks, tests |
| **One server, many users** | In the server | **Language models. Almost always the best** |

The last row is the important one. For language models, do not divide the card among five copies of the same model. Run **one** server that processes many requests together. It uses the memory once for the model, and the rest for conversations.

For training and batch jobs, there is something else: a **queue**. If four teams share 16 GPUs, you need rules: who gets how many, who may borrow, who has to give way? Kueue does this for Kubernetes. And a job that needs eight GPUs must get **all eight or none**. Otherwise, two jobs each hold four and wait for each other for ever.

## Starting takes a long time

An ordinary service starts in seconds. Here:

1. Get a machine: minutes, or "none available"
2. Load the image: 5 to 15 GB
3. Load the model: 16 to 140 GB
4. Into the memory of the card, warm up

Together, often 5 to 15 minutes. So scaling "when it gets busy" comes too late. What helps:

- The model on a **fast disk in the same place**, or already on the node.
- Scale according to the **queue**, not according to CPU, and early.
- Always one more than necessary, for what is important.
- If it is too much: reject politely or switch to a smaller model, instead of letting everybody wait. ([Load Shedding](/en/system-design/load-shedding/))
- Known peaks (Monday at 9) by the clock.

And scaling to **zero** at night is the greatest saving for internal tools, if a wait of ten minutes in the morning is acceptable.

## Measure what counts

```mermaid title="'95 % utilisation' only says that something is running"
flowchart LR
  A["GPU utilisation"] -->|"says little"| X["?"]
  B["Tokens per second<br/>for each GPU"] --> Y["What do I get<br/>for the money?"]
  C["Time to the<br/>first token"] --> Z["What do people<br/>experience?"]
  D["Queue and<br/>free KV cache"] --> W["When does it<br/>become tight?"]
```

The usual display "GPU utilisation" means: during the measurement, at least **one** program was calculating. A single small request makes 100 % out of it. Better:

- **Tokens per second for each GPU**, and from it **cost per million tokens**. Only this can be compared with an API.
- **Time to the first token** and **time per token**, as 95th percentile.
- **Length of the queue** and share of the KV cache in use. If this gets close to full, the server throws out conversations and begins again.
- Temperature, power and **errors of the card**. `dcgm-exporter` delivers this to Prometheus.

An example of the calculation, with made-up prices: a GPU for 2.50 an hour, 400 tokens a second on average over the day → 1.44 million tokens an hour → about 1.74 per million. At a quarter of the load, it is four times as much. **Utilisation over the day decides**, not the price per hour.

## Cards break

More often than ordinary servers, and more strangely: memory errors, a card that has "fallen off the bus", one that suddenly gets slower because it is too hot. In the kernel log, NVIDIA cards report *Xid* errors with a number.

- Check a node **before** work begins on it, with a short test calculation.
- In case of certain errors, take the node out of operation automatically.
- For training over days: **save the state regularly** to somewhere else. With hundreds of cards, a failure is not the exception but the plan. How often? If saving takes 2 minutes and something breaks once a day, every hour is reasonable.
- Driver, CUDA version, library and image have to fit together. Hold on to **one tested combination**, and do not update them one by one.

## Batch at night

GPUs that answer questions during the day are idle at night. At the same time, there is work that is not urgent: calculating embeddings, summarising documents, running tests. Put it in a queue with low priority, that **gives way immediately** when a person asks. This often brings more than any technical fine-tuning.

For this kind of work, cheap machines that can be taken away at any time (*spot*) are ideal too, as long as each piece is small and can be repeated.

## Security

- Model servers often have **no login** by default. Never open them directly to the network.
- Only load models from sources that you know. Some file formats can carry **code**. Take `safetensors`.
- After a user, the memory of a card is not always wiped. For strangers on the same hardware, only take strong separation (a whole card or MIG).

## Common mistakes

- **Buying a GPU before the load is known.**
- **Calculating only the model**, not the conversations.
- **Rejoicing over 95 % utilisation.**
- **Scaling by CPU.**
- **The model in the image.**
- **Five copies of the same model on one card.**
- **Training for days without saving.**

## Summary

- First ask whether an API is not cheaper. A GPU costs the same when it is idle.
- Memory decides: the model plus about 131 kB per token of conversation in the example of an 8B model.
- For language models, one server for many users is better than dividing cards.
- Starting takes minutes. Scale early, by queue, and keep the model close by.
- Measure tokens per second and cost per million tokens, not "utilisation".

## Check yourself

> [!QUESTION] An 8B model in 16 bit runs on a card with 24 GB. What limits the number of simultaneous conversations?
>
> - [ ] The number of CPU cores
> - [x] The memory left over for the KV cache
> - [ ] The size of the hard disk
>
> The model takes 16 GB. Every conversation needs memory for each token, in the example about 1 GB for 8,000 tokens.

> [!QUESTION] The dashboard shows 95 % GPU utilisation. What does that tell you about efficiency?
>
> - [x] Almost nothing, a single small request can already cause it
> - [ ] The card is being used in the best possible way
> - [ ] You need a second card
>
> The value measures whether something was running, not how much. Look at tokens per second and at the queue.

> [!QUESTION] Ten people use the same language model. How do you best use one card?
>
> - [ ] Ten copies of the model with time slicing
> - [ ] Ten small cards
> - [x] One server that processes the requests together
>
> The model is only in the memory once, and there is room for conversations. Processing together increases the throughput greatly.

> [!QUESTION] Why does "add a GPU when it gets busy" often not work?
>
> - [ ] Kubernetes cannot do it
> - [x] From the order until the first answer, it often takes 5 to 15 minutes
> - [ ] GPUs cannot be added
>
> Machine, image and model have to be loaded. So scale before it becomes tight, or keep one in reserve.

**Next:** all these systems wake somebody up at night. How does that stay bearable? [Healthy On-Call for a Whole Organisation](/en/cloud-devops/healthy-on-call/).

**Read more:** [Dynamic Resource Allocation](https://kubernetes.io/docs/concepts/scheduling-eviction/dynamic-resource-allocation/) in the Kubernetes documentation, and [Kueue](https://kueue.sigs.k8s.io/) for queues.
