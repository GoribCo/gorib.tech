---
title: "Fine-Tuning: When It Helps and When It Does Not"
description: "'Let's train it on our data' is nearly always the wrong first idea. What training really changes, a checklist before you begin, and how LoRA works in five minutes."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, fine-tuning, lora, training]
draft: true
---

"The model does not know our products. So we have to train it on them." It sounds logical, and is the most frequent misunderstanding in this field.

After three weeks and many hours of computing, the model speaks exactly in the style of the company. And it invents products that do not exist, in perfect company style.

Fine-tuning changes **how** a model answers. It is a poor way of teaching it **what** is true. This post shows when it helps nevertheless, and what to do before.

You need [How a Model Learns](/en/ai/how-a-model-learns/) and [RAG](/en/ai/rag-basics/).

## Behaviour or knowledge?

| You want … | Then |
|---|---|
| It should know our products, prices, rules | **RAG** or a [tool](/en/ai/tool-use/). It can change daily, and one can show the source |
| It should always answer in this form | First [structured output](/en/ai/structured-output/) and examples |
| It should hit our tone | First examples in the prompt, **then** perhaps fine-tuning |
| A small model should do one narrow task as well as a large one | **Fine-tuning** is good at this |
| It should answer more cheaply and faster | A smaller model, perhaps with fine-tuning |
| It should be better at thinking | A better model |

A picture: RAG is the book that somebody may look into during the exam. Fine-tuning is practising until the hand moves by itself. Nobody practises in order to learn a telephone book.

## Before you begin

Go through these steps in order, and stop when it is good enough:

1. **30 to 100 test cases** ([evaluation](/en/ai/evaluation-set/)). Without them, you will not know whether training did anything.
2. A better **prompt**, with a reason for each rule.
3. **Three to ten good examples** in the prompt. This is often called "few-shot", and is astonishingly strong.
4. **RAG**, if facts are missing.
5. A **better model**.
6. A chain of several simple steps.

If you have done all that, know **exactly** what is still wrong, and it is a question of behaviour, then fine-tuning is worth a try.

```mermaid title="First the cheap, then the expensive"
flowchart LR
  A["Test cases"] --> B["Prompt"] --> C["Examples"] --> D["RAG / tools"] --> E["Other model"] --> F["Fine-tuning"]
```

## Good cases

- **Sorting at a large scale:** two million messages a day into 40 categories. A small model of your own, trained on 5,000 good examples, can be just as good as a large one, at a fraction of the cost.
- **A narrow, special form:** a query language of your own, a specialised text form.
- **On devices** without a connection, where only a small model fits.
- **A language or a field** in which the small model is weak, if you have many good texts.

## How does it work? LoRA

A model with 8 billion numbers (*weights*) would need a very large graphics card, if one wanted to change them all. The trick of **LoRA** is: leave the model as it is, and learn only a small **addition** beside it.

A layer is a large table, for example 4096 × 4096, so 16.8 million numbers. LoRA learns two narrow tables instead, 4096 × 16 and 16 × 4096, and multiplies them:

```text
all the weights of the layer      4096 × 4096        = 16,777,216
LoRA with rank 16                 2 × 4096 × 16      =    131,072      0.8 %
```

So less than one percent has to be learned. The result is a small file of some megabytes, which one puts on top of the original. You can have several, and switch between them.

**QLoRA** also stores the original with only 4 bits per number. So training a model with 8 billion weights fits on a single good graphics card.

The usual tools are the Hugging Face libraries `peft` and `trl`, Unsloth, and Axolotl. Some providers offer it as a service: you upload the file with examples, and get a model.

## The examples are the work

```json title="train.jsonl, one example per line"
{"messages": [
  {"role": "user", "content": "The lamp flickers since yesterday"},
  {"role": "assistant", "content": "{\"category\":\"repair\",\"urgent\":false}"}
]}
```

- **How many?** For a narrow task, begin with 200 to 500 very good ones. Then see whether 1,000 make it better. Quality beats quantity.
- **Exactly like in reality:** the same instruction in front, the same typing mistakes, the same length.
- **Difficult ones too**, and those where the right answer is "I don't know" or "none of them".
- **All in the same way.** If two people sort differently, the model learns to be undecided. Write a guide with examples, and let two people sort the same 50. If they agree in less than 90 %, then the **task** is unclear, and not the model.
- **Put aside** 10 to 20 % that are never trained with. You need them for testing.
- **May you use them?** Personal data in the training end up in the model, and you cannot get them out again.

Letting a large model write the examples (*distillation*) is widespread. Check a sample by hand, and read the terms of the provider: some forbid using their output to train competing models.

## Did it help?

Compare on the examples that were put aside, **and on the old test cases**:

| | Before | After |
|---|---|---|
| The narrow task | … | should be clearly better |
| General questions | … | must not get worse |
| Refusing what is dangerous | … | must not get worse |

The second is easily forgotten. A model that learned one thing can unlearn others (*catastrophic forgetting*). The third too: even harmless training can weaken the safety behaviour of a model. So test it.

If the loss on the training examples falls, and rises on those put aside, then it is learning by heart. Stop earlier.

## What comes afterwards

The first training is the beginning, and not the end. You now have a model of your own that must be operated:

- When a new, better base model appears, you begin **again**. Often it is then better without training than your old one with it. This happens regularly.
- If the task changes (a 41st category), you have to train again. With a prompt, it would be one line.
- It needs a place to run, a version number, monitoring, and a way back.

Calculate this in before you begin. That is why the examples are more valuable than the model: with them, you can repeat it at any time.

## Common mistakes

- **Teaching facts by training.**
- **Beginning without test cases.**
- **10,000 bad examples** instead of 500 good ones.
- **Testing with the training examples.**
- **Not having tried a good prompt with ten examples** before it.

## Summary

- Fine-tuning changes behaviour, and is a poor way of supplying knowledge.
- First test cases, prompt, examples, RAG, a better model. Only then train.
- It is worth it for narrow, frequent tasks with a small model.
- LoRA learns only a small addition, less than 1 % of the numbers.
- The quality of the examples decides, and the operation afterwards is part of the price.

## Check yourself

> [!QUESTION] Your prices change every week, and the assistant should know them. What do you take?
>
> - [x] A tool or RAG that fetches the current prices
> - [ ] Weekly fine-tuning
> - [ ] A larger model
>
> Facts that change belong outside of the model. There, they are up to date, and you can show where they come from.

> [!QUESTION] Which case is suited to fine-tuning?
>
> - [ ] "The model should be able to name our 300 employees."
> - [ ] "Answers are sometimes a bit long."
> - [x] "Two million short messages a day into 40 fixed categories, as cheaply as possible."
>
> A narrow, constant task at a large scale: here, a small trained model can replace a large one.

> [!QUESTION] Why does LoRA need so much less memory for training?
>
> - [ ] It deletes unimportant weights
> - [x] It leaves the model unchanged, and learns only a small addition
> - [ ] It uses fewer examples
>
> Only two narrow tables per layer are learned. With rank 16, that is under 1 % of the numbers.

> [!QUESTION] After the training, the narrow task is much better. What do you still check?
>
> - [ ] Nothing, the goal has been reached
> - [ ] Only the speed
> - [x] Whether general answers and the safety behaviour have become worse
>
> Training can make a model forget what it could do before. Without the old test cases, you do not notice it.

**Next:** so far, everything has been text. [Images, Audio and Documents as Input](/en/ai/images-audio-documents/).

**Read more:** the [paper on LoRA](https://arxiv.org/abs/2106.09685), and the library [PEFT](https://huggingface.co/docs/peft/index).
