---
title: "Trace and Monitor AI Apps"
description: "All requests return 200, and the answers are wrong all the same. What to record for every step, which numbers to watch, and how a trace showed us a mistake in our own example."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, observability, monitoring, operations]
draft: true
---

The dashboard is green. No errors, normal response times. And in the support inbox: "Your assistant says it cannot find my order, but it is there!"

With a normal app, an error is an exception with a line number. An AI app does not crash. It answers in a friendly way, in good English, and wrongly. And if you ask it again, it says something else. To find out what happened, you have to have **recorded** it.

You need the basics from [Observability](/en/backend/observability/): a **trace** is the story of one request, and it consists of steps (*spans*).

## What do you record?

For every step, everything that you need to **repeat** it:

| Step | What to record |
|---|---|
| Request | Id, user (as an id, not a name), time, version of the app |
| Search | The question, which pieces were found, with their scores |
| Model | Model, version of the prompt, the **complete** input and output, tokens, time, `stop_reason` |
| Tool | Name, parameters, result, errors |
| End | Answer, total costs, and later: did the user react? |

The full input is the most important thing. In most cases, the model did not make a mistake with good information. It got **bad** information.

```mermaid title="One request, five steps"
flowchart LR
  A["Question"] --> B["Search<br/>40 ms"] --> C["Model<br/>1.2 s"] --> D["Tool:<br/>find_order<br/>15 ms"] --> E["Model<br/>1.6 s"] --> F["Check<br/>2 ms"] --> G["Answer"]
```

## Build it yourself

```python title="trace.py"
import json, time, uuid
from contextlib import contextmanager

PRICE = {"claude-haiku-5-5": (0.10, 0.50)}      # dollars per million tokens

class Trace:
    """One line per step, in a file that every program can read."""
    def __init__(self, name, file="traces.jsonl", **about):
        self.id, self.name, self.file, self.about = uuid.uuid4().hex[:12], name, file, about

    @contextmanager
    def step(self, kind, **data):
        record = {"trace": self.id, "name": self.name, **self.about, "kind": kind, **data}
        start = time.perf_counter()
        try:
            yield record
        except Exception as error:
            record["error"] = f"{type(error).__name__}: {error}"
            raise
        finally:
            record["ms"] = round((time.perf_counter() - start) * 1000)
            with open(self.file, "a") as out:
                out.write(json.dumps(record, ensure_ascii=False) + "\n")

    def model(self, record, answer):
        usage, (price_in, price_out) = answer.usage, PRICE[answer.model]
        record |= {"model": answer.model, "in": usage.input_tokens, "out": usage.output_tokens,
                   "stop": answer.stop_reason,
                   "dollars": (usage.input_tokens * price_in + usage.output_tokens * price_out) / 1e6}
```

And this is how it is used:

```python title="answer.py"
trace = Trace("support answer", prompt_version="7", user="u42")
question = "Where is my order 4711?"

with trace.step("tool", tool="find_order", input={"order_id": "4711"}) as step:
    step["output"] = order = find_order("amina", "4711")

with trace.step("model") as step:
    answer = client.messages.create(model=MODEL, max_tokens=200,
        messages=[{"role": "user", "content": f"Order: {order}\n\nAnswer in one sentence: {question}"}])
    trace.model(step, answer)
    step["answer"] = answer.content[0].text
```

Each step becomes one line in a file. Also when it fails, because of `finally`.

## A mistake that we would not have found otherwise

We let this run with a small open model. The tool finds the order. And then the assistant answers:

```text
I cannot answer that question because the provided delivery information does not include
an order number associated with the customer or status.
```

Is the model stupid? The trace shows the two steps (shortened):

```json
{"kind": "tool", "tool": "find_order", "input": {"order_id": "4711"}, "output": {"customer": "amina", "status": "sent", "cents": 4900, "delivered": "2027-02-20"}, "ms": 0}
{"kind": "model", "in": 67, "out": 23, "stop": "end_turn", "ms": 2829, "answer": "I cannot answer that question because …"}
```

Read the `output` of the tool. The order number is **not in it**. We know that this is order 4711, because we asked for it. The model only gets `Order: {…}` without a number, and a question about 4711. It says, quite rightly, that it cannot connect the two.

So the mistake is in the tool: it should return the number too. Without the trace, we would have rewritten the prompt, or taken a larger model, and that would perhaps even have hidden it.

That is the most common pattern when reading traces. Go from the front to the back, and look for the **first** step at which something is wrong. Everything after it only follows from it.

## Finished tools

You do not have to build this yourself for ever. There are open programs such as Langfuse and Phoenix, and offers from almost every monitoring company. They show the steps as a tree, and let you search and compare.

Watch out for one thing: **OpenTelemetry**. This is the open standard for traces, and it has its own names for AI (`gen_ai.request.model`, `gen_ai.usage.input_tokens` and so on). They are still being developed, and names can change. But if your tool understands them, then your AI steps are in the **same** trace as the database and the other services, and you can change the provider later. See [OpenTelemetry in Practice](/en/cloud-devops/opentelemetry-in-practice/).

## Which numbers do you watch?

**Operation**, as with every service:

- Time until the first word, and until the end (the slowest 5 %, not the average)
- Errors and retries, separately for each provider
- Costs per **request**, per user and per day, with an alarm

**Behaviour**, which shows quality without reading:

- Share of answers cut off (`stop_reason` = `max_tokens`)
- Number of steps per task. If it rises from 3 to 7, the agent is running in circles
- How often each tool fails
- How often the search finds nothing useful
- How often it says "I don't know". Suddenly less often is a warning sign too
- Length of the answers

**Quality**, by samples:

- A [judge](/en/ai/model-as-judge/) looks at, for example, 2 % of the answers
- A person reads 20 conversations a week. This cannot be replaced
- Signals from users: asks the same thing again, copies the answer, asks for a person, breaks off. Thumbs up and down are given by few people, and mostly by angry ones. But a thumbs down is a very good place to start reading

Always look at them by **version**: prompt 7 against prompt 8, model A against model B. Otherwise you see that something changed, but not why.

## Changes that you did not make

An AI app can become worse without you releasing anything:

- The provider switches off a model, or a name such as "latest" suddenly points to a new one. So use **fixed** names of models.
- The documents in the search changed.
- The users ask about something new, because marketing started a campaign.

The same [evaluation set](/en/ai/evaluation-set/), run every night, shows the first two. Reading shows the third.

## The dark side: the data

A trace with complete inputs contains everything that people write to an assistant: names, illnesses, sometimes passwords. So:

- **Remove what you do not need before saving**: card numbers, keys, email addresses.
- **Delete after a short time**, such as 30 days. Keep numbers without content for longer.
- **Few people** may read the content, and it is recorded who did.
- Say in the privacy notice that conversations are stored, and what for.
- If the tool runs somewhere else, then your users' data goes there too. You need a contract, or run it yourself.
- If a user asks for deletion, the traces belong to it.

## The way of a mistake

```mermaid title="Every mistake makes the app a little better"
flowchart LR
  A["Complaint or<br/>odd number"] --> B["Read the trace,<br/>find the first<br/>wrong step"] --> C["Make it a case in<br/>the evaluation set"] --> D["Repair"] --> E["Set is green,<br/>release"] --> A
```

So put the id of the trace where the user can see it, or where it is sent along with a complaint. "Yesterday evening, something was wrong" becomes a search of one second.

## Common mistakes

- **Only recording the answer**, and not what the model got to see.
- **Watching only errors and time.** Wrong answers cause neither.
- **No version** of prompt and model in the trace.
- **Looking at the last step** instead of the first wrong one.
- **Storing everything for ever**, readable for everybody.

## Summary

- An AI app fails quietly. Without a record, you can only guess.
- Record every step with full input, output, versions, tokens and time.
- Look for the first wrong step. Often it is the information and not the model.
- Watch operation, behaviour and quality, separated by version, and read conversations every week.
- Traces contain personal data: remove, limit, delete.

## Check yourself

> [!QUESTION] In our example, why could the assistant not answer?
>
> - [ ] The model was too small to read JSON
> - [x] The result of the tool did not contain the order number
> - [ ] The database was not reachable
>
> The trace showed the exact input. The model had no way to know that this was order 4711.

> [!QUESTION] All requests are successful and fast. Is the app all right?
>
> - [ ] Yes, that is what monitoring is for
> - [ ] Yes, if the costs are normal too
> - [x] You cannot know, because wrong answers cause no errors
>
> Quality needs its own checks: samples, a judge, signals from users, and reading.

> [!QUESTION] The final answer of an agent is wrong. Where do you start to look?
>
> - [x] At the front, at the first step where something is not right
> - [ ] At the last call to the model
> - [ ] At the settings of the server
>
> A wrong search result at the start leads to wrong steps afterwards. Only the first one has to be repaired.

> [!QUESTION] Nobody has released anything, and the quality falls. What is a possible reason?
>
> - [ ] That cannot happen
> - [x] The name of the model points to a new version, or the documents have changed
> - [ ] The traces are full
>
> Your app depends on things that others change. Fixed model names and an evaluation every night help.

**Next:** in the trace you also see what each step costs. [Prompt Caching, Batching and Lower Costs](/en/ai/lower-ai-costs/).

**Read more:** the [OpenTelemetry conventions for generative AI](https://github.com/open-telemetry/semantic-conventions-genai).
