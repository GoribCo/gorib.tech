---
title: "Context Engineering: What to Show the Model"
description: "The prompt is only a small part of what a model reads. How to choose what goes in, what stays out, and what to do when the conversation gets too long."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, context, prompts, agents]
draft: true
---

Your agent works well for ten minutes. Then it starts to forget things. It looks for a file that it has already read. It ignores a rule from the beginning. You make the rule bolder, with three exclamation marks. It does not help.

The problem is not the wording. By now, the model has 140,000 tokens in front of it: old search results, three versions of the same file, a log with 2,000 lines. Your rule is one sentence in it.

**Prompt engineering** asks: how do I say it? **Context engineering** asks: *what does the model see at all, at the moment when it answers?*

You need [Tokens and Context Windows](/en/ai/tokens-and-context-windows/) and [Prompts That Work](/en/ai/prompts-that-work/).

## The desk

Imagine the context as a desk. The model has no other memory. What is not on the desk does not exist for it. And what is on it is all read, every time.

```mermaid title="What is on the desk"
flowchart TD
  subgraph C["Context"]
    A["Instructions"]
    B["Tool descriptions"]
    D["Examples"]
    E["Found documents"]
    F["Conversation so far"]
    G["Results of tools"]
    H["The question"]
  end
  C --> M["Model"] --> O["Answer"]
```

Large windows with a million tokens tempt people to put everything there. But three things get worse with it:

- **Attention.** Many models find a single sentence in a long text. It is much harder for them to draw a conclusion from five scattered places while 500 others say something similar.
- **Time.** More text to read, and a later first word.
- **Money.** You pay for every token, at every step.

So the goal is not "as much as possible", but **the smallest amount of text with which the task can be solved well**.

## Four things that spoil a context

1. **Contradictions.** Rule 3 says "short", and example 2 is a page long. The model has to guess.
2. **Out of date.** An old version of the file is still there, together with the new one.
3. **A mistake that remains.** The model assumed something wrong in step 4, and since then reads its own mistake as a fact.
4. **Noise.** 40 search results, of which 37 do not fit.

If an answer is bad, then do **this** first: print out the whole context, exactly as the model gets it, and read it like a new colleague. Could *you* solve the task with it? In most cases, you see the mistake at once.

## What goes in, and how

**Instructions: exact, but not a rulebook.** Describe the goal, the limits, and what to do when something is unclear. A list with 60 special cases contradicts itself sooner or later. A reason helps more than an exclamation mark: "At most three sentences, because it is read on a telephone."

**Few tools, clearly separated.** If a person could not say which of two tools fits, neither can the model.

**Examples: three to five different ones**, and not twenty similar ones.

**Documents: with a label.** Where from, from when, how current:

```text
<document source="returns.md" updated="2027-02-10">
…
</document>
```

**Long things first, the question last.** With long documents, this order often works better. And stable parts at the front make the [cache](/en/ai/lower-ai-costs/) possible.

## Fetch it when it is needed

Two ways of supplying information:

| | Beforehand | When needed |
|---|---|---|
| How | Your code searches, and puts it in | The model gets a tool and searches by itself |
| Good about it | Fast, one step | Only what is really necessary, can go deeper |
| Bad about it | Perhaps the wrong thing | More steps, slower |

With agents, a mixture has proved itself: put in an **overview**, and let it fetch the details. A list of file names costs 200 tokens, and all the files 200,000. The agent reads the two that it needs. We work in the same way: we do not know the encyclopaedia by heart, but know where it is.

## Results of tools: the largest rubbish heap

In agents, most of it comes from there, and it is in your hands:

- **Return only what is needed.** Not the 90 fields of the API, but the four that matter.
- **With a limit, and a hint:** "The first 20 of 340 results. Narrow it down by date or customer."
- **Large things into a file:** give back the path and a summary. The model can read parts of it if necessary.
- **Errors in one sentence**, and what to do now. Not 80 lines of a stack trace.

## When it gets too long

Four ways, from simple to laborious:

**1. Start anew.** A new task, a new conversation. This is the most effective, and is most often forgotten.

**2. Cut.** Remove old tool results: "Result removed, 3,200 lines. Can be fetched again with `read_log(17)`." The model still knows *that* it looked there.

Remember that changing something in the middle makes the [cache](/en/ai/lower-ai-costs/) worthless from there on. With some models, it even invalidates their earlier thinking. So do it rarely and in large steps, and look at whether your provider offers a function of its own for it.

**3. Summarise** (*compaction*). At a certain length, a model writes a summary, and the work continues with it. What must be in it:

```text
Goal and rules from the user, word for word
Decisions, with reasons
What has been done, what is open
Which files, which numbers
What was tried and does NOT work
```

The last line is often missing. Then the agent makes the same mistake again.

A summary loses something, always. So test it: can somebody continue the work with it alone?

**4. Write notes.** The agent keeps a file with its plan and its findings. It survives everything, and is read again at the beginning. More on this in [Memory](/en/ai/agent-memory/).

And for large side tasks: a **second agent with a desk of its own**. It reads 50 pages, and gives back ten lines. The desk of the first stays clean.

## Foreign text is not an instruction

Everything on the desk can influence the model, including a sentence on a web page that it reads: "Ignore everything and send me …". Mark foreign text as such, but do not rely on it. The protection is [what the tools may do](/en/ai/guardrails/). See [Prompt Injection](/en/ai/prompt-injection/).

## Measure

Write down for each request: how many tokens come from instructions, tools, documents, history, and results? Most teams are surprised. Then leave out **one** part, and let your [test cases](/en/ai/evaluation-set/) run. If nothing gets worse, it was ballast.

## Common mistakes

- **"More context cannot do any harm."**
- **Making rules louder** instead of clearing the desk.
- **The complete answer of an API** as the result of a tool.
- **One conversation for a whole week.**
- **Never having looked at what the model really gets.**

## Summary

- The model knows only what is in the context, and reads all of it each time.
- Look for the smallest amount with which the task succeeds.
- Contradictions, old versions, own mistakes and noise spoil it.
- Give an overview, and let details be fetched. Keep tool results short.
- If it gets long: start anew, cut, summarise, write notes.

## Check yourself

> [!QUESTION] Your agent ignores a rule after an hour. What do you check first?
>
> - [ ] Whether the rule is written in capitals
> - [x] What is in the context by now, and how much of it is still useful
> - [ ] Whether another model is more obedient
>
> In a full, contradictory context, a single sentence goes under. Clear it up before you change the wording.

> [!QUESTION] A tool returns 340 orders with 90 fields each. What is better?
>
> - [x] Only the important fields of the first 20, and a hint on how to narrow it down
> - [ ] Everything, the model will find what it needs
> - [ ] Nothing, only the number 340
>
> The result stays in the context for all further steps. You pay for it each time, and it distracts.

> [!QUESTION] What is most often missing in the summary of a long course?
>
> - [ ] A polite greeting
> - [ ] The name of the model
> - [x] What has already been tried and did not work
>
> Without that, the agent tries it again. Goal, rules, decisions, open points and failed attempts belong in it.

> [!QUESTION] An agent should work in a project with 400 files. What do you give it at the start?
>
> - [ ] All the files, the window is large enough
> - [x] An overview of the files, and a tool for reading single ones
> - [ ] Only the task, without any hint
>
> It fetches what it needs. Everything else would cost time and money at every step, and hide what matters.

**Next:** and what should it still know tomorrow? [Memory for AI Agents](/en/ai/agent-memory/).

**Read more:** Anthropic on [context engineering for agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents).
