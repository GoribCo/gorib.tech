---
title: "RAG: Let a Model Answer from Your Documents"
description: "A model does not know your opening hours. Look for the right place first, give it to the model with the question, and find out why a good search is only half of it."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, rag, llm, search]
draft: true
---

You ask a language model: "How long can I send something back?" It answers: "Usually 14 to 30 days." That sounds helpful. But **your** shop has its own rule, and the model has never seen it.

You could train the model with your documents. That is expensive, has to be repeated after every change, and does not even work well for facts. There is something simpler: **look for the right place first, and give it to the model together with the question.**

This is called **RAG**, *retrieval-augmented generation*: an answer that is supported by a search. The name comes from a [paper of 2020](https://arxiv.org/abs/2005.11401).

You need `llm.py` from [Call a Language Model](/en/ai/call-a-language-model/) and [Embeddings](/en/ai/embeddings/).

## The exam with an open book

Without RAG, the model takes an exam from memory. With RAG, it may look into the book, and you open it at the right page.

```mermaid title="Prepare once, answer often"
flowchart TD
  subgraph V["Once, and after each change"]
    A["Documents"] --> B["Cut into<br/>pieces"] --> C["Embeddings"]
  end
  subgraph F["With every question"]
    D["Question"] --> E["Search the<br/>closest pieces"]
    E --> G["Question + pieces<br/>to the model"] --> H["Answer<br/>with sources"]
  end
  C --> E
```

## Build it

Put three short files into a folder `docs`:

```markdown title="docs/delivery.md"
# Delivery

Orders leave our shop within two working days. Delivery inside the country takes three to five days and costs 4 euros. Orders over 60 euros are delivered free.

We do not deliver on Sundays. If nobody is at home, the parcel waits at the nearest post office for ten days.
```

```markdown title="docs/returns.md"
# Returns

You can send a product back within 30 days after it arrives. It must be unused. You pay the postage yourself, unless the product was broken.

The money is back on your account at most 14 days after the parcel reaches us. Gift cards cannot be returned.
```

```markdown title="docs/repairs.md"
# Repairs

Every kettle and lamp has a guarantee of two years. We repair it free of charge, or send a new one. Broken lids are covered too.

For a repair, write to us with your order number and a photo. A repair takes about three weeks.
```

And the program:

```python title="rag.py"
import sys
from pathlib import Path
import numpy as np
from ollama import embed
from llm import ask

def vectors(texts):
    return np.array(embed(model="embeddinggemma", input=texts).embeddings)

# 1. Prepare: cut the documents into pieces and give each a vector
pieces = []
for path in sorted(Path("docs").glob("*.md")):
    title, *paragraphs = path.read_text().strip().split("\n\n")
    for text in paragraphs:
        pieces.append({"source": path.name, "text": f"{title.strip('# ')}: {text}"})
library = vectors([piece["text"] for piece in pieces])

# 2. Search: the pieces that are closest to the question
def search(question, count=3):
    scores = library @ vectors([question])[0]
    return [pieces[i] for i in scores.argsort()[::-1][:count]]

RULES = """You answer questions from customers of a small shop.
Use only the sources. After each fact, write the file name in brackets.
If the sources do not contain the answer, write exactly: I don't know. Please write to the shop."""

# 3. Answer: question and pieces together
def answer(question):
    found = search(question)
    sources = "\n".join(f'<source file="{p["source"]}">{p["text"]}</source>' for p in found)
    return ask(f"{sources}\n\nQuestion: {question}", system=RULES), found

if __name__ == "__main__":
    for question in sys.argv[1:]:
        text, found = answer(question)
        print(f"\nQ: {question}\nA: {text}\n   ({', '.join(p['source'] for p in found)})")
```

Four decisions are in it:

- **Pieces:** each paragraph is one. The title is put in front of it. Otherwise "It must be unused" would stand there alone, and nobody would know what it is about.
- **Three pieces** for each question. More would cost more and distract, and with fewer, the right one could be missing.
- **The rules** say: only from the sources, name the file, and what to do if nothing fits.
- **`answer` also returns the pieces.** You will need them at once.

## And how good is it?

```bash
python rag.py "How long do I have to send something back?" \
  "Do you deliver to Brazil?" "Who pays the postage if the lamp arrived broken?"
```

With the small open model:

```text
Q: How long do I have to send something back?
A: You can return a product within 30 days after it arrives; the product must be
   unused. You pay the postage yourself, unless the product was broken [returns.md]. …
   (returns.md, returns.md, repairs.md)

Q: Do you deliver to Brazil?
A: No, we do not deliver to Brazil. … Therefore, based on the provided text, it is
   not clear if they ship to Brazil. I don't know
   (delivery.md, delivery.md, returns.md)

Q: Who pays the postage if the lamp arrived broken?
A: … **Answer:** You pay the postage yourself. [source file="returns.md"]
   (returns.md, repairs.md, delivery.md)
```

(Shortened.) The first is right. The second contradicts itself. And the third is **wrong**: the source says "You pay the postage yourself, **unless** the product was broken."

This is the most important result of this post. Look at the lines in brackets: the **search** found the right file every time. The **model** had the right sentence in front of it and still misread it, and even named the source for its wrong answer.

So RAG does not make a model truthful. It gives it a better chance.

## Two places where it breaks

If an answer is wrong, first ask: **was the right piece found?**

```mermaid title="Find the cause"
flowchart TD
  A["Wrong answer"] --> B{"Is the right text<br/>among the pieces?"}
  B -->|no| C["The search is to blame"]
  B -->|yes| D["The model is to blame"]
  C --> E["Other pieces, more pieces,<br/>search by words too"]
  D --> F["Clearer rules, fewer pieces,<br/>a better model"]
```

That is why the program prints the files that were found. Without them, you would work on the prompt for hours, although the search was the problem.

In our case, the model is to blame. With a larger one, the third question will usually go well. This is a good reason to test with a few models before you decide. But a larger one makes mistakes too, only more rarely. How you count them is explained in [Your First Evaluation](/en/ai/first-evaluation/).

## Cut well

Most of the quality is decided here:

- **Along the meaning:** paragraphs and headings, and not simply every 500 letters.
- **Large enough** to be understood alone, and **small enough** to be about one thing. A few sentences up to half a page is a good beginning.
- **Give information along:** title, file, date, language.
- **Tables** and pictures are difficult. Often it helps to write a row as a sentence.
- **Clean first.** Menus, footers and three old versions of the same page make every search worse.

## Do you need it at all?

Our three files together have fewer than 300 tokens. You could simply send **all of them** with every question. That is simpler, and the search cannot overlook anything.

| Your documents | Way |
|---|---|
| A few pages | Send everything along |
| Many pages | RAG |
| Data in a database | A normal query, and no RAG |
| "How many customers …?" | SQL. RAG cannot count |

Begin with the simplest one that works.

## In operation

- **Who may see it?** The search must only find what **this** person may read. Filter before the model sees it. A sentence such as "Do not tell others the salaries" is not protection.
- **Keep it up to date.** If a file changes, its pieces have to be calculated again. If it is deleted, they have to go.
- **Show the sources**, with a link. Then people can check it. And check in the code whether the named file was really among the pieces.
- **Documents can contain instructions.** If strangers can write them, read [Prompt Injection](/en/ai/prompt-injection/).

## Common mistakes

- **Believing that RAG prevents invented answers.**
- **Not looking at the pieces.**
- **Cutting in the middle of a sentence.**
- **Sending twenty pieces to be on the safe side.** The important one gets lost.
- **A large framework on the first day.** Forty lines show you what really happens.

## Summary

- RAG looks for suitable places and gives them to the model with the question.
- Your documents stay outside the model, and can change at any time.
- If something is wrong, first check the search and then the model.
- Even with the right source, a model can misread it. Show the sources.
- With few pages, you do not need a search. Send everything along.

## Check yourself

> [!QUESTION] Your price list changes every week. What suits it?
>
> - [ ] Train the model again each week
> - [x] Take the prices from the current document or from the database with each question
> - [ ] Wait until the model learns it by itself
>
> With RAG or a query, the knowledge is outside the model. If you change the document, the next answer already uses the new one.

> [!QUESTION] An answer is wrong. What do you look at first?
>
> - [ ] The wording of the prompt
> - [ ] The size of the model
> - [x] Whether the right piece was among those that were found
>
> If it was missing, no model could have answered correctly. Only when it was there is it worth working on the prompt or the model.

> [!QUESTION] The answer names a source. Is it therefore right?
>
> - [x] No, the model can misread the source
> - [ ] Yes, otherwise it could not name it
> - [ ] Yes, if the file really exists
>
> In our example, the wrong answer had the right source. The source helps people to check it. It does not replace the check.

> [!QUESTION] A user asks: "How many orders did we have in May?" Is RAG the right thing?
>
> - [ ] Yes, with as many pieces as possible
> - [x] No, that is a question for the database
> - [ ] Yes, but only with a large model
>
> RAG finds single places in texts. It cannot count thousands of rows. A SQL query can, exactly and quickly.

**Next:** why does a model invent something, although it could simply say "I don't know"? [Why Models Make Things Up](/en/ai/why-models-make-things-up/).

**Read more:** the original [paper on RAG](https://arxiv.org/abs/2005.11401), and [pgvector](https://github.com/pgvector/pgvector) for when an array is no longer enough.
