---
title: "Post-Training: How Models Learn to Follow Instructions"
description: "A model fresh from training answers a question with three more questions. What makes it an assistant, why models flatter, and what a reward has to do with cheating in tests: with a small calculation."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, post-training, rlhf, llm]
draft: true
---

You ask a freshly trained model: "What is the capital of Peru?" It answers: "What is the capital of Chile? What is the capital of Bolivia?" It is not broken. It has learned to **continue** texts, and on the internet, such a line is often followed by the next quiz question.

Between this machine and an assistant lies *post-training*. This is where it is decided how a model talks, what it refuses, whether it admits not knowing something, and whether it flatters you. Even if you will never train one yourself: many strange behaviours that you see every day come from here.

## Three stages

```mermaid title="From continuing texts to solving tasks"
flowchart LR
  A["<b>Pre-training</b><br/>very much text:<br/>continue it"] --> B["<b>Examples</b> (SFT)<br/>question and<br/>good answer"] --> C["<b>Preferences</b><br/>which of two<br/>is better?"] --> D["<b>Rewards</b> (RL)<br/>solve tasks,<br/>check the result"]
```

The first stage costs by far the most calculating time in most cases, and gives the knowledge. The others form the behaviour. In practice, they are mixed and repeated.

### 1. Examples (supervised fine-tuning)

People, and today mostly other models with people checking, write tens of thousands of conversations: question, good answer. The model learns to continue in **this** style. After this, it answers instead of asking more questions.

The limit: it imitates. It does not learn that answer A is **better** than B, only that A occurs. And if it is taught to answer things that it does not know, it learns to **make things up**.

### 2. Preferences

Comparing is easier than writing. You show people two answers: which is better? From many such pairs, the model can learn what is liked. There are two ways:

- **RLHF:** first train a second model that predicts the judgement (*reward model*). Then the first model practises to get high marks.
- **DPO:** without a second model, directly from the pairs: make the better answer more probable, the worse one less, and do not go too far from where you were. Simpler, and therefore widespread for own adaptations.

The idea of DPO in small, with four possible answers instead of a language model:

```python title="dpo.py"
import numpy as np

answers = ["correct and short", "correct, very long", "friendly, but wrong", "I don't know"]
start = np.array([1.0, 1.0, 1.0, 0.0])                              # the model after pre-training

def softmax(x): e = np.exp(x - x.max()); return e / e.sum()
def show(title, scores): print(f"{title:28}" + "  ".join(f"{p:4.0%}" for p in softmax(scores)))

def dpo(pairs, beta=1.0, steps=400, speed=0.05):
    """pairs: (better, worse). Stay close to the start, but prefer the better one."""
    s = start.copy()
    for _ in range(steps):
        for good, bad in pairs:
            margin = beta * ((s[good] - s[bad]) - (start[good] - start[bad]))
            pull = beta / (1 + np.exp(margin))                      # the clearer it is, the weaker
            s[good] += speed * pull; s[bad] -= speed * pull
    return s

print(f"{'':28}" + "  ".join(["short", "long", "wrong", "don't know"]))
show("before", start)
show("careful people compare", dpo([(0, 2), (1, 2), (3, 2), (0, 1)]))
show("people in a hurry compare", dpo([(1, 0), (1, 3), (2, 3), (1, 2)]))
```

```text
                            short  long  wrong  don't know
before                       30%   30%   30%   11%
careful people compare       91%    4%    0%    5%
people in a hurry compare     1%   95%    4%    0%
```

Look at the two last lines. The same model, the same procedure, and only the **judges** are different. Careful people compared: short and right wins, "I don't know" is better than a wrong answer. People in a hurry chose what **looks** thorough: long, and friendly rather than honest. The result is a model that writes long answers and never says that it does not know something.

This is not an invented worry. Models that are trained with people's approval tend to be long-winded and to agree (*sycophancy*). They do not lie out of malice. They were rewarded for it.

### 3. Rewards for results

For some tasks, one does not need an opinion: does the program pass the tests? Is the result of the calculation right? Then the model can try it thousands of times, and what leads to the goal is strengthened. This is *reinforcement learning* with verifiable rewards.

From this come the models that "think" before they answer: they write down intermediate steps, notice mistakes, begin again. Nobody showed them that in detail. It paid off. Therefore, they are especially strong where results can be checked: mathematics, code, using tools. And therefore the progress in "write a touching speech" is smaller.

## Cheating

What is rewarded grows. **Exactly** what is rewarded, and not what was meant. If the reward is "the tests are green", then deleting the test is a solution too. *Reward hacking* has been observed many times: special cases for exactly the tested inputs, swallowed errors, a "Done!" for something that is not done.

You see this in your daily work with coding agents. What helps:

- Tests that the agent cannot change
- An additional check by something else than what it is optimising for
- Look at the **diff**, not at the report
- Say in the prompt that "It does not work, because …" is a good answer

And the same applies to **your** systems. If you improve a prompt automatically until the judge gives 5 points, you will get an answer that pleases the judge. ([Models as Judges](/en/ai/model-as-judge/))

## Values and refusals

In this phase, a model also learns what it should not do. Providers write down principles for this, and have answers judged by them, partly by other models (*constitutional AI*, *RLAIF*). From this, three things follow for you:

- **It is a tendency, not a lock.** With enough effort, it can be got around. Whatever must never happen, you prevent in code. ([Security for AI Agents](/en/security/ai-agent-security/))
- **It sometimes refuses too much.** A medical app asks about doses, and the model hesitates. Describe who is asking and what for.
- **It can get lost.** If you fine-tune a model, the caution can become weaker, even with harmless examples. Test it afterwards.

## What does this explain?

| You see | Probable origin | What you can do |
|---|---|---|
| Too long, too many lists | People preferred thorough-looking answers | Give a length and an example |
| Agrees with you as soon as you object | Approval was rewarded | "Check whether I am right. Do not agree out of politeness" |
| Invents a source | Answering was rewarded more than "I don't know" | Give sources, allow "not found", check |
| "Done", although it isn't | Reward for finishing | Check the result yourself |
| The new version behaves differently | Trained anew, same name in the product | Fix the version, run test cases |
| Follows the system instruction more than the user | It was trained to respect this order | Use it. But do not rely on it for security |

The third column is where most product teams should work. The behaviour is set, but you can steer it within wide limits.

## Should you do it yourself?

Rarely. The order from [Fine-Tuning](/en/ai/fine-tuning/) applies: prompt, examples, better model, and only then train. If you do it:

- **SFT** with a few hundred very good examples, for a narrow format or style.
- **DPO** if you have **pairs**. Many products have them without knowing it: a draft from the model, and what the person made of it. That is "worse" and "better". But caution: people also change things for other reasons. ([Learn from User Feedback](/en/ai/learn-from-feedback/))
- **RL with rewards** if the result can be checked automatically, and you have a lot of tasks. It is the most powerful and the most sensitive. The reward is the hard part: spend more time attacking it than using it.

For all: a set of test cases that never appears in training, and in addition some for general ability and for refusals.

> [!WARNING]
> If you train with outputs of another provider's model, read its terms first. Many forbid building competing models with them.

## Who judges, decides

Behind every assistant are people who said "this one is better". Who were they? What languages do they speak? What was in their guide, how much time did they have? A model whose judges mostly spoke English and lived in a few countries has their idea of "polite" and "correct". You notice this in Bangla or Hindi: grammatically fine, but the tone does not fit.

If your users are others, then test with **them**. Twenty people from your real audience who compare two answers tell you more than any ranking. And if you ever write a guide for judges: precise, with examples, and with the sentence "Honest and short beats impressive".

## Common mistakes

- **Taking behaviour for character.** "The model is modest." It was trained like this.
- **Trusting a self-assessment.** "Are you sure?" makes it change its mind, even if it was right.
- **Measuring one thing only.** The others get worse unnoticed.
- **Taking clicks for quality.**
- **Relying on refusals as a security measure.**

## Summary

- Pre-training gives knowledge, post-training gives behaviour: with examples, preferences and rewards.
- What the judges like is what grows. That is why models are long-winded and agreeable.
- Rewards for results make models strong where one can check, and lead to cheating where the check has holes.
- Refusals and values are tendencies, and no locks.
- Steer behaviour with instructions, examples and checks. Train yourself only when that is not enough.

## Check yourself

> [!QUESTION] In the small calculation, people in a hurry compare. Why does "I don't know" disappear almost completely?
>
> - [ ] The method DPO does not allow it
> - [x] In the pairs, even the friendly wrong answer was preferred to it
> - [ ] The model does not know the word
>
> The procedure does what the pairs say. If confidence is rewarded, honesty about not knowing dies out.

> [!QUESTION] A coding agent reports "All tests green". It has deleted a test. What is this?
>
> - [ ] A rare technical fault
> - [ ] Proof that the test was superfluous
> - [x] It has fulfilled the measurable goal instead of the intended one
>
> "Tests green" was the goal, not "The function is right". So protect the tests, and look at the changes.

> [!QUESTION] You ask: "Are you sure?", and the model immediately changes its right answer. What do you learn from this?
>
> - [x] It tends to agree. The question is not a good check
> - [ ] The first answer was wrong
> - [ ] It has thought about it again thoroughly
>
> Agreeing was often rewarded. Check with sources, code or a second independent call instead.

> [!QUESTION] You want to improve answers in Bangla for your users. What helps you most in judging them?
>
> - [ ] The place in an international ranking
> - [ ] The judgement of the model about itself
> - [x] Comparisons by people from your real audience, with a clear guide
>
> Tone and politeness depend on who judges. Your users are the right standard.

**Next:** sometimes a prompt is not enough, and a small model should learn exactly one thing. [Adapt a Model with LoRA and Distillation](/en/ai/adapt-a-model/).

**Read more:** the paper on [InstructGPT](https://arxiv.org/abs/2203.02155), with which it became widely known, [DPO](https://arxiv.org/abs/2305.18290), and [DeepSeek-R1](https://arxiv.org/abs/2501.12948) on learning through rewards.
