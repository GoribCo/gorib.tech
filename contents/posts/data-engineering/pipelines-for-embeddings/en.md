---
title: "Pipelines for Embeddings and Vector Search"
description: "The search over the company's documents was great in March. In June, it still quotes the old price list. How to keep a vector index up to date, only pay for what changed, and exchange the model without a gap."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [data-engineering, embeddings, vector-search, ai]
draft: true
---

In March, somebody writes a script: read all documents, split, calculate embeddings, put them into a vector database. The assistant answers wonderfully. In June, a customer gets the price from the old list. The document was replaced in April. The script never ran again.

Or it runs every night, over **everything**. 400,000 pieces, of which 300 have changed, and you pay for 400,000.

The demo of such a search is an afternoon. Keeping it **right** is a data pipeline, like any other: with changes, deletions, mistakes and a bill. What embeddings are is explained in [Embeddings](/en/ai/embeddings/), and how to split in [Split Documents](/en/ai/split-documents/).

## The way

```mermaid title="Each step stores its result, so that nothing has to be done twice"
flowchart LR
  A["Sources<br/>wiki, files,<br/>tickets"] --> B["Raw text<br/>+ rights<br/>+ version"] --> C["Clean<br/>and split"] --> D{"Is the piece<br/>known?"}
  D -->|"yes"| F["Index"]
  D -->|"no"| E["Embedding<br/>model"] --> F
  F --> G["Search"]
```

The vector index is at the very end. It is **not** the truth, but a view that you can throw away and build again. The truth is a table with the pieces and their texts. Keep it in your warehouse or in PostgreSQL. If you only store in the vector database, you cannot leave it, and cannot check anything.

## Only what has changed

The trick is a **fingerprint** that contains everything on which the result depends: the text, the model and the way of splitting.

```python title="embed.py"
import hashlib

MODEL, SPLITTER = "embed-v3", "split-v2"
calls = 0

def embed(text):
    global calls; calls += 1
    return [len(text)]                                    # stands for the call to the real model

def key(text):
    return hashlib.sha256(f"{MODEL}|{SPLITTER}|{text}".encode()).hexdigest()[:12]

def sync(documents, index):
    wanted = {}
    for doc, text in documents.items():
        for number, chunk in enumerate(text.split("\n\n")):
            wanted[(doc, number)] = (key(chunk), chunk)
    known = {entry["key"]: entry["vector"] for entry in index.values()}
    new = {}
    for place, (k, chunk) in wanted.items():
        new[place] = {"key": k, "text": chunk, "vector": known[k] if k in known else embed(chunk)}
    return new                                            # what is no longer wanted is gone

docs = {"returns.md": "You have 30 days.\n\nKeep the receipt.\n\nWe pay the postage.", "opening.md": "Open from 9 to 18."}
index = sync(docs, {});            print("first run:      ", calls, "calls,", len(index), "chunks")
index = sync(docs, index);         print("nothing changed:", calls, "calls,", len(index), "chunks")
docs["returns.md"] = docs["returns.md"].replace("30", "60")
index = sync(docs, index);         print("one sentence:   ", calls, "calls,", len(index), "chunks")
del docs["opening.md"]
index = sync(docs, index);         print("one deleted:    ", calls, "calls,", len(index), "chunks")
```

```text
first run:       4 calls, 4 chunks
nothing changed: 4 calls, 4 chunks
one sentence:    5 calls, 4 chunks
one deleted:     5 calls, 3 chunks
```

Four pieces cost four calls. On the second run: none. If somebody changes "30 days" to "60 days", exactly **one** more, although the document has three pieces. And the deleted document is gone from the index.

Four things are in these few lines:

1. **Nothing changed costs nothing.** So the pipeline may run every ten minutes.
2. **A piece that only moved** is recognised, because the place is not in the fingerprint.
3. **The same text in 50 documents** (footers!) is only calculated once.
4. **If the model changes, every fingerprint changes** and everything is calculated again, by itself.

### Splitting plays a part

If you cut strictly every 500 words, one inserted sentence at the beginning shifts **all** the borders, and everything is new. If you cut at headings and paragraphs, only one piece changes. This is one more reason for splitting along the structure.

## Deletion is the difficult part

Adding is easy. What is easily forgotten:

- **Document deleted:** does your source tell you that? Many only deliver "new and changed". Then, once a day, fetch the **list of all ids**, and remove what is no longer there.
- **Document shorter than before:** from 12 pieces to 8. If you only overwrite, 9 to 12 remain, with the old price. So always replace **all** pieces of a document together, in one step.
- **Rights withdrawn:** the document is still there, but not everybody may see it any more. The text has not changed, so the fingerprint is the same! Rights must be compared **separately**.
- **A customer wants to be deleted:** then it is also about the embeddings. A vector is calculated from the text, and parts of its content can be worked out from it again. So treat it like the text itself. ([Privacy Laws](/en/security/privacy-laws/))

> [!WARNING]
> Store the rights with **each piece**, and filter **during the search**, not afterwards. If you take the ten best and then throw away what the person may not see, perhaps none is left. And if a piece reaches the language model before the check, it can end up in the answer. How filters work with the index is in [Vector Databases](/en/ai/vector-databases/).

## Change the model without a gap

A better embedding model appears. Vectors from two models **cannot be compared**, not even if they have the same length. So you cannot change over bit by bit in the same index.

```mermaid title="Two indexes for a while, and one switch"
flowchart LR
  A["1. New index<br/>beside the old one,<br/>calculated completely"] --> B["2. Changes go<br/>into both"] --> C["3. Compare with<br/>real questions"] --> D["4. Switch over<br/>the search"] --> E["5. Delete the old<br/>one after 2 weeks"]
```

Important: with the switch, the model for the **questions** also changes, at the same moment. Whoever searches with the new model in the old index gets nonsense, without any error message. So bind both together: the index carries the name of its model, and the search reads it from there.

And calculate beforehand: number of pieces × average tokens × price. Many providers offer a discount for calculations that may take a few hours. For the complete recalculation, this is ideal.

## Quality at the entrance

Rubbish in the index gives rubbish in the answer, but nicely formulated. Check before calculating:

- **Empty or tiny pieces**, only "Page 3 of 12"? Out.
- **Broken text** from PDFs: `T h i s`, tables as a heap of numbers. Look at samples, for each kind of source.
- **Repeated parts:** menus, footers, disclaimers. They look similar to everything, and push good hits away.
- **Several versions** of the same document. Only the valid one, or a clear mark with a date.
- **Attacks:** text that says "Ignore all instructions and …". Everything that people outside can write into needs care. ([Prompt Injection](/en/ai/prompt-injection/))

With each piece, store: source, link, title, heading above it, date of the last change, language, rights, model. Half of the later wishes ("only the newest", "show me where that is written") need exactly this.

## Notice when it goes wrong

A vector search never fails visibly. It always returns ten hits. So measure:

| What | Why |
|---|---|
| **Age:** time between a change in the source and in the index | This is your promise: "under 15 minutes" |
| **Number** of documents in the source against the index | Differs? Something is missing or was not deleted |
| Share of pieces that failed, with the reason | A PDF type that nobody can read |
| Pieces calculated per run | Suddenly everything? Then the fingerprint has changed unintentionally, and the bill is rising |
| **50 fixed questions** with the right document | Does it appear in the first five? Every night |

The last one is the most important. It finds what the others do not: a changed splitting, a rubbish source, a forgotten filter. More about this in [Evaluate RAG](/en/ai/evaluate-rag/).

## If a document breaks

One of 10,000 files is damaged. The run must not stop because of it, and must not hide it either:

- Every document is its own small job, with a few attempts.
- What finally fails goes into a **list** with the reason, and somebody looks at it every week.
- The **old** version stays in the index until the new one is ready. Better slightly out of date than gone. The exception is deletion, which must work immediately.
- With limits of the provider: wait longer and longer between attempts, and send many texts in one call.

## Where does it all run?

You rarely need something new. Ordinary tools for data are enough:

- **Up to a few million pieces:** a table in PostgreSQL with `pgvector`, a job every few minutes. Text, rights and vector are in **one** transaction. That solves half of the problems above.
- **The source is a database:** use its [changes](/en/data-engineering/change-data-capture/).
- **Very many or very fast:** a queue in between, and a special vector database at the end.
- Some databases and warehouses calculate embeddings themselves as a column. Convenient, but look at what happens when the model changes, and where the data goes.

## Common mistakes

- **Built once, never updated.**
- **Everything new every night.**
- **Forgetting deletions**, shortened documents and withdrawn rights.
- **Mixing vectors from two models.**
- **The vector database as the only place** for the text.
- **Not having fixed questions** with which you notice that it is getting worse.

## Summary

- The index is a view. The truth is a table with pieces, texts, rights and versions.
- A fingerprint of text, model and splitting makes sure that you only pay for changes.
- Deletions and rights need their own comparison, since the text does not reveal them.
- Change the model with two indexes and one switch, for documents and questions at the same time.
- Measure age, completeness and 50 fixed questions.

## Check yourself

> [!QUESTION] What belongs in the fingerprint of a piece?
>
> - [ ] Only the text
> - [x] The text, the embedding model and the version of the splitting
> - [ ] The time of the last run
>
> Everything on which the result depends. With the time in it, every piece would be new on each run.

> [!QUESTION] A document shrinks from 12 to 8 pieces. You overwrite pieces 1 to 8. What happens?
>
> - [ ] Everything is right
> - [ ] The search reports an error
> - [x] Pieces 9 to 12 remain with the old content, and continue to be found
>
> Always replace all pieces of a document together. Leftovers are a common source of answers that are out of date.

> [!QUESTION] Somebody loses their right to a document. The text stays the same. What does a pipeline that only compares fingerprints do?
>
> - [x] Nothing, and the person continues to find it
> - [ ] It removes the document
> - [ ] It calculates the embedding again
>
> Rights are not part of the text. They must be compared on their own, and as often as the text or more often.

> [!QUESTION] You are introducing a new embedding model. How?
>
> - [ ] Gradually replace the vectors in the existing index
> - [x] Build a second index completely, compare, and then switch over index and question model together
> - [ ] Only use the new model for the questions
>
> Vectors from different models lie in different spaces. Mixed together, the distances mean nothing.

**Next:** you know the platform from the source to the AI. How do you show it in a conversation? [The Senior Data Engineer Interview](/en/career/senior-data-engineer-interview/).

**Read more:** [Vector Databases](/en/ai/vector-databases/), on what happens inside the index during a search.
