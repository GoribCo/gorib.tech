---
title: "Shell Scripts: Automate Boring Work"
description: "Turn commands that you type every week into one that you can trust: a backup script with checks, and the three words that prevent the worst accidents."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [bash, linux, automation, command-line]
draft: true
---

Every Friday you type the same five commands: pack the folder, give it a name with the date, copy it, delete the oldest. One Friday you are tired, and delete the newest.

A **shell script** is a text file with the commands that you would otherwise type. It makes no typing mistakes. But it also does not notice when something is strange, unless you tell it to. In this post you write one that is careful.

You need [the command line](/en/operating-systems/command-line-basics/) and [Linux Basics](/en/operating-systems/linux-basics/). The examples are for **bash**, which exists on every Linux and on macOS. On Windows, use WSL or Git Bash.

## The first script

```bash title="hello.sh"
#!/usr/bin/env bash
name="Amina"
echo "Hello $name, today is $(date +%A)"
```

```bash
chmod +x hello.sh
./hello.sh
```

- The first line says which program runs the file.
- `name="Amina"`: **no spaces** around `=`. With spaces, bash looks for a program called `name`.
- `$name` is replaced by the value.
- `$( … )` runs a command and puts its output there.

## Why scripts are dangerous

Look at this one:

```bash title="no.sh"
cd /does/not/exist
echo "deleting everything here"
```

```text
$ bash no.sh
no.sh: line 1: cd: /does/not/exist: No such file or directory
deleting everything here
$ echo $?
0
```

The first command failed, and bash simply **went on**. If the second line really were `rm -rf *`, it would have deleted the folder in which you happened to be. And at the end it even reports success.

`$?` is the **exit code** of the last command: 0 means "good", everything else means "something was wrong".

So begin every script with this line:

```bash
set -euo pipefail
```

| Part | What it does |
|---|---|
| `-e` | Stops when a command fails |
| `-u` | Stops when a variable does not exist, for example because of a typing mistake |
| `-o pipefail` | In `a \| b`, a failure of `a` also counts, and not only that of `b` |

It does not find everything. For example, `-e` does not apply to commands in an `if`. But it prevents the worst.

## Put everything in quotes

A folder is called `my photos`, with a space:

```text
$ folder="my photos"
$ ls $folder
ls: cannot access 'my': No such file or directory
ls: cannot access 'photos': No such file or directory
$ ls "$folder"
a.jpg
```

Without quotes, bash splits the text at the space and sees two names. With `rm` instead of `ls`, you would delete the wrong thing. So write **`"$folder"`**, always.

## A real script

It packs a folder into an archive with the date, and keeps only the newest three:

```bash title="backup.sh"
#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "Usage: $0 <folder> <target folder>" >&2
  exit 1
fi

source=$1
target=$2
keep=3

if [[ ! -d "$source" ]]; then
  echo "There is no folder $source" >&2
  exit 1
fi

mkdir -p "$target"
file="$target/$(basename "$source")-$(date +%Y-%m-%d-%H%M%S).tar.gz"

tar -czf "$file.part" -C "$(dirname "$source")" "$(basename "$source")"
mv "$file.part" "$file"
echo "Saved $file"

# Delete all but the newest files
find "$target" -name "$(basename "$source")-*.tar.gz" | sort -r | tail -n +$((keep + 1)) | while read -r old; do
  rm -- "$old"
  echo "Deleted $old"
done
```

```text
$ ./backup.sh "my photos" backups
Saved backups/my photos-2026-12-26-233900.tar.gz
Deleted backups/my photos-2026-12-26-233856.tar.gz
```

Go through it from top to bottom:

- **`$1` and `$2`** are the words after the name of the script, and `$#` is how many there are. If it is not two, we say how to use it, and stop with `exit 1`.
- **`[[ … ]]`** is a test. `! -d` means "is not a folder". Do not forget the spaces inside.
- **`>&2`** writes to the error output. In that way, messages about problems do not get mixed up with the results.
- **`mkdir -p`** makes the folder, and does not complain if it already exists.
- **Write first, then rename.** `tar` writes into a file with `.part`. Only when it is complete does it get its real name. If the computer stops in between, there is no half archive that looks like a good one.
- **`sort -r | tail -n +4`** sorts from new to old, and shows everything from the fourth one on. The date in the name is written so that sorting by text is also sorting by time.
- **`rm -- "$old"`**: the `--` says that no more options follow. So a file called `-rf` is not taken for one.

What it does **not** do: the archive lies on the same computer. For a real backup, copy it to another place, and [try to restore it](/en/cloud-devops/backups/).

## The most important building blocks

**If:**

```bash
if [[ -f settings.env ]]; then
  echo "found"
else
  echo "missing"
fi
```

Useful tests: `-f` (a file exists), `-d` (a folder exists), `-z "$x"` (is empty), `"$a" == "$b"`, and for numbers `-eq`, `-lt` and `-gt`.

**For each:**

```bash
for file in *.sh; do
  echo "file $file"
done
```

**A command as a question:**

```bash
if curl -fsS https://example.com > /dev/null; then
  echo "The page answers"
fi
```

**A function:**

```bash
fail() {
  echo "Error: $1" >&2
  exit 1
}

[[ -n "${API_KEY:-}" ]] || fail "API_KEY is missing"
```

`${API_KEY:-}` means "the value, or nothing if it does not exist". Without this, `-u` would stop the script with a less friendly message.

**Clean up, whatever happens:**

```bash
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
```

`mktemp -d` makes an empty folder for a short time, and `trap … EXIT` deletes it at the end, also after an error.

## Let a tool check it

[ShellCheck](https://www.shellcheck.net/) reads your script and finds missing quotes and many other traps. You can paste it on the page, or install it (`sudo apt install shellcheck`, `brew install shellcheck`):

```bash
shellcheck backup.sh
```

If it says nothing, it has found nothing. Our script passes. Make this a habit, because it teaches you bash along the way.

Also useful: `bash -n backup.sh` checks only the grammar without running anything, and `bash -x backup.sh …` shows each line before it runs.

## Try dangerous things safely

Before a script deletes something, let it only **say** what it would do:

```bash
echo rm -- "$old"
```

Run it, read the list, and only then remove the `echo`. Many good scripts have an option for this, usually called `--dry-run`.

## When not to use a shell script

A script is good when you put **other programs** together. It becomes painful when you calculate, work with JSON, or need lists of lists. A rule of thumb: when it gets longer than about a hundred lines, or when you think about data more than about commands, take [Python](/en/programming/python-basics/) or JavaScript.

## Common mistakes

- **No `set -euo pipefail`.**
- **Variables without quotes.**
- **Spaces around `=`.**
- **Relative paths** in a script that is started by [cron](/en/data-engineering/schedule-a-pipeline/). It starts in another folder.
- **Passwords in the script.** Read them from the [environment](/en/cloud-devops/settings-and-secrets/).
- **Written on Windows.** If the lines end differently, Linux reports `bash\r: No such file or directory`. Set your editor to `LF`.

## Summary

- A script is a file with commands. The first line says who runs it.
- `set -euo pipefail` makes it stop at a mistake.
- Always put variables in quotes.
- Check what comes in, and write a helpful message.
- ShellCheck finds most traps. Try deleting with `echo` first.

## Check yourself

> [!QUESTION] The second line of a script fails, and it has no `set -e`. What happens?
>
> - [ ] The script stops with an error
> - [x] The third line runs anyway
> - [ ] The second line is tried again
>
> Without `-e`, bash does not care about failures. If the next line expects that the step before worked, it can do damage.

> [!QUESTION] `file="my report.txt"`. What does `rm $file` try to delete?
>
> - [ ] `my report.txt`
> - [ ] Nothing, because of the space
> - [x] `my` and `report.txt`
>
> Without quotes, the text is split at the space. If a file called `my` existed, it would now be gone. Write `rm "$file"`.

> [!QUESTION] Why does the script write into a file ending in `.part` first?
>
> - [x] So that an incomplete archive never looks like a complete one
> - [ ] Because `tar` can only write such files
> - [ ] So that the archive becomes smaller
>
> It gets its real name only when everything has worked. A half backup that nobody recognises is worse than none.

> [!QUESTION] Your script now has 300 lines and reads JSON. What is a good step?
>
> - [ ] Split it into ten shell scripts
> - [ ] Remove the checks, so that it gets shorter
> - [x] Write it in a language such as Python
>
> Shell is made for connecting programs. For data, other languages have the right tools and better error messages.

**Next:** put your scripts under version control: [Git and GitHub](/en/cloud-devops/git-and-github/). Then learn how computers find each other: [IP Addresses, Ports and Firewalls](/en/networking/ip-addresses-ports-firewalls/).

**Read more:** [ShellCheck](https://www.shellcheck.net/) has a page with an explanation and an example for each warning.
