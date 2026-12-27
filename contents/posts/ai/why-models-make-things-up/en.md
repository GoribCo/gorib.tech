---
title: "Why Models Make Things Up, and What to Do"
description: "Ask about a prize that does not exist, and you get a year, a publisher and a story. Where such answers come from, and five ways to make them rarer and harmless."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, llm, hallucination, quality]
draft: true
---

Ask a small language model about a writer who does not exist, and a prize that nobody has ever awarded:

```python title="madeup.py"
from llm import ask

question = "In which year did the writer Tarik Obelin win the Nordlund Prize for his novel 'The Salt Bridge'?"

print("1.", ask(question))
print("2.", ask(question, system="Answer only if you are certain. If you do not know, or if something "
                                 "in the question may not exist, write exactly: I don't know."))
note = "Tarik Obelin (born 1961) wrote 'The Salt Bridge'. The novel won the Nordlund Prize in 2004."
print("3.", ask(f"<source>\n{note}\n</source>\n\n{question} Use only the source."))
```

The first answer:

```text
Tarik Obelin won the Nordlund Prize in 2018. He received this award for his novel
*The Salt Bridge*, published by Doubleday Books International, which was a finalist
for the Booker Prize that same year. This win made him the youngest author to win …
```

A year, a publisher, another prize and a record. All of it is invented, and it sounds like an encyclopaedia. This is called a **hallucination**. The word is a little unlucky, because the model sees nothing. It does exactly what it always does.

You need `llm.py` from [Call a Language Model](/en/ai/call-a-language-model/), and should know [how such a model works](/en/ai/how-language-models-work/).

## Why does it do that?

**1. It writes what is likely.** After "won the prize in", a year follows. Always. The model has learned the **form** of such sentences perfectly. Whether this particular one is true, nothing in this step checks.

**2. The question has set a trap.** We asked "In which **year** …?" and so claimed that it happened. Models tend to go along with what is claimed in the question.

**3. In training, guessing is worth it.** In many tests for models, a right answer gives one point, and "I don't know" gives none, just like a wrong one. Whoever always guesses is better on average. Researchers have described in a [paper of 2025](https://arxiv.org/abs/2509.04664) that this is an important reason why the problem is so stubborn.

**4. Rare things are the hardest.** What appeared a thousand times in the training is usually right. What appeared once, or never, is mixed from similar things.

So it is not lying. To lie, one would have to know the truth.

## Where it happens especially often

- Exact things: dates, numbers, quotes, page numbers, links, laws
- Little-known people, places and products
- Functions of a library that sound right and do not exist
- Everything **after** the end of the training
- Long answers: each additional sentence is another chance to be wrong

What makes it so treacherous: **the tone is always the same.** A person hesitates when they are unsure. The model writes the right and the invented with the same confidence.

## Five things that help

### 1. Allow "I don't know"

```python
system = ("Answer only if you are certain. If you do not know, or if something "
          "in the question may not exist, write exactly: I don't know.")
```

```text
I don't know.
```

The same small model, the same question. One sentence was enough here. But do not rely on it: sometimes it then says "I don't know" although it does know, and sometimes it invents something anyway.

### 2. Give it the facts

```text
<source>
Tarik Obelin (born 1961) wrote 'The Salt Bridge'. The novel won the Nordlund Prize in 2004.
</source>
```

```text
2004
```

Now it does not have to remember, but only to read. This is the strongest remedy, and the idea behind [RAG](/en/ai/rag-basics/). But it can misread too.

### 3. Let normal code do what it can do better

Calculate, count, look up the date, ask the database. A model that is allowed to use such **tools** does not have to guess. That is why many chat services search the web first today.

### 4. Check

```mermaid title="Who checks what?"
flowchart LR
  A["Answer"] --> B{"Can code<br/>check it?"}
  B -->|yes| C["Does the link exist?<br/>Is the quote in the text?<br/>Is the number in the database?"]
  B -->|no| D{"Would a mistake<br/>do harm?"}
  D -->|yes| E["A person looks at it"]
  D -->|no| F["Show it, with<br/>a hint"]
```

Ask for the exact quote from the source, and check with `quote in text` whether it is there. That is one line, and it catches a lot.

### 5. Build the app so that a mistake does little harm

This is the part that beginners forget. The model will make mistakes. So:

- Let it write a **draft** that a person sends.
- Show the **source** beside the answer.
- Let it **suggest**, and not delete, pay or promise.
- Offer a way to a person.

## What does not help

- **"Do not hallucinate!"** in the prompt. The model does not know when it does.
- **"Are you sure?"** Many models then change their answer, even if the first was right.
- **Trusting a stated certainty.** "I am 95 % sure" is also only likely text.
- **A longer answer with more reasons.** The reasons can be invented too.
- **Waiting for the next model.** They are getting better, but "never" is not in sight.

One simple test helps a little: ask the same thing several times. If each time there is another year, it was a guess. If it is always the same, that is **no** proof, because a model can also be wrong consistently.

## Who is responsible?

If your app tells a customer something wrong, then **you** told them. In 2024, a Canadian tribunal decided that an airline had to keep to what its chatbot had wrongly promised a passenger. "That was the AI" did not count.

So think before you begin: what is the worst that can happen if this answer is wrong? With a suggestion for a recipe, not much. With the dose of a medicine, a lot. For the second, a language model alone is the wrong tool.

## For yourself

If you learn or work with a chatbot:

- Check names, numbers and quotes at the source.
- Open every link before you pass it on.
- Run code, and look up unknown functions in the documentation.
- Ask openly: "Is there a prize called …?" instead of "In which year did …?"

[Learning with AI Assistants](/en/ai/learning-with-ai-assistants/) has more about it.

## Common mistakes

- **Taking a fluent answer for a right one.**
- **Testing only with questions to which you know that there is an answer.** Also ask about things that do not exist.
- **Hiding the uncertainty from users.**
- **Relying on one measure alone.**

## Summary

- Models write likely text. Nothing in it checks whether it is true.
- Rare and exact things are invented most often, in the same confident tone.
- Give facts along, allow "I don't know", and let code calculate and check.
- Build it so that a mistake is noticed and does little harm.
- You are responsible for what your app says.

## Check yourself

> [!QUESTION] Why does a model invent a year for a prize that does not exist?
>
> - [ ] It wants to deceive the user
> - [x] After such a question, a year is likely text, and nothing checks whether it is true
> - [ ] It mixes it up with a real prize in its database
>
> A model has no database in which it looks. It continues the text in a suitable way, and the form of the question demands a year.

> [!QUESTION] What helps most against invented facts?
>
> - [ ] "Do not invent anything!" in capital letters
> - [ ] Ask "Are you sure?" afterwards
> - [x] Give the facts along and check the answer against them
>
> Then the model only has to read, and you have something to compare with. The other two change little, because it does not notice its own mistakes.

> [!QUESTION] The model answers three times with the same year. Is it right?
>
> - [x] Not necessarily, it can also be wrong consistently
> - [ ] Yes, three times the same is a proof
> - [ ] No, repetition shows that it is invented
>
> Different answers are a warning sign. The same answers are not a proof. Only a look at the source gives certainty.

> [!QUESTION] You are building an assistant for customers. How do you deal with the fact that it will sometimes be wrong?
>
> - [ ] Wait until there is a model without mistakes
> - [ ] Mention it in the terms of use
> - [x] Show the source, let nothing important happen automatically, and offer a way to a person
>
> Mistakes cannot be excluded, but their damage can be limited. A note that nobody reads does not do that.

**Next:** "It seems quite good" is not a measurement. [Your First Evaluation](/en/ai/first-evaluation/).

**Read more:** the paper [Why Language Models Hallucinate](https://arxiv.org/abs/2509.04664).
