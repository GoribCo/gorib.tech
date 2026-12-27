---
title: "Split Documents for Search"
description: "Before a search by meaning can find anything, texts are cut into pieces. We compared five ways with 995 questions. The result surprised us, and shows why you should measure it yourself."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, rag, search, embeddings]
draft: true
---

Your assistant is supposed to answer questions from the handbook. In the handbook, it says clearly: "Broken lids are covered for two years." The assistant says that it knows nothing about it.

The sentence was cut. "Broken lids" is at the end of one piece, and "are covered for two years" at the beginning of the next. Neither of them is a good answer to the question.

Cutting texts (*chunking*) sounds like a side issue. But it decides what can be found at all. You need [RAG Basics](/en/ai/rag-basics/) and [Embeddings](/en/ai/embeddings/).

## Why cut at all?

- An embedding is **one** point for the whole text. If a piece is about returns, delivery and gift cards at once, the point lies somewhere in the middle, and close to nothing.
- What was found is given to the model. Everything unnecessary costs tokens and distracts.
- Embedding models can only read a certain length. Some simply cut off the rest, **without an error message**.

So there are two opposite wishes:

```mermaid title="Finding wants small pieces, understanding wants large ones"
flowchart LR
  A["Small piece<br/>one thought"] --> B["Easy to find"]
  A --> C["Hard to understand:<br/>'It is valid for two years.' What is?"]
  D["Large piece<br/>whole chapter"] --> E["Easy to understand"]
  D --> F["Hard to find:<br/>ten topics in one point"]
```

## The usual ways

```python title="cut.py"
import re

def by_length(doc, size=200, overlap=0):
    """Every `size` words, no matter where a sentence ends."""
    words = doc['text'].split()
    return [' '.join(words[i:i + size]) for i in range(0, max(len(words) - overlap, 1), size - overlap)]

def by_heading(doc, most=350, title=True):
    """One piece per section, long sections divided at paragraphs."""
    pieces = []
    for section in re.split(r'\n(?=## )', doc['text']):
        heading = re.match(r'## (.*)', section)
        name = f"{doc['title']} > {heading[1] if heading else 'Beginning'}"
        part = []
        for paragraph in section.split('\n\n'):
            if part and len(' '.join(part + [paragraph]).split()) > most:
                pieces.append((name, '\n\n'.join(part))); part = []
            part.append(paragraph)
        pieces.append((name, '\n\n'.join(part)))
    return [f'{name}\n\n{text}' if title else text for name, text in pieces]
```

1. **By length:** every 200 words. Simple, works with every text, and cuts in the middle of sentences. With `overlap`, neighbouring pieces share a few words.
2. **By structure:** at headings and paragraphs. Good for Markdown, HTML and handbooks, since an author has already sorted the thoughts.
3. **By meaning:** a model looks for the places where the topic changes. More expensive, and not always better.

For special texts, there is often a natural unit: a question with its answer, a function in code, a clause in a contract, a product, a message. Take it.

## A test with 995 questions

We took the posts of this site. Each one has quiz questions, and so we know for each question in which post the answer is. The quizzes and summaries were removed from the texts beforehand. 249 posts, 995 questions, one open embedding model (`embeddinggemma`). Is the right post among the first five pieces found?

| Cut | Pieces | Right post in the first 5 |
|---|---|---|
| Every 50 words | 6,381 | **79 %** |
| By heading | 2,431 | 76 % |
| Every 200 words | 1,690 | 75 % |
| By heading, with the title in front | 2,431 | 71 % |
| Every 800 words | 514 | 68 % |

We had expected the opposite order for some lines. Two things surprised us:

**The crude way with 50 words won.** It cuts in the middle of sentences, and is the best all the same. And five pieces of 50 words are much less text than five of 800. So we compared again, fairly: how often is the right post in there, if the model may read **the same amount of text**?

| Cut | 400 words | 800 words | 1,600 words |
|---|---|---|---|
| Every 50 words | **84 %** | **90 %** | **94 %** |
| By heading | 65 % | 77 % | 84 % |
| Every 200 words | 53 % | 69 % | 80 % |
| Every 800 words | 43 % | 44 % | 51 % |

Now the difference is huge. For **finding**, small pieces are clearly better here.

**The title in front made it worse.** This is a frequent piece of advice: "Write the title of the document in front of each piece, so that it can be understood." With us, it fell from 76 to 71 %. We can only guess why: all pieces of a post become more alike because of it. In other collections, where every document contains the same section "Prerequisites", it probably helps a lot.

> [!IMPORTANT]
> Do not take our numbers for yours. The questions were written by the same author as the texts, and we only checked whether the right **post** was found, not the right sentence. What you should take along is the method: such a test takes an hour, and it decides better than any advice, including ours.

## Find small, read large

If small pieces are found better, but large ones are understood better, then use both. You **search** with small pieces, and **give the model** the section in which they stand:

```python title="find_small_read_large.py"
def pieces(doc):
    for number, section in enumerate(by_heading(doc)):
        words = section.split()
        for start in range(0, len(words), 50):
            yield {"text": " ".join(words[start:start + 50]),     # this gets an embedding
                   "section": (doc["id"], number)}                # this is what the model reads

def context(found, sections, most=4):
    keys = list(dict.fromkeys(piece["section"] for piece in found))   # each section only once
    return [sections[key] for key in keys[:most]]
```

This is called *parent document* or *small to big*. For many projects, it is the best mixture of effort and benefit. The second line is important: three small pieces from the same section should not put the section in three times.

## What belongs to a piece?

Besides the text, store what you need later:

```json
{
  "id": "handbook-12#4",
  "text": "Broken lids are covered for two years …",
  "source": "handbook.md",
  "heading": "Guarantee > Lids",
  "version": "2027-02-01",
  "language": "en",
  "allowed": ["support", "customers"]
}
```

- **Source and heading**, so that the answer can link to it.
- **Date**, so that old pieces can be removed or put behind newer ones.
- **Rights**, so that the search already filters. See [Vector Databases](/en/ai/vector-databases/).

And when a document changes: delete **all** of its old pieces, and create them again, in one transaction. Otherwise the old rule and the new one are next to each other, and the assistant picks one of them.

## Difficult contents

- **Tables:** never cut through the middle. A row without its column headings says nothing. Repeat the headings, or turn each row into a sentence: "The kettle K5 has a guarantee of two years."
- **Code:** whole functions, with a sentence about what they do.
- **PDF:** first look at what you get out. Page numbers, footers and columns that have run into each other end up in the pieces. See [Documents as Input](/en/ai/images-audio-documents/).
- **References:** "The same as in section 4 applies here." This piece cannot be understood alone. There is a method in which a model writes one sentence about the context for each piece before the embedding is calculated. This costs once, and can help a lot.
- **Lists:** keep the introductory sentence with them. "Not allowed are:" must not be in another piece.

## A good way to begin

1. **Look at 20 pieces**, with your own eyes. Would a stranger understand what they are about? This step is skipped by almost everybody, and it finds most mistakes.
2. Begin with the structure of the document, with long sections divided at paragraphs.
3. Write 50 real questions, and next to each the place with the answer.
4. Measure how often it is found. Change **one** thing. Measure again.
5. Try smaller pieces for the search, with the section for reading.

If the whole collection fits into the [context window](/en/ai/tokens-and-context-windows/) and is not needed often, do not cut at all. Put everything in. That is allowed.

## Common mistakes

- **Never having read the pieces.**
- **Taking over a size from a guide**, because it says 512 there.
- **Pieces longer than the embedding model can read.** The rest disappears silently.
- **Cutting through tables.**
- **Leaving old pieces in** after an update.
- **Changing the size, the model and the search at the same time.** Then nobody knows what helped.

## Summary

- One embedding per piece: too large becomes blurred, too small can no longer be understood.
- In our test, small pieces were found much better, and a frequent piece of advice made things worse.
- Search with small pieces, and let the model read the section around them.
- Store source, date and rights with each piece.
- Look at your pieces, and measure with your own questions.

## Check yourself

> [!QUESTION] Why does a piece of 800 words often match badly with a question?
>
> - [ ] The database cannot store it
> - [x] It covers several topics, and its one point lies somewhere between them
> - [ ] The model does not like long words
>
> An embedding is a kind of average. The more topics, the less it says about a single one.

> [!QUESTION] What does "find small, read large" mean?
>
> - [x] Search with small pieces, but give the model the section around them
> - [ ] First read a summary, then the whole book
> - [ ] Take a small model for searching and a large screen for reading
>
> This way, the search is precise, and the model gets enough context to understand it.

> [!QUESTION] A guide recommends 512 tokens per piece. What do you do?
>
> - [ ] Take 512, it is the standard
> - [ ] Take exactly half
> - [x] Take it as a start, and measure other sizes with your own questions
>
> The best size depends on your texts, your questions and your model. In our test, the smallest won. It can be different with you.

> [!QUESTION] The return period in the handbook changes from 30 to 14 days. What has to happen?
>
> - [ ] Add the new version as further pieces
> - [x] Delete all old pieces of the document, and create them again
> - [ ] Nothing, the model recognises the newer rule
>
> Otherwise both rules are found, and the assistant sometimes answers with 30 and sometimes with 14.

**Next:** with the pieces, search in two ways at once. [Hybrid Search and Reranking](/en/ai/hybrid-search-and-reranking/).

**Read more:** [Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval) describes the method with one explanatory sentence per piece.
