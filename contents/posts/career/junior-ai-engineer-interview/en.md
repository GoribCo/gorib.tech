---
title: "The Junior AI Engineer Interview: What to Expect"
description: "Which questions come up, what a good short answer sounds like, and why your own project with an honest evaluation counts more than knowing every new model."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [career, interview, ai, llm]
draft: true
---

The job is young, and the adverts are confusing. One wants "five years of experience with language models". Another means a data scientist, and a third somebody who adds a chat window to a page.

Most interviews for beginners still test the same thing: can you build a normal, reliable app around something that is sometimes wrong? If you have worked through [this series](/series/junior-ai-engineer/), you have done that already. This post shows how to talk about it.

## First read the advert carefully

The same title can mean three jobs:

| In the advert | Probably meant | Prepare |
|---|---|---|
| "LLM", "RAG", "API", "TypeScript or Python" | AI engineer | This series, and web development |
| "PyTorch", "training", "statistics" | Machine learning engineer | Mathematics, models, data |
| "Dashboards", "SQL", "analysis" | Data analyst or scientist | SQL, statistics |

If you are not sure, ask before the interview: "What would I do in the first three months?" That shows interest, and is not a weakness.

## What usually happens

```mermaid title="Typical stages"
flowchart LR
  A["Short call"] --> B["Programming,<br/>normal Python"]
  B --> C["Talk about AI<br/>and your project"]
  C --> D["Small task<br/>or design question"]
  D --> E["Meet<br/>the team"]
```

Do not underestimate the second step. Many candidates know every new model, but cannot count how often a word occurs in a list. [Functions](/en/programming/functions/), dictionaries, reading files, calling an API, handling errors: practise that without help.

Ask beforehand whether you may use an AI assistant in the task. The rules differ. If yes, explain what you take over and why. If no, do not.

## Questions, and how a good answer sounds

Do not learn them by heart. Say it in your own words, best of all with something from your project.

**"How does a language model work?"**
It predicts the next token from the text so far, adds it, and repeats that. It learned from very many texts. That is why it writes fluently, and why nothing guarantees that something is true.

**"What is a context window?"**
Everything that the model can see at once, measured in tokens, including the answer. What is not in it does not exist for the model. That is why the app sends the conversation again each time.

**"What is RAG, and when would you not use it?"**
You look for suitable places in your documents and give them to the model with the question. Not needed if everything fits in, and not suitable for counting. That is a task for SQL.

**"The answer from your RAG is wrong. What do you do?"**
First look at which pieces were found. If the right one is missing, I work on the search. If it was there, on the prompt or the model.

**"RAG or fine-tuning?"**
For facts, especially changing ones: RAG. Fine-tuning rather for a certain form or behaviour, and only after a good prompt with examples was not enough.

**"How do you know that your app is good?"**
With an evaluation: examples with expected results, counted, with a look at the mistakes, and again with every change. And measured separately for each group.

**"How do you prevent invented answers?"**
Not completely. I give sources along, allow "I don't know", check in code what can be checked, and build it so that a mistake does little harm.

**"What is prompt injection?"**
Foreign text that the model takes for an instruction, for example hidden in a web page. A prompt alone does not stop it. So the model gets few rights, and important actions are confirmed by a person.

**"How do you reduce the costs?"**
Measure first. Then a smaller model that passes the evaluation, shorter inputs, a limit for the answer, caching for what repeats, and batch processing for what is not urgent.

## The design question

"Build an assistant that answers our customers' emails." There is no single right solution. They want to see how you think:

1. **Ask.** How many emails? Which languages? What happens today? What is the worst mistake?
2. **Begin small.** "First it only suggests a draft, and a person sends it."
3. **Draw the way** of an email: sort, find information, write, check.
4. **Name the measurement.** "I would take 100 old emails with the real answers."
5. **Name the risks:** private data, wrong promises, prompt injection, costs.
6. **Say when it becomes automatic:** "If the drafts for one topic are almost never changed, we send these by themselves."

If you say "Perhaps we do not need a model for this part", that is often the best sentence of the interview.

## Your project

You will talk about it for ten minutes. Prepare four things:

- **In two sentences:** what does it do, and for whom?
- **One number:** "With 20 questions, the small model got 13 right, and the larger one 18." (Yours, and not these.)
- **One mistake that surprised you**, and what you changed because of it.
- **What you would do differently.**

And be able to explain **every line**. If an assistant wrote a part, that is fine, as long as you understand it. "I don't know why that is there" is the quickest way to lose trust.

## If you do not know something

The field changes every month. Nobody knows everything, and the interviewers do not either. A good answer: "I have not used that. I understand it as … To find out, I would …"

In this job in particular, honesty about uncertainty is a skill. You would be building systems that need exactly this.

## Your questions for them

- How do you measure today whether the answers are good?
- What happened the last time the model was wrong?
- Which data go to which provider?
- Who decides whether something with AI is published?
- What part of the work is AI, and what part is normal software?

If nobody has an answer to the first question, you know something important: either there is a lot for you to do there, or nobody is interested in it. Ask on.

## If you do not find a job with this title

Many start as a developer or analyst, and then build the first AI function in their team. That is a good way, because you know the product and the data. "I showed how one can sort our support messages, with an evaluation" opens more doors than a certificate.

## Common mistakes

- **Counting up tools** instead of explaining what for.
- **"The AI does that by itself."**
- **Not mentioning the costs or the risks.**
- **Neglecting normal programming.**
- **Exaggerating.** Two more questions, and it comes out.

## Summary

- Read what the advert really means, and ask.
- Normal programming is tested first.
- Explain simply: tokens, context, RAG, evaluation, prompt injection.
- With design questions: ask, begin small, measure, name the risks.
- An own project with an honest number is your best argument.

## Check yourself

> [!QUESTION] "How do you know that your assistant is good?" Which answer convinces?
>
> - [ ] "I tried it, and the answers sounded good"
> - [ ] "It uses the newest model"
> - [x] "I tested it with 40 real questions, 34 were right, and these are the mistakes"
>
> It names a method, a number and the weaknesses. That is exactly how one works with something that is sometimes wrong.

> [!QUESTION] You are asked about a tool that you do not know. What do you say?
>
> - [x] "I have not used it. I would find out like this: …"
> - [ ] "Yes, I know it well"
> - [ ] "That is not important"
>
> Nobody knows everything in this field. How you approach something new says more about you than one name more on the list.

> [!QUESTION] You are to design an assistant for customer emails. What do you begin with?
>
> - [ ] With the choice of the vector database
> - [x] With questions: how many, which languages, what is the worst mistake?
> - [ ] With an agent that answers everything by itself
>
> Without this knowledge, every solution is guessed. After that, you begin small, with drafts that a person checks.

> [!QUESTION] What do many candidates neglect?
>
> - [ ] The names of the newest models
> - [ ] The history of AI
> - [x] Normal programming
>
> Most of an AI app is normal code: data, errors, interfaces, tests. That is why it is usually tested before the questions about AI.

**Next:** you have finished [Become a Junior AI Engineer](/series/junior-ai-engineer/). Practise explaining with [the backend interview](/en/career/junior-backend-interview/), or go deeper into the servers behind it with [Become a Junior Backend Developer](/series/junior-backend-developer/).

**Read more:** the free [LLM course](https://huggingface.co/learn/llm-course/chapter1/1) by Hugging Face, if you want to understand the models more deeply.
