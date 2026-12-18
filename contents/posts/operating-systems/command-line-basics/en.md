---
title: "The Command Line for Beginners"
description: "Stop being afraid of the black window. Learn to move around your computer, make, copy and delete files, read error messages, and stop a program that will not end."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [terminal, command-line, tools, beginners]
draft: true
---

Sooner or later, every guide for developers says: "open a terminal and run this command". You see a dark window with a blinking line, no buttons, and no hint about what to do. Many people copy the command and hope.

You do not need to hope. The **command line** is a way to use your computer by typing what you want. A handful of commands is enough for most days, and in this post you learn them by building a small folder for a website.

Why not just click? Because many developer tools, such as Git and npm, are made for the command line first. And because text is easy to share: "run this line" is simpler than ten pictures of buttons.

## Open it

- **Mac:** press `Cmd` and the space bar, type "Terminal" and press Enter.
- **Linux:** look for "Terminal" among your programs. On many systems, `Ctrl` + `Alt` + `T` opens it.
- **Windows:** install [Git for Windows](https://git-scm.com/install/windows) and open **Git Bash**. Windows has its own command line, PowerShell, but some of its commands work differently. With Git Bash, everything in this post works as written.

Two words that people mix up: the **terminal** is the window, and the **shell** is the program inside it that reads your commands. The shell is usually Bash or Zsh, and for this post the difference does not matter.

You see a short text that ends with `$` or `%`. This is the **prompt**: the shell is waiting for you. In the examples here, type what comes after `$`, without the `$` itself, and press Enter. The other lines are the answer.

## Where am I?

The shell is always **in a folder**, and commands work on that folder. (Developers often say **directory**. It means the same.) Three commands help you find your way:

```text
$ pwd
/Users/you
```

`pwd` (print working directory) shows where you are. This first place is your **home folder**. On Linux it is `/home/you`, and in Git Bash `/c/Users/you`.

`ls` (list) shows what is in the folder, and `cd` (change directory) takes you to another one. Let us make something to look at:

```text
$ mkdir playground
$ cd playground
$ pwd
/Users/you/playground
```

`mkdir` (make directory) made a new folder, and `cd` went into it. Notice that both said nothing. **No answer usually means that it worked.** The shell speaks up when something goes wrong.

## Make files and folders

Now a folder for a website:

```text
$ mkdir website
$ cd website
$ mkdir images
$ touch index.html style.css
$ ls
images
index.html
style.css
```

`touch` makes empty files. Your window may show the names side by side on one line.

Open your normal file manager and look for the `playground` folder: everything is there. The command line shows the same files as your windows and icons do. It is only another door to the same room.

## Paths: how to say where something is

A **path** is the address of a file or folder, with `/` between the parts.

- An **absolute path** starts from the top of the computer: `/Users/you/playground/website`. It works from everywhere.
- A **relative path** starts from where you are now: `images`, or `images/cat.jpg`.

Three short forms save a lot of typing:

| Short form | Meaning |
|---|---|
| `.` | This folder |
| `..` | The folder above this one |
| `~` | Your home folder |

```text
$ cd images
$ cd ..
$ cd ../..
$ pwd
/Users/you
$ cd ~/playground/website
```

You went into `images`, back up one step, then up two steps at once, and then straight back to the website from your home folder. If you get lost, `cd` alone takes you home.

You know these paths already, by the way. `<img src="images/cat.jpg">` in HTML is a relative path too.

## Copy, move, rename, delete

```text
$ cp index.html about.html
$ mv about.html contact.html
$ ls
contact.html
images
index.html
style.css
```

`cp` copies. `mv` moves a file to another place, or, as here, gives it a new name. For the computer, both are the same: the file gets a new path.

`rm` (remove) deletes a file:

```text
$ rm contact.html
```

> [!WARNING]
> `rm` does not use the trash. The file is gone, and there is no undo. `cp` and `mv` also replace an existing file with the same name without asking. Add `-i` (`rm -i contact.html`), and the command asks you first.

`rm` refuses to delete a folder. For that you need `rm -r` followed by the name, which deletes the folder **and everything in it**. Before you use it, run `pwd` and `ls` and make sure that you are where you think you are.

## Options and arguments

Commands have the same shape nearly everywhere:

```text
ls -l images
│  │  └─ argument: what to work on
│  └──── option: how to do it
└─────── command: what to do
```

`ls -l` shows more details, such as size and date. `ls -a` shows **all** files, also the hidden ones, whose names start with a dot. That is how you find files such as `.gitignore`.

To learn more about a command, try `ls --help`, or `man ls` for the full manual. Not every system has both. In the manual, press `q` to leave.

## Look into files

`cat` prints a file, and `echo` prints a text. With `>`, the text goes into a file instead of onto the screen:

```text
$ echo "Hello" > note.txt
$ echo "Again" >> note.txt
$ cat note.txt
Hello
Again
```

One `>` **replaces** the whole content of the file, and `>>` adds to the end. Mixing them up is a classic way to lose a file.

To find a word in all files below this folder, use `grep`:

```text
$ echo "color: red" > style.css
$ grep -rn "red" .
./style.css:1:color: red
```

`-r` looks into folders too, and `-n` adds the line number. The answer says: in `style.css`, on line 1.

The `|` sign sends the answer of one command into another. `ls | wc -l` counts the lines that `ls` prints, so it tells you how many files are here. You will not need it every day, but it shows the idea of the command line: small tools that work together.

## Save your fingers

- **Tab** completes names. Type `cd web` and press `Tab`, and the shell writes `cd website/`. If nothing happens, press it again to see what is possible, or there is no such name. This also protects you from typing mistakes.
- **Arrow up** brings back the last command.
- **Ctrl + C** stops a running program. You need it for programs that run until you stop them, such as a development server.
- **Ctrl + L** or `clear` cleans the screen.

`Ctrl + C` does **not** copy here. To copy and paste in a terminal, use `Cmd + C` and `Cmd + V` on a Mac, `Ctrl + Shift + C` and `Ctrl + Shift + V` on most Linux systems, and the right mouse button in Git Bash.

## Read the error

Error messages are short, but they nearly always say what is wrong. The exact words depend on your shell:

| Message | What it means | What to do |
|---|---|---|
| `command not found` | There is no program with this name. | Check the spelling. Or the program is not installed, or you need to open a new terminal after installing it. |
| `No such file or directory` | The path is wrong from where you are. | `pwd`, then `ls`. Are you in the right folder? |
| `Permission denied` | You may not read or change this. | Ask yourself why, before you force it. |
| `is a directory` | The command wanted a file and got a folder. | Check the path. |

You will meet `sudo` in many guides. It runs a command with the rights of an administrator, so a mistake can damage the whole system. Use it only when you know what the command does and why it needs those rights.

> [!IMPORTANT]
> Never paste a command that you do not understand, even from a friendly website. A command can do everything that you can do, including deleting your files and sending them to somebody. Look up each part first.

## Common mistakes

- **Being in the wrong folder.** This is behind most errors at the beginning. `pwd` costs a second.
- **Spaces in names.** `cd my photos` does not work, because the shell sees two arguments. Write `cd "my photos"`, or better, use names without spaces: `my-photos`.
- **Big and small letters.** On Linux, and so on most web servers, `Photo.jpg` and `photo.jpg` are different files. On most Macs and Windows computers they are the same. A page can work on your computer and have missing pictures online. Use small letters everywhere.
- **Typing the `$`** from an example. It stands for the prompt and is not part of the command.
- **Closing the window to stop a program.** Use `Ctrl + C`, so that the program can finish properly.

## Summary

- The shell is always in a folder. `pwd` shows where, `ls` shows what is there, and `cd` goes somewhere else.
- `mkdir` and `touch` make things, `cp` and `mv` copy and move them, and `rm` deletes them for good.
- `..` is one step up, and `~` is home.
- No answer means that it worked. If there is an error, read it: it usually names the problem.
- `Tab` completes names, and `Ctrl + C` stops a program.

## Check yourself

> [!QUESTION] You are in `/Users/you/playground/website/images`. Which command takes you to `/Users/you/playground`?
>
> - [ ] `cd ..`
> - [ ] `cd playground`
> - [x] `cd ../..`
>
> Each `..` is one step up: first to `website`, then to `playground`. `cd playground` looks for a folder of that name inside `images`.

> [!QUESTION] You run `mkdir photos` and the shell prints nothing. What happened?
>
> - [x] The folder was made
> - [ ] The command failed without a message
> - [ ] The shell is still working on it
>
> Most commands are silent when they succeed. If the prompt is back and there is no error, it worked. `ls` shows you the new folder.

> [!QUESTION] `notes.txt` has a hundred lines. You run `echo "Buy rice" > notes.txt`. What is in the file now?
>
> - [ ] The hundred lines, with "Buy rice" at the end
> - [x] Only "Buy rice"
> - [ ] The hundred lines, because the file already existed
>
> One `>` replaces everything in the file, without asking. To add a line to the end, use `>>`.

> [!QUESTION] You run `npm start` and see `command not found`. What should you check first?
>
> - [ ] Whether you are in the right folder
> - [ ] Whether you need `sudo`
> - [x] Whether the program is installed and spelled correctly
>
> The shell cannot find a program called `npm`. The wrong folder gives a different error, and more rights do not help with a program that is not there.

**Next:** put it to use with [Git and GitHub](/en/cloud-devops/git-and-github/), which saves the history of your work, one command at a time.

**Read more:** MDN's [command line crash course](https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Environment_setup/Command_line), and the free course [The Unix Shell](https://swcarpentry.github.io/shell-novice/) by Software Carpentry.
