---
title: "Read and Write Files"
description: "Let your program remember something: write a small diary, save settings as JSON, deal with missing files, and never lose the old version while saving."
author: gorib-tech
date: 2026-12-26
level: beginner
tags: [files, nodejs, json, beginners]
draft: true
---

So far, your programs have a bad memory. They calculate something, show it, end, and everything is forgotten. The next time you start them, they begin from zero.

A file changes that. In this post you write a diary that remembers what you tell it, and settings that survive a restart. You also see what can go wrong, because with files, something always does.

A page in the browser may not simply read files on your computer, for good reasons. So here we use Node.js, which runs JavaScript without a browser. [Modules and npm](/en/programming/modules-and-npm/) shows how to install it. You should also know how to move between folders in the [command line](/en/operating-systems/command-line-basics/).

## A diary in ten lines

```js title="diary.js"
import { appendFile, readFile } from 'node:fs/promises'

const text = process.argv[2]

if (text) {
  const day = new Date().toISOString().slice(0, 10)
  await appendFile('diary.txt', `${day} ${text}\n`)
}

console.log(await readFile('diary.txt', 'utf8'))
```

- `node:fs/promises` is a part of Node.js for files. The name `fs` stands for "file system".
- `process.argv` is the list of words with which the program was started. Place 0 is Node.js, place 1 is your file, and place 2 is the first word after it.
- `appendFile` adds something to the end of a file. If the file does not exist, it is made.
- `\n` means "new line".
- `'utf8'` says how the bytes become text. Without it, you get the raw bytes. The post about [text](/en/programming/text-and-unicode/) explains why.

Start it twice:

```text
$ node diary.js "Learned about files"
2026-12-26 Learned about files

$ node diary.js "Wrote my first diary"
2026-12-26 Learned about files
2026-12-26 Wrote my first diary
```

The second time, the first line is still there. Your program remembers. (The quotes are important: without them, each word would be an argument of its own.)

### What does `await` do?

Reading from storage takes much longer than calculating. So `readFile` does not give you the text at once, but a promise: "you will get it". `await` waits until it is there. If you forget it, you see `Promise { <pending> }` instead of your text.

## When the file is not there

Delete `diary.txt` and start the program without a text:

```text
Error: ENOENT: no such file or directory, open 'diary.txt'
```

`ENOENT` is an old abbreviation and means: there is no such thing. These three cover most of what you meet:

| Code | Meaning | What to check |
|---|---|---|
| `ENOENT` | File or folder does not exist | The name, and the folder in which you are |
| `EACCES` | You are not allowed to | The permissions of the file |
| `EISDIR` | That is a folder, not a file | The path |

A missing file is often not a mistake at all. The first time a program starts, it cannot have saved anything yet.

## Save data as JSON

A text is good for a diary. For settings, we want objects. **JSON** is a way to write objects and lists as text, and almost every language can read it:

- `JSON.stringify(value, null, 2)` makes text out of an object. The `2` adds line breaks and spaces, so that people can read it.
- `JSON.parse(text)` makes an object out of the text.

This program counts how often it was started:

```js title="settings.js"
import { readFile, rename, writeFile } from 'node:fs/promises'

const file = 'settings.json'

export async function load() {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return { theme: 'light', starts: 0 }
    throw error
  }
}

export async function save(settings) {
  await writeFile(`${file}.new`, JSON.stringify(settings, null, 2))
  await rename(`${file}.new`, file)
}

const settings = await load()
settings.starts += 1
await save(settings)
console.log(settings)
```

```text
$ node settings.js
{ theme: 'light', starts: 1 }
$ node settings.js
{ theme: 'light', starts: 2 }
```

And in `settings.json`:

```json
{
  "theme": "light",
  "starts": 2
}
```

Two parts deserve a closer look.

**In `load`**, a missing file is normal, and we give back a beginning. Every **other** error goes on with `throw`. That is important. If the file exists but contains nonsense, the program stops with a `SyntaxError`. If we caught that too and began with new settings, `save` would overwrite the old file, and the last chance to repair it by hand would be gone.

**In `save`**, we do not write directly into the file. Why?

## Save without losing the old version

`writeFile` first empties the file and then fills it. If the power fails in between, you have half a file, and the old one is gone.

So we write a **new** file next to it, and rename it when it is complete:

```mermaid title="The old file stays until the new one is ready"
flowchart LR
  A["settings.json<br/>(old)"] --> B["Write<br/>settings.json.new"]
  B -->|complete| C["Rename it to<br/>settings.json"]
  B -->|interrupted| D["The old file<br/>is untouched"]
```

Within one disk, renaming replaces the old file in a single step. There is no moment in which it is half there. This small trick is used by many serious programs.

## Where is the file?

`'diary.txt'` is a **relative path**. It means: in the folder **from which you started the program**. That is not always the folder in which the program lies. If you start it from somewhere else, it makes a second, empty diary there. Many people have searched for their "lost" data for this reason.

If a file belongs to the program, say so:

```js
import { join } from 'node:path'

const file = join(import.meta.dirname, 'diary.txt')
```

`import.meta.dirname` is the folder of the program file itself, and `join` puts the parts together with the right sign: `/` on macOS and Linux, `\` on Windows.

## Small files and large ones

`readFile` loads the whole file into [memory](/glossary/#ram). For a diary, that is right. For a file with 10 GB, it is not. Then you read it line by line:

```js
import { open } from 'node:fs/promises'

const file = await open('diary.txt')
for await (const line of file.readLines()) {
  console.log(line)
}
```

Only a small part is in memory at any moment.

## File or database?

A file is enough if **one** program uses the data, there is not much of it, and you always read everything. As soon as several programs or people change something at the same time, one overwrites the changes of the other. Then you want a database, which has solved exactly these problems. [SQL Basics](/en/databases/sql-basics/) is a good start.

## Be careful with names from outside

If a visitor of your website says which file they want, they can also say `../../secrets.txt`. `..` means "one folder up". Never put together a path from what strangers type. Use a list of allowed names, or your own numbers.

## Common mistakes

- **Forgetting `await`.** The program goes on before the file is read or written.
- **`writeFile` instead of `appendFile`.** The first replaces everything that was in the file.
- **Catching every error** and going on as if the file were empty.
- **Relying on the folder** from which the program was started.
- **Saving passwords or keys in a file that goes into Git.** See [Settings and Secrets](/en/cloud-devops/settings-and-secrets/).

## Summary

- Files let a program remember something after it ends.
- `readFile`, `writeFile` and `appendFile` need `await`, and `'utf8'` for text.
- JSON turns objects into text and back.
- A missing file can be normal. Let all other errors through.
- Write a new file and rename it, so that you never lose the old one.

## Check yourself

> [!QUESTION] You want to add a line to an existing list, and use `writeFile`. What happens?
>
> - [ ] The line is added at the end
> - [x] The file contains only the new line
> - [ ] There is an error, because the file exists
>
> `writeFile` replaces the whole content without asking. `appendFile` adds to the end.

> [!QUESTION] Your program finds its file when you start it in its folder, but not from another folder. Why?
>
> - [x] The relative path begins in the folder where you started it
> - [ ] The file was deleted
> - [ ] Node.js can only read files in the home folder
>
> `'data.json'` means "in the current folder". With `import.meta.dirname`, the path begins at the program itself.

> [!QUESTION] Why do we write to `settings.json.new` first, and then rename it?
>
> - [ ] Because it is faster
> - [ ] Because `writeFile` cannot overwrite
> - [x] Because an interruption then leaves the old file whole
>
> If something happens during writing, only the new file is incomplete. The old one is replaced only when the new one is ready.

> [!QUESTION] The settings file contains broken JSON. What should `load` do?
>
> - [ ] Give back empty settings, so that the program runs
> - [x] Stop with an error
> - [ ] Delete the file
>
> With empty settings, the next `save` would destroy the old data. An error tells the person, who can still repair the file.

**Next:** your programs can now handle more data. How do they behave when it grows? [Big O](/en/programming/big-o/).

**Read more:** the Node.js documentation on [files](https://nodejs.org/api/fs.html) and [paths](https://nodejs.org/api/path.html).
