---
title: "Embeddings: Search by Meaning"
description: "Somebody searches for 'refund', but your page says 'money back'. Turn texts into numbers that are close when the meaning is close, and build a search that works across languages."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, embeddings, search, python]
draft: true
---

A customer types "refund" into your search. No result. But you have a whole page about it. It is only called "Send a product back and get your money".

A normal search compares **letters**. "Refund" does not occur there, so there is nothing to find. What if a search could compare the **meaning**? It can, and you need about 25 lines.

You need [Python environments](/en/programming/python-environments/) and Ollama from [Run an Open Model](/en/ai/run-an-open-model/).

## The idea: a place on a map

Imagine a map on which every text has a place. Texts about returns lie close together, and those about opening hours somewhere else. If somebody asks something, you find the place of the question, and look at what lies nearby.

An **embedding** is this place: a list of numbers. A real map has two numbers, for longitude and latitude. Here there are several hundred, because meaning has many directions.

```mermaid title="From text to place"
flowchart LR
  A["Text"] --> B["Embedding<br/>model"] --> C["A list of numbers<br/>[0.02, -0.11, …]"]
  C --> D["Close to others<br/>= similar meaning"]
```

The numbers are made by a small model, which has learned from very many pairs of texts what belongs together. You cannot read them yourself, and you do not have to. Only the **distance** counts.

## Try it

```bash
ollama pull embeddinggemma      # small, about 600 MB
pip install ollama numpy
```

```python title="search.py"
import numpy as np
from ollama import embed

MODEL = "embeddinggemma"
texts = [
    "How to reset your password",
    "Opening hours of the shop",
    "Send a product back and get your money",
    "Which payment methods we accept",
    "Track where your parcel is",
]

def vectors(lines):
    return np.array(embed(model=MODEL, input=lines).embeddings)

library = vectors(texts)
print("numbers per text:", library.shape[1])

for question in ["I forgot my login", "I want a refund", "Wo ist mein Paket?", "আমার টাকা ফেরত চাই"]:
    scores = library @ vectors([question])[0]
    best = scores.argsort()[::-1][:2]
    print(f"\n{question}")
    for i in best:
        print(f"  {scores[i]:.2f}  {texts[i]}")
```

```text
numbers per text: 768

I forgot my login
  0.67  How to reset your password
  0.42  Track where your parcel is

I want a refund
  0.72  Send a product back and get your money
  0.42  How to reset your password

Wo ist mein Paket?
  0.82  Track where your parcel is
  0.40  How to reset your password

আমার টাকা ফেরত চাই
  0.72  Send a product back and get your money
  0.36  How to reset your password
```

Look closely. "I want a refund" has **not one** important word in common with the right line. And the German and the Bangla question find the right **English** text. Nobody translated anything. This model has learned from many languages, and the same meaning lies at the same place.

## How is the closeness calculated?

`library @ vectors([question])[0]` multiplies the numbers of two lists in pairs and adds everything up. This is called the **dot product**. The larger the result, the more both lists point in the same direction.

If all the lists have the length 1, as here, the result lies between -1 and 1, and is the same as the well-known **cosine similarity**. In simple words: 1 is the same direction, and 0 has nothing to do with each other.

> [!IMPORTANT]
> The number is not a percentage, and has no fixed meaning. With one model, 0.7 is very similar, with another one, everything has at least 0.7. Compare only within **one** model, and find out with your own examples from which value something fits.

There is always a "best" result, even if somebody asks about the weather. So you need a limit, or a second step that decides whether it fits at all.

## What can you do with it?

- **Search** in help pages, notes, products.
- **Find similar things:** "Others also read …"
- **Find duplicates:** has somebody already asked this question?
- **Make groups:** 2,000 pieces of feedback, sorted by topic.
- **Give documents to a language model.** This is the [next part](/en/ai/rag-basics/).

And the same works with pictures: there are models that put pictures and texts on the same map.

## Where meaning is not enough

A search by meaning has weaknesses exactly where the old one is strong:

| Search for | By meaning | By letters |
|---|---|---|
| "money back" → "refund" | Good | Finds nothing |
| Order number `A-7012` | Poor, all numbers look similar | Exact |
| Names and special words | Uncertain | Good |
| "lamps **without** glass" | Often finds those **with** glass | Also poor |

Therefore good searches combine both, and mix the two lists of results. This is called **hybrid search**. If you have only a few pages, or people search for exact names, the normal search is even enough. Start with it.

## Long texts

One list of numbers for a whole book says little. It is the average of everything. So one cuts documents into **pieces** of a few sentences, and gives each its own list. More about this in the next part.

## Where to store them?

With a few thousand texts, a NumPy array in memory is enough, as above. It compares all of them in a few milliseconds. Save the numbers in a file, so that you do not have to calculate them again at each start.

With more, or if they belong to other data, a database helps. For PostgreSQL there is the extension [pgvector](https://github.com/pgvector/pgvector):

```sql
CREATE EXTENSION vector;
CREATE TABLE page (id bigint PRIMARY KEY, body text, place vector(768));

SELECT id, body
FROM page
ORDER BY place <=> $1      -- the closest first
LIMIT 5;
```

There are also special **vector databases**. You need them later than the advertising says. An advantage of PostgreSQL: you can filter in the same query, for example only the documents that this person [may see](/en/security/broken-access-control/).

## Two rules

1. **Never mix two models.** Each has its own map. If you change the model, you have to calculate **all** the lists again. So write down the name and the version of the model.
2. **An embedding is not anonymous.** From the numbers, one can partly guess the text. Protect them like the text itself.

## Common mistakes

- **Comparing the question with one model and the texts with another.**
- **Taking the first result as right**, although nothing fits.
- **Expecting exact numbers and names.**
- **Buying a vector database for 300 texts.**
- **Not testing it.** Write down 20 real questions with the right page, and count how often it is among the first three.

## Summary

- An embedding is a list of numbers that describes the meaning of a text as a place.
- Close together means: similar meaning, even with other words or in another language.
- For numbers, names and exact words, the normal search is better. Both together are the best.
- For a few thousand texts, an array in memory is enough.
- Never mix the lists of two models.

## Check yourself

> [!QUESTION] Why does "I want a refund" find the page "Send a product back and get your money"?
>
> - [x] Both texts have a similar meaning, and so they lie close together
> - [ ] Both contain the same word
> - [ ] Somebody made a list of synonyms
>
> The model has learned from many examples which texts belong together. Common words are not necessary for that.

> [!QUESTION] You change to a better embedding model. What do you have to do?
>
> - [ ] Nothing, numbers are numbers
> - [x] Calculate the lists for all the texts again
> - [ ] Only calculate new texts with it
>
> Each model has its own map. Places from two maps cannot be compared, even if the lists have the same length.

> [!QUESTION] Somebody searches for the order `A-7012`. Which search is better?
>
> - [ ] By meaning, because it is more modern
> - [ ] Both are equally good
> - [x] By letters, because it has to be exact
>
> For an embedding, `A-7012` and `A-7021` are nearly the same. But they are two different orders.

> [!QUESTION] The best result has the value 0.41. Does it fit the question?
>
> - [ ] Yes, it is the best one
> - [ ] No, it would have to be above 0.5
> - [x] The number alone does not say so, you need a limit from your own examples
>
> There is always a best one, even for a question about the weather. What a good value is differs from model to model.

**Next:** you find the right text. Now a model is to answer with it: [RAG](/en/ai/rag-basics/).

**Read more:** the documentation of [Sentence Transformers](https://sbert.net/), and the page of [EmbeddingGemma](https://ollama.com/library/embeddinggemma), the model from this post.
