---
title: "Use AI Responsibly: Bias, Privacy and Honesty"
description: "An average can hide that your app fails for some people. How to measure fairness, what may go to a provider, and what you should tell your users."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, ethics, privacy, bias]
draft: true
---

Your assistant answers 90 % of the questions correctly. Everybody is satisfied. Except for the people who write in Bangla. For them, it is right only seven times out of ten. Nobody told you, because the number in your report is an average.

Responsibility with AI sounds like a subject for philosophers. In everyday work, it consists of small decisions: what do you measure, what do you send, what do you say? This post makes a list of them that you can use tomorrow.

You need [Your First Evaluation](/en/ai/first-evaluation/).

## Bias: worse for some

Models learn from texts and pictures made by people. What was frequent there, they can do well. What was rare, they can do worse. And prejudices that were in there, they learn too.

It shows in different ways:

- **Worse quality:** speech recognition that does not understand an accent, or answers that are weaker in small languages.
- **Prejudice:** in a story, the doctor is a man and the nurse a woman.
- **Unequal decisions:** two equal CVs, two names, and two results.

The third is the most serious, and it is often invisible, because each single decision looks reasonable.

### Measure for each group

One line in your evaluation makes it visible. Note for each example which group it belongs to:

```python title="groups.py"
from collections import defaultdict

# (group, was the answer right?)
results = ([("English", True)] * 94 + [("English", False)] * 6 +
           [("Bangla", True)] * 14 + [("Bangla", False)] * 6)

right = defaultdict(list)
for group, ok in results:
    right["all"].append(ok)
    right[group].append(ok)

for group, values in right.items():
    print(f"{group:8} {sum(values) / len(values):.0%} of {len(values)}")
```

```text
all      90% of 120
English  94% of 100
Bangla   70% of 20
```

(Example data.) 90 % sounds good. Only the division shows the problem. So: **never report only the average.**

For decisions about people, there is a simple test: **change only one thing.** Send the same application twice, with a different name, age or place. If the result changes, you have your answer.

And what do you do then? Collect more examples for the weak group, change the prompt, try another model. If that is not enough: do **not** offer the function for this language, and say so. That is more honest than a poor one.

### Where not to use a model alone

Who gets the flat? The job? The loan? Who is ill? Here a mistake hits somebody hard, and people have a right to an explanation. "The model said so" is not one.

In such cases, a model can help to sort or to summarise. The **decision** belongs to a person who has enough time to really decide, and does not only click "OK" 200 times a day.

## Privacy: what do you send away?

Each call to a provider sends text to somebody else's computer. Ask before that:

```mermaid title="Before each call"
flowchart TD
  A["Does the text contain<br/>something about people?"] -->|no| Z["Send"]
  A -->|yes| B{"Does the task<br/>need it?"}
  B -->|no| C["Take it out"] --> Z
  B -->|yes| D{"Is it allowed, and do<br/>the people know?"}
  D -->|yes| Z
  D -->|no| E["Do not send it, or use<br/>a model of your own"]
```

- **Send less.** To sort a message by topic, the model does not need a name, an address or a telephone number.
- **Read the rules of the provider.** Are inputs used for training? How long are they kept? In which country? Free offers for private people often have other rules than paid APIs.
- **Look at your own logs.** Many people log every prompt "for debugging", and so build a collection of secrets.
- **Especially sensitive things**, such as health, religion or children, have strict rules in many countries. Ask somebody who knows them.
- **An [open model](/en/ai/run-an-open-model/)** on your own computer sends nothing away.

And the same applies to yourself: do not paste customer data from your work into a private chat account.

## Honesty: what do you say?

**That it is an AI.** Do not let people believe that they are writing to a person. In the European Union, this is a duty for chatbots since 2 August 2026, under the [AI Act](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai). Other countries have rules of their own. And even without a law, people feel deceived if they find out later.

**What it cannot do.** "This assistant knows our help pages. It can be wrong. For urgent cases, call …" is better than a large promise.

**Where something comes from.** Show sources. Mark pictures and voices that were generated. For pictures, there is a standard called [C2PA](https://c2pa.org/) that saves the origin in the file.

**Nobody's face or voice** without permission. Not as a joke either.

And in the small things: do not let it write invented reviews, and do not give your assistant a photo and a life story that suggest a person.

## Works by others

Models have learned from texts and pictures by people who were often not asked. Courts in several countries are deciding what of it is allowed, and the answers are not the same everywhere. For your work, it helps to:

- not ask for "in the style of" a living artist,
- check the licence of the model and of your documents,
- find out who owns the results, if you want to sell them.

## The environment and the cost

A single question needs little energy. A million do need some. The good news: what saves energy also saves money. Take the smallest model that is good enough, short inputs and answers, and save answers that are asked for again and again. And if a normal search is enough, take the normal search.

## A page of ten questions

Go through them before you publish something with AI:

1. Who could be harmed if an answer is wrong?
2. Does it work equally well for everybody whom I want to reach? Have I **measured** it?
3. Does a person decide in important cases?
4. Which data do I send, and to whom?
5. Do the people know?
6. Do I say clearly that it is an AI?
7. How does one reach a person?
8. How can somebody report a mistake, and who reads it?
9. Can I switch it off quickly?
10. Would I want my family to use it?

If you have no answer to one of them, that is your next task. Larger companies use frameworks for this, such as the one by [NIST](https://www.nist.gov/itl/ai-risk-management-framework).

## If you are only an employee

Perhaps you will be asked to build something that you find wrong. Then concrete questions help more than large words: "What do we do if it rejects somebody wrongly?", "May I measure it for each group?". Often nobody has thought of it. Write down your concern. And there are things for which "no" is the right answer.

## Common mistakes

- **Only reporting the average.**
- **"The data are neutral."** Data come from a world that is not.
- **A person in the process who can only click "OK".**
- **Collecting everything because it could be useful one day.**
- **Doing it once at the end**, instead of planning it from the beginning.

## Summary

- Models are worse for groups that were rare in the training. Measure each group on its own.
- For decisions about people, change one thing and compare.
- Send only what the task needs, and know what the provider does with it.
- Say that it is an AI, what it cannot do, and how one reaches a person.
- What concerns people's lives is decided by a person.

## Check yourself

> [!QUESTION] Your app is right in 92 % of all cases. What do you still have to know?
>
> - [ ] Whether another app reaches 93 %
> - [x] How high the number is for each group of users
> - [ ] How large the model is
>
> An average can hide that it is hardly usable for some. Only the division by language, region or age, for example, shows it.

> [!QUESTION] You want to sort messages by topic with a paid API. What do you do with the names and telephone numbers in them?
>
> - [x] Take them out, because the task does not need them
> - [ ] Leave them in, the model ignores them
> - [ ] Write in the prompt that they are secret
>
> What you do not send cannot get into the wrong hands. A note in the prompt changes nothing about the fact that the data were sent.

> [!QUESTION] How do you check whether a model judges applications differently because of the name?
>
> - [ ] Ask it whether it is fair
> - [ ] Compare the results of different applications
> - [x] Send the same application twice, and change only the name
>
> If everything else is equal, a difference can only come from the name. With different applications, there could be many reasons.

> [!QUESTION] Should your assistant say that it is an AI?
>
> - [ ] Only if somebody asks
> - [x] Yes, clearly and from the beginning
> - [ ] No, people then trust it less
>
> People should know with whom they are talking, so that they can judge the answers correctly. In some places, it is also required by law.

**Next:** now put everything together and publish it: [Build and Deploy a Small AI App](/en/ai/small-ai-app/).

**Read more:** the European Commission on the [AI Act](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai), and the [framework by NIST](https://www.nist.gov/itl/ai-risk-management-framework).
