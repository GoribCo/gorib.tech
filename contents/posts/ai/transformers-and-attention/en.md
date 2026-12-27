---
title: "Transformers and Attention in Depth"
description: "How does a model know what 'it' refers to? Attention calculated with 30 lines of NumPy, what a layer really does, and why long texts are expensive: with exactly the knowledge you need for decisions."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, transformers, attention, llm]
draft: true
---

"The cat drank because it …" You know at once: *it* is the cat. For a computer, "it" is number 433, and "cat" is number 9,059. How does something of "cat" get into "it"?

The answer from 2017 is called **attention**, and practically every language model of today is built around it. You do not need it to call an API. But you need it to understand why a long context is expensive, why caching only works from the beginning, why models lose things in the middle, and what the options of a model server mean.

If tokens and embeddings are new to you, begin with [How Language Models Work](/en/ai/how-language-models-work/).

## The path of a word

```mermaid title="The same block, many times one after another"
flowchart LR
  A["Tokens"] --> B["Vectors<br/><i>one per token</i>"] --> C["Attention:<br/>collect from<br/>others"] --> D["Feed-forward:<br/>think about it<br/>alone"] --> E["… 30 to 100<br/>blocks …"] --> F["Probabilities for<br/>the next token"]
```

Every token begins as a list of numbers (a vector with some thousands of numbers). In every block, two things happen to it:

1. **Attention:** it looks at the tokens **before** it, and takes over something from them.
2. **Feed-forward:** a small network processes each token on its own.

And both are **added** to the vector, instead of replacing it. This is called a *residual connection*: the vector is like a notebook that travels through all the blocks, and everybody writes something in.

At the end, the vector of the last token is compared with all the words of the vocabulary. The most similar ones are the probable next ones.

## Attention: three questions

Every token creates three vectors out of its own, each by multiplying with a learned table:

- **Query**: "What am I looking for?" – *it*: "I'm looking for a thing or an animal."
- **Key**: "What do I offer?" – *cat*: "I am an animal."
- **Value**: "What do I give, if somebody takes me?"

Then query and key of all are compared. If they fit, a lot of the value flows. We calculate it, with numbers made by hand, so that one can see something:

```python title="attention.py"
import numpy as np

words = ["the", "cat", "drank", "because", "it"]
# Made by hand, so that one can see what happens. A real model learns these numbers.
#                 animal  verb  points back
vectors = np.array([[0.1,  0.0,  0.0],    # the
                    [3.0,  0.0,  0.0],    # cat
                    [0.0,  3.0,  0.0],    # drank
                    [0.0,  0.2,  0.0],    # because
                    [0.0,  0.0,  3.0]])   # it

W_query = np.array([[0.5, 0, 0], [1, 0, 0], [1, 0, 0]])    # "it" and verbs look for an animal
W_key   = np.eye(3)                                        # everybody shows what they are
W_value = np.eye(3)                                        # and gives this away

def softmax(x):
    e = np.exp(x - x.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)

def attention(x):
    Q, K, V = x @ W_query, x @ W_key, x @ W_value
    scores = Q @ K.T / np.sqrt(K.shape[1])
    scores[np.triu_indices(len(x), k=1)] = -np.inf         # nobody may see the future
    weights = softmax(scores)
    return weights, weights @ V

weights, result = attention(vectors)
print(f"{'':9}" + "".join(f"{w:>9}" for w in words))
for word, row in zip(words, weights):
    print(f"{word:9}" + "".join(f"{x:9.2f}" for x in row))
print("\n'it' before:", vectors[4], " after:", (vectors[4] + result[4]).round(1))
```

```text
               the      cat    drank  because       it
the           1.00     0.00     0.00     0.00     0.00
cat           0.08     0.92     0.00     0.00     0.00
drank         0.01     0.99     0.01     0.00     0.00
because       0.23     0.32     0.23     0.23     0.00
it            0.01     0.98     0.01     0.01     0.01

'it' before: [0. 0. 3.]  after: [2.9 0.  3. ]
```

Read the last row: "it" takes 98 % from "cat". Before, its vector only said "I point back at something". Afterwards, it **also** contains the 3 for "animal" (2.9). It now knows what it stands for.

In a real model, nobody fills in these tables. They are learned from a lot of text, simply because this predicts the next word better.

Three details from the code:

- **`/ sqrt(...)`:** without dividing, the scores would become so large with long vectors that softmax gives everything to one. Then nothing is learned any more.
- **`-inf` above the diagonal:** nobody may look into the future. Otherwise, during training, the model could copy the solution. That is why the table is a triangle.
- **`softmax`:** turns scores into shares that add up to 1. So attention is **divided up**. If a lot of irrelevant text is there, less remains for the important. This is one reason why "just put everything in" does not make answers better.

## Many heads

One question is not enough. In "The cat that my neighbour found yesterday drank", the verb needs to know: who? when? So every block has several attention *heads* that look for different things at the same time, each with its own small tables. Their results are put together.

What individual heads do can sometimes be seen: one looks at the previous word, one looks for the matching bracket. Mostly, it is mixed and hard to interpret.

Today, several queries often share one key and value (*grouped-query attention*). It saves memory, and is why model descriptions list two numbers: 32 heads, 8 of them for keys and values.

## Where is the word?

In attention itself, there is **no order**. "Dog bites man" and "Man bites dog" would be the same set. So the position has to be added. Usual today is *RoPE*: query and key are rotated by an angle that depends on the position. When they are compared, what remains is the **distance**. This explains a sentence from model descriptions: "context extended by RoPE scaling" means that a model was trained with short texts, and the angles were stretched for longer ones. It works, but not for free. Test it with **your** lengths.

## Where does the knowledge sit?

A rough picture that helps: attention **moves** information between tokens. The feed-forward network **processes** it, and most of the weights are there. Facts such as "Paris → France" seem to sit there to a large extent.

In many large models, this part is divided up (*mixture of experts*, MoE): there are for example 128 such networks, and for each token, a small distributor chooses a few. This is why a model can have "700 billion weights, 40 billion of them active". It must have all of them in memory, but only calculates with a few. For you: **a lot of memory, but comparatively fast.**

## Why this matters in practice

| What you see | Why |
|---|---|
| Long inputs are expensive | Every token is compared with all those before it. Twice as long, four times as many comparisons |
| The first word takes long, then it flows | First, the whole input is calculated. Then only one token at a time |
| Answers are written word by word | Each token needs the previous one. It cannot be done in parallel |
| Prompt caching only from the beginning | A token depends on everything **before** it. If you change the first line, everything after it is different |
| Output is more expensive than input | The input is processed all at once, and the output step by step |
| Things get lost in long texts | Attention is divided up, and long texts are rarer in training |

The fourth explains one of the most effective ways to save money: put what stays the same at the front. ([Lower AI Costs](/en/ai/lower-ai-costs/))

So that the model does not have to calculate everything again for each new token, it remembers the keys and values of the previous ones. This is the **KV cache**. It makes writing fast, and takes up a lot of memory. How a server deals with it is the subject of [How Model Serving Works](/en/ai/model-serving/).

## Variants that you will read about

- **Flash attention:** the same calculation, cleverly arranged for the hardware. Same result, faster.
- **Sliding window / sparse attention:** not every token looks at all the others. Cheaper for long texts, something can be missed.
- **State space models and hybrids** (Mamba, for example): instead of looking back at everything, they carry a summary of fixed size. Several newer models mix both.
- **Diffusion for text:** creates many tokens at the same time and refines them. Fast, not yet widespread.

You do not have to follow each of them. The question is always the same: **what is given up for the speed**, and does it matter for my task? Your test cases answer this, and not the paper.

## What it does not explain

Attention weights are not an explanation of **why** a model says something. A high weight on a word does not mean that it was the reason. And if a model describes its own reasoning, that is a text again, and not a look inside. For decisions with consequences, you therefore check results, and not reasons.

## Do it yourself

An afternoon that is worth it:

1. Change `W_query` so that "drank" looks for a verb. What does the table look like?
2. Remove the line with `-inf`. Which numbers appear at the top right?
3. Add ten times the word "the". How much of "cat" remains for "it"? Now you have seen why irrelevant text does harm.
4. If you want more: a small model, trained by yourself. The project *nanochat* below shows the whole way, readable.

## Common mistakes

- **Taking attention for understanding.** It is a weighted sum.
- **Reading weights as reasons.**
- **Judging a model by the number of weights.** For MoE, the active ones count for speed, and all of them for memory.
- **Believing the maximum context length.** "Accepts 1 million tokens" does not mean "uses all equally well".
- **Learning formulas and not the consequences.**

## Summary

- Each token collects information from those before it (attention), and then processes it alone (feed-forward).
- Query, key, value: what am I looking for, what do I offer, what do I give?
- Attention is divided up and adds up to 1. Irrelevant text takes something away from the important.
- Because each token depends on everything before it, output comes one by one, and caching only works from the beginning.
- With this knowledge, you can classify most model descriptions. What is good for you is shown by your tests.

## Check yourself

> [!QUESTION] In the example, "it" takes 98 % from "cat". What has happened to the vector of "it"?
>
> - [ ] It was replaced by that of "cat"
> - [x] Something of "cat" was added to it
> - [ ] Nothing, only the order has changed
>
> The result of attention is added to the old vector. "it" stays "it", and in addition now contains what it refers to.

> [!QUESTION] You change the first line of a long prompt on every call (today's date with the time). Why does caching no longer help?
>
> - [x] The calculated state of every token depends on all those before it
> - [ ] The provider does not allow dates
> - [ ] Because the prompt becomes longer
>
> If the beginning changes, everything after it is different. Put changing things at the end.

> [!QUESTION] A model has 700 billion weights, 40 billion of them active. What does this mean for you?
>
> - [ ] It needs memory for 40 billion
> - [ ] It is as slow as a normal one with 700 billion
> - [x] It needs memory for all, but calculates per token with only about 40 billion
>
> Which experts are needed is only decided at each token. So all have to be ready.

> [!QUESTION] Somebody shows a coloured picture of the attention weights: "This is why the model rejected the loan." What do you say?
>
> - [ ] That is a valid justification
> - [x] The weights show where information flowed from, not why the decision was made
> - [ ] The picture has to be larger
>
> There are dozens of layers with many heads, and a lot of processing in between. For decisions about people, you need a reasoning that can be checked.

**Next:** such a model can only continue text. How does it become an assistant? [Post-Training: How Models Learn to Follow Instructions](/en/ai/post-training/).

**Read more:** Jay Alammar's [The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/) with excellent pictures, the original paper [Attention Is All You Need](https://arxiv.org/abs/1706.03762), and [nanochat](https://github.com/karpathy/nanochat) for training one yourself.
