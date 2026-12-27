---
title: "Change an Event Schema Without Breaking Consumers"
description: "You rename a field, and at night three other teams get alarms. Which changes are safe, in which order to release, how a registry checks it, and what to do if you have to break something after all."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [messaging, api, architecture, data-contracts]
draft: true
---

You own the event `OrderPlaced`. In it is the field `total`. Now there are several currencies, and `total` is not clear any more. You rename it to `total_cents` and add `currency`. Your tests are green. You release at 4 p.m.

At 4.05 p.m., the accounting stops. At 5 p.m., the statistics. And next Tuesday, somebody notices that the fraud check has been treating every order as worth 0 euros since then, because in its language a missing number is simply zero.

With an API, you see who calls you. With events, you often do not even **know** who is listening. And old events are still there after months. So changes need rules.

## Two directions

There are always two sides that are not released at the same time:

- **Backward compatible:** new code can read **old** events. Necessary, because old events are still in the topic, or are replayed.
- **Forward compatible:** old code can read **new** events. Necessary, because the consumers have not been updated yet.

```mermaid title="New and old meet in both directions"
flowchart LR
  P1["Old producer"] --> T[("Topic:<br/>old and new events<br/>mixed")]
  P2["New producer"] --> T
  T --> C1["Old consumer<br/>needs forward compatibility"]
  T --> C2["New consumer<br/>needs backward compatibility"]
```

If a change is **both** (*full*), everybody can release whenever they like. That should be the normal case.

## What is allowed?

| Change | Safe? |
|---|---|
| Add an **optional** field with a default | Yes, in both directions |
| Add a **required** field | No. Old events do not have it |
| Remove an optional field | Yes, if everybody can deal with it being missing |
| Remove a required field | No |
| Rename | No. It is remove + add |
| Change the type (`"5"` → `5`) | No |
| Change the **meaning** (cents → euros, net → gross) | **The worst**, because no tool notices it |
| Add a value to a list (`status: "returned"`) | Only if consumers were prepared for unknown values |

The last two lines are where most of the trouble comes from. "It is still a number" is technically right.

So the shortest rule is: **only add, never change, never reuse.** A field once called `total` keeps its meaning for ever.

## Consumers: read tolerantly

A good consumer only takes what it needs, and is not disturbed by the rest:

```python title="order_placed.py"
from pydantic import BaseModel, ConfigDict
class OrderPlaced(BaseModel):
    model_config = ConfigDict(extra="ignore")    # unknown fields do not disturb
    order_id: str
    cents: int
    currency: str = "EUR"                        # new, with a default for old events
```

And with lists of values, it has a plan for the unknown:

```ts
switch (event.status) {
  case 'paid': return book(event);
  case 'cancelled': return cancel(event);
  default:
    log.warn({ status: event.status }, 'unknown status, skipped');   // do not crash, do not guess
}
```

Whether "skip" is right depends on the case. For the accounting, it is better to put the event aside and raise an alarm. But **decide** it, and do not leave it to chance.

> [!WARNING]
> Missing is not the same as zero. If your language makes `0`, `""` or `false` out of a missing field without a word, then check expressly whether it is there. That was the mistake with the fraud check.

## Rename a field: the calm way

Since renaming is not possible, you do it in four steps. The pattern is the same as for a [database](/en/databases/database-migrations/):

```mermaid title="Expand, move, contract"
flowchart LR
  A["1. Send both:<br/>total and<br/>total_cents"] --> B["2. Consumers<br/>change over,<br/>one by one"] --> C["3. Check that<br/>nobody reads<br/>the old one"] --> D["4. Leave out<br/>the old one"]
```

1. The producer sends **both** fields. Nothing breaks.
2. The new field is announced, with a date. Each team changes over when it suits them.
3. Now comes the difficult part: how do you know that nobody uses `total` any more? A broker does not see which fields somebody reads. So you need a list of consumers, or you ask them, or you leave it out in the test environment for a week.
4. Only then take it away.

Step 4 is often forgotten or never reached. That is untidy, but harmless. **Leaving out steps 1 to 3 is not harmless.**

## If it has to break after all

Sometimes the old form is really wrong. Then do not change the event. Create a **second** one:

- New name or version in the topic: `orders.placed.v2`.
- The producer sends to both for a while. (Both through the same [outbox](/en/backend/outbox-pattern/), so that no one is missing.)
- Consumers move, one by one.
- On the announced date, `v1` ends.

If a consumer moves, it must not process an event from both topics. For this, both versions carry the **same id** of the event.

## Old events for ever

If events are stored for years (*[event sourcing](/en/system-design/event-sourcing-and-cqrs/)*, or a topic that is kept for ever), the old versions never disappear. Then do not scatter `if (version === 1)` through the whole code. Translate once at the entrance:

```python title="upcast.py"
def read_order(event):
    """Every old version is turned into the newest one, in one place."""
    data = dict(event["data"])
    if event["version"] == 1:                    # 2024: one field for the name
        first, _, last = data.pop("name").partition(" ")
        data |= {"first_name": first, "last_name": last}
    if event["version"] <= 2:                    # 2025: amounts without a currency
        data["currency"] = "EUR"
    return data
```

The rest of the program only knows the newest form. Test this with **real** old events, that you keep as files in the repository.

## Let a machine check

Rules on a wiki page are forgotten. A **schema registry** knows all versions, and refuses incompatible ones:

- The schemas are written in a language such as Avro, Protobuf or JSON Schema.
- Before a new version is registered, it is compared with the old ones, with a mode such as `BACKWARD`, `FORWARD` or `FULL` (with `_TRANSITIVE`, it compares with **all** old ones, and not only with the last).
- The check runs in the [CI](/en/cloud-devops/ci-basics/), when you make the change, and not first at release.

**In which order do you release?** This follows from the mode:

| Mode | Who first? |
|---|---|
| `BACKWARD` (new reads old) | First the consumers, then the producer |
| `FORWARD` (old reads new) | First the producer, then the consumers |
| `FULL` | Does not matter |

If a registry is too much for you: keep the schemas in one repository, and compare them in the CI with a small program. With Protobuf, `buf breaking` does this. What counts is that it is **automatic**.

With Protobuf, there is one more rule: numbers of fields are for ever. If you remove field 4, reserve the number (`reserved 4;`), so that nobody uses it again for something else.

## Make it easy for yourself from the beginning

A good envelope saves many later changes:

```json
{
  "id": "0190f3c2-…",
  "type": "shop.order.placed",
  "version": 3,
  "time": "2027-03-02T14:05:00Z",
  "source": "orders",
  "data": {
    "order_id": "4711",
    "total": { "cents": 4900, "currency": "EUR" }
  }
}
```

- Amounts always **with a currency**, lengths with a unit, times with a time zone.
- An object instead of a naked value, if something could be added: `{"cents": …, "currency": …}`.
- Text values (`"paid"`) instead of `true`/`false`. A third state always comes.
- Only what others really need. Every field that you publish is a promise.
- No inner names of your tables. (See [Data Contracts](/en/data-engineering/data-contracts/).)

There is a standard for the envelope: CloudEvents.

## Common mistakes

- **Renaming in one step.**
- **Changing the meaning without changing the name.**
- **Strict consumers** that fail with every new field.
- **Not knowing who is listening.** Keep a list, with a contact.
- **Checking only at release**, or not at all.
- **Announcing the end of `v1` without a date.** Then it lives for ever.

## Summary

- New and old code meet in both directions. Aim for changes that are safe in both.
- Only add optional fields. Do not rename, do not change the meaning.
- Consumers ignore the unknown, and check what is missing.
- Rename in four steps. For a real break, a second event alongside.
- A registry or a check in the CI enforces the rules.

## Check yourself

> [!QUESTION] You add the optional field `currency` with the default "EUR". Who breaks?
>
> - [ ] All old consumers
> - [x] Nobody, if the consumers ignore unknown fields
> - [ ] All events that are already stored
>
> Old consumers do not see it, and new ones use the default for old events. That is safe in both directions.

> [!QUESTION] Which change is the most dangerous?
>
> - [ ] An additional optional field
> - [ ] A new topic
> - [x] `total` now contains gross instead of net amounts
>
> The type stays the same, and every check is green. All consumers go on calculating, and all of them wrongly.

> [!QUESTION] Your schema is `BACKWARD` compatible: new code can read old events. Who is released first?
>
> - [x] The consumers
> - [ ] The producer
> - [ ] Both in the same second
>
> The new consumers can deal with the old events. If the producer went first, old consumers would meet new events, and this is not guaranteed.

> [!QUESTION] How do you rename a field properly?
>
> - [ ] In one release, with an email the evening before
> - [x] Send both, let the consumers change over, check, then remove the old one
> - [ ] Not at all, that is impossible
>
> Every single step is safe. It takes longer, but nobody is woken at night.

**Next:** the system grows. How much does it need, and when? [Capacity Planning](/en/system-design/capacity-planning/).

**Read more:** [schema evolution and compatibility](https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html) in the documentation of the Confluent Schema Registry.
