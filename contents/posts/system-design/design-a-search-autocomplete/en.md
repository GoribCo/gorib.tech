---
title: "Design a Search Autocomplete"
description: "Suggestions that appear while you type, faster than the next letter. Prepare the answers, keep them small, and leave out what should never be suggested."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, search, data-structures, interview]
draft: true
---

You type "cof", and there it is already: "coffee table". It seems like magic, and it has a hard limit: whoever types quickly needs about 150 ms for the next letter. If your suggestions come later, they are for a word that is no longer there.

With this design, the interesting thing is how much you can prepare **beforehand**. In the end, the actual work is one single lookup.

We use the [method in seven steps](/en/system-design/system-design-method/).

## 1. What must it do?

- After each letter, the 5 best completions of what has been typed so far.
- "Best" means: most often searched in the last weeks.
- New trends appear within an hour or so.

**Not included:** the search itself, corrections of typing mistakes, personal suggestions. (We will say briefly what they would change.)

## 2. How well?

1. **Quick:** the server needs under 20 ms, because the way through the network takes the rest.
2. **Nothing embarrassing or dangerous** in the suggestions.
3. Not so important: exactness. Whether something is in place 4 or 5, nobody notices. And if the suggestions fail completely, one can still search.

## 3. How much?

- 10 million searches a day, about 6 requests while typing each: 60 million a day, 700 per second, at the peak 3,000.
- 5 million different searches that occur more than a few times, with 25 letters on average: 125 MB of text. A prepared index is many times larger, perhaps some gigabytes.

**That still fits into the memory of one single server.** This one number decides the design: no search cluster, no sharding.

## 4. Interface

```text
GET /suggest?q=cof&lang=en

Cache-Control: public, max-age=300
{ "suggestions": ["coffee", "coffee table", "coffee maker"] }
```

`GET`, and the same for everybody. So browsers and the [CDN](/en/system-design/cdn/) may keep it. A few short beginnings such as "c" or "co" make up a large part of all requests, and never even reach us.

## 5. The simplest version

You have a table with searches and how often they occur. The database can do prefixes:

```sql
CREATE INDEX ON search (text text_pattern_ops);

SELECT text FROM search
WHERE text LIKE 'cof%' ORDER BY count DESC LIMIT 5;
```

Measured with 200,000 different searches:

| Typed | Time |
|---|---|
| `coffee t` | 0.9 ms |
| `coff` | 4.3 ms |
| `c` | 12 ms |

Look at that: the **shorter** the input, the slower. With "c", the database finds tens of thousands of matches, sorts them all and throws nearly all of them away. For a small shop, this is absolutely enough. Take it, and stop here.

For 5 million searches and 3,000 requests per second, it becomes tight, above all with the short beginnings, which are the most frequent.

## 6. Prepare the answers

The idea: the answer for "cof" is the same for everybody and changes at most once an hour. So calculate it **beforehand**, for every beginning:

```js title="auto.mjs"
export function buildIndex(searches, size = 5) {
  const index = new Map()
  const sorted = [...searches].sort((a, b) => b.count - a.count)
  for (const { text } of sorted) {
    for (let length = 1; length <= Math.min(text.length, 20); length++) {
      const prefix = text.slice(0, length)
      const list = index.get(prefix) ?? []
      if (list.length < size) index.set(prefix, [...list, text])
    }
  }
  return index
}
export const normal = text => text.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ')
```

We go through the searches from the most frequent to the rarest. Each is entered under all its beginnings, as long as there are fewer than 5. Because the frequent ones come first, the best 5 automatically stand there.

```text
200,000 searches → 199,528 beginnings, built in 1.0 s, about 120 MB of memory
one lookup: under 0.1 microseconds
'  COFf' → coffee, coffee table, coffee maker, coffee beans, coffee grinder
```

The **answer** is now one access to a [Map](/en/programming/stacks-queues-sets-maps/). It does not matter whether one types "c" or "coffee t".

`normal` makes "  COFf" into "coff": the same form for letters that look the same, lower case, no superfluous spaces. The **same** function must be used when building and when asking. More on this in [Text and Unicode](/en/programming/text-and-unicode/).

### And a trie?

Textbooks take a **trie** here, a tree with one letter per level. It saves memory, because "coffee" and "coffee table" share the beginning. With the best 5 noted at each node, it is just as quick. In JavaScript, a `Map` is often even smaller than a tree of thousands of little objects. For very many entries, there are compact forms that search engines such as Lucene have built in. In an interview, name the trie, and say why it is or is not needed.

## 7. Where do the numbers come from?

```mermaid title="Build aside, then exchange as a whole"
flowchart LR
  S["Searches"] --> L["Log, without<br/>names"]
  L --> Z["Every hour:<br/>count"]
  Z --> F["Filter:<br/>rare, private,<br/>forbidden"]
  F --> B["Build the index,<br/>as a file"]
  B --> O[("Object storage")]
  O --> A1["Server 1"]
  O --> A2["Server 2"]
```

A [scheduled job](/en/data-engineering/schedule-a-pipeline/) counts and builds a **file**. The servers load it, test it, and then exchange the old map for the new one in one step. If the building fails, the old one simply goes on running. That is wonderfully robust: the part that answers the visitors writes nothing, and needs no database.

**Trends.** If you count everything since the beginning, last year's word always wins. So give older searches less weight, for example each week half as much:

```js
const score = weeks => weeks.reduce((sum, count, age) => sum + count * 0.5 ** age, 0)
```

For something very quick, such as breaking news, a small second list from the last ten minutes is added.

### The filter is not a detail

What is suggested looks as if **you** had said it. Therefore:

- **Only what many different people have searched for**, for example at least 50. Otherwise somebody's name with their address, typed in by mistake, appears for everybody. Count **people** and not searches, so that nobody can push a word by typing it a thousand times.
- **A list of what is never suggested:** insults, instructions for harm, claims about people.
- **A quick way to remove something**, within minutes and without a new release.
- **Save no names with the searches**, and delete the raw logs early. What people search for is extremely private.

## In the browser

Half of the speed is made here:

```js title="suggest.js"
let timer, request

input.addEventListener('input', () => {
  clearTimeout(timer)
  request?.abort()                         // the old answer is no longer needed
  const typed = input.value.trim()
  if (!typed) return show([])

  timer = setTimeout(async () => {
    request = new AbortController()
    try {
      const response = await fetch(`/suggest?q=${encodeURIComponent(typed)}`, { signal: request.signal })
      show((await response.json()).suggestions)
    } catch (error) {
      if (error.name !== 'AbortError') show([])
    }
  }, 100)
})
```

- **Wait 100 ms** before asking. Whoever types quickly then causes two requests instead of six.
- **Cancel the previous one.** Otherwise the answer for "co" can arrive after that for "coffee" and overwrite it.
- **If it fails:** show nothing, and no error message.
- **Usable with the keyboard and a screen reader.** There is a [pattern for it](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) that you should follow, because it is more difficult than it looks.

## If more is wanted

| Wish | What changes |
|---|---|
| Typing mistakes ("cofee") | A search engine or trigram comparison, if there are too few matches |
| Beginning in the middle ("table" → "coffee table") | Enter it under every word as well |
| Personal | The person's own last searches, best of all kept only in the browser, above the common ones |
| Several languages | One index per language |
| 500 million entries | Divide by the first letters, but beware: "s" is much larger than "x" |

## Common mistakes

- **Asking the database with every letter**, without an index for prefixes.
- **`LIKE '%cof%'`**, which cannot use a normal index.
- **Not cancelling old answers.**
- **Suggesting everything that has ever been typed.**
- **Building in a search cluster** for something that fits into the memory of one server.

## Summary

- Prepare the answers for every beginning. Then the request is a single lookup.
- The numbers decide: some gigabytes fit into the memory of one server.
- Build the index aside, and exchange it as a whole.
- Suggest only what many people have searched for, and have a quick way to remove something.
- In the browser: wait briefly, cancel old requests, fail silently.

## Check yourself

> [!QUESTION] With the database version, why is "c" slower than "coffee t"?
>
> - [ ] Short texts are harder to compare
> - [x] It finds very many matches and has to sort them all
> - [ ] The index only works from three letters on
>
> The index finds the range quickly, but there are tens of thousands of entries in it. For "coffee t", only a few are left.

> [!QUESTION] You type "co" and then "cof". The answer for "co" arrives last. What must happen?
>
> - [x] It is thrown away
> - [ ] It is shown, because it is the newest
> - [ ] Both are put together
>
> It belongs to an input that is no longer there. If you cancel the old request before the new one, it cannot arrive at all.

> [!QUESTION] Why do you suggest only searches that at least 50 different people have made?
>
> - [ ] So that the index is built faster
> - [ ] Because rare words are misspelled
> - [x] So that nothing private from a single person appears for everybody
>
> People accidentally type addresses, names or even passwords into search fields. Counting different people also prevents one person from pushing a word.

> [!QUESTION] The hourly building of the index fails. What do visitors notice?
>
> - [ ] The search is down
> - [x] Almost nothing, the previous index goes on running
> - [ ] The suggestions are empty
>
> Answering and building are separate. New trends are missing for an hour. But an alarm should still tell you.

**Next:** from a design where mistakes hardly matter to one where they cost money: [Design a Payment System](/en/system-design/design-a-payment-system/).

**Read more:** the [pattern for accessible input with suggestions](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) by the W3C.
