---
title: "Learn a Second Language: What Changes and What Stays"
description: "Write the same program in JavaScript and Python, see how much you already know, and learn the differences that cause bugs."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [python, javascript, programming, beginners]
draft: true
---

Your first programming language took months. Now a job advert asks for Python, or a friend's project is in Go. Do you have to begin again?

No. Most of what you learned was not JavaScript. It was variables, decisions, loops, functions, lists, and how to look for a mistake. All that comes with you. A second language is like driving another car: the lights are somewhere else, but you can drive.

In this post, you compare JavaScript with **Python**, step by step, and get a plan that works for any language.

## The same program twice

It counts words and shows those that appear more than once. First in JavaScript:

```js title="words.js"
function countWords(text) {
  const counts = new Map()
  for (const word of text.toLowerCase().split(' ')) {
    counts.set(word, (counts.get(word) ?? 0) + 1)
  }
  return counts
}

const counts = countWords('the tea and the rice and the rain')

for (const [word, number] of counts) {
  if (number > 1) {
    console.log(`${word}: ${number}`)
  }
}
```

And in Python:

```python title="words.py"
def count_words(text):
    counts = {}
    for word in text.lower().split():
        counts[word] = counts.get(word, 0) + 1
    return counts


counts = count_words("the tea and the rice and the rain")

for word, number in counts.items():
    if number > 1:
        print(f"{word}: {number}")
```

Both print:

```text
the: 3
and: 2
```

You have perhaps never seen Python, and you can read it. Go through it line by line and find the partner of each line.

| Idea | JavaScript | Python |
|---|---|---|
| Function | `function name(a) { … }` | `def name(a):` |
| What belongs together | Braces `{ }` | The **indentation** |
| New variable | `const`, `let` | Just write it |
| Loop | `for (const x of list)` | `for x in list:` |
| Text with values | `` `${word}: ${number}` `` | `f"{word}: {number}"` |
| Key and value | `Map` or object | `dict` |
| List | Array | `list` |
| Nothing | `null`, `undefined` | `None` |
| And, or, not | `&&`, `\|\|`, `!` | `and`, `or`, `not` |
| Names | `countWords` | `count_words` |

The indentation is the biggest change for the eye. In JavaScript, it is only for people. In Python, it is part of the program: if you move a line to the left, it no longer belongs to the loop.

To run it, install Python from [python.org](https://www.python.org/downloads/), save the file and type `python3 words.py` (on Windows, `py words.py`).

## The dangerous part: what looks the same but is not

New words are easy, because you notice that you do not know them. The bugs come from things that you believe you know:

| Expression | JavaScript | Python |
|---|---|---|
| Is an empty list "true"? | Yes | **No** |
| `[1, 2]` equal to `[1, 2]`? | No, two different lists | **Yes**, it compares the contents |
| `"3" + 2` | `"32"` | **`TypeError`** |
| `"3" * 2` | `6` | **`"33"`** |
| A name that is missing in the data | `undefined` | **`KeyError`** |
| 2 to the power of 100 | Rounded | **Exact** |
| Length of an emoji such as thumbs up | 2 | **1** |

Look at the third line. Python stops where JavaScript goes on and calculates something. Neither is wrong. They are different decisions: Python would rather complain early.

And here is one that surprises everybody who comes from JavaScript:

```python
def add(item, items=[]):
    items.append(item)
    return items


print(add("tea"))
print(add("rice"))
```

```text
['tea']
['tea', 'rice']
```

In JavaScript, a default value is made new for each call. In Python, it is made **once**, when the function is defined. So the tea is still in it. Python programmers write `items=None` and make the list inside the function.

You cannot guess such things. That is why it pays to look for them: search for "Python for JavaScript developers", or "common mistakes" in your new language.

## Every language has its own manners

You can write Python that looks like JavaScript:

```python
prices = [4, 12, 7]
result = []
for i in range(len(prices)):
    if prices[i] > 5:
        result.append(prices[i] * 2)
```

It works. But somebody who knows Python would write:

```python
result = [price * 2 for price in prices if price > 5]
```

Both give `[24, 14]`. Code that follows the habits of a language is called **idiomatic**. You learn it by **reading** good code, and by letting tools help: every large language has a formatter and a linter.

## A plan for two weeks

```mermaid title="From known to new"
flowchart LR
  A["Official<br/>tutorial"] --> B["Rebuild something<br/>you know"]
  B --> C["Compare with<br/>good code"]
  C --> D["Build something<br/>typical"]
```

1. **Read the official tutorial quickly.** For Python, it is [here](https://docs.python.org/3/tutorial/), for Go, there is a [tour](https://go.dev/tour/) in the browser. Skip what you know, and stop where something is different.
2. **Rebuild a program that you already have.** Your [to-do app](/en/programming/command-line-todo-app/) is perfect. You know what it should do, so you can think only about the language.
3. **Learn the tools:** how to install packages, run tests and find mistakes. In Python: `pip`, `venv`, `pytest`.
4. **Compare.** Look at how others have solved the same thing. Exercises on [Exercism](https://exercism.org/) show you the solutions of others after yours.
5. **Build something for which the language is known.** In Python, for example, evaluate a file with data. In that way, you see why people like it.

Have a list next to you: "How do I do … here?" Read a file, make a request, sort a list, handle an error. When you can answer ten such questions, you can work.

## Which one should be the second?

Choose by what you want to **do**:

| You want to | A good choice |
|---|---|
| Work with data or AI, or automate small things | Python |
| Find mistakes in large JavaScript projects earlier | [TypeScript](/en/programming/typescript-basics/) |
| Write servers and tools for the cloud | Go |
| Work in large companies, or on Android | Java or Kotlin |
| Understand what happens near the machine | C or Rust |
| Ask questions of databases | [SQL](/en/databases/sql-basics/). You will need it with all of them |

If you have a job advert or a project in mind, let it decide. If you just want to widen your view, take one that is **different** from your first one.

But do not change too early. If you cannot yet write a small program without help, a second language will not solve that. You would only have two beginnings.

## Common mistakes

- **Changing the language when it gets difficult.** The difficult things, such as recursion, wait for you in every language.
- **Translating word by word.** Ask how it is done here.
- **Only reading.** You learn it in your fingers.
- **Believing that a language is better.** Each makes something easy and something else hard.
- **Collecting languages.** Knowing one well is worth more than knowing five a little.

## Summary

- Most of what you know is not tied to a language.
- New words are easy. Watch out for what looks the same but behaves differently.
- Every language has its own style. Read good code to learn it.
- Rebuild something that you know, then build something typical.
- Choose by what you want to do.

## Check yourself

> [!QUESTION] What causes the most bugs when you change to a second language?
>
> - [ ] Words that you have never seen
> - [x] Things that look familiar but behave differently
> - [ ] The names of the files
>
> You look up what you do not know. What you believe you know, you do not check, for example whether an empty list counts as true.

> [!QUESTION] In Python, you move the last line of a loop to the left. What happens?
>
> - [ ] Nothing, spaces are only for people
> - [ ] The program becomes faster
> - [x] The line no longer belongs to the loop
>
> In Python, the indentation says what belongs together. The line then runs once after the loop, and not for each item.

> [!QUESTION] What is a good first project in a new language?
>
> - [x] A small program that you have already written in another one
> - [ ] A large app that you have always wanted to have
> - [ ] A copy of a program that you do not understand
>
> You already know the solution, so all your attention is on the language. The large app can come afterwards.

> [!QUESTION] You have programmed in JavaScript for three weeks, and recursion is difficult. Should you try Python?
>
> - [ ] Yes, recursion is easier there
> - [x] No, the idea is the same in both
> - [ ] Yes, because one should know two languages early
>
> Recursion works in the same way in almost every language. Stay with one until you can write small programs in it by yourself.

**Next:** you have an assistant that can write code in every language. How do you use it and still learn? [Learning with AI Assistants](/en/ai/learning-with-ai-assistants/).

**Read more:** the [Python tutorial](https://docs.python.org/3/tutorial/) from the people who make the language.
