---
title: "Your First Evaluation: Is the Answer Good?"
description: "You changed the prompt. Is it better now, or were you only lucky? Collect twelve examples, count, and decide with numbers instead of a feeling."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, llm, evaluation, testing]
draft: true
---

You change a sentence in the prompt. You try it, the answer looks good, and you publish it. A week later, somebody complains: something that used to work no longer does.

With normal code, you would have [tests](/en/programming/testing-your-code/). With a language model it is harder: the answer is different each time, and often there is not exactly one right answer. But you can still measure. This is called an **evaluation**, or eval for short, and it is what separates a demo from a product.

You need `llm.py` from [Call a Language Model](/en/ai/call-a-language-model/).

## The three parts

```mermaid title="One evaluation"
flowchart LR
  A["Examples with the<br/>expected result"] --> B["Your prompt<br/>and model"]
  B --> C["Compare<br/>and count"]
  C --> D["Look at<br/>the wrong ones"]
  D -->|change one thing| B
```

1. **Examples:** real inputs, and what should come out.
2. **A check:** how do you decide whether an answer is right?
3. **A number,** and the list of mistakes.

You need no special tool for it. A list and a loop are enough.

## Build it

The shop wants to sort messages into three groups. There are twelve examples, and three prompts compete against each other:

```python title="evaluate.py"
from llm import ask

cases = [
    ("Where is my parcel?", "delivery"),
    ("Your courier left my box in the rain", "delivery"),
    ("Can you leave it with my neighbour?", "delivery"),
    ("It says delivered but nothing is here", "delivery"),
    ("My card was charged twice", "payment"),
    ("Can I pay in two parts?", "payment"),
    ("I need an invoice for my company", "payment"),
    ("The parcel came, but I was billed for two", "payment"),
    ("I love your shop!", "other"),
    ("Do you have a job for me?", "other"),
    ("How do I clean the kettle?", "other"),
    ("When do you open on Saturday?", "other"),
]

SHORT = "Sort this message into one group: delivery, payment, or other. Answer with one word."
LONG = SHORT + """

delivery: everything about the way of a parcel to the customer
payment: money, cards, bills and invoices, also if a parcel is mentioned
other: everything else, for example products, opening hours, jobs, praise"""

EXAMPLES = LONG + """

"The driver was very friendly" -> delivery
"Has my order been sent yet?" -> delivery
"Do you take credit cards?" -> payment
"I paid, but got no receipt" -> payment
"Is the lamp made of glass?" -> other"""

def evaluate(name, prompt):
    wrong = []
    for message, expected in cases:
        got = ask(f"{prompt}\n\nMessage: {message}", max_tokens=200).strip().lower().rstrip(".")
        if got != expected:
            wrong.append(f"  {message!r}: expected {expected}, got {got}")
    print(f"{name}: {len(cases) - len(wrong)} of {len(cases)} right", *wrong, sep="\n")

evaluate("short", SHORT)
evaluate("long", LONG)
evaluate("with examples", EXAMPLES)
```

With a small open model:

```text
short: 5 of 12 right
  'Where is my parcel?': expected delivery, got other
  'Your courier left my box in the rain': expected delivery, got other
  …
long: 6 of 12 right
  …
with examples: 8 of 12 right
  'Can you leave it with my neighbour?': expected delivery, got other
  'Can I pay in two parts?': expected payment, got other
  'The parcel came, but I was billed for two': expected payment, got other
  'I love your shop!': expected other, got praise
```

This is sobering, and very useful. Without the count, you would have tried "My card was charged twice", seen `payment`, and thought that everything was fine.

## Look at the mistakes, and not only at the number

The number says **whether** something is wrong. The list says **what**:

- The short prompt says `other` to nearly everything. It does not know what the groups mean.
- With examples it is much better. So the examples stay.
- "I love your shop!" gives `praise`, a group that does not exist. That is not a question of the prompt. Here a [schema](/en/ai/structured-output/) helps, which allows only the three words.

And 8 of 12 is **not good enough** for a real shop. The next step would be a larger model. You have the evaluation already, so it takes one line to try it. This is the real value: you can compare models with **your** task, and not with somebody else's ranking list.

## Is it chance?

Run the same program once more, without changing anything:

| Prompt | First run | Second run |
|---|---|---|
| short | 5 of 12 | 6 of 12 |
| long | 6 of 12 | 7 of 12 |
| with examples | 8 of 12 | 9 of 12 |

The numbers move by themselves. So the difference between "short" and "long" proves **nothing**: one message more or less is within what happens by chance. The difference of three to "with examples" appears in both runs, which is a better sign, but with twelve examples still not a strong one.

As a rule: the smaller the difference, the more examples you need. With 12 you notice large differences, and with 100 medium ones. For "from 91 to 92 %", you need many hundreds.

## Where do the examples come from?

- **From real life**, if you may use them. Remove names and addresses.
- **From mistakes.** Each complaint becomes a new example. So the same mistake does not come back unnoticed.
- **Difficult ones on purpose:** empty, very long, another language, two topics at once, rude, and something that does not belong here at all.

Begin with 20 to 50. That is work for an afternoon. Write down the expected result **before** you see the answer. Otherwise you will find everything "quite right".

And keep some of them aside, on which you do **not** look while improving. Otherwise your prompt learns the examples by heart, just like a [model](/en/ai/how-a-model-learns/). For the same reason, the examples **in** the prompt must not be in the test.

## If there is no one right answer

For a summary, `==` does not work. Then there are four ways, from cheap to expensive:

**1. Rules in code.** Many things can be checked, even with free text:

```python
def check(answer, source):
    return {
        "short enough": len(answer.split()) <= 50,
        "names the source": "returns.md" in answer,
        "correct number": "30 days" in answer,
        "no promise": "guarantee you" not in answer.lower(),
    }
```

**2. People.** Two people judge 30 answers, each on their own: good or bad, and why. This is slow, but you should always begin with it. Only then do you know what "good" means for you. If the two disagree often, your rule is unclear.

**3. A second model as a judge.** It gets question, answer and a clear criterion: "Does the answer contain something that is not in the source? Yes or no." This works, but the judge makes mistakes too. It likes long answers, for example. So first compare its judgement with that of people on some examples.

**4. Real use.** Did people click "helpful"? Did they write to a person after that? This is the truth, but it comes late.

Ask **yes-or-no questions**. "Give it 1 to 10 points" sounds more exact, but nobody can say what the difference between 6 and 7 is.

## Not only quality

Write down two more numbers with each run, because the best prompt is of no use if nobody can pay for it:

| Version | Right | Cost for 1,000 | Slowest 5 % |
|---|---|---|---|
| A, large model | 96 % | 6 dollars | 4.1 s |
| B, small model | 93 % | 0.15 dollars | 1.2 s |

(Invented numbers, as an example.) Which one is better? It depends on what a mistake costs. This is no longer a technical question, and with such a table, you can discuss it with others.

## Make it a habit

- Put examples, prompt and evaluation into Git.
- Run it with **every** change: prompt, model, documents, settings.
- Set a limit: under 90 %, nothing is published.
- Change **one thing** at a time.
- Repeat it when the provider changes the model.

It costs a little money each time. So run a small set with every change, and the large one before publishing. If it gets bigger, there are finished tools such as [promptfoo](https://www.promptfoo.dev/docs/intro/). But the loop from above gets you further than you think.

## Common mistakes

- **Trying three questions and being satisfied.**
- **Celebrating a difference of one example.**
- **Only easy examples.**
- **Changing the expected result after seeing the answer.**
- **Collecting 1,000 examples before you have looked at the first ten mistakes.**

## Summary

- An evaluation is a list of examples, a check, and a number.
- The mistakes teach you more than the number.
- Answers vary. Do not believe in small differences with few examples.
- If there is no exact answer, use rules, people, and a judge that you have checked.
- Measure cost and time too, and run it with every change.

## Check yourself

> [!QUESTION] Prompt A gets 9 of 12 right, and prompt B gets 10 of 12. Is B better?
>
> - [ ] Yes, 10 is more than 9
> - [x] You cannot say yet, this can be chance
> - [ ] No, A was there first
>
> A second run can turn it round. You need more examples, or several runs, before such a small difference means something.

> [!QUESTION] Where do the most valuable examples come from?
>
> - [x] From real cases in which something went wrong
> - [ ] From the examples in the prompt
> - [ ] From an exam on the internet
>
> They show what your users really ask, and prevent the same mistake from coming back. Examples from the prompt would be an exam with known answers.

> [!QUESTION] You use a second model as a judge. What do you do first?
>
> - [ ] Let it give points from 1 to 100
> - [ ] Trust it, because it is larger
> - [x] Compare its judgement with that of people on some examples
>
> A judge can be wrong too, or prefer long answers. Only if it agrees with people often enough can you use it for the many others.

> [!QUESTION] Why do you write down the expected result before you see the answer?
>
> - [ ] So that the model can read it
> - [x] Because otherwise the answer influences you
> - [ ] Because it goes faster
>
> A fluent answer is convincing. Whoever sees it first finds it right more easily, even if it is not.

**Next:** so far, all users were friendly. What if somebody writes instructions into the text? [Prompt Injection](/en/ai/prompt-injection/).

**Read more:** answers to [many questions about evaluations](https://hamel.dev/blog/posts/evals-faq/), from practice.
