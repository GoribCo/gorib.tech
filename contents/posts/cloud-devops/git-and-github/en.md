---
title: "Git and GitHub: Save Your Work and Share It"
description: "Learn Git with a small recipe project: commits, branches, merging, solving a conflict, undoing mistakes, and working with others on GitHub."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [git, github, tools, beginners]
draft: true
---

You have a folder with `website`, `website-final`, `website-final-2` and `website-final-REALLY`. Yesterday the page worked. Today it does not, and you cannot remember what you changed.

**Git** solves this. It saves the whole history of a project, so you can see every change, go back, and work on several ideas at once. Almost every software team uses it, or something like it.

**GitHub** is something else: a website that stores Git projects online, so that others can see them and work on them with you. Git works without GitHub, on your own computer, with no internet.

We will use a small recipe book instead of code, so you need no programming. You do need a terminal, the window where you type commands. If it is new to you, read [The Command Line for Beginners](/en/operating-systems/command-line-basics/) first. On Windows, use Git Bash, which is installed together with Git. In the examples, lines that start with `$` are what you type (without the `$`), and the other lines are Git's answer.

## Set up, once

Install Git from [git-scm.com](https://git-scm.com/install/), then tell it who you are. Your name and email address are saved with every change you make:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main
git config --global pull.rebase false
```

The third line names the first branch of new projects `main`, as GitHub does. The fourth tells Git to merge when you and somebody else both have new commits. Without it, `git pull` stops at that moment with an error.

> [!WARNING]
> When you publish a project, this email address becomes public with it. GitHub can give you a private address to use instead, in your account's email settings.

## Your first commit

Make a folder and turn it into a Git project, called a **repository**:

```bash
mkdir recipes
cd recipes
git init
```

Now create two files in that folder with a code editor such as Visual Studio Code, or any editor that saves plain text. `README.md` contains the line `# Recipes`, and `soup.txt` contains this:

```text title="soup.txt"
Lentil soup

- 1 cup lentils
- 4 cups water
```

Ask Git what it sees. You will use this command more than any other:

```text
$ git status
On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	README.md
	soup.txt

nothing added to commit but untracked files present (use "git add" to track)
```

Saving takes two steps. `git add` chooses what to save, and `git commit` saves it with a message:

```text
$ git add README.md soup.txt
$ git commit -m "Add the soup recipe"
[main (root-commit) 8d7aa0d] Add the soup recipe
 2 files changed, 5 insertions(+)
 create mode 100644 README.md
 create mode 100644 soup.txt
```

A **commit** is a snapshot of your project at one moment, with your name, the time and a message. `8d7aa0d` is the start of its ID. Yours will be different.

> [!TIP]
> If you forget `-m` and the message, Git opens a text editor inside the terminal, often one called Vim. To get out, press `Esc`, type `:q!` and press Enter. Nothing is committed, and you can try again.

```mermaid title="The three places a change can be"
flowchart TD
  A[Your files] -->|git add| B[Staging area:<br/>what the next commit will contain]
  B -->|git commit| C[Repository:<br/>the saved history]
```

Why two steps? Often you changed five things and only two belong together. The **staging area** lets you put those two in one commit and the others in the next.

## See what changed

Change the soup: five cups of water, and add salt. Before saving, look at the difference:

```text
$ git diff
diff --git a/soup.txt b/soup.txt
index e9f5cc0..24219b7 100644
--- a/soup.txt
+++ b/soup.txt
@@ -1,4 +1,5 @@
 Lentil soup
 
 - 1 cup lentils
-- 4 cups water
+- 5 cups water
+- salt
```

A line that starts with `-` was removed, and one with `+` was added. (Our recipe lines start with a dash of their own, which is why you see two.) Git shows a changed line as an old line removed and a new one added.

`git diff` shows only changes that you have **not** added yet. After `git add` it is empty, and `git diff --staged` shows what the next commit will contain. If a long answer fills the window and the terminal seems stuck, press `q` to leave it.

Save it, then look at the history:

```text
$ git commit -am "Use more water and add salt"
[main 9bc70fd] Use more water and add salt
 1 file changed, 2 insertions(+), 1 deletion(-)
$ git log --oneline
9bc70fd Use more water and add salt
8d7aa0d Add the soup recipe
```

`-a` adds all changed files that Git already knows. A **new** file still needs `git add`.

## Branches: try something safely

A **branch** is a separate line of work. You can change anything there, and `main` stays as it was:

```text
$ git switch -c add-rice
Switched to a new branch 'add-rice'
```

Create a second recipe:

```text title="rice.txt"
Rice

- 1 cup rice
```

Commit it on this branch:

```text
$ git add rice.txt
$ git commit -m "Add the rice recipe"
[add-rice 61cfe6f] Add the rice recipe
 1 file changed, 3 insertions(+)
 create mode 100644 rice.txt
```

Now go back to `main`. The file is gone from the folder, because it was never committed on this branch:

```text
$ git switch main
Switched to branch 'main'
$ ls
README.md
soup.txt
```

You like the rice, so bring it in with a **merge**, and delete the branch you no longer need:

```text
$ git merge add-rice
Updating 9bc70fd..61cfe6f
Fast-forward
 rice.txt | 3 +++
 1 file changed, 3 insertions(+)
 create mode 100644 rice.txt
$ git branch -d add-rice
Deleted branch add-rice (was 61cfe6f).
```

Commit your work before you switch branches. Changes that are not committed belong to no branch: Git carries them along to the next one, or refuses to switch if they would be overwritten.

## When two changes meet: a conflict

Git merges changes in different places by itself. It needs your help when **the same lines** were changed in two ways. Let us cause a conflict on purpose.

1. Make a branch with `git switch -c spicy`. In `soup.txt`, change `- salt` to `- salt and chili`, and save the change with `git commit -am "Make the soup spicy"`.
2. Go back with `git switch main`. The soup has only salt again. Change the same line to `- salt and lemon`, and run `git commit -am "Add lemon to the soup"`.

Now merge the two:

```text
$ git merge spicy
Auto-merging soup.txt
CONFLICT (content): Merge conflict in soup.txt
Automatic merge failed; fix conflicts and then commit the result.
```

Nothing is broken. Open the file, and you see both versions:

```text title="soup.txt"
Lentil soup

- 1 cup lentils
- 5 cups water
<<<<<<< HEAD
- salt and lemon
=======
- salt and chili
>>>>>>> spicy
```

Above `=======` is your current branch, and below it is the other one. Edit the file until it says what you want, and delete the three marker lines. We want both, so the last line becomes `- salt, lemon and chili`. Then save the result:

```text
$ git add soup.txt
$ git commit -m "Merge spicy soup, keep the lemon"
[main 6796dd5] Merge spicy soup, keep the lemon
$ git log --oneline --graph
*   6796dd5 Merge spicy soup, keep the lemon
|\  
| * 6462795 Make the soup spicy
* | 9c6d73d Add lemon to the soup
|/  
* 61cfe6f Add the rice recipe
* 9bc70fd Use more water and add salt
* 8d7aa0d Add the soup recipe
```

If you feel lost in the middle of a merge, `git merge --abort` takes you back to where you were before it.

## Undo mistakes

**You changed a file and want the last saved version back.** This throws your change away for good, so look at `git diff` first:

```bash
git restore soup.txt
```

**You added a file by mistake.** This takes it out of the next commit and keeps your change in the file:

```bash
git restore --staged soup.txt
```

If you already ran `git add`, you need this command first. `git restore soup.txt` alone then changes nothing, and it does not tell you so.

**You committed something wrong.** `git revert` makes a new commit that does the opposite. The history stays complete, so this is safe even when others already have the commit. Here, the last commit added salt to the rice, and we do not want it:

```text
$ git log --oneline -1
def476f Add salt to the rice
$ git revert --no-edit HEAD
[main 1155a20] Revert "Add salt to the rice"
 Date: Fri Dec 18 12:08:20 2026 +0100
 1 file changed, 1 deletion(-)
```

`HEAD` means "the commit I am on now".

## Put it on GitHub

Create a free account on [github.com](https://github.com/), then a new repository. Leave it **empty**: do not let GitHub add a README, a licence or a `.gitignore`, or your first push is rejected. GitHub shows you its address. Connect your project to it and send your commits:

```bash
git remote add origin https://github.com/YOUR-NAME/recipes.git
git push -u origin main
```

`origin` is the usual name for the online copy.
The first time, you have to sign in. Git for Windows opens your browser for this. On a Mac or Linux, Git may ask for a username and password in the terminal, and **the password of your GitHub account does not work there**. The easiest way is to install [GitHub CLI](https://cli.github.com/) and run `gh auth login` once. It signs you in through the browser.

After that, two commands keep both sides the same:

- `git push` sends your new commits to GitHub.
- `git pull` brings the commits of others to you.

If a push is rejected with the words `fetch first`, GitHub has commits that you do not have yet. Run `git pull`, then push again.

To copy an existing project to your computer, use `git clone` with its address.

### Working with others

Teams rarely push straight to `main`. They follow a few steps that GitHub calls [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow):

1. Make a branch and commit your work there.
2. Push the branch to GitHub.
3. Open a **pull request**: a page that shows your changes and asks to merge them.
4. Others read it, ask questions and suggest changes.
5. When everybody is happy, merge it and delete the branch.

This is also how you contribute to projects of people you have never met. And a GitHub profile with a few small, finished projects is something you can show when you look for a job.

## Keep secrets and junk out

Some files should never be saved: passwords, keys, and folders that a tool can create again. List them in a file called `.gitignore`:

```text title=".gitignore"
node_modules/
.env
```

Git now ignores them. Make this file **before** your first commit, because it has no effect on files that Git already tracks. To stop tracking a file but keep it on your computer, run `git rm --cached .env` and commit.

> [!WARNING]
> If you push a password or a key to GitHub, deleting it in a new commit is not enough: it is still in the history. Treat it as stolen. [Cancel it and make a new one](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) first.

## Common mistakes

- **One giant commit at the end of the week.** Commit each time one small thing works. It is easier to understand, and to undo.
- **Messages like "fix" or "update".** Write what the commit does: "Add a search field to the menu". You will thank yourself in six months.
- **Copying commands you do not understand,** above all with `--force` or `--hard`. These can destroy work. Run `git status` first and read what it says. It often tells you the next command.
- **Working for days without pulling.** The longer two versions grow apart, the harder the merge.

## Summary

- `git add` chooses changes, `git commit` saves them, and `git status` tells you where you are.
- A branch is a safe place to try something. `git merge` brings it back.
- A conflict is a question, not an error: choose what the lines should say, then commit.
- `git restore` throws away changes that you have not committed. `git revert` undoes a commit safely.
- GitHub keeps a copy online, and pull requests let people work together.

## Check yourself

> [!QUESTION] You change `soup.txt` and create a new file, `bread.txt`. Then you run `git commit -am "Add bread"`. What is in the commit?
>
> - [ ] Both files
> - [x] Only the change in `soup.txt`
> - [ ] Only `bread.txt`
>
> `-a` adds changed files that Git already knows. A new file needs `git add bread.txt` first. `git status` would show it as untracked.

> [!QUESTION] `git merge` stops with a conflict in one file. What do you do?
>
> - [ ] Delete the project and clone it again
> - [ ] Run `git commit` at once, because Git has already chosen the best version
> - [x] Edit the file to say what you want, remove the marker lines, then add and commit it
>
> Git does not choose for you. It puts both versions in the file and waits for your decision. If you want to stop instead, use `git merge --abort`.

> [!QUESTION] You pushed a commit with a mistake, and your team already has it. What is the safe way to undo it?
>
> - [x] `git revert`
> - [ ] `git restore`
> - [ ] Delete the commit and push with `--force`
>
> `git revert` adds a new commit that does the opposite, so nobody's history breaks. `git restore` only brings back files that you have not committed, and a forced push can destroy the work of others.

> [!QUESTION] You pushed a file with a password to GitHub. What do you do first?
>
> - [ ] Add the file to `.gitignore`
> - [ ] Delete the file in a new commit
> - [x] Change the password
>
> The old commit still contains the password, and somebody may have copied it already. Once it is changed, the copy is worthless. Then you can clean up the repository.

**Next:** this post is part of the path [Become a Junior Frontend Developer](/series/junior-frontend-developer/). The next part is [Browser DevTools](/en/frontend/browser-devtools/). If you have not made a web page yet, start with [HTML Fundamentals](/en/frontend/html-fundamentals/), and keep it in Git from the first line.

**Read more:** the free book [Pro Git](https://git-scm.com/book/en/v2), GitHub's [Hello World](https://docs.github.com/en/get-started/using-github/hello-world) guide, and the reference pages for [`git switch`](https://git-scm.com/docs/git-switch), [`git restore`](https://git-scm.com/docs/git-restore) and [`git revert`](https://git-scm.com/docs/git-revert).
