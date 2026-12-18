---
title: "How AI Chatbots Work: Predicting the Next Word"
description: "What happens inside a language model, explained with a tiny one you can build in 30 lines of Python: tokens, training, temperature, and why chatbots make things up."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [ai, machine-learning, llm, python]
draft: true
---

You ask a chatbot a question, and it answers in clear sentences, word by word. It can write a poem, explain a [bug](/glossary/#bug) and translate a letter. The next moment it gives you a book title that does not exist, and sounds just as sure.

Both come from the same simple idea. A chatbot is built on a **language model**, and a language model does one thing: it looks at the text so far and **predicts what comes next**.

In this post you build a tiny language model yourself. It is far too small to be useful, but it shows the same steps the big ones take.

## The idea: a very good autocomplete

The keyboard on your phone suggests a next word. After "good" it may offer "morning". Nobody taught it a rule for that. It has seen that "morning" often follows "good".

A language model does the same. Give it some text, and it gives every possible next piece a **probability**, a number that says how likely it is. Then one is chosen, added to the text, and the model predicts again:

```mermaid title="Writing one piece at a time"
flowchart TD
  A[The text so far] --> B[The model gives every<br/>possible next piece a probability]
  B --> C[Choose one]
  C --> D[Add it to the text]
  D --> E{Finished?}
  E -->|No| A
  E -->|Yes| F[Show the answer]
```

That is why chatbot answers appear bit by bit: they really are made that way.

## Build one in Python

Our model learns from six short sentences. It counts which word follows which, and then uses these counts to write:

```python title="next-word.py"
import random
from collections import Counter, defaultdict

text = """
the cat sat on the mat . the cat ate the fish .
the dog sat on the rug . the dog ate the bone .
the cat saw the dog . the dog saw the cat .
"""

# Training: count which word follows which
follows = defaultdict(Counter)
words = text.split()
for word, next_word in zip(words, words[1:]):
    follows[word][next_word] += 1

def chances(word):
    total = sum(follows[word].values())
    return {w: n / total for w, n in follows[word].most_common()}

print("after 'sat':", chances("sat"))
print("after 'the':", {w: round(p, 2) for w, p in chances("the").items()})

# Generating: pick a next word by its chance, add it, repeat
def generate(word, rng):
    out = [word]
    while out[-1] != "." and len(out) < 12:
        options = chances(out[-1])
        out.append(rng.choices(list(options), list(options.values()))[0])
    return " ".join(out)

rng = random.Random(7)  # a fixed seed, so that you get the same sentences
for _ in range(4):
    print(generate("the", rng))
```

```text
after 'sat': {'on': 1.0}
after 'the': {'cat': 0.33, 'dog': 0.33, 'mat': 0.08, 'fish': 0.08, 'rug': 0.08, 'bone': 0.08}
the cat sat on the dog ate the dog sat on the
the cat ate the cat sat on the dog ate the cat
the rug .
the cat sat on the cat saw the dog .
```

Look at what happened:

- **It learned from examples.** In the text, "sat" is always followed by "on", so the probability is 1.0. Nobody wrote that rule.
- **It writes sentences that were never in the text,** such as "the cat sat on the cat saw the dog".
- **Two sentences just stop.** Our program ends after 12 words, whether the sentence is complete or not. Real models have a limit for the length of an answer too.
- **It has no idea what is true.** "The dog ate the cat" is possible because each step was likely. The model does not know what a dog is.

Our model looks back only **one word**. That is why its sentences lose their way. To continue "She grew up in Brazil, so she speaks fluent…", you need a word from much earlier.

## What the big models do differently

The steps are the same: learn from text, predict, choose, repeat. The parts are very different.

### Tokens instead of words

Large models do not work with whole words but with **tokens**: common pieces of text. A short word is often one token, and a long or rare word is split into several. This way the model can handle any word, name or piece of code, even one it has never seen.

It also explains two things you may notice. AI services usually count their use in tokens. And a chatbot can fail at counting the letters in a word, because it sees the pieces, not the letters.

### Numbers instead of counts

A table of which word follows which would be impossibly large for long texts. Instead, a large model is a **neural network**: a very big calculation with billions of adjustable numbers, called **parameters**.

Each token is first turned into a list of numbers, an **embedding**. Tokens with similar meanings get similar lists, so what the model learns about "cat" helps it with "kitten".

### Attention: looking back at everything

Most of today's language models use a design called the **transformer**, published in 2017 in the paper [Attention Is All You Need](https://arxiv.org/abs/1706.03762). Its main part, **attention**, lets the model weigh all the earlier tokens and decide which ones matter for the next one. In the example above, that is how "Brazil" can lead to "Portuguese".

The amount of text a model can look at in one go is its **context window**. What is outside the window does not exist for the model.

## How a model is trained

1. **Pre-training.** The model reads a huge amount of text. Again and again it guesses the next token, compares it with the real one, and its parameters are changed a little so that the next guess is better.
2. **Fine-tuning.** After step 1 the model can continue a text, but it is not yet a helpful assistant. So it is trained further with examples of good answers, and with feedback on which of its answers are better.

When training is over, the parameters no longer change. The model does not learn from your conversation while you talk. It seems to remember what you said because the whole conversation is sent to it again with every message. Some services also save notes about you and add them to the text. That is a feature of the service around the model. The model itself stays the same.

## Temperature: safe or surprising

If the model always takes the most likely token, its texts become repetitive. So it usually picks at random, with likely tokens picked more often. A setting called **temperature** controls how adventurous it is:

```python title="temperature.py"
import math

scores = {"mat": 2.0, "rug": 1.0, "moon": -1.0}

def softmax(scores, temperature):
    powers = {w: math.exp(s / temperature) for w, s in scores.items()}
    total = sum(powers.values())
    return {w: f"{p / total:.1%}" for w, p in powers.items()}

for t in (0.2, 1.0, 2.0):
    print(f"temperature {t}:", softmax(scores, t))
```

```text
temperature 0.2: {'mat': '99.3%', 'rug': '0.7%', 'moon': '0.0%'}
temperature 1.0: {'mat': '70.5%', 'rug': '25.9%', 'moon': '3.5%'}
temperature 2.0: {'mat': '54.7%', 'rug': '33.1%', 'moon': '12.2%'}
```

The scores stay the same. A low temperature makes the favourite even stronger, and a high one gives the others a chance. This randomness is also why the same question can get two different answers.

## Why chatbots make things up

Now the invented book title makes sense. The model produces text that is **likely**, and a well-formed title by a fitting author is very likely text. Nothing in the basic steps checks whether the book exists. This is called a **hallucination**.

Training makes it less common, and many chatbots can now search the web or use other tools before they answer. But it still happens, and a wrong answer sounds as confident as a right one.

So:

- **Check what matters:** names, numbers, quotes, laws, medicine, links.
- **Give it the source.** "Summarise this text" is safer than "what does this law say?", because the facts are in front of the model.
- **Run the code it writes,** and read it before you do.
- **Be careful with private data.** Find out what the service does with your text before you paste in anything secret.

## When not to use a language model

- **For exact calculation.** A calculator or a few lines of code are right every time.
- **When the same input must always give the same output.** Use normal code with clear rules.
- **When nobody can check the result** and a mistake would hurt somebody.

## Summary

- A language model predicts the next piece of text, adds it and repeats.
- It learns from examples. Nobody writes the rules by hand.
- Large models use tokens, billions of parameters and attention, which lets them use the whole context.
- Temperature controls how random the choice is.
- The model aims for likely text, not for true text, so check important facts.

## Check yourself

> [!QUESTION] What does a language model do at each step?
>
> - [ ] It looks up the answer in a database
> - [x] It predicts which piece of text is likely to come next
> - [ ] It follows grammar rules that experts have written
>
> It adds the chosen piece to the text and predicts again. Everything that a chatbot writes is made this way, one token at a time.

> [!QUESTION] A chatbot names a book that does not exist, and sounds certain. Why?
>
> - [ ] Somebody put the false title into its database
> - [ ] The temperature was set to 0
> - [x] It writes likely text, and nothing in the basic steps checks whether it is true
>
> A title that fits the author and the subject is likely text. The tone says nothing about whether it is right, so check what matters.

> [!QUESTION] What changes when you raise the temperature?
>
> - [x] Less likely words are chosen more often
> - [ ] The model learns faster
> - [ ] The answers become more accurate
>
> The scores of the model stay the same. Only the choice becomes more adventurous, which gives more variety and also more nonsense.

> [!QUESTION] You want the main points of a contract. What gives the most reliable answer?
>
> - [ ] Ask the model what such contracts usually say
> - [x] Give it the text, ask for a summary, and compare it with the original
> - [ ] Ask three times and take the longest answer
>
> With the text in front of it, the model does not have to fill gaps with likely words. It can still make mistakes, so check the important points. And find out first whether you may give the text to this service.

**Next:** every model starts with data that somebody collected and cleaned. [Your First Data Pipeline](/en/data-engineering/first-data-pipeline/) shows how that work is done.

**Read more:** Google's free [Introduction to Large Language Models](https://developers.google.com/machine-learning/crash-course/llm), the paper [Attention Is All You Need](https://arxiv.org/abs/1706.03762), and Python's [`random`](https://docs.python.org/3/library/random.html) module.
