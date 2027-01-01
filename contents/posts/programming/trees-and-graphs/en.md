---
title: "Trees and Graphs"
description: "Folders, comments, routes, dependencies: data that point to each other. Walk through a tree, find the shortest way, and put tasks into the right order."
author: gorib-tech
date: 2026-12-27
updated: 2027-01-01
level: intermediate
tags: [algorithms, data-structures, graphs, trees]
---

How does `npm` know which package to install first? How does a map find the way? Why can a comment have answers that have answers? Behind all of it are **things with connections**.

Lists are good for things in a row. As soon as something points to several others, you need trees and graphs. They sound like university, but you are already working with them every day: folders, menus, the HTML of a page, the management of a company.

You need [Recursion](/en/programming/recursion/) and [Stacks, Queues, Sets and Maps](/en/programming/stacks-queues-sets-maps/).

## Tree: everybody has one parent

A tree has a beginning (the **root**), and each part has exactly **one** parent, but any number of children. In a database, trees usually lie as a flat list:

```js title="categories.mjs"
const categories = [
  { id: 1, parent: null, name: 'Books' },
  { id: 2, parent: 1, name: 'Novels' },
  { id: 3, parent: 1, name: 'Science' },
  { id: 4, parent: 3, name: 'Physics' },
]
```

Two steps make a tree of it: first sort by parent, then walk through:

```js
const children = Map.groupBy(categories, category => category.parent)

function show(parent, depth = 0) {
  for (const category of children.get(parent) ?? []) {
    console.log('  '.repeat(depth) + category.name)
    show(category.id, depth + 1)
  }
}
show(null)
```

```text
Books
  Novels
  Science
    Physics
```

The beginner's mistake is to search the **whole** list for the children in each step. With 10,000 categories, that is 100 million comparisons. With `groupBy`, each is touched once.

And do not make a database query for each level either. PostgreSQL can fetch a whole branch with **one** `WITH RECURSIVE`.

## Two ways to walk

```mermaid title="The same tree, two orders"
flowchart TD
  A["A"] --> B["B"]
  A --> C["C"]
  B --> D["D"]
  B --> E["E"]
  C --> F["F"]
```

- **Into the depth first:** A, B, D, E, C, F. Always go down first, then back. With recursion or a stack. Good for: showing, adding up sizes of folders, deleting.
- **Into the breadth first:** A, B, C, D, E, F. Level by level. With a queue. Good for: finding the **nearest**.

The only difference in the code is whether you take the next one from the end (stack) or from the beginning (queue).

### Search trees

A special tree keeps its contents sorted: smaller ones to the left, larger ones to the right. With each step, half falls away. A million entries need about 20 steps. The [index of a database](/en/databases/database-indexing/) is a relative of it (a B-tree), with hundreds of children per node, so that even for billions of rows, a few steps are enough.

## Graph: anybody may point to anybody

In a graph, there are only **nodes** and **edges** (connections). Several ways to the same goal are allowed, and circles too. Stations and lines, people and friendships, pages and links.

The simplest form in code: for each node, a list of its neighbours.

```js
const map = {
  Home: ['Market', 'School'],
  Market: ['Home', 'Station'],
  School: ['Home', 'Library'],
  Library: ['School', 'Station'],
  Station: ['Market', 'Library', 'Airport'],
  Airport: ['Station'],
  Island: [],
}
```

Two properties to ask about: do the edges have a **direction** (one-way street, "follows")? And do they have a **weight** (kilometres, price)?

> [!WARNING]
> In a graph, you can walk in circles. So **always** remember where you have already been. In a tree, you may leave that out. In a graph, your program would run for ever.

## The shortest way

How do you get from home to the airport with as few stops as possible? Into the breadth, starting from home: first everything at distance 1, then 2, and so on. The first time you reach the goal, it is the shortest way.

```js title="graph.mjs"
export function shortestPath(graph, from, to) {
  const cameFrom = new Map([[from, null]])
  const queue = [from]
  for (const place of queue) {               // the queue grows while we walk through it
    if (place === to) break
    for (const next of graph[place] ?? []) {
      if (cameFrom.has(next)) continue       // already seen
      cameFrom.set(next, place)
      queue.push(next)
    }
  }
  if (!cameFrom.has(to)) return null
  const path = []
  for (let place = to; place !== null; place = cameFrom.get(place)) path.unshift(place)
  return path
}
```

```text
[ 'Home', 'Market', 'Station', 'Airport' ]
null        ← for the island
```

`cameFrom` does two jobs: it remembers who has already been visited, and from where. At the end, you follow the track back.

The effort: each node and each edge is looked at once, so [O](/en/programming/big-o/)(nodes + edges). For 100,000 people with 200 friends each, it is a matter of seconds or less.

### And with kilometres?

If the edges have different lengths, "fewest stops" is not "shortest". Then you do not take the oldest from the queue next, but the one with the **smallest distance so far**. This is **Dijkstra's algorithm**, and for it, one uses a priority queue. If you also estimate how far the goal still is, it is **A\***, which is used in games. For real roads, take a finished map service.

## The right order

Tasks depend on each other. The app needs the database and the settings, and the database needs the settings. What first?

```js title="graph.mjs (continued)"
export function order(dependsOn) {
  const done = new Set(), inProgress = new Set(), result = []
  function visit(task) {
    if (done.has(task)) return
    if (inProgress.has(task)) throw new Error(`Circle at ${task}`)
    inProgress.add(task)
    for (const other of dependsOn[task] ?? []) visit(other)
    inProgress.delete(task)
    done.add(task)
    result.push(task)
  }
  Object.keys(dependsOn).forEach(visit)
  return result
}
```

```js
order({ app: ['database', 'config'], database: ['config'], config: [], tests: ['app'] })
// [ 'config', 'database', 'app', 'tests' ]
```

The idea: before a task is done, everything that it needs is done first. That is called **topological sorting**. `npm`, build tools, [pipelines](/en/data-engineering/schedule-a-pipeline/) and spreadsheets do it all the time.

And what if A needs B, B needs C, and C needs A? Then there is no order. `inProgress` notices it: `Circle at a`. It is the same circle as with a [deadlock](/en/databases/locks-and-deadlocks/), and with two files that import each other.

## Who belongs together?

Another question about graphs: not "what is the way?", but only "**are** these two connected?" Two customer accounts share a phone number, a third one shares an address with the second. Do all three belong to the same household? And new connections keep coming.

You could walk through the graph again for each question. It is quicker to give every group a **leader**. Two people are in the same group if they have the same leader. If two groups join, one leader simply gets the other as a boss. This is called **union-find**:

```js title="groups.mjs"
export class Groups {
  #parent = new Map()

  leader(item) {
    if (!this.#parent.has(item)) this.#parent.set(item, item)
    let top = item
    while (this.#parent.get(top) !== top) top = this.#parent.get(top)
    while (item !== top) {                       // shorten the way for next time
      const next = this.#parent.get(item)
      this.#parent.set(item, top)
      item = next
    }
    return top
  }

  join(a, b) { this.#parent.set(this.leader(a), this.leader(b)) }
  together(a, b) { return this.leader(a) === this.leader(b) }
}
```

```js
const groups = new Groups()
groups.join('Amina', 'Ravi')
groups.join('Lucía', 'João')
groups.join('Ravi', 'João')
groups.together('Amina', 'Lucía')   // true
groups.together('Amina', 'Omar')    // false
```

Because each question shortens the way to the leader, later ones are answered almost at once. But it can only join. Separating a group again is not possible, and it does not tell you **how** two are connected.

## Where does this come up in your work?

| Task | It is really |
|---|---|
| Comments with answers | Tree, into the depth |
| "Who is this person's highest boss?" | Tree, upwards |
| "People you may know" | Graph, breadth to distance 2 |
| Order of database migrations | Topological sorting |
| "Do these accounts belong together?" | Union-find |
| "What breaks if I change this module?" | Graph, backwards |
| Remove unused packages | Everything that cannot be reached from the beginning |
| Garbage collection | [The same](/en/programming/memory-stack-heap-gc/) |

If you recognise a problem as a graph, it is usually half solved, because the algorithms are known.

## Do you need a special database?

Mostly not. A table `edge (from, to)` and `WITH RECURSIVE` are enough for trees and small distances. A graph database is worth it if the **connections** are the main thing, and questions go over many steps, for example in the search for fraud.

## Common mistakes

- **Not remembering visited nodes.**
- **Searching the whole list for children** in every step.
- **Recursion with very deep data.** From about ten thousand levels on, the [stack](/en/programming/memory-stack-heap-gc/) overflows. Then use a stack of your own.
- **Going into the depth for the shortest way.** This finds **a** way, but not the shortest.
- **`queue.shift()` in large arrays**, which can be slow. In our code, we walk through the growing array instead.

## Summary

- In a tree, each has one parent. In a graph, anybody may point to anybody.
- Into the depth with a stack or recursion, into the breadth with a queue.
- The breadth finds the way with the fewest steps. With weights, use Dijkstra.
- Topological sorting puts dependent tasks in order and finds circles.
- If you only want to know who belongs together, union-find is enough.
- In graphs, always remember what has been visited.

## Check yourself

> [!QUESTION] You want to find the connection with the fewest changes. Which way do you walk?
>
> - [ ] Into the depth
> - [x] Into the breadth
> - [ ] At random
>
> The breadth looks at everything with 1 change first, then with 2. The first hit is therefore the shortest. The depth could find a long detour first.

> [!QUESTION] What happens if you do not remember visited nodes in a graph?
>
> - [x] The program can walk in a circle for ever
> - [ ] It finds a shorter way
> - [ ] It becomes faster
>
> From A to B and back to A, again and again. A set of visited nodes prevents it.

> [!QUESTION] Module A imports B, B imports C, and C imports A. What does a topological sort say?
>
> - [ ] A, B, C
> - [ ] C, B, A
> - [x] There is no valid order
>
> Each waits for another. Such a circle must be broken up, for example by moving the common part into a fourth module.

> [!QUESTION] You have 10,000 categories as a list with `parent`. How do you build the tree quickly?
>
> - [ ] Search the whole list for each category
> - [x] First group by `parent` once, and then look up
> - [ ] One database query for each category
>
> Grouping goes through the list once. After that, the children of each category are found in one step.

**Next:** why does looking up in a `Map` go so fast? [Hash Tables](/en/programming/hash-tables/).

**Read more:** [VisuAlgo](https://visualgo.net/en) shows these algorithms step by step as moving pictures.
