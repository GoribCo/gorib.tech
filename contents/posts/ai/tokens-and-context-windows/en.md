---
title: "Tokens and Context Windows"
description: "Models count neither words nor letters. Learn what a token is, why some languages cost more, what happens when the window is full, and how to estimate a bill."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, llm, tokens, python]
draft: true
---

You send a long text to a model, and get an error: "too many tokens". Or the bill at the end of the month is higher than you expected. Or a chatbot suddenly no longer knows what you agreed on an hour ago.

All three have the same cause. Everything with language models is measured in **tokens**, and there is only a limited amount of space for them.

You need [How AI Chatbots Work](/en/ai/how-language-models-work/) and a little [Python](/en/programming/python-basics/).

## A token is a frequent piece

A model calculates with numbers. So each text has to be cut into pieces, and each piece gets a number. Which pieces?

- **Letters?** Then every text would be very long.
- **Words?** There are millions, and new ones every day.

The answer lies in between: **frequent pieces**. Frequent words are one piece, and rare ones are put together from several.

How does one find them? You start with letters, and join the pair that occurs most often, again and again:

```python title="bpe.py"
from collections import Counter

text = "low lower lowest new newer newest wide wider widest"
words = [list(word) for word in text.split()]

def join(word, pair):
    out, i = [], 0
    while i < len(word):
        if tuple(word[i:i + 2]) == pair:
            out.append(word[i] + word[i + 1])
            i += 2
        else:
            out.append(word[i])
            i += 1
    return out

for step in range(6):
    pairs = Counter(pair for word in words for pair in zip(word, word[1:]))
    best, count = pairs.most_common(1)[0]
    words = [join(word, best) for word in words]
    print(f"{step + 1}. join {best[0]!r} + {best[1]!r} ({count} times)")

print(words)
```

```text
1. join 'w' + 'e' (4 times)
2. join 'l' + 'o' (3 times)
3. join 's' + 't' (3 times)
4. join 'n' + 'e' (3 times)
5. join 'w' + 'i' (3 times)
6. join 'wi' + 'd' (3 times)
[['lo', 'w'], ['lo', 'we', 'r'], ['lo', 'we', 'st'], ['ne', 'w'], ['ne', 'we', 'r'], ['ne', 'we', 'st'], ['wid', 'e'], ['wid', 'e', 'r'], ['wid', 'e', 'st']]
```

After six steps, the ending "st" has become a piece of its own, although nobody explained grammar to the program. This method is called **byte pair encoding**. Large models do the same thing with huge amounts of text, until they have a vocabulary of many thousands of pieces.

This also explains why models sometimes count the letters in a word wrongly: they see the pieces, and not the letters.

## How many tokens is my text?

It depends on three things: the **model** (each family has its own pieces), the **language**, and the **kind of text**. The same sentence in four languages, and a little code, counted by a small open model:

```text
English   58 characters  13 tokens
Spanish   39 characters   8 tokens
Hindi     44 characters  15 tokens
Bangla    42 characters  18 tokens
Python    36 characters  13 tokens
```

The Bangla sentence has fewer characters than the English one and still needs more tokens. The reason: there was less Bangla in the texts from which the pieces were made, so there are fewer long pieces for it. In practice, this means: the same conversation can **cost more** in some languages, take longer, and fill the space sooner.

> [!NOTE]
> The often-quoted rule "one token is about four characters" fits English texts roughly. For other languages and for code, it is often wrong. Count with the model that you will really use.

You do not need to calculate yourself. Each answer from a model says how many tokens it was, and most providers can count **before** sending. In the [part after next](/en/ai/call-a-language-model/), you will do it from your code.

## The context window

The **context window** is everything that the model can see at once, measured in tokens:

```mermaid title="Everything shares one window"
flowchart LR
  A["Your fixed<br/>instructions"] --> W["Context<br/>window"]
  B["The whole<br/>conversation so far"] --> W
  C["Documents that<br/>you add"] --> W
  D["The answer<br/>that is being written"] --> W
```

What is not in it does not exist for the model. It has no other memory.

The sizes are very different. Large paid models hold a million tokens at the end of 2026, which is several thick books. On your own computer, it is often only a few thousand, because the window needs memory. The program Ollama, for example, begins with 4,096 on computers with less than 24 GB of graphics memory.

## A conversation grows

The model remembers nothing between two calls. Therefore the app sends **everything** again each time:

| Message | Sent | Of it new |
|---|---|---|
| 1 | 100 tokens | 100 |
| 2 | 400 tokens | 100 |
| 3 | 700 tokens | 100 |
| 10 | 2,800 tokens | 100 |

(With 100 tokens per question and 200 per answer.) After ten messages, you have not paid for 1,000 tokens of questions, but for 14,500 in total. Long conversations become more expensive with **each** message.

And at some point the window is full. Then one of three things happens, depending on the app:

1. An error.
2. The oldest messages are left out. The model "forgets" the beginning.
3. The old part is summarised, and the summary is sent along instead. Details get lost.

> [!WARNING]
> Some local programs cut the text off **silently**. The model then answers confidently about a document of which it has seen only half. So check how many tokens really arrived.

## Is more context always better?

No. Even if everything fits in:

- **It costs** money and time, for each question again.
- **The important thing gets lost.** If you put 200 pages in front of a person and ask for one number, they find it less surely than on one page. Models have a similar problem.
- **Contradictions** come in: an old and a new price list, for example.

So the art is not to send as much as possible, but **the right thing**. A whole subject has grown out of this, and you will get to know it with [RAG](/en/ai/rag-basics/).

## Estimate a bill

Prices are given per **million tokens**, separately for what you send (**input**) and what comes back (**output**). Output usually costs several times as much. An example with a small, cheap model, in December 2026: 0.10 dollars for a million input tokens, and 0.50 for a million output tokens.

A shop expects 1,000 questions a day. Each time, 800 tokens go in, and 150 come out:

```python
questions = 1000
cost = questions * (800 * 0.10 + 150 * 0.50) / 1_000_000
print(f"{cost:.2f} dollars a day")
```

```text
0.15 dollars a day
```

With a large model at 4 and 20 dollars, it would be 6.20 dollars a day. So the choice of the model decides more than anything else. Always look up the current [prices](https://platform.claude.com/docs/en/about-claude/pricing) of your provider. They change often.

What helps to save:

- Take the smallest model that is good enough. How you find that out is explained in [Your First Evaluation](/en/ai/first-evaluation/).
- Send only what is needed, and limit the length of the answer.
- **Caching:** if the beginning of your text is always the same, many providers charge much less for it. So put the fixed things first, and the changing things last.

## Common mistakes

- **Counting words instead of tokens.**
- **Testing only in English**, although your users write in other languages.
- **Sending the whole conversation for ever.**
- **Limiting the answer too tightly.** It then stops in the middle of a sentence.
- **Sending everything "to be on the safe side".**

## Summary

- A token is a frequent piece of text. Each model has its own.
- Some languages need more tokens for the same content.
- The window contains everything: instructions, conversation, documents and the answer.
- A conversation is sent completely each time, and so it becomes more and more expensive.
- Send the right things, and not as much as possible.

## Check yourself

> [!QUESTION] Why can the same sentence need more tokens in Bangla than in English?
>
> - [ ] Bangla sentences are always longer
> - [x] The model knows fewer long pieces for Bangla
> - [ ] The model translates it first and counts both
>
> The pieces were made from texts in which there was much more English. What is rare is put together from several small pieces.

> [!QUESTION] In a long chat, the assistant forgets what you said at the beginning. Why?
>
> - [ ] The model gets tired
> - [ ] It has deleted it for reasons of privacy
> - [x] The beginning no longer fits into the window and is not sent any more
>
> The model sees only what is sent with this call. If something is missing there, it does not exist for the model.

> [!QUESTION] What becomes more expensive with each message of a conversation?
>
> - [x] The input, because everything so far is sent again
> - [ ] The output, because the answers get longer by themselves
> - [ ] Nothing, each message costs the same
>
> Between two calls, the model remembers nothing. Therefore the whole conversation goes along each time, and you pay for it.

> [!QUESTION] You have a model with a very large window. Do you simply put all your documents in?
>
> - [ ] Yes, then the answer is always best
> - [x] No, it costs with every question, and the important thing can get lost
> - [ ] No, it is technically impossible
>
> It may work, but it is slow and expensive. Usually it is better to look for the few suitable places first and send only these.

**Next:** how does a model get so good, and how do you notice that it only learned by heart? [How a Model Learns](/en/ai/how-a-model-learns/).

**Read more:** [minbpe](https://github.com/karpathy/minbpe), a short and readable program that makes tokens like the large models.
