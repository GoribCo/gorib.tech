---
title: "Hash Tables: How Fast Lookup Works"
description: "One entry out of a million, in the same time as one out of a hundred. Build a hash table in thirty lines, see where it becomes slow, and which keys you should not use."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [algorithms, data-structures, performance, hash-tables]
draft: true
---

You look for one user among a million. In an array, the program has to go from one to the next. In a `Map`, it has the answer at once, as if it knew where to look.

It does know. Measured, one lookup:

| Entries | `array.indexOf` | `map.get` |
|---|---|---|
| 100 | 0.17 µs | under 0.1 µs |
| 10,000 | 10 µs | under 0.1 µs |
| 1,000,000 | **1,068 µs** | under 0.1 µs |

The array becomes slower with each entry. The map does not care. Behind it is one of the most beautiful ideas of computer science, and it is in nearly every program: `Map` and `Set` in JavaScript, `dict` in Python, `HashMap` in Java.

You need [Stacks, Queues, Sets and Maps](/en/programming/stacks-queues-sets-maps/) and [Big O](/en/programming/big-o/).

## The idea: calculate the place

Imagine a cloakroom with 8 hooks. Instead of hanging coats anywhere, you **calculate** the hook from the name. Amina: hook 0. When she comes back, you calculate again: hook 0. No searching.

For this, you need a **hash function**: it turns a text into a number, the same one every time. Then `% 8` turns this into a place.

```mermaid title="From the key to the place"
flowchart LR
  K["'amina'"] --> H["Hash function:<br/>92933168"]
  H --> M["% 8 = 0"]
  M --> B["Bucket 0"]
  B --> E["amina → 42"]
```

Two people can get the same hook. This is called a **collision**, and it is normal. Then both hang there, and you look at the name tag.

## Build one

```js title="hash.mjs"
export class HashTable {
  #buckets = Array.from({ length: 8 }, () => [])
  size = 0

  #bucket(key) {
    let hash = 0
    for (const letter of key) hash = (hash * 31 + letter.codePointAt(0)) >>> 0
    return this.#buckets[hash % this.#buckets.length]
  }

  get(key) {
    return this.#bucket(key).find(entry => entry.key === key)?.value
  }

  set(key, value) {
    const entry = this.#bucket(key).find(entry => entry.key === key)
    if (entry) { entry.value = value; return }
    this.#bucket(key).push({ key, value })
    if (++this.size > this.#buckets.length) this.#grow()
  }

  #grow() {
    const entries = this.#buckets.flat()
    this.#buckets = Array.from({ length: this.#buckets.length * 2 }, () => [])
    for (const entry of entries) this.#bucket(entry.key).push(entry)
  }

  get longest() { return this.#buckets.reduce((max, bucket) => Math.max(max, bucket.length), 0) }
}
```

- `#bucket` calculates the place. The `>>> 0` keeps the number within 32 bits.
- `get` looks only in **one** bucket, and compares the keys there.
- `#grow` is the secret of the speed: if there are more entries than buckets, the number of buckets is doubled, and everything is distributed anew.

With 100,000 entries, the fullest bucket contained **5**. So a lookup needs at most 5 comparisons instead of 100,000.

### Isn't growing expensive?

Yes, sometimes. At the 9th, 17th, 33rd entry and so on, everything moves. But because it doubles each time, it happens more and more rarely. Spread over all entries, it is a small constant price each. Experts say "amortised O(1)". You notice it only if a **single** operation must never take long.

## When it becomes slow

"O(1)" is only true if the keys are distributed well. Our simple hash function has a weakness: `Aa` and `BB` both give 2112. And so do all the combinations: `AaAa`, `AaBB`, `BBAa`, `BBBB`.

8,192 such keys, put into our table:

| Keys | Time | Fullest bucket |
|---|---|---|
| Normal | 7 ms | 4 |
| Chosen on purpose | 216 ms | 8,192 |

All of them land in one bucket, and the table has become a slow list. With ten times as many keys, it takes a hundred times as long. An attacker could send a web server JSON with such keys and bring it to a standstill with a small request. This has really happened. It is called **hash flooding**.

Therefore modern languages mix a secret random number into the hash, which is different at each start. So: use the built-in one. Ours is for understanding.

## What makes a good key?

**It must not change.** If you put something in under a key and then change the key, it is in the wrong bucket. That is why Python allows only unchangeable things as keys: a text or a tuple, but no list.

**Equal must mean equal.** In JavaScript, there is a well-known trap:

```js
const map = new Map()
map.set({ id: 1 }, 'Amina')
map.get({ id: 1 })          // undefined!
```

With objects, a `Map` compares whether it is **the same** object, and not whether the contents are equal. Take a text or a number as the key: `map.set(user.id, …)`. For a pair: `` `${teamId}:${userId}` ``. In Java and others, you can define for your own classes what "equal" means. Then `equals` and `hashCode` must **always** fit together.

## `Map` or `{}`?

In JavaScript, a normal object can be used as a table as well:

| | `Map` | `{}` |
|---|---|---|
| Keys | Anything | Only text (and symbols) |
| Order | As inserted | Numbers first, then as inserted |
| Number of entries | `map.size` | `Object.keys(o).length` |
| Existing names such as `constructor` | No problem | Can surprise |
| JSON | Must be converted | Directly |

The second line, tried out: `Object.keys({ b: 1, 2: 1, a: 1, 1: 1 })` gives `1, 2, b, a`.

For data with fixed fields (`user.name`), take an object. For "a value for each …" with keys that come from outside, take a `Map`.

## What you can do with it

Many slow programs become quick by one step: **first build a table, then look up.**

```js
// Slow: for each order, search all products
orders.map(order => products.find(product => product.id === order.productId))

// Fast: go through the products once, then look up
const byId = new Map(products.map(product => [product.id, product]))
orders.map(order => byId.get(order.productId))
```

With 20,000 orders and 20,000 products, the first way makes up to 400 million comparisons, and the second about 40,000 steps. This is by far the most common improvement in everyday work.

Other uses:

- **Remove doubles:** `[...new Set(list)]`
- **Count:** `counts.set(word, (counts.get(word) ?? 0) + 1)`
- **Group:** `Map.groupBy(orders, order => order.country)`
- **Remember results:** the key is the input, the value is the result. See [Dynamic Programming](/en/programming/dynamic-programming/).

## What it cannot do

- **Sorted output, or "everything between 10 and 20".** The hash scatters on purpose. For this, there are sorted structures, such as the [B-tree](/en/databases/database-indexing/) of a database.
- **"All names beginning with Am".** See [Autocomplete](/en/system-design/design-a-search-autocomplete/).
- **Save memory.** A table needs free space. For 20 entries, an array is just as good and often even quicker.

## Not the same as a password hash

The word is the same, but the purpose is not. A hash for tables must be **fast**. One for [passwords](/en/security/storing-passwords/) must be **slow**, and one for checksums must not allow two inputs with the same result to be found. Never use one for the purpose of another.

The idea with the calculated place also works across several computers: [Sharding](/en/system-design/sharding/) and [Consistent Hashing](/en/system-design/consistent-hashing/).

## Common mistakes

- **`find` or `includes` inside a loop** over large lists.
- **Objects as keys** in the hope that equal contents are enough.
- **Building a table for a single lookup.** Going through once is then cheaper.
- **A table that only grows.** This is a [memory leak](/en/programming/memory-stack-heap-gc/).
- **Relying on an order** that the language does not promise.

## Summary

- A hash function calculates the place from the key. So nothing has to be searched.
- Collisions are normal. Enough buckets and a good hash keep them short.
- When growing, everything is distributed anew. On average, that remains cheap.
- Keys must not change, and "equal" must be clear.
- First build a table, then look up: the most common way to make code fast.

## Check yourself

> [!QUESTION] What happens if two keys land in the same bucket?
>
> - [ ] The older one is overwritten
> - [x] Both are kept there, and when looking up, the keys are compared
> - [ ] The program stops with an error
>
> Collisions happen all the time. As long as the buckets stay short, one hardly notices.

> [!QUESTION] `map.get({ id: 1 })` gives `undefined`, although there is an entry with `{ id: 1 }`. Why?
>
> - [x] They are two different objects, even if the contents are equal
> - [ ] Numbers are not allowed in keys
> - [ ] The map is full
>
> A `Map` compares objects by their identity. Use the number itself as the key: `map.get(1)`.

> [!QUESTION] You need "all orders between 1 and 5 March". Is a hash table suitable?
>
> - [ ] Yes, it is always the fastest
> - [ ] Yes, with the date as the key
> - [x] No, it does not know an order. A sorted structure suits better
>
> Neighbouring dates are at completely different places in a hash table. A database index of the usual kind keeps them sorted.

> [!QUESTION] For 50,000 customers, you look for the matching address with `addresses.find(…)`. What is the improvement?
>
> - [ ] Sort the customers
> - [x] Put the addresses into a `Map` by customer id first
> - [ ] Use `filter` instead of `find`
>
> Building it goes through the addresses once. After that, each lookup takes the same short time, no matter how many there are.

**Next:** with a table, you can remember what you have already calculated: [Dynamic Programming](/en/programming/dynamic-programming/).

**Read more:** look at a hash table while it is filling on [VisuAlgo](https://visualgo.net/en).
