---
title: "Structured Output: Get Data Instead of Prose"
description: "Your program needs fields, not friendly sentences. Give the model a schema, check what comes back, and notice values that were invented."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ai, llm, json, pydantic]
draft: true
---

A customer writes an email. Your program needs four things from it: name, topic, order number, urgent or not. A language model can read that. But it answers with "Of course! Here is the information you asked for: …", and your program cannot do anything with it.

You need **data**, always with the same fields. In this post, you get them, and also learn why a perfect form does not mean that the content is right.

You need `llm.py` from [Call a Language Model](/en/ai/call-a-language-model/) and [Python Basics](/en/programming/python-basics/).

## Asking politely is not enough

The first idea: "Answer as JSON". The same prompt, twice in a row, with a small open model:

```json
{
  "name": "Amina Rahman",
  "topic": "Order status - delayed delivery",
  "orderNumber": "7012",
  "isUrgent": true
}
```

```json
[
  {
    "name": "Amina Rahman",
    "topic": "Missing delivery (Order 7012)",
    "order_number": "7012",
    "urgent": true
  }
]
```

Both are JSON. But once the field is called `orderNumber`, and once `order_number`. Once it is an object, and once a list. The topic is free text. And around it, there were also three backticks, which `json.loads` does not understand. Your program would work on Monday and crash on Tuesday.

## Give it a schema

A **schema** describes exactly which fields there are and which values are allowed. Many providers and programs can force the model to keep to it: at each step, only pieces that fit the schema may be chosen.

In Python, you describe it with a class from **Pydantic**:

```bash
pip install ollama pydantic
```

```python title="local.py"
from typing import Literal
from ollama import chat
from pydantic import BaseModel

class Request(BaseModel):
    name: str | None
    topic: Literal["delivery", "payment", "account", "other"]
    order_number: int | None
    urgent: bool

def read(mail):
    response = chat(
        model="qwen3.5:2b", think=False, format=Request.model_json_schema(),
        messages=[{"role": "user", "content":
            "Fill in the fields from this email. Use null if something is not mentioned.\n\n"
            f"<email>\n{mail}\n</email>"}],
    )
    return Request.model_validate_json(response.message.content)

mails = [
    """Hello, this is Amina Rahman. My order 7012 should have arrived on Monday.
I need it for a wedding tomorrow! Where is it?""",
    "Hi, do you also sell green lamps? Tom",
]
for mail in mails:
    request = read(mail)
    print(request)
    if request.order_number and str(request.order_number) not in mail:
        print("  -> this order number is not in the email!")
```

```text
name='Amina Rahman' topic='delivery' order_number=7012 urgent=True
name=None topic='payment' order_number=None urgent=False
```

- **`Literal[...]`** allows only these four topics. A fifth cannot appear.
- **`int | None`** means: a whole number, or nothing.
- **`format=`** gives the schema to the model.
- **`model_validate_json`** checks the answer and makes a real Python object out of it. If something does not fit, there is an error.

Now `request.topic` always works. You can sort, count and save it.

### The same with a paid API

```python title="paid.py"
from anthropic import Anthropic
from local import Request, mails

answer = Anthropic().messages.parse(
    model="claude-haiku-5-5",
    max_tokens=1000,
    messages=[{"role": "user", "content": f"Fill in the fields.\n\n<email>\n{mails[0]}\n</email>"}],
    output_format=Request,
)
if answer.stop_reason == "end_turn":
    print(answer.parsed_output)
```

Here you give the class directly. Other providers have the same under names such as "structured outputs" or "JSON schema".

> [!NOTE]
> At the end of 2026, Ollama ignores the schema if you call it with the Anthropic package. Therefore the local example uses the package `ollama`. This is typical: "compatible" rarely means "everything". So always test whether a setting really has an effect.

## Right form, wrong content

Look at the second line of the result again. Tom asked: "Do you also sell green lamps?" The model says `payment`. The form is perfect, and the content is wrong.

It gets worse. With a slightly different prompt, the same model gave this for Tom's email:

```text
{"name": "Tom", "topic": "account", "order_number": 1234567890, "urgent": false}
```

There is no order number in it. The model has **invented** one, although `null` was allowed. If your program now looks up order 1234567890, or deletes it, you have a problem.

A schema guarantees the form. It never guarantees the truth. So check what can be checked:

```mermaid title="Two checks, two questions"
flowchart LR
  A["Email"] --> B["Model<br/>with schema"]
  B --> C{"Form right?"}
  C -->|no| X["Again, or<br/>to a person"]
  C -->|yes| D{"Can it be true?"}
  D -->|no| X
  D -->|yes| E["Use it"]
```

- **Does the value appear in the text?** `str(request.order_number) in mail` is one line, and would have caught this mistake.
- **Does it exist in the database?** Is there an order 7012, and does it belong to this customer?
- **Is it possible?** An invoice from the year 2087 is not.

What does not pass goes to a person. That is not a defeat. If 80 % run by themselves, much is gained.

## Build good schemas

- **Allow "nothing".** Without `| None`, the model **must** write something, and so it invents.
- **Always offer `other`** in a list of choices.
- **Clear names.** `delivery_date` is better than `date`. The names are part of the instruction.
- **Descriptions**, if the name is not enough: `Field(description="as written in the email, without spaces")`.
- **Few fields, and flat.** Six simple ones work better than a tree with five levels.
- **Let it give the reason first.** A field `reason` **before** `topic` lets the model consider before it decides. It writes from top to bottom.
- **Ask for the place.** A field `quote` with the exact words from the text makes checking easy: is it really in there?

## When something fails

Even with a schema, there are three cases for which your code needs an answer:

1. **Cut off.** The limit was reached in the middle of the JSON. Look at `stop_reason`.
2. **Refused.** The model does not want to work on the text.
3. **The check fails.** Try once more, and give the error along. If it fails again, give it to a person. Do not try for ever.

## What is it good for?

- Read invoices, applications and forms.
- Sort messages and send them to the right place.
- Turn free text into search filters: "a cheap flat with a balcony near the river".
- Decide which function should be called next. This is how **agents** work, which you will meet at the next level.

And for what not? If the text already has a fixed form, such as a CSV or a page that always looks the same, read it with normal code. That is faster, free, and always right.

## Common mistakes

- **Searching for JSON in the text with tricks**, instead of using a schema.
- **Trusting the content** because the form is right.
- **Not allowing empty fields.**
- **Letting the model calculate.** Let it read the single amounts, and add them up yourself.
- **Not testing it with strange emails**: empty, in another language, two orders at once.

## Summary

- "Answer as JSON" gives a different form each time. A schema gives a fixed one.
- Pydantic describes the fields and checks the answer.
- The form is guaranteed, and the content is not.
- Compare the values with the text and with your data.
- Offer "nothing" and "other", so that the model does not have to invent.

## Check yourself

> [!QUESTION] The answer fits the schema perfectly. What do you know then?
>
> - [x] That the fields and types are right
> - [ ] That the values are right
> - [ ] That the email was understood
>
> `order_number: 1234567890` is a valid number and still invented. For the content, you need checks of your own.

> [!QUESTION] Why do you allow `None` for the order number?
>
> - [ ] Because numbers can be too long
> - [x] So that the model can say that there is none
> - [ ] Because Pydantic needs it
>
> If a number is required, it has to write one. The permission helps, but it is no guarantee, so check it anyway.

> [!QUESTION] An invoice has 12 items. You need the total. How do you do it?
>
> - [ ] The model gives only the total
> - [ ] The model adds up three times, and you take the average
> - [x] The model reads the items, and your code adds them up
>
> Models are unreliable at calculating. If you also read the printed total, you can compare both and notice mistakes.

> [!QUESTION] The check fails for the second time. What now?
>
> - [ ] Try on until it fits
> - [ ] Save it anyway
> - [x] Give it to a person
>
> Some texts are simply unclear. Trying for ever costs money, and a wrong value causes more work later than a short look now.

**Next:** when people read the answer, they do not like to wait: [Stream Answers to Your User](/en/ai/stream-answers/).

**Read more:** Ollama on [structured outputs](https://docs.ollama.com/capabilities/structured-outputs), Anthropic on [the same](https://platform.claude.com/docs/en/build-with-claude/structured-outputs), and the [documentation of Pydantic](https://docs.pydantic.dev/latest/).
