---
title: "Learning with AI Assistants Without Skipping the Learning"
description: "An assistant can explain, ask and check, or it can do your thinking for you. What two studies found, and simple rules that keep the learning in your head."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [ai, learning, programming, beginners]
draft: true
---

You are stuck on an exercise. You copy it into an AI assistant, get a perfect solution, paste it, and it works. That feels good. The next day, you sit in front of an empty file and cannot write the first line.

The assistant did the exercise. You watched. It is like sending somebody else to the gym.

That does not mean that you should stay away from these tools. You will use them at work, and they can be a patient teacher at any hour, in your language. It depends on **what you ask for**. This post shows how to use them so that something stays in your head.

## What research has found

Two studies, both with real people who were divided into groups at random:

- **Mathematics at school.** Almost a thousand pupils in Turkey practised with an AI chat, with an AI tutor that gave hints instead of answers, or without AI. In the exam without help, those with the normal chat did **17% worse** than those who never had one. With the tutor that gave hints, this harm largely disappeared. ([Bastani and others, PNAS, 2025](https://www.pnas.org/doi/10.1073/pnas.2422633122))
- **Developers and a new library.** Those who worked with AI help understood the new library less well afterwards, and were weaker at reading code and finding mistakes. On average, they were not clearly faster either. But some ways of using the AI kept the learning: those in which people went on **thinking for themselves**. ([Shen and Tamkin, 2026](https://arxiv.org/abs/2601.20245))

Two studies are not the last word. They looked at certain tasks, and the tools keep changing. But both point in the same direction: it is not the tool that decides, but whether you do the thinking.

## Why it is so tempting

When you read a good solution, you understand it. And understanding feels like being able to do it. But these are two different things. You understand a song when you hear it, and still you cannot play it.

You learn when you try to get something **out of** your head, fail, and try again. The unpleasant feeling of being stuck is not a sign that something is wrong. It is the training.

## Ask for help, not for the solution

The difference is in the question:

| Instead of | Ask |
|---|---|
| "Write the code for this exercise." | "Give me a hint for the next step, but no code." |
| "Repair this." | "What could this error mean? Name three possible causes. I will check them." |
| "Explain recursion." | "Here is how I understand recursion: … What is wrong or missing?" |
| "Is this good?" | "Which cases have I not thought of?" |
| "Make it better." | "Name one thing that is hard to read, and let me repair it." |

You can agree on the rules at the beginning:

```text
I am learning to program and want to solve this myself.
Do not write the solution. Ask me questions, and give me
small hints, one at a time. If I am wrong, tell me where
to look, but not what to write.
```

Assistants are made to be helpful, so sometimes they give away the solution anyway. Then remind them, or close the window for a while.

## A way of working

```mermaid title="You first, then the assistant"
flowchart LR
  A["Try it alone<br/>for 20 minutes"] --> B["Write down where<br/>you are stuck"]
  B --> C["Ask for<br/>one hint"]
  C --> D["Go on alone"]
  D -->|stuck again| B
  D -->|it works| E["Let it review<br/>your code"]
  E --> F["Next day: again<br/>without help"]
```

1. **First alone.** 20 minutes are a good start. Often you solve it yourself.
2. **Say where you are stuck.** "It does not work" is not a question. "I can find the longest word, but not when the sentence is empty" is one. While writing it down, many people see the answer.
3. **One hint, then alone again.**
4. **When it works, let it look at your code.** This is where assistants are really strong: "What would an experienced developer do differently, and why?"
5. **The next day, write it again** from an empty file. If you can do it, it is yours.

## If you did take the solution

It happens to everybody. Then get at least something out of it:

- **Explain each line** aloud. Ask about what you cannot explain.
- **Change something**, for example another output, and guess before what will happen.
- **Close it and write it again**, without looking.

A simple rule for your projects: **do not save any code that you could not explain to somebody.**

## It can be wrong, and it sounds the same

A language model writes what **probably** comes next. It has no feeling for whether it is right. ([How AI Chatbots Work](/en/ai/how-language-models-work/) shows why.) So it can invent a function that does not exist, or describe an old version, in the same friendly and certain tone.

Beginners are hit hardest by this, because they cannot see it. So:

- **Run the code.** Do not trust the text around it.
- **Look up functions in the official documentation**, such as MDN. This is a skill that you need anyway.
- **Ask for the reason.** "Why is this right?" sometimes brings the mistake to light. But an answer to "Are you sure?" proves nothing. It may change a right answer just to please you.
- **Check packages** before you install them. A name that sounds good may not exist, or may belong to somebody with bad intentions.

## What does not belong in there

- **Passwords and keys**, also not "just to show the error".
- **Other people's data**, such as names and addresses of customers.
- **Code from your work**, unless your employer allows this tool.
- **Exams and homework**, if the rules forbid it. If it is allowed, say that you used it.

## When you may let it write

Learning is not the only goal in life. Let the assistant write when you

- could do it yourself, and only want to save time,
- need something once that has nothing to do with what you are learning,
- want to see several ways to compare them with **your** finished solution.

What you want to be good at, do yourself. The rest you may hand over. This border moves as you get better.

And learn to **read** code. The more code machines write, the more important it is that somebody can judge it. You can only judge what you understand.

## Common mistakes

- **Asking at once**, before you have tried anything.
- **Mistaking understanding for being able.** The empty file is the honest test.
- **Asking the assistant to repair its own mistake ten times.** After the second time, stop and find the cause yourself, with [the method for bugs](/en/programming/errors-and-debugging/).
- **Avoiding people.** A colleague or a learning group sees where **you** are, and not only your question.
- **Feeling guilty.** Using a tool is not cheating. Only make sure that you grow with it.

## Summary

- If the assistant does the thinking, you learn less. If it helps you think, it can be a good teacher.
- Try alone first, then ask for one hint.
- Let it review your finished code.
- Check what it says. It sounds certain, also when it is wrong.
- Do not save code that you cannot explain.

## Check yourself

> [!QUESTION] You have been stuck for half an hour. Which question helps you learn the most?
>
> - [ ] "Write the solution, and I will read it carefully."
> - [x] "This is my idea, and here I am stuck. Give me one hint."
> - [ ] "Is this exercise important?"
>
> With a hint, the next step stays yours. Reading a solution feels like learning, but usually less of it stays.

> [!QUESTION] The assistant gives you code with a function that you have never seen. What do you do?
>
> - [ ] Trust it, because the explanation is very clear
> - [ ] Ask it whether it is sure
> - [x] Run the code, and look up the function in the official documentation
>
> Models can invent functions, and sound just as certain. The question "are you sure?" does not test anything.

> [!QUESTION] How do you find out whether you have really learned something?
>
> - [x] Write it again the next day from an empty file
> - [ ] Read the solution once more
> - [ ] Ask the assistant for a summary
>
> Only when you get it out of your own head do you see what is there. Reading again mostly creates a feeling of knowing.

> [!QUESTION] What did both studies have in common?
>
> - [ ] AI always harms learning
> - [ ] AI makes everybody faster
> - [x] It depends on whether people keep thinking for themselves
>
> Hints instead of answers, and staying active, largely kept the learning. Handing over the whole task did not.

**Next:** you have finished [Learn to Program](/series/learn-to-program/). Now choose a direction: pages that people see, with [Become a Junior Frontend Developer](/series/junior-frontend-developer/), or what happens behind them, with [Become a Junior Backend Developer](/series/junior-backend-developer/).

**Read more:** the two studies above. Their summaries are short and free to read.
