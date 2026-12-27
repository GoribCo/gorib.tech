---
title: "Apache Kafka Basics"
description: "A log that many write to and many read from, each at their own speed. Topics, partitions, consumer groups and offsets, with a small program that shows each of them."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [data-engineering, kafka, streaming, messaging]
draft: true
---

The shop writes orders. The warehouse wants them, and so do the invoices, the fraud check and the statistics. If the shop sends to all four, it has to know all four. If the warehouse is down for an hour, who keeps the orders in the meantime?

**Apache Kafka** stands in the middle, and is at its heart something very simple: a **log**. New entries are only ever added at the end. Nobody takes anything out. Each reader remembers for itself how far it has got.

You need [Message Brokers](/en/backend/message-brokers/), which compares Kafka with others. Here we look at Kafka itself, with a program.

## Start one

```bash
docker run --rm -d --name kafka -p 127.0.0.1:9092:9092 apache/kafka:4.4.0
pip install confluent-kafka
```

Since version 4, Kafka runs without ZooKeeper. If a guide speaks of ZooKeeper, it is old.

> [!NOTE]
> Leave the port at 9092. Kafka tells every client at the beginning: "You can reach me at `localhost:9092`", and the client then connects **there**. With `-p 9094:9092`, the first contact works, and then nothing any more. This "advertised listener" is the most frequent problem with the first Kafka.

## Topic, partition, offset

```mermaid title="Three partitions, each with an order of its own"
flowchart LR
  P["Producer"] --> T
  subgraph T["Topic 'orders'"]
    A["Partition 0:<br/>0 1 2 3 4 5"]
    B["Partition 1:<br/>0 1 2"]
    C["Partition 2:<br/>0 1 2"]
  end
  T --> G1["Group 'warehouse'"]
  T --> G2["Group 'invoices'"]
```

- A **topic** is a named log: `orders`.
- It is divided into **partitions**, so that several computers can share the work.
- Each entry has a number in its partition, the **offset**.
- An entry consists of a **key**, a **value**, a time and headers.

## Write

```python title="produce.py"
import json
from confluent_kafka import Producer
from confluent_kafka.admin import AdminClient, NewTopic

SERVER = '127.0.0.1:9092'
admin = AdminClient({'bootstrap.servers': SERVER})
if 'orders' not in admin.list_topics(timeout=10).topics:
    admin.create_topics([NewTopic('orders', num_partitions=3, replication_factor=1)])['orders'].result()

producer = Producer({'bootstrap.servers': SERVER, 'enable.idempotence': True})

def report(error, message):
    if error: print('FAILED', error)
    else: print(message.key().decode(), '→ partition', message.partition())

for i in range(12):
    producer.produce('orders', key=f'customer-{i % 4}',
                     value=json.dumps({'order': i}), on_delivery=report)
producer.flush()        # wait until everything has really been sent
```

In our run, `customer-0` went to partition 1, `customer-3` to 2, and `customer-1` **and** `customer-2` to 0. The key decides: **the same key always goes to the same partition.** Two keys may share one.

This is the most important decision with Kafka, because **the order is guaranteed only within a partition**. If "paid" for order 7 must come after "placed", both need the same key.

`produce` only puts the message into a buffer. Without `flush()` at the end, the last ones are lost. And without `on_delivery`, you never learn that something failed.

## Read

```python title="consume.py"
import json
from confluent_kafka import Consumer

consumer = Consumer({
    'bootstrap.servers': '127.0.0.1:9092',
    'group.id': 'warehouse',
    'auto.offset.reset': 'earliest',      # a new group begins at the start
    'enable.auto.commit': False,          # we say ourselves when something is done
})
consumer.subscribe(['orders'])

try:
    while True:
        message = consumer.poll(1.0)
        if message is None: continue
        if message.error():
            print(message.error()); continue
        save(json.loads(message.value()))             # your work
        consumer.commit(message, asynchronous=False)  # only THEN note it
finally:
    consumer.close()
```

What happened in the test:

| Attempt | Read |
|---|---|
| Group `warehouse`, first time | 12 messages, in the right order for each customer |
| The same group again | 0, it had noted everything |
| Another group | All 12 again |

There you see the difference from a classic queue: reading does not remove anything. Every **group** has a bookmark of its own. A new team can come a month later and read everything from the beginning.

### Several readers in one group

If you start the program three times with the same `group.id`, Kafka divides the three partitions among them. If one crashes, the others take over its part. A fourth would have **nothing to do**, because a partition always belongs to only one reader in the group. So the number of partitions is the upper limit for how many can work at the same time.

### Note first, or work first?

- **Work, then commit:** after a crash in between, the message is processed **again**. Nothing is lost.
- **Commit, then work:** after a crash, it is **lost**.

Take the first, and make sure that twice does no harm: [idempotency](/en/backend/idempotency/). Kafka can do "exactly once" within itself (from topic to topic, with transactions). As soon as you write into another database, you have to take care of it yourself.

(One commit for each message is slow. In practice, one collects a few hundred, saves them together, and then commits.)

## How long are messages kept?

As you set it, whether they have been read or not:

- **By time or size:** `retention.ms`, often 7 days.
- **Compacted** (`cleanup.policy=compact`): for each key, at least the **newest** value remains. So a topic becomes a kind of table: "the current state of each product". Ideal for [CDC](/en/data-engineering/change-data-capture/).

The old data can also be moved into cheap [object storage](/en/system-design/object-storage/) ("tiered storage").

## How many partitions?

Too few: you cannot add readers. Too many: more administration, and smaller packets. Start with something like 6 to 12 for a topic with a normal load. **Increasing later is possible, but then the same keys go to other partitions**, and the order around the change is broken. Decreasing is not possible at all.

A **hot key** fills one partition: if 60 % of the orders come from one shop, a reader is overloaded and the others are bored.

## So that nothing is lost

With several servers (brokers), every partition has copies:

| Setting | Meaning |
|---|---|
| `replication.factor=3` | Three copies |
| `acks=all` (the default) | The writer waits until the copies that are up to date have it |
| `min.insync.replicas=2` | At least two must be up to date, otherwise writing is refused |

With this, one server may fail without anything being lost and without a standstill.

## What do the messages look like?

Kafka does not look inside: it transports bytes. So the agreement is up to you. A **schema registry** keeps the forms (Avro, Protobuf, JSON Schema), and refuses changes that would break readers. With more than one team, that is worth a lot. See [Data Contracts](/en/data-engineering/data-contracts/).

Keep messages small (a few kilobytes). Large files belong in a storage, and only their address in the message.

## Kafka Connect

You do not have to write everything yourself. **Kafka Connect** runs finished connections: from PostgreSQL into Kafka (Debezium), and from Kafka into S3, a warehouse or a search engine. Look there first before you write a consumer that only copies.

## What do you watch?

**Lag**, above all: how many messages is a group behind? If the number grows steadily, the reader is too slow. If it reaches the end of the retention, **messages are deleted before they were read**.

```bash
docker exec kafka /opt/kafka/bin/kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 --describe --group warehouse
```

## Do you need Kafka?

For a few thousand messages an hour and one receiver, a [table as a queue](/en/backend/background-jobs-and-queues/) or a simple queue of the cloud is enough. Kafka is worth it when many read the same data, when you want to read again, or with large amounts. And then take a managed service if you can. There are also programs that speak the same language, such as Redpanda.

## Common mistakes

- **No key**, and then being surprised about the order.
- **Forgetting `flush()`.**
- **Automatic commits**, although the work is not finished.
- **One bad message that stops everything.** After some attempts, put it into a topic for failures.
- **A topic for each customer.** That is what keys are for.

## Summary

- Kafka is a log. Reading removes nothing, and each group has its own bookmark.
- The key determines the partition, and only within it is the order guaranteed.
- The number of partitions limits how many readers work at the same time.
- First work, then commit, and make doubles harmless.
- Watch the lag.

## Check yourself

> [!QUESTION] You want all events of one order to be processed in the right order. What do you do?
>
> - [ ] Create one topic per order
> - [x] Use the order number as the key
> - [ ] Sort by time in the reader
>
> The same key always leads to the same partition, and within it, the order is fixed. A topic per order would be millions.

> [!QUESTION] A topic has 4 partitions. You start 6 readers in the same group. What happens?
>
> - [ ] All 6 share the work
> - [ ] Kafka creates two more partitions
> - [x] 4 work, and 2 wait as a reserve
>
> Within a group, each partition belongs to exactly one reader. For more at the same time, you need more partitions.

> [!QUESTION] The reader saves a message in the database and crashes before the commit. What happens after the restart?
>
> - [x] The message comes again
> - [ ] The message is lost
> - [ ] Kafka notices that it was saved
>
> Kafka only knows the bookmark. So saving must be such that the second time changes nothing, for example with a unique key.

> [!QUESTION] A new team wants to evaluate the orders of the last five days. What is necessary?
>
> - [ ] The shop has to send everything again
> - [x] A new group that begins at the start
> - [ ] The warehouse has to pass on its messages
>
> The messages are still there if they are kept for long enough. The other groups notice nothing.

**Next:** calculate while the data are flowing: [Stream Processing](/en/data-engineering/stream-processing/).

**Read more:** Kafka's own [quick start](https://kafka.apache.org/quickstart).
