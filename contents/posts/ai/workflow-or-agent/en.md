---
title: "Workflow or Agent: How to Choose"
description: "Not everything that uses AI needs an agent. Five simple patterns that solve most tasks, four questions before you build an agent, and what the freedom really costs."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, agents, workflow, architecture]
draft: true
---

"We're building an agent that answers support emails." After three months, the agent does: read the email, find the category, look up the order, write an answer. Always these four steps, always in this order. Sometimes it forgets one. Sometimes it takes nine.

It would have been a program with 40 lines and two model calls. It would have been cheaper and faster, and one could have tested it.

"Agent" is one of the most used words of these years. This post helps you to recognise when you need one, and above all when you do not.

You need [Call a Language Model](/en/ai/call-a-language-model/) and [Structured Output](/en/ai/structured-output/).

## The difference in one sentence

- **Workflow:** *your code* decides what comes next. The model does single steps.
- **Agent:** *the model* decides what comes next, with [tools](/en/ai/tool-use/), in a loop, until it regards the task as finished.

```mermaid title="Who decides about the next step?"
flowchart LR
  subgraph W["Workflow"]
    A1["Step 1"] --> A2["Step 2"] --> A3["Step 3"]
  end
  subgraph G["Agent"]
    B1["Model"] -- "calls" --> B2["Tool"]
    B2 -- "result" --> B1
    B1 -- "finished" --> B3["Answer"]
  end
```

Neither is "better". An agent can solve tasks whose way nobody knows beforehand. In return, you give up control: number of steps, costs, time, and the way are different each time.

## Begin even simpler

Before both of them comes the question: is **one** call enough? With a good prompt, some examples and the right information, surprisingly often yes. Only when you have [measured](/en/ai/evaluation-set/) that it is not enough does the next level follow.

## Five patterns for workflows

These cover most of what companies really build.

**1. Chain.** The output of one step is the input of the next. In between, your code can check.

> Write an outline → *check: are all the points in it?* → write the text → translate

**2. Router.** First sort, then handle it differently.

> Email → category → refund: rules and form / technical: RAG / angry: a person

It lets you use a small, cheap model for simple things, and a large one for difficult ones.

**3. In parallel.** Several calls at the same time: either divided (each checks one chapter), or the same question several times, with a vote. It is fast, because the waiting overlaps.

**4. Conductor and workers.** One model divides the task, others work on the parts, and one puts it together. Useful when the number of parts depends on the input: "Change this in all the files that need it."

**5. Write and check.** One writes, and another criticises by fixed criteria, until it is good, at most three times. It helps where one can say clearly what is missing.

As code, a router is nothing mysterious:

```python
category = ask(f"One word: refund, technical or other.\n\n{email}").strip().lower()

if category == "refund":
    answer = refund_answer(find_order(customer), email)
elif category == "technical":
    answer = rag_answer(email)
else:
    answer = forward_to_person(email)
```

You can test each part alone. You can read what happened in the log. And if the category is wrong, you know exactly where to look.

## When an agent?

Four questions. If you answer one of them with "no", stay with the workflow:

1. **Is the way unknown?** Could you not draw it beforehand? Finding a bug in foreign code: yes. Reading an invoice: no.
2. **Is it worth it?** An agent often needs ten to a hundred times as many tokens as a single call.
3. **Can the model do it?** Try the most difficult step alone, by hand. If it fails there, a loop does not help.
4. **Can one notice mistakes and undo them?** Code has tests and Git. A sent email has nothing.

The fourth is the most important. That is why agents were first successful in **programming**: there, the world says at once whether something works. The tests are red or green.

| Task | Take |
|---|---|
| Read an invoice, fill in fields | One call with a fixed form |
| Answer frequent questions | RAG |
| Sort support emails and suggest an answer | Workflow (router) |
| Translate 500 product texts | Workflow (in parallel), as a batch |
| Repair a bug in a repository | Agent |
| Research a question from many sources | Agent |
| Pay out money | A form, with a person |

## What does the freedom cost?

A simple calculation. A task needs ten steps, and each succeeds with 95 %:

```text
0.95 ^ 10 = 0.60
```

Only 60 % arrive without a mistake, if nobody notices and corrects anything on the way. With 99 % per step, it is 90 %. From this follow three things: **few steps**, **checks in between**, and tools that report clear errors, so that the model can correct itself.

And the tokens: at each step, the model reads the **whole** course so far. Ten steps do not cost ten times as much as one, but many times more, unless you use a [cache](/en/ai/lower-ai-costs/).

## The mixture

In practice, the best solution is often a workflow with **one** small agent inside:

> Fixed: check who is asking, load the order → **agent, at most 6 steps**: find out what happened, with three tools that only read → fixed: check the suggestion against the rules → a person approves it

The fixed parts take care of what always has to be right. The agent gets a small field with a fence.

And several agents that talk to each other? They cost much more, and it becomes hard to find out who made the mistake. They pay off when the parts are truly independent, such as five searches at the same time. Begin with one.

## Before you build one

- **Limits:** a maximum of steps, tokens, time and money.
- **Tools with few rights.** Reading is free, and writing needs [approval](/en/ai/guardrails/).
- **[Record every step](/en/ai/trace-ai-apps/).** Without that, you cannot explain anything.
- **30 real tasks** with a way of checking the result. Before the first version, and not after it.

A framework is not necessary for this. The loop itself is [about 30 lines](/en/ai/agent-loop/). Write it once yourself. After that, you can judge what a framework does for you, and what it hides.

## Common mistakes

- **An agent for a way that is always the same.**
- **Giving everything to the model**, including what a line of code does with certainty: adding up, comparing dates, checking rights.
- **Many agents at the first attempt.**
- **No maximum of steps.** Then it runs all night.
- **A demonstration that worked three times** as proof.

## Summary

- In a workflow, your code decides about the next step, and in an agent the model does.
- First one good call, then a workflow, and only then an agent.
- Chain, router, parallel, conductor, write and check: these solve most tasks.
- An agent is worth it when the way is unknown, the value high, and mistakes can be noticed.
- Mistakes multiply with the number of steps. Limit them, and check in between.

## Check yourself

> [!QUESTION] Every invoice goes through the same three steps: read, check, book. What do you build?
>
> - [x] A workflow, because the way is known
> - [ ] An agent with three tools
> - [ ] Three agents that talk to each other
>
> If you can draw the way, write it as code. The model only does the reading, and the rest is done exactly and cheaply by your program.

> [!QUESTION] Each of 20 steps succeeds with 95 %. How many tasks end without a mistake, if nobody corrects anything?
>
> - [ ] About 95 %
> - [ ] About 75 %
> - [x] About 36 %
>
> 0.95 to the power of 20 is about 0.36. That is why long chains need checks and few steps.

> [!QUESTION] Why do agents work well in programming?
>
> - [ ] Because code is short
> - [x] Because tests show at once whether something is right, and changes can be undone
> - [ ] Because models have only read code
>
> The world gives an answer to every step. Where this is missing, an agent does not notice its mistakes.

> [!QUESTION] A single call with a good prompt solves 97 % of your cases, and that is enough. What now?
>
> - [ ] Build an agent all the same, for the future
> - [x] Stay with it, and watch the quality
> - [ ] Switch to several models
>
> The simplest solution that suffices is the best one: cheap, fast, and easy to understand. You can still extend it later.

**Next:** you have a good reason for an agent. So [build the loop yourself](/en/ai/agent-loop/).

**Read more:** Anthropic's article on [building effective agents](https://www.anthropic.com/engineering/building-effective-agents), from which many of these patterns got their names.
