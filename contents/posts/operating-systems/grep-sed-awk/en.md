---
title: "grep, sed and awk: Ask Questions to a Log File"
description: "Find lines, change text and add up columns with three small tools that are on nearly every server, plus the pipes and redirects that join them."
author: gorib-tech
date: 2027-01-01
level: beginner
tags: [linux, command-line, terminal, logs]
draft: true
---

Customers report errors when they order. On the server, there is a log file with 200,000 lines. You cannot read it. You cannot install anything either. But three tools are already there, as they are on almost every Linux server and every Mac:

- **`grep`** finds lines.
- **`sed`** changes text.
- **`awk`** calculates with columns.

You do not have to learn everything about them. Ten commands are enough for most days.

You need [The Command Line for Beginners](/en/operating-systems/command-line-basics/).

## Our file

To try it yourself, save these ten lines as `access.log`. The columns are: address, time, method, path, [status](/en/backend/http-for-backend-developers/), and duration in milliseconds.

```text title="access.log"
203.0.113.7 2027-01-01T09:00:01 GET /products 200 45
198.51.100.4 2027-01-01T09:00:02 GET /products/12 200 38
203.0.113.7 2027-01-01T09:00:04 POST /orders 500 1204
192.0.2.55 2027-01-01T09:00:05 GET /cart 200 51
198.51.100.4 2027-01-01T09:00:07 POST /orders 201 310
203.0.113.7 2027-01-01T09:00:09 POST /orders 500 1187
192.0.2.55 2027-01-01T09:00:12 GET /products 304 12
203.0.113.7 2027-01-01T09:00:15 GET /help 404 9
192.0.2.55 2027-01-01T09:00:18 POST /orders 502 2003
198.51.100.4 2027-01-01T09:00:21 GET /products 200 41
```

## grep: find lines

```text
$ grep orders access.log
203.0.113.7 2027-01-01T09:00:04 POST /orders 500 1204
198.51.100.4 2027-01-01T09:00:07 POST /orders 201 310
203.0.113.7 2027-01-01T09:00:09 POST /orders 500 1187
192.0.2.55 2027-01-01T09:00:18 POST /orders 502 2003
```

Already, 200,000 lines have become a few. These options are worth remembering:

| Option | What it does |
|---|---|
| `-i` | Upper and lower case do not matter |
| `-v` | The lines that do **not** match |
| `-c` | Only the number of lines |
| `-n` | With line numbers |
| `-r` | In all files of a folder |
| `-A 3`, `-B 3` | Also 3 lines after, or before |
| `-E` | Extended patterns, see below |

`-A` and `-B` are often what saves you, because the reason for an error is usually in the lines around it:

```text
$ grep -n -A1 404 access.log
8:203.0.113.7 2027-01-01T09:00:15 GET /help 404 9
9-192.0.2.55 2027-01-01T09:00:18 POST /orders 502 2003
```

### Patterns

Searching for `50` finds the errors 500 and 502. But it would also find a duration of `150`, or a product `/products/50`. So describe exactly what you mean:

```text
$ grep -E ' 5[0-9]{2} ' access.log
203.0.113.7 2027-01-01T09:00:04 POST /orders 500 1204
203.0.113.7 2027-01-01T09:00:09 POST /orders 500 1187
192.0.2.55 2027-01-01T09:00:18 POST /orders 502 2003
```

This is a **regular expression**: a space, a 5, two digits, a space. The most important signs:

| Sign | Meaning |
|---|---|
| `.` | Any character |
| `[0-9]` | One digit |
| `^` and `$` | Beginning and end of the line |
| `*`, `+`, `{2}` | Any number of times, at least once, exactly twice |
| `(a\|b)` | a or b |

With `-v`, you turn the question around. "Everything that is **not** normal" is often the best first look:

```text
$ grep -vE ' (200|201|304) ' access.log
203.0.113.7 2027-01-01T09:00:04 POST /orders 500 1204
203.0.113.7 2027-01-01T09:00:09 POST /orders 500 1187
203.0.113.7 2027-01-01T09:00:15 GET /help 404 9
192.0.2.55 2027-01-01T09:00:18 POST /orders 502 2003
```

> [!TIP]
> Always put patterns into single quotes `'…'`. Otherwise, the shell reads signs like `*`, `$` and `|` first, and does something quite different with them. If you look for a normal dot, as in `example.com`, use `grep -F`. It takes everything literally.

## awk: calculate with columns

`awk` reads line by line and splits each at the spaces. `$1` is the first column, `$2` the second, and `$0` the whole line. A command has the form `condition { action }`:

```text
$ awk '$5 >= 500 { print $2, $4, $5 }' access.log
2027-01-01T09:00:04 /orders 500
2027-01-01T09:00:09 /orders 500
2027-01-01T09:00:18 /orders 502
```

Here, a real comparison of numbers happens: column 5 is at least 500. A product 500 in the path no longer disturbs us.

`awk` can also remember things. What is the average duration?

```text
$ awk '{ sum += $6 } END { print sum / NR }' access.log
490
```

For each line, `$6` is added. After the last one (`END`), we divide by the number of lines (`NR`).

490 ms? That sounds slow for everybody. So ask by path. This is the same idea as `GROUP BY` [in SQL](/en/databases/sql-joins-and-grouping/):

```text
$ awk '{ count[$4]++; sum[$4] += $6 } END { for (p in count) print count[p], sum[p] / count[p], p }' access.log | sort -rn
4 1176 /orders
3 32.6667 /products
1 9 /help
1 51 /cart
1 38 /products/12
```

Number, average, path. Now it is clear: nearly everything is fast, and only `/orders` is slow. The average over everything hid that. If columns are separated by commas, write `awk -F,`.

## sed: change text

`sed` changes what flows past. The most common form is "replace A by B":

```text
$ sed -E 's/^[0-9.]+/[hidden]/' access.log | head -2
[hidden] 2027-01-01T09:00:01 GET /products 200 45
[hidden] 2027-01-01T09:00:02 GET /products/12 200 38
```

This is useful in real life. IP addresses are personal data, so remove them before you send a log to somebody.

It is always `s/old/new/`. Without more, only the first hit in each line is replaced. With `g` at the end, all are. If there are slashes in the text, take another sign: `s|/old/path|/new/path|`.

`sed` can also cut out a part. This shows lines 3 to 5:

```text
$ sed -n '3,5p' access.log
203.0.113.7 2027-01-01T09:00:04 POST /orders 500 1204
192.0.2.55 2027-01-01T09:00:05 GET /cart 200 51
198.51.100.4 2027-01-01T09:00:07 POST /orders 201 310
```

Up to here, the file itself is never changed. Only `-i` does that:

```bash
sed -i.bak 's/localhost/db.internal/' settings.conf
```

> [!WARNING]
> `-i` overwrites the file, and there is no undo. With `-i.bak`, the old version stays beside it as `settings.conf.bak`. This form works on Linux and macOS. Plain `-i` without an ending works only on Linux, and macOS complains. And try the command **without** `-i` first.

## Join them with pipes

The sign `|` gives the output of one command to the next. Who causes the most errors?

```text
$ awk '$5 >= 500 { print $1 }' access.log | sort | uniq -c | sort -rn
      2 203.0.113.7
      1 192.0.2.55
```

```mermaid title="Each tool does one small thing"
flowchart LR
  A["awk<br/>addresses<br/>with errors"] --> B["sort<br/>put equal<br/>ones together"]
  B --> C["uniq -c<br/>count them"]
  C --> D["sort -rn<br/>most<br/>frequent first"]
```

`sort | uniq -c | sort -rn` is a phrase that you will use again and again. The first `sort` is necessary, because `uniq` only notices equal lines if they are **directly** below each other.

Build such chains piece by piece. First only `awk`, look, then add `sort`, and look again. With large files, put `| head` at the end while you are trying things out.

## Redirect: where does the output go?

Each program has two exits: one for results (number 1) and one for errors (number 2). On the screen, they look the same. But you can separate them:

| Sign | Meaning |
|---|---|
| `> file` | Results into a file, **replacing** it |
| `>> file` | Results to the end of the file |
| `2> file` | Only errors into a file |
| `> file 2>&1` | Both into the same file |
| `2> /dev/null` | Throw errors away |

```text
$ ls access.log missing.log > out.txt 2> errors.txt
$ cat out.txt
access.log
$ cat errors.txt
ls: missing.log: No such file or directory
```

(The words of the message differ a little between Linux and macOS.)

A pipe passes on only the results, and not the errors. So if `command | grep error` finds nothing although you can see the error on the screen, write `command 2>&1 | grep error`.

And never write `sort file > file`. The shell empties the file **before** `sort` reads it, and everything is gone. Write into a new file.

## The live log

The same tools work while something is happening:

```bash
tail -f access.log | grep --line-buffered ' 500 '
```

`tail -f` shows each new line as soon as it arrives. `--line-buffered` makes `grep` pass on each hit at once. With systemd services, `journalctl -u shop -f` takes the place of `tail`.

## When to take something else

- **The log is JSON.** Then use [`jq`](https://jqlang.org/), because `awk` does not understand its structure.
- **CSV with commas inside quotes.** Take a real CSV reader, for example in [Python](/en/programming/python-basics/).
- **The command gets longer than about two lines.** A small script is easier to read, and can be tested.
- **Many servers.** Collect the logs in one place ([Logging](/en/backend/logging/)).

An AI assistant writes such commands quickly and mostly well. But you should be able to read them, above all if `-i`, `rm` or `>` is in there.

## Common mistakes

- **`uniq` without `sort`.** The counts are then wrong, without an error.
- **Patterns without quotes.**
- **Searching for `500` and counting durations as well.** Compare the column with `awk`.
- **`>` instead of `>>`.**
- **`sed -i` without a test.**

## Summary

- `grep` finds lines, `awk` calculates with columns, `sed` changes text.
- `grep -vE` with everything that is normal shows what is unusual.
- `sort | uniq -c | sort -rn` counts how often something appears.
- `|` passes on results, `2>` catches errors, `2>&1` joins both.
- Build the chain step by step, and try it before you overwrite anything.

## Check yourself

> [!QUESTION] You want to see all lines in which the status (column 5) is 500 or more. What is the safest way?
>
> - [ ] `grep 50 access.log`
> - [x] `awk '$5 >= 500' access.log`
> - [ ] `sed 's/500//' access.log`
>
> `awk` compares exactly this column as a number. `grep 50` also finds a duration of 150. Without an action, `awk` prints the whole line.

> [!QUESTION] `uniq -c` shows the same address three times, each with a small number. What is missing?
>
> - [x] `sort` before it
> - [ ] `sort` after it
> - [ ] The option `-v`
>
> `uniq` compares each line only with the one before. Only after sorting do equal ones stand together.

> [!QUESTION] What does `sed 's/a/b/' file` do to the file?
>
> - [ ] It replaces every a with b in the file
> - [ ] It replaces the first a in each line of the file
> - [x] Nothing. The changed text only appears on the screen
>
> Without `-i`, `sed` never touches the file. What you see has the first `a` of each line replaced.

> [!QUESTION] `build | grep error` finds nothing, but errors run over the screen. Why?
>
> - [ ] `grep` is too slow
> - [x] Errors come out of a second exit, which the pipe does not pass on
> - [ ] `grep` cannot search in pipes
>
> Results go through exit 1 and errors through exit 2. With `build 2>&1 | grep error`, both go into the pipe.

**Next:** put commands that you use again and again into a file: [Shell Scripts](/en/operating-systems/shell-scripts/).

**Read more:** the manuals of [grep](https://www.gnu.org/software/grep/manual/grep.html), [sed](https://www.gnu.org/software/sed/manual/sed.html) and [gawk](https://www.gnu.org/software/gawk/manual/gawk.html). On the server itself, `man grep` is enough.
