---
title: "SSH: Work on a Server Safely"
description: "Make a key, sign in without a password, lock out everybody who only guesses, and reach an internal database through a tunnel."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [ssh, linux, security, networking]
draft: true
---

You have rented a server. It stands in another country, and it has no screen. How do you get in, without somebody reading your password on the way? And how do you keep out all the others? As soon as a server is on the internet, strangers try names and passwords, day and night.

**SSH** (secure shell) opens an encrypted command line on another computer. In this post you set it up so that guessing passwords is useless.

You need [Linux Basics](/en/operating-systems/linux-basics/) and [Ports and Firewalls](/en/networking/ip-addresses-ports-firewalls/). The program `ssh` is already on macOS, Linux and Windows 10 and later.

## The first connection

```bash
ssh amina@203.0.113.7
```

The first time, you see something like this:

```text
The authenticity of host '203.0.113.7' can't be established.
ED25519 key fingerprint is SHA256:tUtFcQnpxhHyiD2vp/vvu5YM1P3Yd4knvsFC81jAPl8.
Are you sure you want to continue connecting (yes/no/[fingerprint])?
```

Your computer does not know this server. The **fingerprint** is a short form of its key. Your provider usually shows it in its web page. Compare the two before you type `yes`. After that, your computer remembers it in `~/.ssh/known_hosts`.

If the warning `REMOTE HOST IDENTIFICATION HAS CHANGED` comes later, **stop**. Either the server was installed again, or somebody is standing in between. Find out which before you go on.

## Keys instead of passwords

A password can be guessed. A key cannot. You make a pair:

```bash
ssh-keygen -t ed25519 -C "amina@laptop"
```

```text
Your identification has been saved in /home/amina/.ssh/id_ed25519
Your public key has been saved in /home/amina/.ssh/id_ed25519.pub
```

| File | What it is | Who gets it |
|---|---|---|
| `id_ed25519` | The **private** key | **Nobody.** It never leaves your computer |
| `id_ed25519.pub` | The **public** key | Every server on which you want to work |

Think of the public key as a lock and of the private one as the key for it. You can hang your lock on a hundred doors.

You are asked for a **passphrase**. Use one. If your laptop is stolen, the file alone is then worth nothing. So that you do not have to type it all the time, an **agent** remembers it: `ssh-add ~/.ssh/id_ed25519`.

Now bring the lock to the server:

```bash
ssh-copy-id amina@203.0.113.7
```

It adds your public key to the file `~/.ssh/authorized_keys` there. Each line in this file is somebody who may come in. From now on, you do not need the password of the server.

```mermaid title="The private key never leaves your computer"
sequenceDiagram
  participant L as Your laptop
  participant S as Server
  L->>S: I am amina, and this is my public key
  S->>S: Is it in authorized_keys?
  L->>S: A signature that only my private key can make
  S->>L: Welcome
```

## Lock out the guessers

If you can get in with the key, you can switch off passwords completely. Put this into a new file on the server:

```text title="/etc/ssh/sshd_config.d/10-keys-only.conf"
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
```

> [!WARNING]
> Keep your current connection open until you have tried a second one in another window. If there is a mistake in the file, the open one is your way back.

```bash
sudo sshd -t                   # is the file valid?
sudo systemctl reload ssh      # on Red Hat and Fedora: sshd
sudo sshd -T | grep -E '^(permitrootlogin|passwordauthentication)'
```

```text
permitrootlogin no
passwordauthentication no
```

`sshd -T` shows the settings that are really in force. That is important, because another file in this folder may say something else, and the **first** one read wins.

Whoever comes without a key now sees:

```text
amina@203.0.113.7: Permission denied (publickey).
```

They may try as long as they like.

Two more things that help:

- In the [firewall](/en/networking/ip-addresses-ports-firewalls/), allow port 22 only from your address, if it does not change.
- Keep the server up to date. Newer versions of OpenSSH also slow down addresses that fail again and again. This can hit you too, after a few failed attempts of your own: the server then only says `Connection closed`. Wait a little, and try again.

## Less typing

You do not want to remember addresses. Give your servers names:

```text title="~/.ssh/config"
Host shop
  HostName 203.0.113.7
  User amina
  IdentityFile ~/.ssh/id_ed25519
```

Now this is enough:

```bash
ssh shop
ssh shop 'df -h'          # run only one command
scp report.txt shop:      # copy a file there
scp shop:app.log .        # copy a file here
rsync -av site/ shop:site/   # copy only what has changed
```

Git uses the same keys. If you put your public key into your GitHub account, `git push` works without a password.

## A tunnel to the database

The database listens only on `127.0.0.1` of the server, as it should. How do you look into it from your laptop?

```bash
ssh -N -L 15432:127.0.0.1:5432 shop
```

Read it as: "Port 15432 on **my** computer leads, through SSH, to `127.0.0.1:5432` as seen from the **server**." `-N` means: no command line, only the tunnel. In a second window:

```bash
psql -h localhost -p 15432 -U postgres shop
```

You do not have to open any port to the internet. This is how you reach internal tools too, and when you end the command, the door is closed.

## When it does not work

| Message | Meaning |
|---|---|
| `Permission denied (publickey)` | The server does not know your key, the user is wrong, or the wrong key was offered |
| `Connection refused` | No SSH is running there, or it has another port |
| `Connection timed out` | Firewall or wrong address |
| `UNPROTECTED PRIVATE KEY FILE!` | Others could read your key. `chmod 600 ~/.ssh/id_ed25519` |

`ssh -v shop` shows step by step which keys are tried. On the server, the reasons are in the log: `sudo journalctl -u ssh`. A common one: the folder `~/.ssh` or the file `authorized_keys` can be written by others. Then SSH ignores it. The right rights are `700` and `600`.

## In a team

- **Everybody has their own key and their own user.** So you see who did what, and if somebody leaves, you remove one line.
- **Never send a private key around.** Whoever needs access makes their own and sends you the **public** one.
- **Machines get their own keys,** with as few rights as possible. In `authorized_keys`, you can even fix the one command that a key may run.
- **Look through the list** now and then. Do you still know who all of them are?

## Common mistakes

- **Sending the private key by email or chat.**
- **Working as `root`.**
- **Switching off passwords before the key was tested.**
- **Typing `yes` at every warning.**
- **Changing the port to 2222 and feeling safe.** It gives you quieter logs, but it is not protection.

## Summary

- SSH is an encrypted command line on another computer.
- Compare the fingerprint the first time, and take changes seriously.
- The public key goes to the server, and the private one stays with you.
- Switch off passwords, but test the key first.
- With a tunnel, you reach internal services without opening a port.

## Check yourself

> [!QUESTION] A colleague should get access to the server. What should they send you?
>
> - [ ] Their private key
> - [x] Their public key
> - [ ] Their password, by chat
>
> The public key is the lock, and everybody may see it. Whoever has the private one can sign in as this person anywhere.

> [!QUESTION] You are about to switch off passwords. What do you do before you close your connection?
>
> - [ ] Start the server again
> - [ ] Delete `known_hosts`
> - [x] Open a second connection with the key, and see whether it works
>
> If something is wrong, you still have the open connection for repairing it. Otherwise you have locked yourself out.

> [!QUESTION] You connect as every day, and suddenly see that the host identification has changed. What do you do?
>
> - [x] Stop, and find out whether the server was installed again
> - [ ] Delete the entry immediately and type `yes`
> - [ ] Use the password instead of the key
>
> The harmless reason is a new installation. The other one is somebody who pretends to be your server. The message exists exactly for that.

> [!QUESTION] You want to look into the database on the server from your laptop. What is the best way?
>
> - [ ] Open port 5432 in the firewall for a moment
> - [x] A tunnel with `ssh -L`
> - [ ] Copy the whole database to the laptop
>
> The database stays closed to the outside, and the way there is encrypted. "For a moment" is often forgotten.

**Next:** pack your app so that it runs the same way on every server: [Docker Basics](/en/cloud-devops/docker-basics/).

**Read more:** the manual of [`ssh`](https://man.openbsd.org/ssh) and of the [server settings](https://man.openbsd.org/sshd_config).
