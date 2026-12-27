---
title: "Build an Agent Loop from Scratch"
description: "An agent is a loop of about 30 lines. Build it without a framework, watch every step, and add the five things that keep it from running wild."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, agents, python, tools]
draft: true
---

You install a framework for agents. There are chains, graphs, nodes, crews. After two hours, the example runs. Then something goes wrong, and you search through six layers for the place where the model is actually asked.

Under each of these layers is the same loop. It has about 30 lines. Write it once yourself, and afterwards no framework can frighten you any more.

You need [Tool Use](/en/ai/tool-use/), from which the two tools come, and [Workflow or Agent](/en/ai/workflow-or-agent/), so that you know when you need this at all.

## The idea

```mermaid title="Until the model says that it is finished"
flowchart TD
  A["Task"] --> B["Ask the model"]
  B --> C{"Does it want<br/>a tool?"}
  C -- "yes" --> D["Run it"] --> E["Result into<br/>the history"] --> B
  C -- "no" --> F["Answer"]
  B -. "too many steps" .-> X["Stop"]
```

## The loop

```python title="agent.py"
import json, sys
from llm import client, MODEL
from tools import TOOLS, FUNCTIONS

SYSTEM = """You help customers of a small shop. Use the tools for facts about orders.
If a tool reports an error, tell the customer in simple words what you need. Answer in at most two sentences."""

def run(question, user, max_steps=6, log=print):
    messages = [{"role": "user", "content": question}]
    for step in range(1, max_steps + 1):
        answer = client.messages.create(
            model=MODEL, max_tokens=1000, system=SYSTEM, tools=TOOLS, messages=messages)
        messages.append({"role": "assistant", "content": answer.content})

        if answer.stop_reason == "end_turn":
            return "".join(b.text for b in answer.content if b.type == "text")
        if answer.stop_reason != "tool_use":
            raise RuntimeError(f"stopped early: {answer.stop_reason}")

        results = []
        for call in answer.content:
            if call.type != "tool_use": continue
            try:
                output, error = FUNCTIONS[call.name](user=user, **call.input), False
            except Exception as problem:
                output, error = str(problem), True
            log(f"  {step}. {call.name}({call.input}) -> {output}")
            results.append({"type": "tool_result", "tool_use_id": call.id,
                            "content": json.dumps(output), "is_error": error})
        messages.append({"role": "user", "content": results})
    raise RuntimeError(f"not finished after {max_steps} steps")

if __name__ == "__main__":
    for question in sys.argv[1:]:
        print("Q:", question)
        print("A:", run(question, user="amina"))
```

(`llm.py` with `client` and `MODEL` is from [Call a Language Model](/en/ai/call-a-language-model/), and `tools.py` from the post on tools.)

Step by step:

1. **`messages` is everything the model knows.** It has no memory. At each step, it gets the whole history again.
2. **The answer goes into the history as it is**, with all of its blocks. Do not only take out the text: the tool calls, and with some models their thinking, must be there unchanged.
3. **`stop_reason`** decides. Finished, a tool, or something unexpected. For the third case, stop, and do not go on with a half answer.
4. **Several calls** can come at once. Every one needs a result with its `id`, and all the results go into **one** message.
5. **Errors go to the model.** `is_error` tells it that something did not work. It can then try something else or ask.
6. **`user` comes from us.** The model never sees it.

## Watch it

```text
$ python agent.py "Can I still send back order 4711?"
Q: Can I still send back order 4711?
  1. return_deadline({'order_id': '4711'}) -> 21 days left
A: Yes, you can still send back order 4711. There are 21 days left to submit the return.
```

The line in the middle is the most important of the whole program. **Never build an agent whose steps you cannot see.** If it gives a wrong answer, you find out here whether it chose the wrong tool, the tool returned something wrong, or it misread the right result.

## Five things for real use

**1. Limits.** `max_steps` is the first. Add time and money:

```python
if time.monotonic() - started > 120 or spent > 0.50:
    raise RuntimeError("limit reached")
```

When the limit is reached, what then? A plain error is seldom good for the user. Better: tell the model in a last call **without tools** to summarise what it has found so far and what is open.

**2. Notice when it goes round in circles.** If the same tool is called three times with the same input, there will be nothing new the fourth time. Return: "You have already done that, with this result. Try something else, or say what is missing."

**3. Repeat only what may be repeated.** If the model API is overloaded, wait and try again ([Backoff](/en/backend/timeouts-retries-backoff/)). The official packages do this by themselves. But do not repeat a tool that has paid out money.

**4. In parallel.** If three calls come that only read, run them at the same time. With changing ones, one after the other.

**5. Save the state.** For long tasks, write `messages` to a database after each step. After a crash, you continue, instead of beginning again. The same mechanism lets the agent **wait** for the [approval](/en/ai/guardrails/) of a person, for a day if necessary.

## How do you know that it is good?

A demonstration proves nothing. The same question can go another way the next time. So:

- **20 to 50 tasks** whose result can be checked: "At the end, order 4711 has the status *returned*, and no other order has been changed."
- Check the **result**, and not the way. There are often several good ones.
- Let each task run **three times or more**. "Works in 7 of 10 cases" is the honest number.
- Note the number of steps and the costs too. An agent that finds the right answer after 40 steps is not finished.

In the [post on tools](/en/ai/tool-use/), you saw a question at which our small model failed: it skipped a tool, and guessed. Precisely such cases belong in this list.

## Do I then need a framework?

Your own loop is enough for astonishingly much. The SDKs of the providers also bring one along (a *tool runner*), in which you only supply the functions.

A framework pays off when you need what it does really well: saving states, waiting for people, complicated branches, monitoring. Ask three questions beforehand:

1. Can I see exactly what is sent to the model?
2. Can I replace a part when it does not fit?
3. What do I do if it is no longer maintained in a year?

And there are finished harnesses for agents that work with files and a terminal. They bring tools, rights and long histories along. If your task is of this kind, do not build that anew.

## Common mistakes

- **No maximum of steps.**
- **Only storing the text of the answer**, and losing the tool calls.
- **Catching an error and stopping silently**, instead of telling the model.
- **30 tools from the start.**
- **Testing by watching**, instead of with tasks and a result.

## Summary

- An agent is a loop: ask, run the tool, result into the history, ask again.
- `stop_reason` determines how it goes on. The unexpected stops it.
- Show every step. Without that, you cannot improve anything.
- Limits for steps, time and money, a brake against circles, and a saved state.
- Measure results over several runs.

## Check yourself

> [!QUESTION] Why does the whole answer of the model belong in the history, and not only its text?
>
> - [ ] So that the file becomes larger
> - [ ] Because the text could contain mistakes
> - [x] Because the tool results refer to the calls that are in it
>
> A result without the matching call is invalid, and the model does not know what it asked for.

> [!QUESTION] A tool throws an error. What does the loop do?
>
> - [x] It gives the message to the model as a result, marked as an error
> - [ ] It ends the program
> - [ ] It pretends that the result is empty
>
> The model can react: ask for the right number, or try another tool. An empty result invites it to invent something.

> [!QUESTION] The agent calls `find_order("4711")` for the fourth time in a row. What is a sensible reaction?
>
> - [ ] Let it, the maximum of steps will help
> - [x] Tell it that the result is already there, and that it should do something else
> - [ ] Delete the order
>
> Each round costs time and money, and brings nothing new. A short hint often gets it out of the circle.

> [!QUESTION] How do you find out whether a change has made the agent better?
>
> - [ ] Ask one question and look at the answer
> - [ ] Ask the agent whether it is better
> - [x] Let 30 tasks run several times, and count how often the result is right
>
> The way is different each time. Only many runs with a checkable result show whether it was more than chance.

**Next:** everybody builds the same connections anew. There is a standard for this: [Model Context Protocol](/en/ai/mcp/).

**Read more:** in [Context Engineering](/en/ai/context-engineering/), you learn what to do when `messages` becomes too long.
