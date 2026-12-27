---
title: "Call a Language Model from Your Code"
description: "Ten lines of Python, and your program talks to a language model: with a paid API or for free on your own computer. With roles, conversations, errors and costs."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, llm, python, api]
draft: true
---

In a chat window, **you** type the questions. But what if your program is to sort 500 emails or summarise each new review? Then the program has to ask the question.

That is easier than it sounds. A language model behind an [API](/en/data-engineering/get-data-from-an-api/) is just another server: you send text, and get text back. In this post you build the small file that all the following parts use.

You need [Python environments](/en/programming/python-environments/) and [Get Data from an API](/en/data-engineering/get-data-from-an-api/).

## Two ways

| | Paid API | On your own computer |
|---|---|---|
| Costs | A little per question | Free |
| Quality | Very good | Weaker with small models |
| Your data | Go to the provider | Stay with you |
| You need | An account and a key | About 4 GB of space and 8 GB of memory |

The code is the same for both. In this series, we use the Python package from Anthropic, because the free program **Ollama** understands the same format. OpenAI, Google, Mistral and others have packages of their own. The names differ there, but the ideas do not.

### Way 1: free, with an open model

Install [Ollama](https://ollama.com/download), then load a small model (about 3 GB):

```bash
ollama pull qwen3.5:2b
```

[Run an Open Model](/en/ai/run-an-open-model/) explains it in detail.

### Way 2: with a key

Create an account with the provider, and a key there. **Set a spending limit first**, and top up only a small amount. Then:

```bash
export ANTHROPIC_API_KEY="your-key"
```

> [!WARNING]
> Whoever has the key spends your money. It belongs neither in the code nor in Git, and never in the browser or in an app on the phone. [Settings and Secrets](/en/cloud-devops/settings-and-secrets/) shows where it goes.

## The first call

```bash
pip install anthropic
```

```python title="first.py"
from anthropic import Anthropic

client = Anthropic(base_url="http://localhost:11434", api_key="ollama")

answer = client.messages.create(
    model="qwen3.5:2b",
    max_tokens=1000,
    thinking={"type": "disabled"},
    messages=[{"role": "user", "content": "Explain in one sentence what an API is."}],
)

print(answer.content[0].text)
print(answer.stop_reason, answer.usage.input_tokens, answer.usage.output_tokens)
```

```text
An Application Programming Interface (API) is a set of rules and protocols that allow different software applications to communicate with each other by exchanging data and instructions over the internet or a network.
end_turn 22 36
```

Your answer will be a little different. That is normal: the model chooses among likely words.

For the paid way, only two things change: `client = Anthropic()` finds the key itself, and the model is, for example, `claude-haiku-5-5`, a small and cheap one.

What do the settings mean?

- **`model`:** which one. Look in the list of your provider. The names change several times a year.
- **`max_tokens`:** the longest answer that you allow. A limit for costs, and not a wish for the length.
- **`thinking`:** many newer models can think before they answer. That helps with difficult tasks, but takes time and tokens. For simple ones, we switch it off. Not every model allows this.
- **`messages`:** the conversation.

And in the answer:

- **`content`** is a **list** of blocks, because there can be other things than text.
- **`stop_reason`** says why it stopped. `end_turn`: finished. `max_tokens`: **cut off**.
- **`usage`:** the [tokens](/en/ai/tokens-and-context-windows/) that you pay for.

## Your own small module

You will need this again and again. So put it into a file:

```python title="llm.py"
import os
from anthropic import Anthropic

# Without settings: the free model on your own computer
if os.environ.get("ANTHROPIC_API_KEY"):
    client = Anthropic()
    MODEL = "claude-haiku-5-5"
else:
    client = Anthropic(base_url="http://localhost:11434", api_key="ollama")
    MODEL = "qwen3.5:2b"

def ask(messages, system="You are a helpful assistant.", max_tokens=1000):
    if isinstance(messages, str):
        messages = [{"role": "user", "content": messages}]
    answer = client.messages.create(
        model=MODEL, max_tokens=max_tokens, system=system, messages=messages,
        thinking={"type": "disabled"},
    )
    if answer.stop_reason != "end_turn":
        raise RuntimeError(f"No complete answer: {answer.stop_reason}")
    return "".join(block.text for block in answer.content if block.type == "text")
```

If there is a key, it uses the paid model, otherwise the free one. And if the answer is cut off, there is an error, instead of half a sentence that nobody notices.

There is a new part: **`system`**. These are the instructions of the **developer**, which apply to the whole conversation: who the model should be, how it should answer. The user's question comes in `messages`. Keep the two apart. You will see why in [Prompt Injection](/en/ai/prompt-injection/).

## A conversation

The model remembers **nothing**. If you want a conversation, you have to send everything so far each time:

```python title="chat.py"
from llm import ask

messages = []
for question in ["My name is Amina.", "What is my name?"]:
    messages.append({"role": "user", "content": question})
    reply = ask(messages)
    messages.append({"role": "assistant", "content": reply})
    print("You:  ", question)
    print("Model:", reply)

print("Alone:", ask("What is my name?"))
```

```text
You:   My name is Amina.
Model: Hello Amina! How can I assist you today? Whether you have questions, need help with something creative, or just want to chat, feel free to share!
You:   What is my name?
Model: Your name is **Amina**. It's a lovely choice—does it fit your interests or background well?
Alone: As an AI, I don't have a personal identity or a name in the human sense; however, my name in the context of the system I am part of is **Qwen3.5**. …
```

The last line shows it: without the earlier messages, it does not know Amina.

```mermaid title="The memory is your list"
sequenceDiagram
  participant P as Your program
  participant M as Model
  P->>M: [My name is Amina.]
  M->>P: Hello Amina!
  Note over P: adds both to the list
  P->>M: [My name is Amina., Hello Amina!, What is my name?]
  M->>P: Your name is Amina.
```

## When something goes wrong

A model is a server on the network. It can be slow, overloaded or unreachable:

```python
import anthropic

try:
    print(ask("Hello!"))
except anthropic.AuthenticationError:
    print("The key is wrong or missing.")
except anthropic.RateLimitError:
    print("Too many requests. Wait a little.")
except anthropic.APIConnectionError:
    print("Not reachable. Is Ollama running?")
except anthropic.APIStatusError as error:
    print("The server reported an error:", error.status_code)
```

The package itself already tries again twice for errors that pass. So do **not** write a loop around it. But set a time limit that fits your app: `Anthropic(timeout=30)`. The default is ten minutes, and no visitor waits that long.

## Before you use it for 500 emails

1. Try it with **five**, and read each answer.
2. Add up the tokens and calculate the price for all.
3. Save each result at once, so that after an error you can go on where you stopped.
4. May you send these emails to a provider at all? Names and addresses are personal data. Look at its rules, and leave out what the task does not need.

If you do not need the results at once, many providers offer a **batch** mode at half the price.

## Common mistakes

- **The key in the code.**
- **Not looking at `stop_reason`.** The text ends in the middle, and nobody notices.
- **Expecting a memory.**
- **Calling the model from the browser.** The key would be visible to everybody. The way always goes over your server.
- **Taking the largest model for everything.**

## Summary

- A language model is a server that takes text and returns text.
- With Ollama, it works free of charge on your own computer, with the same code.
- `system` is for your instructions, `messages` for the conversation.
- The memory is a list in your program.
- Check `stop_reason`, catch errors, and set limits for time and money.

## Check yourself

> [!QUESTION] `stop_reason` is `max_tokens`. What has happened?
>
> - [ ] The question was too long
> - [x] The answer was cut off because it reached your limit
> - [ ] Your money is used up
>
> The text ends in the middle. Raise the limit, or ask for a shorter answer. Do not simply go on using half an answer.

> [!QUESTION] Why does the program send the old messages again too?
>
> - [ ] So that the model can improve them
> - [ ] Because the network could lose them
> - [x] Because the model remembers nothing between two calls
>
> Each call begins at zero. The conversation exists only in your list. That is also why long conversations cost more.

> [!QUESTION] Your website is to answer questions with a model. Where does the key go?
>
> - [x] On your server, as a setting
> - [ ] In the JavaScript of the page
> - [ ] In the address of the request
>
> Everybody can read what is in the browser. So the browser asks your server, and only that asks the model.

> [!QUESTION] The provider says "too many requests" for a moment. What do you do in the code?
>
> - [ ] Write a loop that tries as often as possible
> - [x] Nothing special at first, the package tries again itself after a pause
> - [ ] Create a second account
>
> Your own fast loop makes it worse. If the error remains after that, tell the user so, and send fewer requests at once.

**Next:** the same model gives a poor or a good answer, depending on how you ask: [Write Prompts That Work](/en/ai/prompts-that-work/).

**Read more:** the documentation of the [Messages API](https://platform.claude.com/docs/en/api/messages), and those of [OpenAI](https://platform.openai.com/docs/overview) and [Google](https://ai.google.dev/gemini-api/docs).
