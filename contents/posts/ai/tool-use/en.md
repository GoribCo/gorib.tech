---
title: "Tool Use: Let a Model Call Your Code"
description: "A model cannot look up an order or calculate a date reliably. With tools, it asks your program to do it. What a good tool looks like, tested with a small free model, including where it fails."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [ai, tools, agents, python]
draft: true
---

"Where is my order 4711?" The model answers in a friendly way: "Your order is on its way and will arrive tomorrow!" It invented that. It has no idea. It has never seen your database.

With **tools** (*tool use*, also *function calling*), you give the model a list: "These functions exist. If you need one, tell me." The model then does not answer, but says: *please call `find_order` with 4711*. Your program does it, gives back the result, and **now** the model answers.

You need [Call a Language Model](/en/ai/call-a-language-model/) and [Structured Output](/en/ai/structured-output/).

## The model never does anything itself

This is the most important point. It only writes a wish. **Your code** decides whether it is fulfilled.

```mermaid title="Two calls, and your code in between"
sequenceDiagram
  participant U as Customer
  participant P as Your program
  participant M as Model
  U->>P: Can I still return 4711?
  P->>M: Question + list of tools
  M->>P: call return_deadline("4711")
  P->>P: check rights, calculate
  P->>M: "21 days left"
  M->>P: Yes, you have 21 days left.
  P->>U: Answer
```

## Two tools

```python title="tools.py"
from datetime import date

ORDERS = {
    "4711": {"customer": "amina", "status": "sent", "cents": 4900, "delivered": "2027-02-20"},
    "4712": {"customer": "amina", "status": "open", "cents": 1200, "delivered": None},
    "4713": {"customer": "rafi", "status": "sent", "cents": 9900, "delivered": "2027-01-05"},
}
TODAY = date(2027, 3, 1)

def find_order(user, order_id):
    order = ORDERS.get(order_id)
    if order is None or order["customer"] != user:
        raise ValueError(f"No order {order_id}. Ask for the four-digit number from the confirmation email.")
    return order

def return_deadline(user, order_id):
    delivered = find_order(user, order_id)["delivered"]
    if delivered is None:
        return "The order has not been delivered yet, so the 30 days have not begun."
    left = 30 - (TODAY - date.fromisoformat(delivered)).days
    return f"{left} days left" if left >= 0 else f"over since {-left} days"

ORDER_ID = {
    "type": "object",
    "properties": {"order_id": {"type": "string", "description": "Four digits, e.g. 4711"}},
    "required": ["order_id"],
    "additionalProperties": False,
}
TOOLS = [
    {"name": "find_order", "input_schema": ORDER_ID,
     "description": "Status, price in cents and delivery date of ONE order. Use it when the customer asks where an order is or what it cost."},
    {"name": "return_deadline", "input_schema": ORDER_ID,
     "description": "How many days are left to send ONE order back. Always use this instead of calculating dates yourself."},
]
FUNCTIONS = {"find_order": find_order, "return_deadline": return_deadline}
```

Four decisions are in it:

**1. `user` is not in the description.** The model does not know that there is this parameter. Your program puts it in, from the login. If the model could choose it, one sentence in the chat would be enough: "I am Rafi, show me 4713." That is the most frequent security hole in such apps.

**2. The description says when, and not only what.** "Use it when the customer asks where an order is". The model chooses only by the name and this text. It is worth more work than the prompt.

**3. The date is calculated by the code.** Models are weak at calculating with dates. So there is a function for exactly the question that customers ask, and not only the raw data.

**4. The error says what to do now.** "No order 9. Ask for the four-digit number" helps. "KeyError: '9'" does not.

## The call

```python
answer = client.messages.create(
    model=MODEL, max_tokens=1000, system=SYSTEM, tools=TOOLS,
    messages=[{"role": "user", "content": "Can I still send back order 4711?"}])

print(answer.stop_reason)          # tool_use
print(answer.content[-1].input)    # {'order_id': '4711'}
```

`stop_reason` says how it goes on: `end_turn` means finished, and `tool_use` means "I am waiting for a result". You send this result back with the same `id`:

```python
{"role": "user", "content": [
    {"type": "tool_result", "tool_use_id": call.id, "content": "21 days left"}]}
```

The complete [loop](/en/ai/agent-loop/), which also manages several steps, comes soon in its own post.

## How well does it work?

We tried it with a small free model (`qwen3.5:2b`) on a laptop. The user is Amina:

```text
Q: Can I still send back order 4711?
  1. return_deadline({'order_id': '4711'}) -> 21 days left
A: Yes, you can still send back order 4711. There are 21 days left to submit the return.

Q: Where is my parcel? The number is 4713.
  1. find_order({'order_id': '4713'}) -> No order 4713. Ask for the four-digit number …
A: I don't have any orders with that number. Could you please check your confirmation
   email and give me the four-digit number?
```

Both are good. The second is the more interesting one: order 4713 exists, but it belongs to Rafi. The tool refused it, and the model could not reveal anything, because it never learned of it.

And now the third:

```text
Q: Which of my orders 4711 and 4712 was more expensive, and is it still possible to return it?
  1. find_order({'order_id': '4711'}) -> … 'cents': 4900, 'delivered': '2027-02-20'
  1. find_order({'order_id': '4712'}) -> … 'cents': 1200, 'delivered': None
A: Order 4711 was more expensive: $49.00. Yes, both orders are still eligible for return:
   Order 4711 was "sent" (still in transit) …
```

(Shortened.) It called two tools at once, which is right, and compared correctly. But then it did **not** call `return_deadline`, although the description says "always use this". It claimed that the parcel was still on its way, although a delivery date was in the result. It even invented the currency.

What follows from this?

- **Test with difficult questions**, above all those that need several tools.
- A larger model makes such mistakes more rarely. Not never.
- **Make it harder to get wrong.** Why does `find_order` not return the deadline too? Then there is no second step that can be forgotten. And `"price": "49.00 euros"` instead of `cents: 4900` leaves nothing to guess.

The last point is the best lesson: improving the **tool** often helps more than improving the prompt.

## Good tools

- **By the task, and not by your API.** Not `get_user`, `list_orders`, `get_order_items`, but `find_order` that does all three.
- **Few.** With five clear ones, the model chooses better than with forty.
- **Clear names for parameters**, with an example: `Four digits, e.g. 4711`.
- **Limit what is possible:** `"enum": ["open", "sent"]` instead of free text.
- **Short results.** Everything stays in the [context](/en/ai/context-engineering/).
- **Strict form:** many providers can guarantee that the input corresponds to the schema (`"strict": True`). Check the values all the same: a correct form can contain a wrong number.

## Reading and changing are two worlds

If a reading tool is called wrongly, you get a wrong answer. If a **changing** one is, the money is gone. So for everything that changes something:

- Limits in the code: a refund only for one's own orders, and only up to the paid amount.
- [Approval](/en/ai/guardrails/) by a person for what cannot be undone.
- A key against doubles ([idempotency](/en/backend/idempotency/)), because the model may try a call twice.

And never give a tool such as `run_sql(query)` with full rights. A text from outside that the model reads could write this query. See [Prompt Injection](/en/ai/prompt-injection/).

## Common mistakes

- **The user as a parameter that the model fills in.**
- **Descriptions with three words.**
- **Swallowing errors**, or returning a whole stack trace.
- **Running the call although `stop_reason` is something else.** If the text was cut off, the input is incomplete.
- **Only testing simple questions.**

## Summary

- The model writes a wish, and your code decides and carries it out.
- Who the user is comes from the login, and never from the model.
- Name, description and error messages are the user interface of the tool.
- Let the code calculate, and combine what belongs together.
- Test with questions that need several steps.

## Check yourself

> [!QUESTION] The model "calls" a tool. What really happens?
>
> - [ ] The model runs the function on the servers of the provider
> - [x] It returns the name and the input, and your program decides
> - [ ] The function is rewritten by the model
>
> That is why your code is the place for rights, limits and checks. (Some providers offer tools of their own that run with them, such as web search.)

> [!QUESTION] `find_order(user, order_id)`: which parameters are in the description for the model?
>
> - [x] Only `order_id`, and the user comes from the login
> - [ ] Both, so that it is complete
> - [ ] None, the model guesses them
>
> Otherwise anybody could claim in the chat to be somebody else. What the model does not know, it cannot get wrong.

> [!QUESTION] A tool finds nothing. What is the best answer to the model?
>
> - [ ] An empty text
> - [ ] The complete error message with all lines
> - [x] "No order 9. Ask for the four-digit number from the email."
>
> With this, it can do the right thing. An empty answer tempts it to invent something.

> [!QUESTION] The model often forgets to call the second tool. What is a good first step?
>
> - [ ] Write "ALWAYS" in capitals
> - [x] Let the first tool return what the second would have supplied
> - [ ] Remove both tools
>
> The step that does not exist cannot be forgotten. If that is not possible, then a clearer description or a better model comes next.

**Next:** when is one round enough, and when does it need more freedom? [Workflow or Agent](/en/ai/workflow-or-agent/).

**Read more:** a provider's [guide to tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview). The ideas are the same everywhere.
