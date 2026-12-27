---
title: "The Coding Interview: What to Expect"
description: "45 minutes, one task, somebody watching. How to think aloud, which ten patterns come up most, one example from the first question to the end, and how to practise without going mad."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, interview, algorithms, programming]
draft: true
---

"Find the longest piece of a text without a repeated letter." You know that you can program. But somebody is watching, the clock is running, and suddenly you do not remember how a loop works.

This is normal. A coding interview is not everyday work. It is a **performance** with its own rules, and it can be practised like one. The good news: they do not only look at whether it works in the end, but at **how you get there**.

You need [Big O](/en/programming/big-o/), [Hash Tables](/en/programming/hash-tables/) and [Trees and Graphs](/en/programming/trees-and-graphs/).

## The formats

| Format | How it works | What counts |
|---|---|---|
| **Live task** | 30 to 60 minutes, one or two tasks | Thinking aloud, the way |
| **Online test** | Alone with a clock, automatic checking | It must run, with all edge cases |
| **Close to practice** | Extend a small project, find a bug, review | Reading, asking, tests |
| **Task at home** | Some hours at home, then a conversation | Clean, explained, not too much |

Ask **beforehand** which one it is, in which language, and whether an AI assistant is allowed. More and more companies allow it, and then look at how you check it. Others forbid it. Using one secretly is a reason to be turned down, and usually, one notices.

## Six steps for every task

```mermaid title="Do not write before step 4"
flowchart LR
  A["1. Repeat<br/>and ask"] --> B["2. Examples,<br/>also odd ones"]
  B --> C["3. Simple way,<br/>name the cost"]
  C --> D["4. Better way,<br/>agree on it"]
  D --> E["5. Write,<br/>speak aloud"]
  E --> F["6. Test<br/>by hand"]
```

With our example:

**1. Repeat and ask.** "So, for `abcabcbb`, the answer is 3, because of `abc`? Do I return the length or the text? Are upper and lower case different? Can it be empty?"

**2. Examples.** Write them down: `abcabcbb` → 3, `bbbb` → 1, empty → 0, `abba` → 2. You will need them in step 6.

**3. The simple way.** "I could take every start and every end, and check each time whether something is repeated. That is O(n³). It works, but it is slow." Say it even if you know the better one. It shows that you have a solution.

**4. The better way.** "I do too much work twice. If I have a piece without repetition and look at the next letter, I only have to know whether it is already in there. So I keep a window and move its beginning. For each letter, I remember where I last saw it. That is one pass, O(n)." Then: "Shall I write it like this?"

**5. Write.**

```js title="longest.mjs"
export function longestWithoutRepeat(text) {
  const lastSeen = new Map()
  let start = 0, best = 0
  for (const [i, letter] of [...text].entries()) {
    if (lastSeen.get(letter) >= start) start = lastSeen.get(letter) + 1
    lastSeen.set(letter, i)
    best = Math.max(best, i - start + 1)
  }
  return best
}
```

**6. Test by hand.** Go through `abba` with your finger, line by line. That is the case in which many solutions fail: at the second `a`, the last seen place (0) lies **before** the window. Hence the comparison `>= start`. (For a new letter, it compares `undefined >= 0`, which is false. Say that aloud, because it is a little trick.)

Results: `'' → 0, 'a' → 1, 'abcabcbb' → 3, 'bbbb' → 1, 'pwwkew' → 3, 'abba' → 2`. A comparison with the simple way on 3,000 random texts showed no differences. That is also a good answer to "How would you make sure of it?".

## The ten patterns

Behind hundreds of tasks, there are few ideas. Learn to recognise them:

| You read … | Think of |
|---|---|
| "Is it in there?", "how often?", "find a pair" | [Map or Set](/en/programming/hash-tables/) |
| "Longest/shortest **continuous** piece" | Sliding window |
| Sorted, "find a pair", from both ends | Two pointers |
| Sorted, "find", or "smallest value for which …" | [Binary search](/en/programming/searching-and-sorting/) |
| Brackets, "last one first", undo | [Stack](/en/programming/stacks-queues-sets-maps/) |
| Tree, folders, all paths | [Depth, recursion](/en/programming/trees-and-graphs/) |
| "Fewest steps", grid, labyrinth | [Breadth, queue](/en/programming/trees-and-graphs/) |
| "The k largest" | Sort, or a heap |
| Overlapping times | Sort by the beginning |
| "How many ways", "best sum" | [Dynamic programming](/en/programming/dynamic-programming/) |

For the most part, the first five are enough.

## When you are stuck

It will happen. What helps, in this order:

1. **Solve a small example by hand**, and watch yourself: what is your head doing?
2. **Ask: what am I doing twice?** Usually the answer is: remember it in a map.
3. **Would sorting help?**
4. **Say where you are stuck.** "I have the window, but I am not sure how the beginning moves." The person usually **wants** to help, and taking up a hint counts for you and not against you.
5. **Write the simple solution.** A slow one that works is better than a fast one that is half finished.

If you need a moment: "Let me think for a minute." Silence that has been announced is fine.

## What is judged

- **Understanding:** did you ask before you wrote?
- **Solving:** is there a way, and do you know what it costs?
- **Code:** clear names, small functions. `lastSeen` and not `m`
- **Checking:** did you find your own mistakes?
- **Working together:** would I like to work on a problem with this person?

Perfect grammar of the language is not on the list. "I don't know the exact name of the method, I would look it up" is all right almost everywhere.

## Practise

**Little and often.** 45 minutes a day for four to six weeks beats a weekend with 12 hours.

**By patterns**, and not at random: five tasks on "Map", then five on "Window". [NeetCode](https://neetcode.io/practice) has such a list, free of charge.

**Like this, for each task:**

1. Try it for 25 minutes, without help.
2. If you are stuck: look at the **idea**, and not at the code. Then write it yourself.
3. Write one sentence about it: "I should have noticed that …"
4. Do it again after three days, from memory. This is the step that everybody leaves out, and it brings the most.

About 60 to 80 tasks that you have really understood are enough for most companies.

**Aloud.** At least a third of them with your voice. With a friend, or with a recording. Speaking while thinking is a skill of its own.

**In the real tool.** Many interviews run in a simple editor without completion. Practise there, too.

## The task at home

- **Keep to the time** that they give. Write down what you would do with more.
- **A README**: how to start it, which decisions you made, what is missing.
- **Tests** for the most important things.
- **Not more than was asked.** A login system that nobody wanted counts against you.

If it is meant to take more than about four hours, you may ask whether there is another way. People with a family or a second job do not have a free weekend, and good companies know that.

## On the day

Sleep more than you study. Try out the camera, the microphone and the link. Water, paper. Choose the language that you know best, and not the most fashionable one.

And afterwards, whatever the result: write down the task and the place where you were stuck. A rejection often has reasons that you never learn: another candidate, a frozen budget, a bad day of the other person. It does not measure your worth. Many excellent people have been turned down many times.

## Is this fair?

Not really. It favours those who have time to practise and who are calm under observation. Many teams have therefore changed to tasks close to practice. If you need more time or another form, for example because of a disability, ask for it. And you are testing **them** too: how do they treat you if you are stuck?

## Common mistakes

- **Writing at once.**
- **Being silent for ten minutes.**
- **Learning solutions by heart.** A small variation, and nothing is left.
- **Not testing**, but saying "finished".
- **Doing 300 tasks** and never repeating one.

## Summary

- Repeat, examples, simple way, better way, write, test.
- Think aloud, and take up hints.
- About ten patterns cover most tasks.
- Little every day, by patterns, and repeated from memory.
- A simple solution that works beats a clever one that is unfinished.

## Check yourself

> [!QUESTION] You recognise the task at once and know the fast solution. What do you do?
>
> - [ ] Write it down as quickly as possible
> - [x] Say that you know it, still clarify the task, and explain the way there
> - [ ] Keep quiet about it and pretend to think
>
> Honesty makes a good impression, and the details may differ from the version that you know. Often you will then get another task or a deeper conversation.

> [!QUESTION] "Find the longest continuous piece in which …". Which pattern do you think of first?
>
> - [x] Sliding window
> - [ ] Dijkstra
> - [ ] Stack
>
> "Continuous" is the sign. You move the end forward and pull the beginning along if the condition is broken.

> [!QUESTION] Ten minutes are left, and your fast solution does not work. What now?
>
> - [ ] Go on and hope
> - [ ] Delete everything without saying anything
> - [x] Write the simple one that surely works, and explain how the fast one would go
>
> A working solution with a known cost, plus a clear idea for a better one, says much more than unfinished code.

> [!QUESTION] Which practice brings the most?
>
> - [ ] Reading a new solution every day
> - [x] Solving a task yourself again some days later, without looking
> - [ ] Only the hardest tasks
>
> What you have fetched from memory yourself stays. When reading, everything seems logical, and that deceives.

**Next:** you have finished [Become a Better Programmer](/series/become-a-better-programmer/). From here, it goes on with [Become a Mid-Level Backend Developer](/series/mid-level-backend-developer/) or [System Design in Practice](/series/system-design-in-practice/).

**Read more:** the free [practice list by NeetCode](https://neetcode.io/practice), ordered by patterns.
