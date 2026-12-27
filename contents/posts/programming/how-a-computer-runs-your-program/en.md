---
title: "How a Computer Runs Your Program"
description: "What happens between the text that you write and the result on the screen: processor, memory, compiler and interpreter, with a tiny computer that you can run yourself."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [programming, computers, beginners]
draft: true
---

You type a few words, press Enter, and the computer does what you asked. But a computer does not understand words. It does not even know what a number is, in the way that you do. So who reads your program, and what happens to it?

You do not need the answer to write your first line of code. But it makes many things less mysterious: why a program forgets everything when it ends, why a computer does exactly what you wrote and not what you meant, and why there are so many programming languages.

You need no experience for this post. If you want to try the example, a web browser is enough.

## Three parts that you should know

```mermaid title="Where a program lives while it runs"
flowchart LR
  D["Storage<br/>keeps files"] -->|load| M["Memory<br/>holds what is in use"]
  M -->|instructions and data| C["Processor<br/>does the work"]
  C -->|results| M
  M -->|save| D
```

- **Storage** (a disk or SSD) keeps your files, also when the power is off. Your program lies here as a file, like a photo.
- **Memory**, or [RAM](/glossary/#ram), holds what is needed right now. It is much faster than storage, but it is empty after you switch the computer off.
- The **processor**, or [CPU](/glossary/#cpu), does the work. It takes one instruction from memory, carries it out, and takes the next one.

Think of a kitchen. Storage is the cupboard, memory is the table, and the processor is the cook. The cook works only with what is on the table.

This explains a first surprise. If your program counts something and you close it, the number is gone. It was only on the table. To keep it, the program has to put it into the cupboard: it has to [write a file](/en/programming/read-and-write-files/).

## A processor can do very little

One instruction of a processor is tiny:

- copy a number from one place to another,
- add two numbers,
- compare two numbers,
- go on at another place in the program, if the comparison says so.

That is almost everything. A game, a film and a chat are made of such steps. The trick is the speed: a normal processor does **billions** of them per second.

Everything has to be a number for this. A letter is a number, a colour is a few numbers, and a sound is a long list of them. Inside, the numbers are written in [binary](/glossary/#binary), with only 0 and 1.

## Build a tiny computer

To see how such small steps become something useful, here is a computer in a few lines of JavaScript. You do not have to understand all of it yet. Open the Console of your browser (right-click on a page, **Inspect**, then **Console**), paste it and press Enter.

```js title="machine.js"
const program = [
  ['SET', 'total', 0],
  ['SET', 'count', 3],
  ['ADD', 'total', 5],
  ['ADD', 'count', -1],
  ['JUMP_IF_MORE_THAN_ZERO', 'count', 2],
  ['PRINT', 'total'],
]

const memory = {}
let line = 0

while (line < program.length) {
  const [command, name, value] = program[line]
  line += 1

  if (command === 'SET') memory[name] = value
  if (command === 'ADD') memory[name] += value
  if (command === 'JUMP_IF_MORE_THAN_ZERO' && memory[name] > 0) line = value
  if (command === 'PRINT') console.log(memory[name])
}
```

```text
15
```

The list at the top is the program. Our little machine knows four commands. Follow it with your finger, and write down the two numbers on paper:

| Line | Command | `total` | `count` |
|---|---|---|---|
| 0 | `total` becomes 0 | 0 | |
| 1 | `count` becomes 3 | 0 | 3 |
| 2 | Add 5 to `total` | 5 | 3 |
| 3 | Add -1 to `count` | 5 | 2 |
| 4 | `count` is more than 0, so go to line 2 | 5 | 2 |
| 2, 3, 4 | Again | 10 | 1 |
| 2, 3, 4 | Again, but now `count` is 0, so go on | 15 | 0 |
| 5 | Print `total` | 15 | 0 |

The machine can only add. Still, it has just **multiplied** 5 by 3. Repeating and deciding turn small steps into big ones, and that is what programming is about.

(Lines are counted from 0 here. You will meet this habit in almost every language.)

**Try it:** change the program so that it calculates 7 times 4. Then remove the line that makes `count` smaller, but **only on paper**. What would happen? The machine would never stop. This is called an **endless loop**.

## From your text to the processor

Nobody wants to write programs in such small steps. So we write in a **programming language** that people can read:

```js
function add(a, b) {
  return a + b
}
```

The processor cannot run this text. Something has to translate it, and there are two basic ways:

| | **Compiler** | **Interpreter** |
|---|---|---|
| How it works | Translates the whole program first, and you run the result | Reads the program and carries it out at once |
| Like | A translated book | A person who translates while you speak |
| Good | Fast, and many mistakes are found before the start | You try something and see it immediately |
| Known for it | C, Go, Rust | Python, JavaScript, shell scripts |

In reality, the border is not so sharp. JavaScript is a good example. The part of the browser that runs it is called an **engine**. The engine of Chrome and Node.js first turns your text into short instructions for an imaginary machine, called **bytecode**. For the function above, it looks like this (shortened):

```text
Ldar a1
Add a0
Return
```

Take the second value, add the first one, hand back the result. It is not so different from our little machine. If the function runs very often, the engine also translates it into real instructions for your processor, while the program is running. So JavaScript is interpreted **and** compiled.

## Who is in between?

Your program does not have the computer for itself. The **operating system** (Windows, macOS, Linux, Android) sits between programs and the machine:

- It starts your program and gives it memory.
- It lets many programs take turns, so quickly that they seem to run at the same moment.
- It decides who may read a file or use the camera.

When your program prints something or opens a file, it does not do it itself. It asks the operating system. A program that is running is called a [process](/glossary/#process).

## It does what you wrote

A person who hears "Bring me the tea, and hurry" knows what you mean. A computer knows only what you wrote.

- If you write `total` once and `totl` once, these are two different names.
- If you forget the case that a list is empty, nobody thinks of it for you.
- If you say "repeat", and never say when to stop, it repeats.

This can be annoying. But it is also fair: the same program with the same input does the same thing. If the result is wrong, there is a reason, and you can find it. That is why programmers are not afraid of mistakes. They look for them.

## Which language is the best?

All of them end as the same small steps, so each can do almost everything. They differ in what they make **easy**. In this series, you use JavaScript, because it is in every browser and you do not need to install anything. What you learn (values, decisions, loops, functions) exists in nearly every other language too.

## Common mistakes

- **Mixing up memory and storage.** "My phone has 128 GB of memory" usually means storage. What is in memory is gone when the program ends.
- **Thinking that the computer understands you.** It follows instructions, also the wrong ones.
- **Believing that one must know all this before starting.** You can come back to this page when you wonder about something.
- **Waiting for the "right" language.** The first one teaches you to think. The second one is much easier.

## Summary

- Storage keeps files, memory holds what is in use, and the processor carries out instructions.
- A processor knows only very small steps, but does billions of them per second.
- Repeating and deciding turn small steps into useful programs.
- Compilers and interpreters translate your text into such steps.
- A computer does exactly what you wrote.

## Check yourself

> [!QUESTION] A game counts your points. You close it without saving, and the points are gone. Why?
>
> - [x] They were only in memory
> - [ ] The processor deleted them because they were too many
> - [ ] The storage was too slow
>
> Memory belongs to a program only while it runs. What should survive has to be written to storage, for example into a file.

> [!QUESTION] How could our little machine multiply, although it can only add?
>
> - [ ] The browser multiplied for it
> - [ ] `ADD` also means "multiply"
> - [x] It repeated the addition until the counter was 0
>
> It added 5 three times. The jump back to an earlier line made the repetition, and the comparison ended it.

> [!QUESTION] What does a compiler do?
>
> - [ ] It repairs mistakes in a program
> - [x] It translates a program before it runs
> - [ ] It stores a program in memory
>
> The result is a file with instructions for the processor. While translating, it reports many mistakes, but it is you who has to repair them.

> [!QUESTION] Your program gives a wrong result every time. What is the most likely reason?
>
> - [ ] The computer has misunderstood you
> - [x] The program says something other than what you meant
> - [ ] The processor made a mistake in adding
>
> The computer follows the text exactly. Read it line by line and ask what it really says, not what you wanted it to say.

**Next:** before you write code, you need to know what the steps are: [Think Like a Programmer](/en/programming/think-like-a-programmer/).

**Read more:** how [V8](https://v8.dev/docs/ignition), the engine of Chrome and Node.js, runs JavaScript. If you want to go really deep, the free course [Nand to Tetris](https://www.nand2tetris.org/) builds a whole computer from the smallest parts.
