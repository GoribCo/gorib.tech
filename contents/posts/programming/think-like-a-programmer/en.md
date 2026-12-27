---
title: "Think Like a Programmer: Break a Problem into Steps"
description: "The hardest part of programming is not the code. Learn to turn a wish into small, exact steps, on paper first, with a method you can use for every program."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [programming, problem-solving, beginners]
draft: true
---

Many people learn the words of a programming language and then sit in front of an empty file. They know what `if` means, but not what to write. The missing part is not a word. It is the way from "I want this" to "do this, then that".

You can practise that without a computer. In this post you need a pen and paper, and at the end a web browser.

## Exact enough for a machine

Ask a friend to make tea, and you get tea. Ask a machine, and you get questions. How much water? How hot? How long? What if there is no tea in the box?

A list of steps that is so exact that nobody has to guess is called an [algorithm](/glossary/#algorithm). A recipe is almost one. "Add salt to taste" is the line where a machine gives up.

So the first skill is to notice where you have left something out.

## A small one to begin with

> 130 children go on a trip. A bus has 50 seats. How many buses do we need?

You calculate 130 ÷ 50 = 2.6. A computer would happily print `2.6`. But nobody can order 2.6 buses, so we round **up**, to 3.

And if there are exactly 100 children? 100 ÷ 50 = 2, and there is nothing to round. And with 0 children? 0 buses. The rule "divide, then round up" is right in all three cases.

In this tiny task, we have already done everything that matters: understand the question, find a rule, and test it with other numbers.

## A method in five steps

```mermaid title="From a wish to a program"
flowchart LR
  A["Understand"] --> B["Do it<br/>by hand"]
  B --> C["Write<br/>the steps"]
  C --> D["Test the steps<br/>on paper"]
  D --> E["Write<br/>the code"]
  D -->|something is wrong| B
```

We use it for this task:

> Find the longest word in a sentence.

### 1. Understand the question

What goes in, and what should come out? Write down an example:

| Input | Output |
|---|---|
| `We drink tea in the garden` | `garden` |

Then ask about the strange cases:

- What if two words are equally long? Let us say: take the first one.
- What if the sentence is empty? Then the answer is an empty text.
- Does a comma belong to the word? For now, we use sentences without commas.

Nobody told us these things. A large part of programming is to notice such questions, and to ask them **before** writing code.

### 2. Do it by hand

You saw "garden" at once. That does not help, because a computer cannot "see" it. So make it harder for yourself: cover the sentence with a piece of paper, and uncover only one word at a time.

What do you have to remember while you go through it? Not all the words. Only **the longest one so far**.

This is the heart of the solution, and you found it by watching yourself.

### 3. Write the steps

In normal words, one step per line:

```text
split the sentence into words
the longest word so far is empty

for each word:
    if it is longer than the longest so far:
        it becomes the longest so far

the answer is the longest so far
```

This is called **pseudocode**. It has no strict rules. It should only be so exact that somebody else could follow it without asking you.

### 4. Test the steps on paper

Now **you** are the computer. Follow the lines strictly, and write down what you remember:

| Word | Length | Longer than the longest so far? | Longest so far |
|---|---|---|---|
| | | | (empty) |
| We | 2 | 2 > 0, yes | We |
| drink | 5 | 5 > 2, yes | drink |
| tea | 3 | no | drink |
| in | 2 | no | drink |
| the | 3 | no | drink |
| garden | 6 | 6 > 5, yes | garden |

It works. Now the strange cases: with "red box", both have three letters. "red" comes first, and "box" is not **longer**, so "red" stays. That is what we wanted. With an empty sentence, the answer stays empty.

If we had written "longer **or equal**", the last one would win. One small word, another result. It is much cheaper to find that on paper.

### 5. Write the code

Only now comes the programming language. Open the Console of your browser and paste this:

```js title="longest.js"
const sentence = 'We drink tea in the garden'
const words = sentence.split(' ')

let longest = ''

for (const word of words) {
  if (word.length > longest.length) {
    longest = word
  }
}

console.log(longest)
```

```text
garden
```

Do not worry about each sign. The [next part](/en/programming/javascript-basics/) explains them. But compare it with the steps: every line of the pseudocode has become a line of code. The thinking was already done.

## Three building blocks

Look at the steps again. There are only three kinds:

- **One after the other:** do this, then that.
- **Decide:** if something is true, do this.
- **Repeat:** for each word, do this.

Every program is made of these three. When you are stuck, ask: Is there something to decide here? Is there something to repeat?

## When the problem is big

"Build a shop" cannot be done in five steps. So cut it into pieces until each piece is something that you know how to do:

```mermaid title="Cut until the pieces are small"
flowchart TD
  A["A small shop"] --> B["Show the products"]
  A --> C["Fill a cart"]
  A --> D["Pay"]
  C --> C1["Add a product"]
  C --> C2["Remove a product"]
  C --> C3["Calculate the total"]
  C3 --> C4["Price × quantity<br/>for each line"]
  C3 --> C5["Add up<br/>all lines"]
```

You may not know how to build a shop. But "price times quantity" you can do today. And when all the small pieces work, you put them together.

Two things help here:

- **Begin with the simplest version that does something.** A shop with one product and no payment is a start. You can see it, try it, and make it better.
- **Solve an easier problem first.** If you cannot find the longest word in a whole book, find the longer one of **two** words. Then think about three.

## When you are stuck

- **Go back to the example.** Take smaller numbers and do it by hand again, slowly.
- **Say it out loud.** Explain each step to somebody, even to a plant. You often hear the gap yourself.
- **Have I seen something similar?** "The longest word", "the highest price" and "the oldest person" are the same problem. Go through all, and remember the best so far.
- **Take a walk.** This is not a joke. Many solutions come when you are not looking for them.

Being stuck is normal, and it is not a sign that you are not made for this. People with twenty years of experience are stuck every week. They only know what to do then.

## Try it yourself

On paper, with a table as above. No code is needed.

1. A list of prices: how many of them are above 10?
2. A word: is it the same forwards and backwards, like "level"?
3. The current time and the times of a bus: when does the next one leave? What if the last one has already gone?

For each one, think of two strange cases before you begin.

## Common mistakes

- **Starting with the code.** Then you think about brackets and about the problem at the same time.
- **Steps that are too big.** "Find the longest word" is the task, not a step.
- **Testing only the friendly example.** Try nothing, one, two equal ones, and very many.
- **Looking up the solution after two minutes.** The search itself is the exercise. Give yourself at least twenty.
- **Wanting to find the best solution at once.** First one that works, then a better one.

## Summary

- Programming means giving steps that are so exact that nobody has to guess.
- Understand, do it by hand, write the steps, test them on paper, and then write the code.
- Every program consists of doing one thing after another, deciding and repeating.
- Cut big problems into pieces until you know how to solve each piece.
- Look for strange cases before the users find them.

## Check yourself

> [!QUESTION] Your steps say "for each word: if it is longer than or equal to the longest so far, it becomes the longest so far". What is the answer for "red box"?
>
> - [ ] red
> - [x] box
> - [ ] Both
>
> "box" is not longer, but equal, and so it replaces "red". With "longer than" only, the first one would stay.

> [!QUESTION] What is a good first step when you get a new task?
>
> - [ ] Choose a programming language
> - [ ] Write the code for the easy part
> - [x] Write down an example of what goes in and what comes out
>
> An example shows whether you have understood the task. It is also your first test later.

> [!QUESTION] A task feels far too big. What helps most?
>
> - [x] Cut it into pieces until you know how to do one of them
> - [ ] Wait until you have learned the whole language
> - [ ] Write everything in one go, and look for mistakes afterwards
>
> Nobody can think about a whole shop at once. A small piece can be finished and tested, and then you take the next one.

> [!QUESTION] You are looking for the cheapest product in a list. Which problem is it most similar to?
>
> - [ ] How many buses do we need?
> - [x] What is the longest word?
> - [ ] Is the word the same backwards?
>
> In both cases you go through everything once and remember the best so far. Only the comparison is different.

**Next:** now learn the words for these steps: [JavaScript Basics](/en/programming/javascript-basics/).

**Read more:** the free course [CS50x](https://cs50.harvard.edu/x/) from Harvard begins in the same way, with problems and algorithms before code.
