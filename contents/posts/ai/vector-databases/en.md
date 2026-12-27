---
title: "Vector Databases: When You Need One"
description: "For 2,000 pieces of text, an array is enough. For 100,000, PostgreSQL. What an approximate index really does, why a filter can suddenly give you no results, and when a special database is worth it. With measurements."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, databases, postgresql, search]
draft: true
---

You want to build a search by meaning. The first ten guides all start with: "Create an account with a vector database." One more service, one more bill, one more place where your data lies.

Do you need it? For most projects at the beginning: no. This post shows with numbers up to where the simple way reaches, and what changes afterwards.

You need [Embeddings](/en/ai/embeddings/): texts become lists of numbers, and similar texts lie close together. A vector database answers one question: **which of my vectors are closest to this one?**

## Level 1: An array

The simplest way is to compare with **all of them**. That sounds slow. We measured it with the posts of this site: 2,431 pieces of text with 768 numbers each, 995 questions, on a laptop:

```python
scores = question @ pieces.T        # one multiplication with NumPy
best = np.argsort(-scores)[:10]
```

**0.2 milliseconds per question.** To calculate the embedding of the question took over a hundred times as long. An index would save nothing here.

So for a few thousand pieces that rarely change, a file and an array in memory are enough. No server, no index, and always the exact result.

## Level 2: In your database

If the pieces change, belong to users, or have to be filtered, they belong in a database. Most likely you already have one. For PostgreSQL, there is the extension `pgvector`:

```sql
CREATE EXTENSION vector;

CREATE TABLE piece (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  shop_id   int  NOT NULL,
  source    text NOT NULL,
  content   text NOT NULL,
  embedding vector(256) NOT NULL
);

SELECT id, content
FROM piece
WHERE shop_id = 7
ORDER BY embedding <=> $1      -- distance by angle (cosine)
LIMIT 10;
```

The big advantage is not the speed. It is that everything is in **one** place: the text, the vector, the rights and the date are changed in the same [transaction](/en/databases/transactions-and-isolation/). With two databases, sooner or later there is a text that was deleted in one and can still be found in the other.

We tried it with 100,000 vectors of 256 numbers (made from our own by adding small random changes), PostgreSQL 19, pgvector 1.0, in a container with 1 GB:

| | Time (middle) | Share of the right ones found |
|---|---|---|
| Exact, without an index | 21 ms | 100 % |
| With an HNSW index, standard settings | 3 ms | **60 %** |
| `hnsw.ef_search = 100` | 3 ms | 71 % |
| `hnsw.ef_search = 400` | 7 ms | 92 % |

Two surprises. Without any index, 100,000 vectors are searched in 21 ms. That is fast enough for almost everything. And the index is quick, but it **leaves things out**.

## What does the index do?

An exact search looks at everything. An approximate index (*ANN*) looks only at a part. The best-known kind is **HNSW**. Imagine that you are looking for a house in a foreign city, and may only ask passers-by: "Who do you know who lives closer to it?" You hop from person to person, and after a few hops, you are there. Or almost.

```mermaid title="Hopping from neighbour to neighbour"
flowchart LR
  Q(("Question")) -.-> A["Entry point"]
  A --> B["Closer"] --> C["Closer still"] --> D["Nearest one<br/>found"]
  C -.-> X["Even nearer, but nobody<br/>knew the way"]
```

`ef_search` says how many candidates it keeps in mind on the way. More means more certain and slower.

The share of the true neighbours that the index finds is called **recall**. In our test, it was only 60 % with the standard settings. That is a hard case: our artificial vectors lie very close together, about 40 almost equal ones for each text. With normal data, the value is usually much higher. But the lesson is general: the database does **not tell you** that something is missing. You have to measure it.

This is easy: take 100 real questions, search once exactly (`SET enable_indexscan = off`), once with the index, and compare.

```sql
CREATE INDEX ON piece USING hnsw (embedding vector_cosine_ops);
SET hnsw.ef_search = 100;
```

In our test, the index took 23 seconds to build and needed 130 MB, more than the table itself (112 MB). For speed, it should fit in memory. This is the real cost of large collections.

## The trap with the filter

Now it gets interesting. 200 shops share the table, and each may only see its own pieces. The query above with `WHERE shop_id = 7`, with the index on the vectors:

| | Rows returned (of 10) | Right ones found |
|---|---|---|
| Index, filter afterwards | **0.2 on average** | 2 % |
| Index, with `iterative_scan` | 10 | 55 % |
| Normal index on `shop_id`, then exact | 10 | **100 %**, in 1 ms |

What happened in the first line? The index fetches the 40 nearest of **all** shops. Only then does the filter remove everything that does not belong to shop 7. Usually nothing is left. The customer sees "nothing found", and there is no error anywhere.

The last line is the solution for this case, and it is wonderfully boring: an [ordinary index](/en/databases/database-indexing/) on `shop_id` leaves about 500 rows, and those are compared exactly.

- **Filter leaves few rows:** a normal index on the filter column, then exact.
- **Filter leaves many rows:** a vector index, with `SET hnsw.iterative_scan = strict_order`. It keeps searching until there are enough.
- **A few large, fixed groups:** a partial index for each, or [partitions](/en/system-design/sharding/).

(PostgreSQL chooses the way itself. In our test, we had to force it to take the bad one. Look at it with `EXPLAIN`.) Special databases know the same problem, and solve it in different ways. Ask about it before you choose one.

> [!WARNING]
> Filter rights **in the database query**, and not in the code afterwards, and never through a sentence in the prompt. What a user may not see must not get into the context at all.

## Level 3: A special vector database

Qdrant, Weaviate, Milvus, Chroma and others are made for this. Many search engines, such as OpenSearch and Elasticsearch, can do it too. When is it worth it?

- **Many millions** of vectors, so that the index no longer fits into the memory of your database server
- **Very many questions per second**, which would disturb your normal database
- Functions that you would otherwise have to build: search by words and meaning in one, strong compression, distribution across several servers
- You do not have a database that can do it, or a team that already knows such a system

What it costs: one more service with backups, updates, monitoring and rights. And above all, **keeping two systems in step**: every change in your database has to arrive there, also when something fails in between. See the [Outbox Pattern](/en/backend/outbox-pattern/).

| Size | Suggestion |
|---|---|
| Up to about 10,000 pieces, rarely changed | Array in memory |
| Up to a few million | Your own PostgreSQL with pgvector |
| Search by words is already there | The vector function of your search engine |
| Much more, or heavy load | A special one, after a test with your data |

These limits are rough. Measure with **your** size and **your** filters, and not with the advertised numbers of a maker.

## Saving space

A vector of 1,536 numbers with 4 bytes each is 6 KB, often more than the text itself. For ten million, that is 60 GB.

- **Fewer numbers:** many newer models are built so that you may cut off the end (from 768 to 256, for example). Then normalise the vector again, and measure what you lose.
- **Smaller numbers:** `halfvec` uses 2 bytes instead of 4, usually almost without a loss.
- **One bit per number**, for a quick first selection, and then compare the best 100 exactly.

## If you change the model

Vectors from different models cannot be compared. If you change the embedding model, you have to calculate **everything** again. So store the name of the model with each row. For the change, make a second column, fill it in the background, and then switch over. See [Database Migrations](/en/databases/database-migrations/).

## Common mistakes

- **Beginning with a special database for 3,000 texts.**
- **Never measuring the recall.**
- **Filtering after the search**, and wondering about empty results.
- **Two systems without a plan for keeping them in step.**
- **Mixing vectors from two models.**
- **Believing that a better database makes better answers.** Usually it is the [cutting](/en/ai/split-documents/), or the lack of a [search by words](/en/ai/hybrid-search-and-reranking/).

## Summary

- For a few thousand vectors, comparing all of them is fast and exact.
- PostgreSQL with pgvector is enough for a long time, and keeps everything in one place.
- Approximate indexes are fast, but leave things out. Measure the recall yourself.
- Filter and vector index get in each other's way. Few rows: filter first, then exact.
- A special database is worth it with size and load, and costs operation.

## Check yourself

> [!QUESTION] You have 5,000 pieces of text that change once a week. What do you take?
>
> - [x] A file and an array in memory
> - [ ] A cluster with a vector database
> - [ ] An HNSW index with special settings
>
> Comparing with everything takes less than a millisecond here, and is always exact.

> [!QUESTION] A query with `ORDER BY embedding <=> $1 LIMIT 10` and an HNSW index gives 10 rows. Are they the 10 nearest?
>
> - [ ] Yes, otherwise there would be an error
> - [ ] Yes, but in the wrong order
> - [x] Not necessarily. The index can miss some, without saying so
>
> Approximate means exactly this. Compare with an exact search for a sample.

> [!QUESTION] Customers of a small shop suddenly get no results. With large shops, everything is fine. What is likely?
>
> - [ ] The small shop has bad texts
> - [x] The index fetches the nearest of all shops, and the filter then removes almost everything
> - [ ] The embedding model does not know the shop
>
> The smaller the share, the less is left. Filter first with a normal index, or let the search go on.

> [!QUESTION] What is the main advantage of vectors in your normal database?
>
> - [ ] It is always the fastest solution
> - [ ] The vectors become more precise
> - [x] Text, vector and rights are changed together, and nothing drifts apart
>
> A second system has to be kept in step. That is the part that breaks in practice.

**Next:** how do you know whether the whole thing answers well? [Evaluate a RAG System](/en/ai/evaluate-rag/).

**Read more:** the [pgvector documentation](https://github.com/pgvector/pgvector) is short, and worth reading in full.
