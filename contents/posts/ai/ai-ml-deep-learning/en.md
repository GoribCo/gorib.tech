---
title: "AI, Machine Learning and Deep Learning: The Differences"
description: "Three words that people mix up all the time. See what each one means, write your first model that learns from examples, and find out when you do not need one."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, machine-learning, deep-learning, python]
draft: true
---

One app has "AI inside". A job advert asks for "machine learning". An article praises "deep learning", and the next one "generative AI". Are these four things, or one thing with four names?

They lie inside each other, like boxes. After this post, you can sort them, and you will have written a small program that nobody gave the rules to.

You need [Python Basics](/en/programming/python-basics/) and [environments](/en/programming/python-environments/).

## The boxes

```mermaid title="Each one is a part of the one above it"
flowchart TD
  A["Artificial intelligence<br/>machines do something that<br/>seems to need thinking"] --> B["Machine learning<br/>they learn it from examples"]
  B --> C["Deep learning<br/>with large neural networks"]
  C --> D["Generative AI<br/>that makes new texts,<br/>pictures or sounds"]
```

| Word | Example |
|---|---|
| **AI**, but no learning | A chess program with rules written by people |
| **Machine learning** | Guess the price of a flat from its size and place |
| **Deep learning** | Recognise a face in a photo |
| **Generative AI** | A chatbot writes a letter |

A [language model](/en/ai/how-language-models-work/) is in all four boxes. The chess program is only in the outer one. In advertising, "AI" is used for nearly everything. So the better question is always: **was it programmed with rules, or did it learn from examples?**

## Rules or examples

You want to find spam. The classic way: you think of a rule.

```python
def rule(text):
    return "spam" if "free" in text.lower() else "ok"
```

With machine learning, you do not write the rule. You collect examples with the right answer, and a program looks for the pattern:

```bash
pip install scikit-learn
```

```python title="spam.py"
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

messages = [
    ("You won a free prize, click now", "spam"),
    ("Free money! Claim your prize today", "spam"),
    ("Cheap watches, click here", "spam"),
    ("Your account wins cash, claim now", "spam"),
    ("Are we still meeting for lunch today?", "ok"),
    ("Here are the notes from the lesson", "ok"),
    ("Can you call me when you are home?", "ok"),
    ("The train is late, start without me", "ok"),
]
texts, labels = zip(*messages)

# The rule: a person decides
def rule(text):
    return "spam" if "free" in text.lower() else "ok"

# The model: it finds the pattern in the examples
model = make_pipeline(CountVectorizer(), LogisticRegression())
model.fit(texts, labels)

for text in ["Claim your cash prize now", "Are you free for lunch?"]:
    print(f"{text:28} rule: {rule(text):5} model: {model.predict([text])[0]}")
```

```text
Claim your cash prize now    rule: ok    model: spam
Are you free for lunch?      rule: spam  model: ok
```

The rule falls for the word "free", and overlooks the prize. The model has seen that "claim", "prize" and "cash" appeared in spam, and "for" and "lunch" in normal messages. Nobody told it.

What happened in the three important lines?

- **`CountVectorizer`** turns each text into numbers: how often does each word occur? A model can only calculate, so everything has to become numbers first.
- **`LogisticRegression`** is the learning method. It gives each word a weight, for or against spam.
- **`fit`** is the learning, and **`predict`** is the use.

Eight messages are of course far too few. With "Are you free to claim your lunch?" you will soon confuse it. Real filters learn from very many. But the principle remains.

## Words that you will meet

- **Training data:** the examples. **Label:** the right answer for each.
- **Model:** what is there after learning, in the end a file with numbers.
- **Training:** the learning. It happens once and takes a long time. **Inference:** using the finished model.
- **Feature:** a property that the model looks at, such as the size of a flat.

And three kinds of learning:

| Kind | What it gets | Example |
|---|---|---|
| **Supervised** | Examples with answers | Spam or not |
| **Unsupervised** | Examples without answers | Put similar customers into groups |
| **Reinforcement** | A reward for good behaviour | Learn a game by playing |

Language models use a trick for the first: the "answer" is simply the next word in a text. So nobody has to label anything, and the whole internet becomes training data.

## What does "deep" mean?

In our example, **we** decided what the model looks at: words. For a photo, this is hard. What are the features of a cat? "Two triangles on top" does not get you far.

A **neural network** finds them itself. It consists of layers. Each one calculates something from the results of the one before: the first ones find edges, the next ones shapes, and later ones ears and eyes. "Deep" means only: **many layers**. It has nothing to do with deep thoughts.

For this, you need many examples and much computing power. Therefore:

| | Classic machine learning | Deep learning |
|---|---|---|
| Good for | Tables: prices, customers, measurements | Text, pictures, sound |
| Examples | Hundreds to many thousands | Very many, or a finished model |
| Computer | Your laptop | Often graphics cards |
| Can you explain the result? | Often | Hardly |

Do not think that the newer one is always better. For a table, a classic method is often just as good, much cheaper, and finished in seconds.

## Who does what?

- A **data scientist** finds answers in data, often with classic methods.
- A **machine learning engineer** trains models and keeps them running.
- An **AI engineer** builds products with models that already exist.
- A **[data engineer](/en/data-engineering/what-a-data-engineer-does/)** makes sure that the data for all of them arrive.

This series is about the third one. You will not train a large language model. That takes a great deal of money. You will **use** them, and use them well.

## When you do not need any of it

A good AI engineer often says no. Take normal code if:

- **the rule is clear.** VAT is a calculation, and not a prediction.
- **every mistake is expensive** and nobody checks it.
- **you have no examples** of what is right.
- **a search or a filter is enough.**

A model is never right every time. That is not a bug that somebody will fix soon. It lies in the method. So the question is not "Is it perfect?", but "Is it useful, although it sometimes makes mistakes, and who notices them?"

## Common mistakes

- **Saying AI when a simple rule is meant**, or the other way round.
- **Starting with the largest model.** Try the simple one first. Then you know whether the large one is worth it.
- **Forgetting the data.** Most of the work is collecting and cleaning, and not learning.
- **Believing that a model understands.** Our filter knows no spam. It knows words that occur together.

## Summary

- AI is the large word, machine learning a part of it, and deep learning a part of that.
- The difference that matters: rules from people, or patterns from examples.
- Learning needs numbers, examples and right answers.
- Deep learning finds the features itself, but needs much more data and computing power.
- If there is a clear rule, write the rule.

## Check yourself

> [!QUESTION] A chess program follows rules that people have written. What is it?
>
> - [ ] Deep learning
> - [x] AI, but not machine learning
> - [ ] Neither, because it does not learn
>
> AI is the large word for all of it. Machine learning is only what learns from examples. This program has learned nothing.

> [!QUESTION] What does "deep" mean in deep learning?
>
> - [ ] The model understands the deeper meaning
> - [ ] The training takes especially long
> - [x] The network has many layers
>
> Each layer builds on the results of the one before. The name describes the structure, and not the quality of the thoughts.

> [!QUESTION] You want to add up the prices in a basket. What do you take?
>
> - [x] Normal code
> - [ ] A classic model that learns from old baskets
> - [ ] A language model
>
> The rule is known and has to be right every time. A model could only guess it, and would sometimes be wrong.

> [!QUESTION] What did the spam model learn from?
>
> - [ ] From a list of forbidden words
> - [x] From messages for which the right answer was known
> - [ ] From the rule with "free"
>
> It found itself which words occur more often in spam. This is supervised learning. If the examples are bad, the model is bad too.

**Next:** now one of these models from the inside: [How AI Chatbots Work](/en/ai/how-language-models-work/).

**Read more:** the [first steps](https://scikit-learn.org/stable/getting_started.html) with scikit-learn, and Google's free [Machine Learning Crash Course](https://developers.google.com/machine-learning/crash-course).
