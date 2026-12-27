---
title: "Build a Command-Line To-Do App"
description: "Your first complete program: plan it, split it into files, save the tasks, handle mistakes, test it, and start it from any folder like a real command."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [project, nodejs, command-line, beginners]
draft: true
---

You know the parts: functions, lists, files, tests. But a program that you use yourself every day feels different from an exercise. So let us build one. At the end, you type this in any folder:

```text
$ todo add Buy rice
1 [ ] Buy rice

$ todo add Call Tom
1 [ ] Buy rice
2 [ ] Call Tom

$ todo done 1
1 [x] Buy rice
2 [ ] Call Tom
```

It has about 80 lines, without any package. You need [Read and Write Files](/en/programming/read-and-write-files/), [Modules and npm](/en/programming/modules-and-npm/) and [Testing Your Code](/en/programming/testing-your-code/).

## Plan first

What should it do?

- Show all tasks.
- Add one, mark one as done, delete one.
- Remember them.

What should it **not** do, for now? Dates, categories, several lists. Write down such ideas and leave them. A small program that is finished is worth more than a large one that is not.

And what can go wrong? An empty task, a number that does not exist, a command that we do not know, a file that is not there yet. We will meet all of them again.

Now the parts. We separate **calculating** from **reading and writing**:

```mermaid title="Three files, three jobs"
flowchart LR
  U["You"] -->|command| T["todo.js<br/>understands the command"]
  T --> K["tasks.js<br/>changes the list"]
  T --> S["storage.js<br/>reads and saves"]
  S --> F[("File")]
```

## Set up

```bash
mkdir todo
cd todo
```

```json title="package.json"
{
  "name": "todo",
  "version": "1.0.0",
  "type": "module",
  "private": true,
  "bin": { "todo": "todo.js" },
  "scripts": { "test": "node --test" }
}
```

`bin` says: the command `todo` starts the file `todo.js`. `private` prevents you from publishing it by accident.

## The heart: the list

```js title="tasks.js"
export function addTask(tasks, text) {
  const clean = text.trim()
  if (clean === '') throw new Error('A task needs a text')

  const id = Math.max(0, ...tasks.map(task => task.id)) + 1
  return [...tasks, { id, text: clean, done: false }]
}

export function finishTask(tasks, id) {
  if (!tasks.some(task => task.id === id)) throw new Error(`There is no task ${id}`)
  return tasks.map(task => (task.id === id ? { ...task, done: true } : task))
}

export function removeTask(tasks, id) {
  if (!tasks.some(task => task.id === id)) throw new Error(`There is no task ${id}`)
  return tasks.filter(task => task.id !== id)
}

export function formatTasks(tasks) {
  if (tasks.length === 0) return 'Nothing to do.'
  return tasks.map(task => `${task.id} [${task.done ? 'x' : ' '}] ${task.text}`).join('\n')
}
```

Each function takes the old list and returns a new one. None of them knows anything about files or the screen. So we can test them easily.

How does a new task get its number? We take the highest one so far, plus 1. `Math.max(0, ...ids)` gives 0 if there are no tasks yet. Why not simply `tasks.length + 1`? Think of tasks 1, 2 and 3, and delete task 1. The length is 2, so the next one would be number 3, and there would be two of them.

## Test it, before there is a program

```js title="tasks.test.js"
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addTask, finishTask, removeTask } from './tasks.js'

const tasks = [
  { id: 1, text: 'Buy rice', done: false },
  { id: 4, text: 'Call Tom', done: false },
]

test('a new task gets the next free number', () => {
  assert.equal(addTask(tasks, ' Water plants ').at(-1).id, 5)
  assert.equal(addTask(tasks, ' Water plants ').at(-1).text, 'Water plants')
})

test('the first task gets number 1', () => {
  assert.equal(addTask([], 'Buy tea')[0].id, 1)
})

test('an empty task is refused', () => {
  assert.throws(() => addTask(tasks, '   '), /needs a text/)
})

test('only the chosen task is finished', () => {
  assert.deepEqual(finishTask(tasks, 4).map(task => task.done), [false, true])
})

test('an unknown number is refused', () => {
  assert.throws(() => finishTask(tasks, 99), /no task 99/)
  assert.throws(() => removeTask(tasks, NaN), /no task NaN/)
})
```

```text
$ npm test

✔ a new task gets the next free number
✔ the first task gets number 1
✔ an empty task is refused
✔ only the chosen task is finished
✔ an unknown number is refused
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

(Shortened.) We already know that the most important part works, although nobody can use it yet. Look at the last test: `NaN` is what you get when somebody types `todo done abc`. It is refused, because no task has this number.

## Remember the tasks

```js title="storage.js"
import { readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

const file = process.env.TODO_FILE ?? join(homedir(), '.todo.json')

export async function loadTasks() {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw new Error(`Cannot read ${file}`, { cause: error })
  }
}

export async function saveTasks(tasks) {
  await writeFile(`${file}.new`, JSON.stringify(tasks, null, 2))
  await rename(`${file}.new`, file)
}
```

You know the two ideas from [Read and Write Files](/en/programming/read-and-write-files/): a missing file is a normal beginning, and we write a new file before we replace the old one.

The file lies in your home folder. So you see the same list, no matter in which folder you are. With the variable `TODO_FILE`, you can choose another file. That is useful for trying something without touching your real list.

## Understand the command

```js title="todo.js"
#!/usr/bin/env node
import { loadTasks, saveTasks } from './storage.js'
import { addTask, finishTask, formatTasks, removeTask } from './tasks.js'

const help = `Usage:
  todo                 show all tasks
  todo add <text>      add a task
  todo done <number>   mark a task as done
  todo remove <number> delete a task`

const [command = 'list', ...rest] = process.argv.slice(2)

try {
  let tasks = await loadTasks()

  if (command === 'add') tasks = addTask(tasks, rest.join(' '))
  else if (command === 'done') tasks = finishTask(tasks, Number(rest[0]))
  else if (command === 'remove') tasks = removeTask(tasks, Number(rest[0]))
  else if (command !== 'list') throw new Error(`Unknown command "${command}"\n\n${help}`)

  if (command !== 'list') await saveTasks(tasks)
  console.log(formatTasks(tasks))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
```

- The first line tells macOS and Linux to run this file with Node.js. On Windows, npm takes care of it.
- `process.argv.slice(2)` leaves out the first two entries, which are Node.js and the file. Then the first word is the command, and all the others are in `rest`.
- `[command = 'list', …]`: without a command, we show the list.
- `rest.join(' ')` puts the words together again. So you can type `todo add Buy rice` without quotes.
- `console.error` and `process.exitCode = 1` say that something went wrong. Other programs can see that. For success, the code is 0.

There is only **one** `try` for everything. The functions throw clear errors, and here, at the edge, we turn them into a message for a person.

Try it:

```text
$ node todo.js add Buy rice
1 [ ] Buy rice

$ node todo.js done 9
There is no task 9

$ node todo.js fly
Unknown command "fly"

Usage:
  todo                 show all tasks
  todo add <text>      add a task
  todo done <number>   mark a task as done
  todo remove <number> delete a task
```

## Make it a real command

In the folder of the project:

```bash
npm link
```

Now `todo` works in every folder. npm has made a link to your project, so changes in the code work immediately. If you want to get rid of it:

```bash
npm rm --global todo
```

If you get an error about permissions with `npm link`, do not use `sudo`. Node.js was then installed in a folder that belongs to the system. The [npm documentation](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally) shows how to change that.

## Save your work

```bash
git init
git add .
git commit -m "A small to-do app"
```

Put it on [GitHub](/en/cloud-devops/git-and-github/) with a short README: what it does, how to install it, and an example. This is your first project that others can use.

## Now make it yours

One idea after the other, each with a test first:

1. `todo clear` deletes all tasks that are done.
2. Open tasks come first, and the finished ones below.
3. `todo undo` takes back the last change. (Which [structure](/en/programming/stacks-queues-sets-maps/) fits?)
4. A date: `todo add Pay rent --due 2027-01-31`. For options like this, look at [`parseArgs`](https://nodejs.org/api/util.html#utilparseargsconfig) in Node.js.

And **use** it for a week. You will notice things that no plan would have told you.

## Common mistakes

- **Everything in one file.** It works, but you can test nothing without touching your real tasks.
- **Special signs in the terminal.** `todo add Don't forget` waits for a second quote. Write `todo add "Don't forget"`.
- **Building ten ideas at once.** Finish one, save it with Git, and take the next.
- **Two windows at the same time.** If two programs save at the same moment, one change is lost. For a personal list that is all right. For several people, you need a [database](/en/databases/sql-basics/).

## Summary

- Decide what the program does, and what it does not do.
- Keep the calculation apart from files and screen, and test it first.
- Errors are thrown inside, and turned into a message at the edge.
- `bin` and `npm link` make a command out of a file.
- A small, finished program that you use is a real success.

## Check yourself

> [!QUESTION] Why do the functions in `tasks.js` not read the file themselves?
>
> - [ ] Because a file can be read only once
> - [x] So that we can test them without files
> - [ ] So that the program needs less memory
>
> They get a list and return a list. A test can call them directly, and your real tasks are not in danger.

> [!QUESTION] You have the tasks 1, 2 and 3 and delete number 1. What would go wrong with `id = tasks.length + 1`?
>
> - [x] The next task would be number 3, and there is already one
> - [ ] The next task would be number 1
> - [ ] Nothing, the numbers are only for display
>
> Two tasks are left, so the length plus 1 is 3. Then `todo done 3` would mark both. The highest number plus 1 avoids this.

> [!QUESTION] What does `process.exitCode = 1` tell other programs?
>
> - [ ] That one task is left
> - [ ] That the program ran once
> - [x] That something went wrong
>
> 0 means success, everything else a failure. In this way, for example, a script can stop if a command did not work.

> [!QUESTION] You have five ideas for new functions. What is a good way?
>
> - [ ] Build all of them, and then test everything together
> - [x] Take one, write a test, build it, save it, and then the next
> - [ ] First rewrite the program so that all five will fit
>
> After each step, you have a program that works. If something breaks, it was the last small change.

**Next:** you can now write programs in JavaScript. How hard is another language? [Learn a Second Language](/en/programming/learn-a-second-language/).

**Read more:** the npm documentation on [`package.json`](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), and Node.js on [running scripts](https://nodejs.org/en/learn/command-line/run-nodejs-scripts-from-the-command-line).
