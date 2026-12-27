---
title: "Write Prompts That Work"
description: "No magic words. Say what you want, for whom, from what, and in which form: six habits, tried out on a real model, and how to notice that a change really helped."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, prompts, llm, python]
draft: true
---

"The AI is stupid", says your colleague, and shows you: "Look at this review". The answer is a long text with headings that nobody needs.

But look at the question. Would a new employee have known what to do? A **prompt** is an instruction. If something is missing in it, the model has to guess, and it guesses something average.

In the internet, there are lists with "secret prompts". You do not need them. This post shows six habits that work with every model.

You need the file `llm.py` from [Call a Language Model](/en/ai/call-a-language-model/).

## Vague and clear

A small shop gets a review:

```python title="prompts.py"
from llm import ask

review = """The kettle looks nice and is fast. But after two weeks the lid
broke, and nobody answers my emails. I would not buy it again."""

print("--- 1. vague\n" + ask(f"Look at this review: {review}"))

print("--- 2. clear\n" + ask(f"""You help the owner of a small shop.

<review>
{review}
</review>

Write exactly two lines:
Problem: the most important problem, at most ten words
Next step: what the shop should do today, at most ten words"""))
```

The vague one produced this, with a small open model:

```text
This is a very clear negative review. Here is a breakdown of the key points:

*   **Initial Appeal**: The user was satisfied with the design ("looks nice") …
*   **Major Issue**: A functional defect occurred ("the lid broke"). This suggests the
    product quality failed after the warranty period (two weeks) had already passed.
…
```

It goes on for a long time, and it even invents something: nowhere does it say that the guarantee lasts two weeks. The clear one:

```text
Problem: Broken lid ruins order. Next step: Replace kettle.
```

Short and usable. But not perfect: we wanted two lines, and it is only one. Keep this in mind for later.

## Six habits

### 1. Say what it is for

"Summarise this" can mean ten things. For whom? For what? "Summarise it for the owner, who has to decide today whether to call the customer." The purpose tells the model what matters, better than any list of rules.

### 2. Describe the result

How long? Which language? Which form? "At most ten words", "a table with three columns", "only the number". If a **program** is to read the answer, there is something better than a request: [Structured Output](/en/ai/structured-output/).

### 3. Separate instruction and material

Put foreign text into a clear frame:

```text
<review>
…
</review>
```

Then the model sees where the material begins and ends. The names of the tags do not matter. With long documents, put the document at the top and the question at the bottom.

### 4. Say what to do, and not only what not to do

"Do not write too much" leaves everything open. "Write two sentences" does not. If you forbid something, give the reason: "No headings, because the text is read aloud." With the reason, the model can also decide correctly in cases that you did not think of.

### 5. Show examples

Often two or three examples say more than a page of explanation. A small model is to sort messages. First with only one sentence of instruction, and then with four examples:

| Message | Without | With examples |
|---|---|---|
| Your courier left my box in the rain | other | **delivery** |
| My card was charged twice | payment | payment |
| I love your shop! | other | other |
| The parcel came but I was billed for two | other | **payment** |

```python title="The examples"
examples = """
<examples>
"Where is my parcel?" -> delivery
"The driver was so rude!" -> delivery
"Can I pay later?" -> payment
"Do you have jobs?" -> other
</examples>"""
```

This is called **few-shot**. Take different examples, and also a difficult one. If all of them are similar, the model copies the similarity too.

### 6. Allow "I don't know"

Without permission, it answers **something**. So say what should happen if the information is missing: "If no order number is mentioned, write: none." More about this in [Why Models Make Things Up](/en/ai/why-models-make-things-up/).

## A frame for your prompts

```text
[Who and what for]   You help the owner of a small shop who reads this on the phone.
[Material]           <review> … </review>
[Task]               Find the most important problem and suggest a next step.
[Form]               Two lines: "Problem: …" and "Next step: …", ten words each.
[Special cases]      If there is no problem, write "Problem: none".
```

You do not always need all five. But if an answer is bad, one of them is nearly always missing.

What is always the same belongs in `system`. What changes goes into the message.

## Large tasks in small steps

"Read these 40 reviews, find the problems, sort them by frequency and write a letter to the manufacturer." That is four tasks in one. If the result is bad, you do not know where it went wrong.

```mermaid title="One step, one prompt"
flowchart LR
  A["Review"] --> B["Model:<br/>find the problem"]
  B --> C["Your code:<br/>count"]
  C --> D["Model:<br/>write the letter"]
```

You can check each step on its own. And the counting is done by **normal code**, which never makes a mistake with it.

For difficult questions, it also helps to let the model think first. With many newer models, you switch this on (`thinking`). With the others, you can ask for it: "First list the facts, then decide."

## What no longer helps

Many tips on the internet are from 2023:

- **"You are the best expert in the world."** A role helps if it brings information ("The reader is a nurse"). Praise does not.
- **"IMPORTANT!!! NEVER EVER!!!"** Newer models follow normal sentences well. With capital letters, they often overdo it.
- **Threats and tips.** "I will give you 100 dollars."
- **Prompts with two pages** for a simple task. Each rule costs tokens, and rules can contradict each other.

## Did it really help?

You change a word, the next answer looks better, and you are pleased. But it could have been chance. The same prompt does not always give the same result.

So work like this:

1. Collect **ten real examples**, and also some difficult ones.
2. Run the old and the new prompt over all of them.
3. Count. If the new one is better, keep it.
4. Save the prompt in Git, like code. Then you can go back.

How to do this in thirty lines is explained in [Your First Evaluation](/en/ai/first-evaluation/). And after changing the model, test again. A prompt that was good for one can be worse for another.

## Common mistakes

- **Leaving out what you take for granted.** The model does not know your shop.
- **Three tasks in one sentence.**
- **Trying it once and being satisfied.**
- **Adding one rule after each mistake**, until nobody understands the prompt any more. Write it new from time to time.
- **Asking for something that the model cannot know**, such as today's price.

## Summary

- A prompt is an instruction to somebody who does not know your situation.
- Say what it is for, describe the result, and separate the material.
- Good examples often help more than long explanations.
- Divide large tasks, and leave the counting to normal code.
- Compare with several examples before you believe that something has got better.

## Check yourself

> [!QUESTION] The answers are always too long. What helps most?
>
> - [ ] "Do not write so much!!!"
> - [x] "Write at most two sentences, because the text appears on a phone"
> - [ ] "You are the best summariser in the world"
>
> It names a length and a reason. "Not so much" leaves open how much is right, and praise says nothing about the length.

> [!QUESTION] A model sorts messages wrongly because your groups are unusual. What do you try first?
>
> - [ ] A longer answer
> - [ ] The same prompt until it is right
> - [x] A few examples with the right group
>
> Examples show where the border lies, even when it is hard to describe. Take different ones, and also a difficult case.

> [!QUESTION] You want to know how often each problem occurs in 200 reviews. How do you build it?
>
> - [x] The model names the problem of each review, and your code counts
> - [ ] The model gets all 200 and says the numbers
> - [ ] The model counts, and a second one checks it
>
> Understanding text is the strength of the model, and counting that of normal code. Besides, you can check the single results.

> [!QUESTION] After a change, the next answer is better. Is the new prompt better?
>
> - [ ] Yes, one can see it
> - [x] You do not know yet, test both with several examples
> - [ ] No, changes never help
>
> Answers vary by chance. Only over several examples does it become clear whether the change helped or whether you were lucky.

**Next:** if a program is to read the answer, asking politely is not enough: [Structured Output](/en/ai/structured-output/).

**Read more:** the [guide to prompts](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview) by Anthropic. The other providers have similar ones.
