---
title: "Hybrid Search and Reranking"
description: "Search by meaning finds synonyms, and misses error codes. Search by words does the opposite. How to join both in ten lines, what a second sorting brings, and what it costs. Measured with 995 questions."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, rag, search, embeddings]
draft: true
---

A customer types: "E-47 on the display". Your search by meaning returns three texts about displays and one about screens. The page on which "Error E-47: water tank empty" is written comes in place 23.

For an [embedding](/en/ai/embeddings/), "E-47" is hardly anything. It knows no meaning for it. An ordinary search by words, as it has existed for decades, would have found the page at once. On the other hand, it finds nothing for "The thing no longer heats", because in the text, it says "kettle stays cold".

So take both.

## Two searches, two talents

| | By meaning (vectors) | By words (BM25) |
|---|---|---|
| "The thing no longer heats" → "kettle stays cold" | Yes | No |
| Error codes, order numbers, names | Badly | Yes |
| New or rare words | Badly | Yes |
| Question in Spanish, text in English | Yes, with a multilingual model | No |
| Typing mistakes | Mostly | Badly |
| You can explain why something was found | Hardly | Yes |

**BM25** is the usual formula for the search by words. A piece gets points for each word of the question, and rare words count much more than frequent ones. "E-47" is worth a lot, and "the" almost nothing. Long texts get a small deduction. Almost every search engine works like this, and there are small libraries for it.

## Join the lists

You now have two lists. The points cannot be added, because they have different units: 0.71 and 14.3. But the **places** can be compared. This is called *reciprocal rank fusion* (RRF):

```python title="rrf.py"
def join(*lists, k=60):
    """Reciprocal rank fusion: a place near the top counts, in whichever list."""
    points = {}
    for ranking in lists:
        for place, piece in enumerate(ranking, start=1):
            points[piece] = points.get(piece, 0) + 1 / (k + place)
    return sorted(points, key=points.get, reverse=True)
```

```text
join(["a", "b", "c"], ["c", "d", "a"])  →  ['a', 'c', 'b', 'd']
```

What is far up in both lists wins. The number 60 comes from the original study, and ensures that first place does not count for everything. There is nothing to adjust, and that is the beauty of it.

## What does it bring?

We used the posts of this site as a test: 2,431 pieces, 995 quiz questions, and for each we know the right post. How often is it among the first ones found?

| | First | In the first 3 | In the first 5 | In the first 10 |
|---|---|---|---|---|
| Meaning | 49 % | 66 % | 71 % | 79 % |
| Words | 50 % | 68 % | 75 % | 81 % |
| **Both** | **57 %** | **75 %** | **81 %** | **88 %** |

First: the old search by words is **better** than the modern one here. That happens more often than one would think. (It is a little unfair here: the questions were written by the author of the texts, who likes to use the same words. With customers who describe their problem, the meaning would do better.)

Second: the two make **different** mistakes. 144 questions were answered in the first five only by words, and 105 only by meaning. That is why joining them brings so much, for ten lines of code.

## Search by words with PostgreSQL

If your vectors are in PostgreSQL, the full-text search is already there:

```sql
ALTER TABLE piece ADD COLUMN words tsvector
  GENERATED ALWAYS AS (to_tsvector('english', content)) STORED;
CREATE INDEX ON piece USING gin (words);

WITH meaning AS (
  SELECT id, row_number() OVER (ORDER BY embedding <=> $1) AS place
  FROM piece ORDER BY embedding <=> $1 LIMIT 50
), words AS (
  SELECT id, row_number() OVER (ORDER BY ts_rank_cd(words, q) DESC) AS place
  FROM piece, websearch_to_tsquery('english', $2) q
  WHERE words @@ q ORDER BY ts_rank_cd(words, q) DESC LIMIT 50
)
SELECT id, sum(1.0 / (60 + place)) AS points
FROM (SELECT * FROM meaning UNION ALL SELECT * FROM words) AS found
GROUP BY id ORDER BY points DESC LIMIT 10;
```

Two things to know: `websearch_to_tsquery` demands by default that **all** words occur. For whole questions, that is too strict, so connect the important words with `OR`. And the built-in ranking is not BM25: it does not know that rare words are worth more. There are extensions for real BM25. The language setting (`'english'`) must match the text. For languages without their own setting, take `'simple'`.

## Sort a second time: reranking

Both searches are fast because they calculate the texts **beforehand**. The question and the text never meet. A *reranker* (cross-encoder) reads both **together**, and says how well they fit. That is more precise, but far too slow for all pieces. So you use it only for the best ones:

```mermaid title="First wide and fast, then narrow and precise"
flowchart LR
  Q["Question"] --> A["Meaning:<br/>50 pieces"]
  Q --> B["Words:<br/>50 pieces"]
  A --> C["Join:<br/>20 pieces"]
  B --> C
  C --> D["Reranker<br/>reads each one"] --> E["The best 5<br/>for the model"]
```

```python title="rerank.py"
from sentence_transformers import CrossEncoder

reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L6-v2")

def rerank(question, pieces, most=5):
    points = reranker.predict([(question, piece) for piece in pieces])
    best = sorted(zip(points, pieces), key=lambda pair: pair[0], reverse=True)
    return [piece for _, piece in best[:most]]
```

We measured it with every fourth question (249 of them), with a small open model:

| | First | In the first 3 | In the first 5 | In the first 10 |
|---|---|---|---|---|
| Both searches joined | 60 % | 76 % | 81 % | 90 % |
| Then reranked (20 pieces) | 61 % | 79 % | **86 %** | 91 % |

Four points more in the first five, and nothing at all in first place. For that, each question took about 130 ms longer on a laptop. Is that worth it? In this case: perhaps. With another model, another language or other texts, it can be ten points, or it can get worse.

Notice also what it **cannot** do: if the right piece is not among the 20, no sorting will bring it back. Here it was missing in 7 % of cases. Then you have to work on the search or on the [cutting](/en/ai/split-documents/).

> [!NOTE]
> With 249 questions, 4 points are not far from chance. Before you build a service because of it, count which questions became better and which became worse. See [Evaluation Set](/en/ai/evaluation-set/).

## More screws to turn

In the order in which they are usually worth it:

1. **Cut the pieces well.** Often brings the most.
2. **Join words and meaning.** Little effort.
3. **Filter:** language, product, date, rights. If you know that it is about the K5, do not search in the other 40 handbooks.
4. **Reranking.**
5. **Rewrite the question.** In a conversation, the customer writes: "And with the big one?" Alone, that finds nothing. A small model first makes a complete question out of it: "How long is the guarantee for the large kettle K9?"
6. **Several questions from one.** "What is the difference between K5 and K9?" needs two searches.
7. A better embedding model. All vectors have to be calculated again for this.

Each step costs time and makes the system harder to understand. Take only those that show something in **your** measurement.

## When nothing suitable is there

A search **always** returns something: the least unsuitable. If somebody asks your kettle handbook about the weather, it returns five pieces about kettles, and the model tries to make something of them.

A fixed limit for the similarity ("everything below 0.5 is thrown away") seldom works well, because the values differ from question to question. More reliable are the points of a reranker, or the instruction to the model to say honestly that the sources do not answer it. Test this with questions that have no answer.

## Common mistakes

- **Only meaning**, because it is newer.
- **Adding the points** of two searches with different units.
- **Adding a reranker without measuring** whether it helps, and what it costs in time.
- **Reranking only five pieces.** Then there is hardly anything to sort.
- **Sending the raw follow-up question** ("And the other one?") into the search.

## Summary

- Meaning finds synonyms, and words find codes, names and rare terms.
- They make different mistakes. Joined with RRF, the right post was in the first five in 81 % instead of 71 or 75 %.
- A reranker reads question and text together: more precise, slower, and only for the best 20 to 50.
- It cannot bring back what the first search has not found.
- Begin with cutting, then join, then filter. Measure each step.

## Check yourself

> [!QUESTION] Customers often search for part numbers such as "KX-2210". What do you need?
>
> - [ ] A larger embedding model
> - [ ] A reranker
> - [x] A search by words, in addition to the search by meaning
>
> A part number has no meaning that a model could have learned. It has to be compared letter by letter.

> [!QUESTION] Why does RRF use the places and not the points of the two searches?
>
> - [x] The points have different units and cannot be compared
> - [ ] Places need less memory
> - [ ] The points are secret
>
> 0.71 similarity and 14.3 points by BM25 have nothing to do with each other. "Third place" means the same in both.

> [!QUESTION] The right piece was not among the 20 that were found. What does a reranker bring?
>
> - [ ] It finds it all the same
> - [x] Nothing, it only sorts what is there
> - [ ] It asks the search again
>
> The first step has to be generous. What is missing there is lost for all the following ones.

> [!QUESTION] In a conversation about kettles, somebody writes "And how long does that one last?" What do you do before searching?
>
> - [ ] Search for exactly this sentence
> - [ ] Search for the word "last"
> - [x] Let it be turned into a complete question, with the help of the conversation
>
> Without the conversation, "that one" means nothing. A small model can add what is meant.

**Next:** where do you store the vectors, and do you need a new database for it? [Vector Databases](/en/ai/vector-databases/).

**Read more:** the short [original paper about RRF](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf), only two pages.
