---
title: "Adapt a Model with LoRA and Distillation"
description: "A small model that does one task as well as a large one, at a fraction of the price. What LoRA really calculates, how a teacher trains a student, and which seven steps stand between the idea and production."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, lora, distillation, fine-tuning]
draft: true
---

Your system sorts two million messages a month with a large model. Quality: 96 %. Bill: painful. A small model with the same prompt manages 88 %. Could the small one learn this **one** task from the large one?

Often yes. It is the most frequent good reason to adapt a model today: not to make it cleverer, but to make something that already works **small, fast and cheap**.

Whether you should train at all was the subject of [Fine-Tuning](/en/ai/fine-tuning/). This post assumes: the prompt is good, there are test cases, and the volume is high. Now it is about how.

## LoRA: do not touch the large one

A layer of a model is a table with millions of numbers. Changing all of them needs a lot of memory, and each task would then need its own complete model.

The observation behind LoRA (*low-rank adaptation*): the **change** that a task needs is much simpler than the table itself. It can be written as the product of two narrow tables, `B × A`. The original stays frozen, and only the narrow ones learn. In small, to try out:

```python title="lora.py"
import numpy as np

rng = np.random.default_rng(0)
SIZE, RANK = 256, 4
W = rng.normal(size=(SIZE, SIZE)) / SIZE ** 0.5                     # the finished model: frozen
change = rng.normal(size=(SIZE, 2)) @ rng.normal(size=(2, SIZE)) / SIZE   # what the new task needs
target = W + change

A = rng.normal(size=(RANK, SIZE)) / SIZE ** 0.5
B = np.zeros((SIZE, RANK))                                          # so at the beginning: no change

def error(): return np.linalg.norm(W + B @ A - target) / np.linalg.norm(change)

print(f"numbers in W: {W.size:,}   numbers trained: {A.size + B.size:,} ({(A.size + B.size) / W.size:.1%})")
for step in range(41):
    if step % 10 == 0: print(f"step {step:2}: {error():6.1%} of the change still missing")
    x = rng.normal(size=(64, SIZE))                                 # examples
    wrong = x @ (W + B @ A).T - x @ target.T
    grad = wrong.T @ x / len(x)                                     # the error, seen by W
    A, B = A - 0.5 * B.T @ grad, B - 0.5 * grad @ A.T               # only A and B learn
```

```text
numbers in W: 65,536   numbers trained: 2,048 (3.1%)
step  0: 100.0% of the change still missing
step 10:  79.4% of the change still missing
step 20:  32.7% of the change still missing
step 30:  13.2% of the change still missing
step 40:   5.0% of the change still missing
```

Three things to see:

- Only 3 % of the numbers are learned. For a real layer with 4,096 × 4,096 numbers and rank 16, it is less than 1 %.
- `B` begins with zeros. So the adaptation does **nothing** at first: you begin exactly with the original, and not with something broken.
- It worked because the necessary change here **really** was simple (the example builds it with rank 2). If your task needs more, rank 4 is not enough, and that is the setting for it.

The honest limitation: real layers are not trained individually against a known goal, but all together with texts. The principle is the same.

### The settings that matter

| Setting | Beginning | What it does |
|---|---|---|
| `r` (rank) | 16 | How complicated the change may be. Up if it does not learn enough |
| `lora_alpha` | the same as `r`, or double | How strongly the addition counts |
| Which layers | all linear ones | Fewer save memory, and often cost quality |
| Learning rate | 1e-4 to 2e-4 | Too high: forgets things. Too low: nothing happens |
| Passes over the data | 1 to 3 | More: learns by heart |

With `peft` and `trl`, that is about this. The model and the data are yours:

```python title="train.py, a sketch: check it against your version of trl"
from datasets import load_dataset
from peft import LoraConfig
from trl import SFTConfig, SFTTrainer

data = load_dataset("json", data_files={"train": "train.jsonl", "test": "held_out.jsonl"})

trainer = SFTTrainer(
    model="path-or-name-of-an-open-model",
    train_dataset=data["train"], eval_dataset=data["test"],
    peft_config=LoraConfig(r=16, lora_alpha=32, target_modules="all-linear", task_type="CAUSAL_LM"),
    args=SFTConfig(output_dir="out", num_train_epochs=2, learning_rate=2e-4, eval_strategy="epoch", seed=1),
)
trainer.train()
trainer.save_model("out/adapter-v1")        # only the addition: some megabytes
```

**QLoRA** also stores the frozen original with 4 bits per number. Then it fits on much smaller hardware. Usually, the quality is nearly the same, and training is a bit slower.

### Many tasks, one model

Because the additions are small, one server can keep the base model in memory **once**, and choose the right addition for each request. Ten tasks, one graphics card. vLLM and others can do this. That is often the real advantage over ten separate models.

## Distillation: a teacher and a student

You have no 5,000 labelled examples. But you have a large model that can do it. It writes the answers, and the small one learns from them.

```mermaid title="The filter in the middle decides about success"
flowchart LR
  A["Real inputs<br/><i>without personal<br/>data</i>"] --> B["Teacher<br/><i>large model</i>"] --> C["<b>Filter</b><br/>check by rules,<br/>second run,<br/>sample by people"] --> D["Student learns<br/><i>small + LoRA</i>"] --> E["Test on cases<br/>labelled by<br/>people"]
```

There are two forms. With **answers** (as here), you need only the texts of the teacher. With **probabilities**, the student learns not only "complaint", but "80 % complaint, 15 % question". That contains more, but needs access to the inside of the teacher and usually the same vocabulary. In practice, almost everybody begins with the first.

### Seven steps

1. **Collect inputs** as they really arrive. Also the ugly ones, and the rare ones. Remove personal data: what is in the training, one cannot get out again.
2. **Test set first**, labelled by **people**, at least 300 cases. Never by the teacher. Otherwise, you only measure whether the student repeats its mistakes.
3. **Let the teacher answer**, with your best prompt.
4. **Filter.** Does it have the right form? Do two runs agree? If not, out, or to a person. 3,000 clean ones are better than 10,000 with 8 % mistakes.
5. **Balance.** If 70 % are "question", the student learns: when in doubt, "question". Take more of the rare ones.
6. **Train**, compare on the test set, with three different sizes of data. Does the quality still rise from 1,500 to 3,000? Then more data are worthwhile. If not, the problem is somewhere else.
7. **Run alongside.** The student answers for two weeks in the background, and the large one still decides. Look at all the cases in which they differ.

And the student is then not simply "at 95 %". Look at **where** it is worse. Usually with rare kinds, long inputs and other languages. These can go to the large one: the student handles what it can do safely. ([Route Requests Between Models](/en/ai/route-between-models/))

> [!WARNING]
> May you do this? Many providers forbid using outputs to train competing models. For a small sorting model of your own, it is often allowed, but read the current terms, and write down what you relied on. With open models as the teacher, the licence applies.

## The result needs a life

A trained model is not a file but a product:

- **A version** with: base model and its exact version, data and their version, settings, result on the tests. If one of them is missing, you cannot repeat it.
- **Addition separate or merged?** Separate: several tasks on one server. Merged into the original: slightly faster, one file.
- **Compressed after training?** Then test **again**. Someone who measures with 16 bits and operates with 4 has measured a different model.
- **The world changes.** New products, new words. Check a sample every month, and train again if necessary. With a script and not by hand.
- **The base model becomes outdated.** In half a year there may be a small one that can do it without training. So keep the data and the script well. They are the value, not the weights.
- **A way back** to the large model, with one switch.

## Is it worth it?

Calculate it before you begin (made-up numbers):

```text
Today:    2,000,000 messages × 0.0030        6,000 per month
After:    server, two instances              1,800 per month
          5 % still go to the large one        300
          maintenance, 2 days per month      1,000
                                           = 3,100
Saving:                                      2,900 per month
Building it: 30 days ≈ 15,000              → pays off after 5 months
```

And then compare with the simplest alternative: is there **today** a cheaper finished model that manages 95 % with a good prompt? Try this first, for one hour. Prices and small models change so quickly that this answer was different half a year ago.

For less than some hundred thousand requests a month, it is seldom worth it for the costs. For **speed** (an answer in 50 ms), for operation without the internet, or if data must not leave, it can be worth it earlier.

## Common mistakes

- **Letting the teacher make the test set.**
- **Taking all the answers of the teacher** without filtering.
- **Teaching facts.** They belong in a [search](/en/ai/rag-basics/), otherwise the model invents things in the right tone.
- **Rank 256, ten passes**: learned by heart.
- **Measuring uncompressed, operating compressed.**
- **Not being able to repeat it**, because nobody noted down the data.

## Summary

- The most frequent good reason: a small model should do one narrow task as well as a large one.
- LoRA freezes the original and learns two narrow tables, usually less than 1 % of the numbers.
- In distillation, the large one writes the examples. The filter and a test set made by people decide.
- Let it run alongside, look at the differences, and give the difficult cases to the large one.
- Data, script and tests are the lasting value. The model itself will be replaced.

## Check yourself

> [!QUESTION] Why does table B in LoRA begin with zeros?
>
> - [ ] To save memory
> - [x] So that at the beginning, the model behaves exactly like the original
> - [ ] Because random numbers are not allowed
>
> B × A is then zero, so nothing is added. The training begins from something that works, and changes only what is necessary.

> [!QUESTION] The large model writes the training answers. Who labels the test set?
>
> - [ ] Also the large model, that is consistent
> - [ ] The student itself
> - [x] People who know the subject
>
> Otherwise, you measure agreement with the teacher, including its mistakes. You want to know whether the answer is **right**.

> [!QUESTION] The student reaches 95 % instead of 96 %. What do you look at before you switch?
>
> - [x] In which kinds of cases it is worse, and how bad these mistakes are
> - [ ] Only the average
> - [ ] The size of the file
>
> One percent less on average can mean that it never recognises emergencies. The average hides this.

> [!QUESTION] After training, you compress the model to 4 bits. What next?
>
> - [ ] Switch it on, the training was successful
> - [x] Run all the tests again with the compressed version
> - [ ] Train again with 4 times as much data
>
> You operate a different model from the one that you measured. Usually it is fine, but "usually" is not a test.

**Next:** your small model exists. How does a server answer hundreds of people at the same time with it? [How Model Serving Works: Batching, KV Cache and Quantization](/en/ai/model-serving/).

**Read more:** the papers on [LoRA](https://arxiv.org/abs/2106.09685), [QLoRA](https://arxiv.org/abs/2305.14314) and [distillation](https://arxiv.org/abs/1503.02531), and the documentation of [PEFT](https://huggingface.co/docs/peft) and [TRL](https://huggingface.co/docs/trl).
