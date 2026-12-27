---
title: "Evaluate a RAG System"
description: "The answer is wrong. Was the right place not found, or was it found and misread? How to measure both parts separately, why you need a baseline, and what 60 questions showed us."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, rag, evaluation, testing]
draft: true
---

Your assistant with sources answers 70 % of the questions correctly. The team discusses: a larger model? Another vector database? A better prompt? Everybody has an opinion, and after three weeks you have tried everything, and are at 72 %.

A [RAG system](/en/ai/rag-basics/) has two parts that can each go wrong: the **search** and the **answer**. As long as you only measure the end, you are turning screws in the dark.

## Four cases

For every wrong answer, first ask: was the right place among what was found?

| | Answer right | Answer wrong |
|---|---|---|
| **Place found** | Fine | The model misread or ignored it → prompt, model, order |
| **Place not found** | Luck or prior knowledge. **Dangerous** | Work on the search → cutting, words + meaning, filters |

```mermaid title="First the question where it breaks, then the repair"
flowchart TD
  A["Wrong answer"] --> B{"Right place<br/>among those found?"}
  B -- "No" --> C{"Is it in the<br/>documents at all?"}
  C -- "No" --> D["Documents are missing,<br/>and 'I don't know'<br/>would have been right"]
  C -- "Yes" --> E["Repair the search"]
  B -- "Yes" --> F["Repair the answer"]
```

Go through 30 wrong answers like this, by hand. It takes an hour, and you know what the next three weeks are for.

## Part 1: The search

For this, you need questions, and for each one the place where the answer is. **Not** the answer itself:

```json
{"question": "Can I return a used kettle?", "sources": ["returns.md"]}
```

```python title="rag_check.py"
def search_scores(cases, search, most=5):
    """cases: [{"question": …, "sources": {"returns.md"}}]. search(question) gives a list of sources."""
    hit = first = 0
    for case in cases:
        found = search(case["question"])[:most]
        places = [n for n, source in enumerate(found, start=1) if source in case["sources"]]
        hit += bool(places)
        first += 1 / places[0] if places else 0
    return {"found": hit / len(cases), "average of 1/place": round(first / len(cases), 2)}
```

Two numbers are enough in the beginning:

- **Found** (*hit rate* or *recall*): in how many cases is the right place among the first five? What is not there, the model cannot use.
- **Average of 1/place** (*MRR*): how far up is it? First place counts 1, second 0.5, third 0.33.

This part costs almost nothing. It runs without a language model, in seconds, and you can run it with every change. We used it to compare [ways of cutting](/en/ai/split-documents/) and [kinds of search](/en/ai/hybrid-search-and-reranking/).

If a question needs **several** places ("What is the difference between K5 and K9?"), then count how many of the necessary ones were found.

## Part 2: The answer

Here you check three things, separately:

1. **Is it right?** Compared with a model answer or with facts that must be in it.
2. **Is everything in it supported by the sources?** (*faithfulness*) An answer can be right by chance, and yet not come from your documents. The next one is then invented.
3. **Does it answer the question?** An answer can be true and supported, and still miss the point.

And one more: **does it say "I don't know" when nothing is there?** For this, you need questions without an answer in the documents, about 10 to 20 % of the set.

What code can check, code checks: is a source named? Does it exist, and was it among those found? Does the number in the answer occur in the source? For the rest, take a [model as a judge](/en/ai/model-as-judge/) that you have tested. For number 2, for example:

```text
Divide the answer into single statements. For each one: copy the sentence from the sources
that supports it, or write "nothing". At the end: how many statements, how many supported?
```

## Do not forget the baseline

How good is the model **without** your documents? If nobody asks this, you may be measuring its general knowledge.

We tried it: 60 quiz questions from this site, with three possible answers each, with a small open model (`qwen3.5:2b`):

| What the model got | Right |
|---|---|
| Only the question | 49 of 60 (82 %) |
| With 3 pieces from the search | 53 of 60 (88 %) |
| With 3 pieces from the **right** post | 53 of 60 (88 %) |
| *Pure guessing* | *20 of 60* |

What can you read from this?

- **The model already knew most of it.** 82 % without a single source. These are questions about general programming, and there are three options to choose from. As a test of a RAG system, this set is hardly suitable! We would not have noticed without the first line.
- **A perfect search would bring nothing more here.** Even with pieces from the right post, it is 88 %. So whoever improves the search now is working on the wrong part.
- Separated: if the search had found the right post, 47 of 51 were right (92 %). If not, 6 of 9.

The difference between 49 and 53 is small, by the way, and with 60 questions it can be chance.

> [!IMPORTANT]
> Test a RAG system with questions that a model **cannot** know: your prices, your rules, your internal names. And always run both comparisons: without sources (the lower end), and with the right sources by hand (the upper end). Your system is somewhere in between, and the distances tell you which part to work on.

## Where do the questions come from?

- **Real ones**, from the search on your website, from support, from the trace of the app. The best.
- **From the documents:** a model reads a piece and writes a question to it. Quick, but with a trap: such questions use the **same words** as the text, and then the search looks better than it is. Let it write them as a customer would who does not know the text. And read them through.
- **Several kinds:** simple facts, comparisons, "how do I …", follow-up questions, questions with a wrong assumption ("Why is the return not free?", although it is), and those without an answer.

50 to 100 are enough to begin with. How to deal with chance: [Evaluation Set](/en/ai/evaluation-set/).

## What do you do with the result?

| Finding | First try |
|---|---|
| Place not found, other words in the question | [Search by meaning as well](/en/ai/hybrid-search-and-reranking/) |
| Place not found, it was a code or a name | Search by words as well |
| Place not found, thought was cut in two | [Cut differently](/en/ai/split-documents/) |
| Found on place 12 | Give more pieces, or a reranker |
| Found, but an old version was used | Date and version, delete old pieces |
| Found and ignored | Fewer pieces, the best one at the top, clearer instructions |
| Found, answer is half right | Give the whole section, and not only the piece |
| Invented although nothing was there | Allow "I don't know", with an example |

Change **one** thing at a time, and write down the numbers of both parts. A better search can even make the answers worse, if it brings more half-suitable pieces.

## In operation

In the real app, nobody knows the right place. But you can watch:

- How often does it say "I don't know"? For which topics? This is your list of missing documents.
- How often is a source clicked?
- How often does somebody ask the same thing again directly afterwards?
- A judge checks 2 % of the answers: is everything supported by the sources?

And if documents change, run the search test again. A new handbook with 400 pages pushes others down, without anybody having changed a line of code.

## Finished tools

There are libraries such as Ragas that bring these measures with them, including the judges. They are good to get started and to compare. But the judge in them is a model with a prompt that somebody else wrote. Check it with 30 of **your** cases before you believe its number.

## Common mistakes

- **Only measuring the end.**
- **Not knowing how good the model is without sources.**
- **Questions with the words of the text.**
- **No questions without an answer.**
- **Changing the search, the prompt and the model on the same day.**
- **One number for everything.** "Quality 0.83" does not say what to do.

## Summary

- Measure search and answer separately. First ask: was the right place found?
- The search can be tested without a model: found, and at which place.
- The answer: right, supported by sources, to the point, and honest when nothing is there.
- Compare with "no sources" and with "the right sources".
- Use questions that only your documents can answer.

## Check yourself

> [!QUESTION] The right place was the first one found, and the answer is wrong all the same. What do you work on?
>
> - [ ] The vector database
> - [ ] The way of cutting, in any case
> - [x] The prompt, the model, or what else is in the context
>
> The search has done its work. Now it is about what the model does with it.

> [!QUESTION] Without any sources, the model already gets 82 % of your test right. What does that mean?
>
> - [x] The set mostly tests general knowledge, and is not suitable for measuring your RAG
> - [ ] You can switch off the search
> - [ ] The model has read your documents
>
> Take questions that only your documents can answer. Otherwise the benefit of the search stays invisible.

> [!QUESTION] With the right pieces, chosen by hand, you reach 88 %, and with your search 88 % too. What follows from this?
>
> - [ ] The search has to be improved
> - [x] A better search brings nothing at the moment, the limit is in the answer
> - [ ] The test is broken
>
> The comparison with the right sources shows the upper end of what the search could still bring.

> [!QUESTION] A model writes test questions from your documents. What do you have to watch out for?
>
> - [ ] They are always too difficult
> - [ ] They must not contain a question mark
> - [x] They often use the same words as the text, which makes the search look too good
>
> Real customers describe a problem in their own words. Let the questions be written like that, and read them.

**Next:** so far, the model only reads. Now it is allowed to do something: [Tool Use](/en/ai/tool-use/).

**Read more:** the [measures in Ragas](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/), with an explanation of each.
