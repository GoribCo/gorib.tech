---
title: "Linux Basics: Files, Users and Permissions"
description: "Find your way on a server, understand 'Permission denied', give each user only what they need, and install, start and read what is running."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [linux, permissions, command-line, beginners]
draft: true
---

You are on a server for the first time. There is no desktop, only a blinking cursor. You want to start a script and read `Permission denied`. Somebody on the internet says: `chmod 777`. It works. And now everybody on this machine can change your script.

Most servers in the world run **Linux**. This post shows you how it is arranged, who may do what, and how to solve "Permission denied" properly.

You need [the command line](/en/operating-systems/command-line-basics/). To practise, you can use a virtual machine, on Windows the [Windows Subsystem for Linux](https://learn.microsoft.com/en-us/windows/wsl/install), or a container: `docker run -it --rm debian:stable bash`. The examples come from Debian 13.

## One tree for everything

There are no letters for disks such as `C:`. Everything hangs in one tree that begins at `/`:

| Folder | What is in it |
|---|---|
| `/home/amina` | The files of the user amina |
| `/root` | The files of the administrator |
| `/etc` | Settings, as text files |
| `/var/log` | Logs |
| `/usr/bin` | Programs |
| `/srv`, `/opt` | Often: your own applications |
| `/tmp` | For a short time. It can be emptied at any time |

If you look for a setting, look in `/etc`. If you want to know what happened, look in `/var/log`.

## Users and groups

Each file belongs to a **user** and a **group**, and each program runs as a user. Who are you?

```text
$ id
uid=1000(amina) gid=1000(amina) groups=1000(amina),1002(web)
```

A group collects users who may do the same things. Amina is also in `web`.

One user is special: **root** may do everything, also delete the whole system. So you do not work as root. For single commands, you use `sudo`:

```bash
sudo apt update
```

It asks for **your** password and runs only this one command as root. Before you press Enter, read the line again.

Services have users of their own too, for example `www-data` for a web server. If somebody breaks into the web server, they are only this user, and not root.

## Read permissions

```text
$ ls -l
-rw-rw-r-- 1 amina amina 14 Dec 26 23:38 index.html
-rw------- 1 amina amina  0 Dec 26 23:38 secret.env
-rwxrwxr-x 1 amina amina 31 Dec 26 23:38 start.sh
```

The first sign says what it is: `-` is a file, and `d` a folder. Then come three groups of three:

```mermaid title="rwx r-x r--"
flowchart LR
  A["rwx<br/>the owner"] --- B["r-x<br/>the group"] --- C["r--<br/>all others"]
```

| Letter | For a file | For a folder |
|---|---|---|
| `r` | Read it | See the names in it |
| `w` | Change it | Create and delete files in it |
| `x` | Run it | Go into it |

So `secret.env` may be read and changed only by Amina, and nobody else can even look at it. `start.sh` may be run by everybody.

A surprise: whether you may **delete** a file depends on the folder, not on the file.

## Change permissions

```bash
chmod +x start.sh        # everybody may run it
chmod g+w notes.txt      # the group may change it
chmod o-r notes.txt      # others may no longer read it
chmod 640 notes.txt      # set everything at once
```

`u` is the owner, `g` the group, `o` the others. In the form with numbers, you add `r`=4, `w`=2 and `x`=1 for each group. `640` is therefore: owner 6 (read and write), group 4 (read), others 0 (nothing).

| Number | For |
|---|---|
| `600` | Secrets, keys |
| `640` | Settings that a service must read |
| `644` | Normal files |
| `755` | Programs and folders that everybody may use |
| `750` | Folders for one group only |

The owner is changed with `chown`:

```bash
sudo chown amina:web /srv/shop
```

## Solve "Permission denied"

Look instead of guessing. Three questions:

**1. Who am I?** `id`

**2. What does the file allow?** `ls -l file`

**3. And the folders above it?** You need `x` on **every** folder on the way.

An example. The script was just written:

```text
$ ./start.sh
-bash: line 1: ./start.sh: Permission denied
$ chmod +x start.sh
$ ./start.sh
hello
```

It was not allowed to be run. And here is another cause, for the user Tom:

```text
$ cat /srv/shop/index.html
cat: /srv/shop/index.html: Permission denied
$ ls -ld /srv/shop
drwxr-x--- 2 amina web 4096 Dec 26 23:38 /srv/shop
```

The file itself may be read by everybody. But the folder lets in only Amina and the group `web`, and Tom is in neither. If he should have access, add him to the group: `sudo usermod -aG web tom`. (He has to sign in again after that. And do not forget the `a`: without it, he loses all his other groups.)

This is the right repair. `chmod 777` would have let in Tom, and everybody else.

## Install programs

You do not download programs from web pages. The system has a **package manager** that fetches them from a checked source and keeps them up to date. On Debian and Ubuntu:

```bash
sudo apt update             # fetch the list of what exists
sudo apt install nginx      # install
sudo apt upgrade            # update everything that is installed
```

Others have other commands: `dnf` on Fedora and Red Hat, `apk` on Alpine. Security updates are the most important maintenance of a server. Debian and Ubuntu can install them by themselves, with the package `unattended-upgrades`.

Be careful with lines like `curl … | sudo bash`. They run a program from the internet as root, and you have not read it.

## Services: what runs all the time

Most Linux systems start their services with **systemd**:

```bash
systemctl status nginx          # is it running?
sudo systemctl restart nginx    # start it again
sudo systemctl enable --now nginx   # start it now, and at every start of the system
journalctl -u nginx -n 50       # the last 50 lines of its log
journalctl -u nginx -f          # keep following it
```

(This does not work inside a container, because there is no systemd in it.)

## A first look at an unknown server

These six commands tell you most of it:

| Command | Question |
|---|---|
| `cat /etc/os-release` | Which system is it? |
| `uptime` | How long has it been running, and how busy is it? |
| `df -h` | Is a disk full? |
| `free -h` | How much memory is left? |
| `ps aux` or `top` | What is running? |
| `ss -ltn` | Which ports are open? |

A **full disk** is one of the most common reasons for strange failures. With `sudo du -xh / | sort -h | tail`, you find the largest folders. Often it is a log that nobody ever deleted.

## Common mistakes

- **`chmod 777`.** It is never the right answer.
- **Working as root all the time.** One typing mistake is enough.
- **`sudo` in front of everything** that does not work. Then the files belong to root, and next time you really do have no permission.
- **`rm -rf` with a variable that is empty.** `rm -rf "$folder"/*` becomes `rm -rf /*`.
- **Never updating.**

## Summary

- Everything hangs in one tree. Settings are in `/etc`, logs in `/var/log`.
- Each file has an owner, a group, and rights for three kinds of people.
- With "Permission denied", check who you are, what the file allows, and the folders above.
- Give access through groups, and never to everybody.
- Install with the package manager, and update regularly.

## Check yourself

> [!QUESTION] A file has the rights `-rw-r-----`. Who can read it?
>
> - [ ] Everybody
> - [x] The owner and the group
> - [ ] Only the owner
>
> The first three signs are for the owner, the next three for the group, and both have an `r`. The last three are empty: others may do nothing.

> [!QUESTION] The file allows everybody to read it, and still you get "Permission denied". What is the likely cause?
>
> - [ ] The file is empty
> - [ ] The disk is full
> - [x] You are not allowed into a folder above it
>
> On the way to the file, you need the right `x` for each folder. `ls -ld` shows the rights of the folder itself.

> [!QUESTION] Which rights fit a file with a password?
>
> - [x] `600`
> - [ ] `644`
> - [ ] `777`
>
> Only the owner may read and write it. With `644`, every user and every service on this machine can read it.

> [!QUESTION] A web server should be able to read the files of your project. What is the best way?
>
> - [ ] Let the web server run as root
> - [x] Give the files to a group to which the web server belongs, with the right to read
> - [ ] `chmod 777` for the folder
>
> In this way, it gets exactly what it needs. If somebody breaks into it, they can read these files, but not change them or anything else.

**Next:** what is actually running there? [Processes and Threads](/en/operating-systems/processes-and-threads/). After that, let the computer do the typing: [Shell Scripts](/en/operating-systems/shell-scripts/).

**Read more:** the [Debian Reference](https://www.debian.org/doc/manuals/debian-reference/), a free book about the whole system. `man chmod` explains each command right where you are.
