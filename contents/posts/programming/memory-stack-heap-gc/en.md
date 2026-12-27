---
title: "Memory: Stack, Heap and Garbage Collection"
description: "Where your variables live, who clears up after you, and why a program with automatic clearing up can still run out of memory."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [memory, performance, javascript, garbage-collection]
draft: true
---

Your server runs perfectly. For three days. Then it gets slower, and on the fourth, it dies: `JavaScript heap out of memory`. After a restart, all is well again. For three days.

"But the language clears up memory by itself!" Yes. But only what **nobody needs any more**. And somewhere in your program, somebody is still holding on.

You need [Functions](/en/programming/functions/), and it helps to know [How a Computer Runs Your Program](/en/programming/how-a-computer-runs-your-program/).

## Two places

**The stack** is like a pile of notes. Each function call puts a note on top with its local variables. When the function is finished, its note goes away. Very fast, tidy, and small (often one to a few megabytes).

**The heap** is a large store. Objects, arrays and long texts go there. They stay as long as somebody needs them, even after the function has ended.

```mermaid title="The variable on the stack points into the heap"
flowchart LR
  subgraph stack["Stack"]
    B["show()<br/>user →"]
    A["main()<br/>list →"]
  end
  subgraph heap["Heap"]
    U["{ name: 'Amina' }"]
    L["[ …, …, … ]"]
  end
  B --> U
  A --> L
  L --> U
```

A variable for an object contains only an **arrow** (a reference). This explains something that surprises every beginner:

```js
const a = { count: 1 }
const b = a          // copies the arrow, not the object
b.count = 2
console.log(a.count) // 2
```

(The picture is simplified. The engine may arrange things differently inside, as long as you do not notice.)

## When the stack is full

```js
const deeper = () => deeper()
deeper()    // RangeError: Maximum call stack size exceeded
```

In a test with Node.js, that was after about 10,000 calls. This happens with [recursion](/en/programming/recursion/) without an end or with very deep data.

And in a place that nobody expects: `Math.max(...list)`. The three dots pass **each** entry as a parameter of its own, and parameters lie on the stack. In the test program for our [hash table](/en/programming/hash-tables/), it crashed with about 130,000 entries at exactly such a line. With `reduce` or a loop, there is no problem.

## Who clears up?

| Way | Languages | Advantage | Price |
|---|---|---|---|
| **By hand** | C | Full control | Forgetting (leak), or releasing too early (crash, security hole) |
| **Rules at translation** | Rust | Safe, without pauses | You have to learn the rules of ownership |
| **Garbage collector** | JavaScript, Python, Java, Go, C# | You do not think about it | Some work and short pauses at run time |

The **garbage collector** (GC) asks only one question: **can one still get there?** It starts from the roots (global variables, the stack) and follows all the arrows, like a [walk through a graph](/en/programming/trees-and-graphs/). What it does not reach is rubbish.

Two objects that point to each other, but to which nobody else points, are therefore rubbish as well.

### Young and old

Most objects live very briefly: an intermediate result, the answer to a request. So the GC looks at the **young** ones often and quickly, and at the **old** ones rarely. Creating many short-lived objects is therefore cheap. Expensive are many that live for a medium time.

## Memory leaks in spite of a GC

A leak is something that can still be reached, but that nobody needs any more. The four usual suspects:

### 1. The map that only grows

```js
const cache = new Map()
app.get('/product/:id', async (req, res) => {
  if (!cache.has(req.url)) cache.set(req.url, await load(req.params.id))
  res.json(cache.get(req.url))
})
```

With each different address (`?utm_source=…`), a new entry. In a test, 200,000 small entries were 43 MB. The remedy is a limit. When it is reached, the one that has not been used for longest goes:

```js title="recent.mjs"
export class Recent {
  #map = new Map()
  constructor(max) { this.max = max }

  get(key) {
    const value = this.#map.get(key)
    if (value !== undefined) { this.#map.delete(key); this.#map.set(key, value) }
    return value
  }

  set(key, value) {
    this.#map.delete(key)
    this.#map.set(key, value)
    if (this.#map.size > this.max) this.#map.delete(this.#map.keys().next().value)
  }
}
```

This uses the fact that a `Map` remembers the order of insertion. With a limit of 1,000, the same 200,000 entries took up less than 1 MB. (For real projects, there are packages such as `lru-cache`.)

### 2. Listeners that nobody unsubscribes

```js
window.addEventListener('resize', this.draw)   // and later removeEventListener?
```

The window lives for ever. So it holds the listener, and the listener holds the whole component. In React, that is what the return value of `useEffect` is for.

### 3. Timers without an end

`setInterval` without `clearInterval` keeps everything that is used inside.

### 4. Closures that hold more than they need

```js
function prepare(largeFile) {
  const lines = largeFile.split('\n')
  return () => lines.length        // holds ALL the lines
}
```

Better: `const count = lines.length`, and return `() => count`.

## Find a leak

1. **Notice it.** Memory that goes up and down like a saw is healthy. If the **lowest points** rise over hours, it is a leak. `process.memoryUsage().heapUsed` in your [monitoring](/en/cloud-devops/monitoring-basics/) shows it.
2. **Make it happen.** Send the same request 10,000 times.
3. **Take two pictures** of the memory (heap snapshots): one before, one after. In the browser under DevTools → Memory. With Node.js: start with `node --inspect`, and connect with Chrome.
4. **Compare them.** What has become more by about 10,000? Then look at who is holding it ("Retainers").

A restart every night is no solution, but in an emergency, an honest bandage. Write down that it is one.

> [!NOTE]
> In a [container](/en/cloud-devops/docker-basics/) with a memory limit, the program is killed without a message when it is exceeded. In the log, there is then only exit code 137. Look at whether your runtime knows the limit.

## Less memory

Usually, you do not have to think about it. With large amounts, you do:

- **Do not load everything.** Read a file [line by line](/en/programming/read-and-write-files/), and process query results in portions. A 5 GB file then needs only a few megabytes.
- **Compact forms.** A million points as `{ x, y }` with decimal numbers needed 80 MB here. As one `Float64Array`, 16 MB, five times less. In addition, neighbours in memory are [faster to read](/en/hardware/cpu-caches/).
- **`WeakMap`**, if you want to note something about an object without keeping it alive.

## Common mistakes

- **Setting variables to `null`** everywhere "so that memory is freed". At the end of the function, that happens by itself.
- **A cache without a limit.**
- **Giving the program more memory** instead of looking for the leak. Then it dies after six days instead of three.
- **Confusing `const b = a` with a copy.**
- **Being afraid of small, short-lived objects.** They are cheap.

## Summary

- The stack holds the running calls and is small. The heap holds objects.
- Variables for objects are arrows. Copying them does not copy the object.
- The garbage collector clears away what can no longer be reached.
- Leaks come from things that still can: maps without a limit, listeners, timers, closures.
- Compare two pictures of the memory to find who is holding on.

## Check yourself

> [!QUESTION] When does the garbage collector remove an object?
>
> - [ ] At the end of the function in which it was created
> - [ ] After a certain time
> - [x] When there is no longer a way to it from the roots
>
> If it was returned or saved somewhere, it goes on living after the function. Only when the last way is gone does it become rubbish.

> [!QUESTION] The memory of your server goes up to 300 MB, down to 100, up to 300, down to 100. What is it?
>
> - [x] Normal, the garbage collector is working
> - [ ] A leak
> - [ ] Too little memory
>
> What matters are the lowest points. If they stay the same, everything is all right. If they rise steadily, something is not being released.

> [!QUESTION] `const b = a; b.name = 'Tom'`. Now `a.name` is `'Tom'` too. Why?
>
> - [ ] A bug in JavaScript
> - [x] Both variables point to the same object
> - [ ] `const` connects them
>
> Only the arrow was copied. For an object of its own, use `{ ...a }` or `structuredClone(a)`.

> [!QUESTION] Which is the most probable leak in a web server?
>
> - [ ] A local variable in a function
> - [ ] A long text in an answer
> - [x] A global `Map` that gets an entry with every request
>
> It is always reachable, and so is everything in it. Without a limit or an expiry, it grows until the end.

**Next:** enough of your own code. Now to that of others: [Read Code You Did Not Write](/en/programming/read-unfamiliar-code/).

**Read more:** MDN on [memory management](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Memory_management), and Node.js on the [search for leaks](https://nodejs.org/en/learn/diagnostics/memory).
