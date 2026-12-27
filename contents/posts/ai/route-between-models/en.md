---
title: "Route Requests Between Models"
description: "Easy questions to the small model, difficult ones to the large one: it sounds obvious and often goes wrong. Calculated with four strategies, and why the check matters more than the model."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, architecture, costs, reliability]
draft: true
---

"What are your opening hours?" goes to the strongest model on the market, costs 2 cents and takes four seconds. "Compare these two contracts" goes to the same one, and there it is worth it. Seven out of ten requests are of the first kind. So a small model for the easy ones: 80 % saved!

Three weeks later, the complaints increase. The small model did not say "That's too difficult for me". It answered, wrongly and politely.

Distributing requests (*routing*) can save a lot. But the difficult part is not the distributing. It is **knowing when the small one is not enough**.

## Four ways to distribute

```mermaid title="Before the answer or after it?"
flowchart LR
  subgraph A["Decide before"]
    R["By task or rule"]
    K["By a classifier"]
  end
  subgraph B["Decide after"]
    C["Cascade: small first,<br/>check, then large"]
  end
  subgraph D["When something fails"]
    F["Fallback: another one<br/>takes over"]
  end
```

**1. By task.** Your code already knows what it is about: a title for a chat goes to the small one, a contract check to the large one. No intelligence, no additional time, easy to test. **Begin here.** Most of the saving is often already in this step.

**2. By a classifier.** A small, quick model or simple learning judges: easy or difficult? The problem: how difficult a question is often only shows when answering.

**3. Cascade.** The small one answers, something checks, and if in doubt, the large one does it again.

**4. Fallback.** Not for the price, but because a provider fails.

## A cascade, calculated

1,000 made-up requests, 700 easy and 300 difficult. The small one is right in 96 % of the easy ones, and in 45 % of the difficult ones. The large one costs twenty times as much.

```python title="cascade.py"
# 1,000 made-up requests: 700 easy, 300 difficult. Cost in cents per request.
SMALL, LARGE, CHECK = 0.1, 2.0, 0.05
right = {("small", "easy"): .96, ("small", "hard"): .45, ("large", "easy"): .98, ("large", "hard"): .90}
n = {"easy": 700, "hard": 300}

def all_to(model, price): return sum(n[k] * right[model, k] for k in n), 1000 * price

def cascade(catch, false_alarm):
    """Small one first, then a check. 'catch': share of the wrong answers that the check notices."""
    good, cost = 0, 1000 * (SMALL + CHECK)
    for k in n:
        ok, bad = n[k] * right["small", k], n[k] * (1 - right["small", k])
        up = bad * catch + ok * false_alarm
        good += ok * (1 - false_alarm) + up * right["large", k]; cost += up * LARGE
    return good, cost

for name, (good, cost) in {"always small": all_to("small", SMALL), "always large": all_to("large", LARGE),
        "cascade, good check": cascade(.90, .05), "cascade, weak check": cascade(.40, .30)}.items():
    print(f"{name:20} right {good / 10:5.1f} %   cost {cost / 100:6.2f}   per right answer {cost / good:5.2f} cents")
```

```text
always small         right  80.7 %   cost   1.00   per right answer  0.12 cents
always large         right  95.6 %   cost  20.00   per right answer  2.09 cents
cascade, good check  right  96.4 %   cost   5.78   per right answer  0.60 cents
cascade, weak check  right  86.9 %   cost   7.89   per right answer  0.91 cents
```

Compare the last two lines. The **models** are the same. Only the check is different:

- With a good check, the cascade is as good as the large one alone, for less than a third of the money.
- With a weak check (it notices only 40 % of the mistakes, and raises false alarms in 30 %), it is worse than the large one by almost nine points **and** more expensive than with the good one.

In the small print is also: with a cascade, the difficult requests wait **twice**. The user waits for the small one, the check and the large one.

### What is a good check?

In order of reliability:

1. **Code.** Does the JSON fit? Is the total right? Does the quoted sentence exist in the document? Do the tests pass? Best, if available.
2. **Two runs.** If the small one gives the same answer twice, it is more often right. Costs little.
3. **The small one may give up.** "If the documents do not contain the answer, reply UNKNOWN." It helps, but small models are often sure where they should not be.
4. **A judge model.** Often costs as much as what you save.

"How sure are you, from 1 to 10?" is **not** a good check. The number has little to do with whether it is right.

From this follows a rule of thumb: a cascade is worth it where checking is much **easier** than solving. For extracting fields, yes. For free advice, usually not.

## First the simpler alternative

Before you build with two models, try this on your test cases:

- **The large one with less thinking effort.** Many current models have a setting for it. For easy requests, it is quick and much cheaper, and you have one model, one prompt, one cache.
- **Caching.** A cache applies to **one** model. If you switch between two in one conversation, you pay for the whole history again in full. An agent that switches models in the middle can thereby become more expensive, although the small one is cheaper. ([Prompt Caching](/en/ai/lower-ai-costs/))
- **A newer small model.** Often, what needed the large one half a year ago can today be done by the small one.

Two models mean two prompts, two sets of tests and two kinds of mistakes. That has to be worth it.

## A place for routing

Not scattered across the code, but in one place, as a table that everybody can read:

```yaml title="routes.yaml"
summarise_title:  { model: small,  timeout_s: 5,  fallback: none }
extract_invoice:  { model: small,  check: total_matches, escalate: large, fallback: other_provider }
review_contract:  { model: large,  timeout_s: 120, fallback: queue }
chat:             { model: medium, stick_to_conversation: true, fallback: other_provider }
```

The program asks for the **task**, and not for a model: `answer("extract_invoice", input)`. If a better model comes out, you change one line, and run the tests for this task.

*AI gateways* do the same as a finished service, with keys, limits and costs per team. From several teams on, that is worth it. But: the gateway sees **all** the contents, and if it fails, everything fails. Treat it like a [critical part](/en/system-design/single-points-of-failure/), and check where it stores the texts.

## When a provider fails

Every API has bad hours. What should happen then?

| Error | Reaction |
|---|---|
| Too many requests (429) | Wait as long as the answer says, with random extra time. Then possibly elsewhere |
| Server error, overloaded (5xx) | Repeat once or twice, then the other |
| Too slow | Time limit, then the other. Otherwise all your connections fill up |
| Invalid request (400) | **Not** elsewhere. The mistake is yours |
| Refused for safety reasons | Do not look for a model that says yes. Look at the case |

After several errors in a row, a [circuit breaker](/en/system-design/circuit-breaker/) should not even try for a while.

And four things that people learn only during the failure:

- **The reserve must be tested.** Another model understands your prompt differently. Run your test cases on it every week, and write down how much worse it is.
- **Is there room?** If your provider fails, everybody goes to the others. Agree on limits beforehand.
- **May the data go there?** Your contract with provider 1 says nothing about provider 2.
- **The same model through two ways** (directly and through your cloud) is often the simplest reserve: same behaviour, separate operation.

Sometimes the best reserve is not a model: "This is taking longer than usual. We'll send you the result by email."

## Stay fair to the conversation

Changing models in the middle of a conversation is noticeable: a different tone, forgotten agreements, tools used differently. And parts of the history, such as stored thoughts, are often not readable for the other one. So the basic rule: **one conversation, one model**. Change at natural boundaries: a new task, a sub-task with its own context.

## Measure what matters

For each route: share of requests, right answers (sample), escalated, fallback used, cost **per right answer**, waiting time for the slowest 5 %.

Two warning signs:

- **The escalation rate rises** slowly. The requests have changed, or the small model has. The savings disappear without anybody noticing.
- **The escalation rate is zero.** Not good news. The check is broken.

And send 1 to 2 % of the requests that the small one answered to the large one as well, in the background. Where they differ, a person looks. This is the only way you find the mistakes that your check does **not** see.

## Common mistakes

- **Only counting the price per token**, and not the price per right answer.
- **A classifier as the first step**, although the code already knows the task.
- **Trusting the self-assessment of the model.**
- **Switching in the middle of a conversation**, and losing the cache.
- **An untested reserve.**
- **Repeating without limits.** This is how a small disturbance becomes a large bill.

## Summary

- Distribute by task first. It is simple, and usually brings the most.
- A cascade is only as good as its check. Best is one by code.
- First try one model with less effort, and caching.
- A table with one entry per task keeps the choice in one place.
- Test the reserve before you need it, and compare a sample with the large model all the time.

## Check yourself

> [!QUESTION] What decides whether a cascade is worth it?
>
> - [ ] How small the small model is
> - [ ] How many providers you use
> - [x] How reliably you notice that the small one was wrong
>
> In the example, the models stay the same, and only the check changes. The result goes from "as good as the large one" to "clearly worse".

> [!QUESTION] An agent with a long history switches to a cheaper model at every easy step. The bill rises. Why?
>
> - [x] The cache applies to one model only, so the whole history is paid for again at each change
> - [ ] Small models write longer answers
> - [ ] Changing costs a fee
>
> With agents, most of the cost is the repeated history. If it no longer comes from the cache, this eats up the saving.

> [!QUESTION] Your provider answers with "400: invalid request". Should the fallback take over?
>
> - [ ] Yes, always
> - [x] No, the mistake is in your request and must be fixed
> - [ ] Yes, but only at night
>
> The other one would get the same broken request. A fallback is for failures, and hiding mistakes costs you more later.

> [!QUESTION] The escalation rate of your cascade has been exactly 0 % for a week. What do you do?
>
> - [ ] Be pleased, the small one is good enough
> - [ ] Remove the large one
> - [x] Examine the check, it is probably not working
>
> Even a very good small model is unsure sometimes. Zero is hardly ever a real result.

**Next:** from several models for one question to several agents for one task. [Multi-Agent Systems: Benefits and Costs](/en/ai/multi-agent-systems/).

**Read more:** the paper [FrugalGPT](https://arxiv.org/abs/2305.05176), which made cascades known. The prices in it are old, the idea is not.
