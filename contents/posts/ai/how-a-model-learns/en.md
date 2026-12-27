---
title: "How a Model Learns: Training, Testing and Overfitting"
description: "A model with 100 % on the exercises can fail in the exam. Watch it happen in twenty lines of Python, and learn to measure honestly."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [machine-learning, python, scikit-learn, overfitting]
draft: true
---

A pupil learns all the answers of last year's exam by heart. On these questions, they get full marks. In the real exam there are other questions, and they fail.

Models do exactly the same. They can **learn by heart** instead of understanding the pattern, and if you do not look carefully, it seems like a triumph. In this post you let a model learn by heart on purpose, and see how one notices it.

You need [AI, Machine Learning and Deep Learning](/en/ai/ai-ml-deep-learning/) and Python with `scikit-learn`.

## What learning means

Nearly all models learn in the same circle:

```mermaid title="The learning loop"
flowchart LR
  A["Guess"] --> B["Compare with<br/>the right answer"]
  B --> C["Measure<br/>the mistake"]
  C --> D["Change the numbers<br/>a little"]
  D --> A
```

The "numbers" are called **parameters**. At the beginning, they are random, and the guesses are nonsense. After thousands of rounds, they have become better.

Only one thing matters to this loop: that the mistake gets smaller **with these examples**. It does not know that you really want something else, namely good answers to **new** examples.

## Put something aside

Therefore the most important rule: **never test with what was learned from.** Before learning, you put a part of the data aside, and do not touch it.

scikit-learn brings 1,797 small pictures of handwritten digits. The task: which digit is it? We use a **decision tree**, a model that asks one question after another ("Is this point dark?"). `max_depth` says how many questions one after another it may ask:

```python title="overfit.py"
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

images, digits = load_digits(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(
    images, digits, test_size=0.25, random_state=0, stratify=digits)
print(len(X_train), "pictures to learn,", len(X_test), "to test")

for depth in (1, 3, 5, 8, 12, None):
    tree = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(X_train, y_train)
    print(f"depth {str(depth):>4}: known {tree.score(X_train, y_train):.0%}   new {tree.score(X_test, y_test):.0%}")
```

```text
1347 pictures to learn, 450 to test
depth    1: known 20%   new 20%
depth    3: known 47%   new 47%
depth    5: known 70%   new 67%
depth    8: known 93%   new 83%
depth   12: known 99%   new 85%
depth None: known 100%   new 86%
```

Read it from top to bottom:

- **Depth 1:** it is bad with both. One question is not enough for ten digits. This is **underfitting**: the model is too simple.
- **Depth 5:** both grow together. It is really learning.
- **Without a limit:** perfect with the known pictures, but only 86 % with the new ones. The rest of the 100 % was learned by heart. This is **overfitting**.

If you had looked only at the left column, you would have promised your boss "It is never wrong". In reality, it is wrong with every seventh new picture.

## Proof: it can learn nonsense

How well can a model learn by heart? We shuffle the answers, so that there is **nothing to understand**:

```python title="memorise.py"
import random
from sklearn.tree import DecisionTreeClassifier
from overfit import X_train, X_test, y_train, y_test

nonsense = list(y_train)
random.Random(0).shuffle(nonsense)
tree = DecisionTreeClassifier(random_state=0).fit(X_train, nonsense)
print(f"known {tree.score(X_train, nonsense):.0%}, new {tree.score(X_test, y_test):.0%}")
```

```text
known 100%, new 13%
```

100 % on pure nonsense. With new pictures, it is about as good as rolling a die with ten sides. So a high value on the training data proves **nothing at all**.

## What helps against overfitting?

1. **More and more varied examples.** This helps most. It is difficult to learn a million by heart.
2. **A simpler model**, or a limit such as `max_depth`.
3. **Several models that vote.** A **random forest** builds many trees, each from slightly different data. Each has its own mistakes, and together they balance out:

```python
from sklearn.ensemble import RandomForestClassifier
from overfit import X_train, X_test, y_train, y_test

forest = RandomForestClassifier(random_state=0).fit(X_train, y_train)
print(f"new pictures: {forest.score(X_test, y_test):.0%}")
```

```text
new pictures: 98%
```

From 86 to 98 %, with one line changed.

## Three parts, and not two

There is a trap. You try twenty settings, and take the one that is best on the test data. Now you have used the test for **choosing**, and it is no longer an honest exam. You have chosen the one that fits these 450 pictures by chance.

Therefore one divides into three:

| Part | For what | How often do you look? |
|---|---|---|
| **Training** | Learning | Always |
| **Validation** | Choosing between settings | Often |
| **Test** | The honest result at the end | Once |

If you have few data, you can let the first two change places in several rounds. This is called **cross-validation**, and it is one line: `cross_val_score(forest, X_train, y_train, cv=5)`. Here it gives an average of 97 %.

## When the answers leak

Sometimes a result is too good. Then the solution has often slipped into the data:

- **The same example twice**, once in the training and once in the test.
- **A column that knows the answer.** You predict who will cancel, and there is a field `reason_for_cancelling`.
- **The future.** You predict prices for March, and April is already in the training. For data with dates, always divide **by time**, and not by chance.
- **The same person in both parts.** The model then recognises the person, and not the illness.

This is called **leakage**. If you see 99 %, do not celebrate. Search.

## "98 % right" can be worthless

10 of 1,000 payments are fraud. A model says **always** "no fraud":

| Model | Right | Fraud found | Alarms that were true |
|---|---|---|---|
| Always says "no" | 99.0 % | 0 % | – |
| A useful one | 97.8 % | 80 % | 29 % |

The first is "better" and completely useless. So with rare things, ask two other questions:

- **Recall:** how many of the real cases did we find? (80 %)
- **Precision:** how many of our alarms were true? (29 %)

Which is more important depends on what happens next. If a person looks at every alarm, a few false ones are bearable. If an account is blocked automatically, they are not.

## And with large language models?

The same rules, only bigger:

- They can also learn by heart. If a well-known exam was in the training texts, a high score in it says little. This is called **contamination**.
- Therefore do not trust ranking lists alone. Test with **your own** examples, which were never on the internet. How to do that comes in [Your First Evaluation](/en/ai/first-evaluation/).
- After the training, the parameters stand still. It does not learn from your conversation. **Fine-tuning** means continuing the training a little with your own examples. You need it less often than you think.

## Common mistakes

- **Testing on the training data.**
- **Looking at the test again and again**, and changing something each time.
- **Dividing by chance when there are dates.**
- **Reporting only one number.** Say on what it was measured, and compare it with the simplest solution, such as "always no".
- **Forgetting that the world changes.** A model from last year does not know this year's fraud.

## Summary

- Learning means making the mistake on the examples smaller, again and again.
- What counts is the result with new examples.
- Large difference between known and new: overfitting. Both bad: underfitting.
- Use the test only once. Choose with the validation data.
- With rare cases, look at recall and precision.

## Check yourself

> [!QUESTION] A model reaches 100 % on the training data and 71 % on the test data. What is it?
>
> - [x] Overfitting, it has learned by heart
> - [ ] Underfitting, it is too simple
> - [ ] Perfect, because 100 % is the important number
>
> The large difference shows it. With new examples, it is much worse than with those that it already knew.

> [!QUESTION] You try 30 settings and choose the best one on the test data. What is the problem?
>
> - [ ] 30 are too few
> - [x] The test was used for choosing, so its result is too good
> - [ ] The test data get worn out
>
> With 30 attempts, one of them fits by chance. For an honest number, you need data that had no influence on the choice.

> [!QUESTION] You predict prices, and the test result is almost perfect. What do you do first?
>
> - [ ] Put it into operation at once
> - [ ] Choose a larger model
> - [x] Look whether the answer has got into the data
>
> Results that are too good are usually a sign of leakage, such as values from the future. In reality, the model will not have these.

> [!QUESTION] One in 1,000 people has an illness. A test says "healthy" to everybody. How often is it right?
>
> - [ ] Never
> - [ ] In half of the cases
> - [x] In 99.9 % of the cases, and it is useless
>
> It finds not a single ill person. With rare cases, the share of right answers says nothing. Ask how many real cases were found.

**Next:** enough theory. Now you talk to a large model from your own code: [Call a Language Model](/en/ai/call-a-language-model/).

**Read more:** Google's chapter on [overfitting](https://developers.google.com/machine-learning/crash-course/overfitting/overfitting), and scikit-learn on [cross-validation](https://scikit-learn.org/stable/modules/cross_validation.html).
