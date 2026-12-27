---
title: "Python Environments and Packages"
description: "Install what others have written without breaking your other projects: virtual environments, pip, requirements files, and uv as the faster way."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [python, packages, tools, beginners]
draft: true
---

You need a package to read data from the web. You search for it, type `pip install requests`, and get a long message: `externally-managed-environment`. Or it works, and three months later another project of yours is broken, because it needed an older version.

Both have the same solution: give **every project its own place** for packages. It takes ten seconds. In this post you learn how, and why.

You need [Python Basics](/en/programming/python-basics/) and the [command line](/en/operating-systems/command-line-basics/).

## What is a package?

Somebody has solved a problem, and shares the code. That is a **package**. Most are on [PyPI](https://pypi.org/), the Python Package Index, and are free. `pip` is the program that installs them.

Before you install anything, look at what Python already has. Its **standard library** reads CSV and JSON files, works with dates, has a small database and much more. What is there needs no installation and no updates.

## The problem with one place for all

Without further measures, all packages go into one folder for the whole computer:

- Project A needs version 1 of a package, project B needs version 2. Only one of them can be there.
- On Linux and macOS, parts of the **system** can use the same Python. If you change its packages, you can break them. That is why many systems now refuse, with the message above.
- After a year, nobody knows which package belongs to which project.

A **virtual environment** is a folder with its own Python and its own packages:

```mermaid title="Each project has its own"
flowchart TD
  P["Python on your computer"] --> A["shop/.venv<br/>requests 2.34"]
  P --> B["old-report/.venv<br/>requests 2.28"]
```

## Make one

Go into the folder of your project:

```bash
mkdir shop
cd shop
python3 -m venv .venv
source .venv/bin/activate
```

On Windows, in PowerShell:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
```

- The first command makes the folder `.venv`. You do this **once** for each project.
- The second one **activates** it for this window. You do it each time you open a new one.

Now you see `(.venv)` at the start of the line. To check:

```text
$ which python
~/shop/.venv/bin/python
```

`python` now means the one in your project. With `deactivate`, you leave it.

## Install a package

```bash
python -m pip install requests==2.34.2
```

Why `python -m pip` and not only `pip`? It makes sure that the package goes to **this** Python. With `pip` alone, you may hit another one on your computer, and that is a common reason for "I installed it, but Python does not find it".

What is there now?

```text
$ python -m pip freeze
certifi==2026.11.20
charset-normalizer==3.5.3
idna==3.22
requests==2.34.2
urllib3==2.8.1
```

You asked for one package and got five. The other four are needed by `requests`. That is normal. But each one is code from strangers that runs on your computer. So look at a package before you install it: is it maintained, is the name written exactly right, do you really need it?

## Write down what you need

Others should be able to build the same environment, and so should you, on another computer. Put this into a file:

```bash
python -m pip freeze > requirements.txt
```

Whoever gets your project does this:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

`==` fixes the exact version. So it works tomorrow just as it does today. From time to time, update on purpose, run your tests, and save the new versions.

**What goes into Git?** `requirements.txt` yes, `.venv` **no**. It is large, it fits only your computer, and it can be made again at any time. Write it into `.gitignore`:

```text title=".gitignore"
.venv/
__pycache__/
```

If an environment behaves strangely, delete the folder `.venv` and make it again. Nothing of yours is in it.

## uv: the same, faster

[uv](https://docs.astral.sh/uv/) is a newer tool that does all of this and is very fast. You will find it in more and more projects:

```bash
uv init --bare shop
cd shop
uv add requests
uv run main.py
```

- `uv init --bare` makes a folder with a `pyproject.toml`, the description of your project. You write `main.py` yourself.
- `uv add` makes the environment, installs the package and adds it to this file.
- `uv.lock` contains the exact versions of everything. Both files, `pyproject.toml` and `uv.lock`, go into Git.
- `uv run` uses the right environment, without activating it.
- `uv sync` makes the environment again on another computer.

It can even install Python itself for you.

Which should you use? If you begin, learn `venv` and `pip` once. They come with Python, and you will understand every project. For new projects of your own, uv is comfortable. If a project already uses something, stay with it.

## In the editor

Your editor also has to know which Python it should use. In Visual Studio Code, press `Ctrl+Shift+P` (macOS: `Cmd+Shift+P`), choose **Python: Select Interpreter**, and take the one in `.venv`. Without this step, it underlines imports in red, although your program runs.

## When it does not work

| Message | Reason | What to do |
|---|---|---|
| `ModuleNotFoundError: No module named 'pandas'` | Not installed in **this** environment | Is `(.venv)` there? Then `python -m pip install pandas` |
| `externally-managed-environment` | You want to install into the system | Make a virtual environment |
| `command not found: python` | Outside of an environment, it is often called `python3` | Use `python3`, or activate the environment |
| PowerShell does not allow scripts | A safety setting | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| A package has no version for your Python | Your Python is newer or older than it supports | Look at "Requires Python" on its page on PyPI |

The last one happens often shortly after a new version of Python. Large packages sometimes need a few months.

## Common mistakes

- **`sudo pip install`.** Never. It changes the system, with all rights.
- **`--break-system-packages`**, because the internet says so. The name says what it can do.
- **Forgetting to activate**, and installing somewhere else.
- **Putting `.venv` into Git.**
- **No versions in the list.** `requests` alone may be something else next year.
- **A typing mistake in the name of a package.** Some people publish dangerous packages with names that are almost right.

## Summary

- Each project gets its own virtual environment.
- `python3 -m venv .venv` once, activate in each new window.
- `python -m pip install` puts the package into the right place.
- `requirements.txt` with versions goes into Git, and `.venv` does not.
- uv does the same with fewer steps.

## Check yourself

> [!QUESTION] You installed `pandas`, but your program says `No module named 'pandas'`. What do you check first?
>
> - [ ] Whether the computer has to be started again
> - [x] Whether the environment is active in this window
> - [ ] Whether `pandas` is written with a capital letter
>
> The package is probably in another environment. `(.venv)` at the start of the line, or `which python`, shows you where you are.

> [!QUESTION] Which file belongs in Git?
>
> - [ ] The folder `.venv`
> - [ ] Both
> - [x] `requirements.txt`
>
> The list is small and describes everything. The folder can be made from it at any time, and fits only one computer.

> [!QUESTION] The system refuses to install with `externally-managed-environment`. What is the right way?
>
> - [x] Make a virtual environment, and install there
> - [ ] Use `sudo`
> - [ ] Add `--break-system-packages`
>
> The message protects parts of your system that use this Python. In your own environment, you can install what you like.

> [!QUESTION] Why do you write `requests==2.34.2` and not only `requests`?
>
> - [ ] It is installed faster
> - [x] Everybody gets the same version, also next year
> - [ ] Without a version, `pip` gives an error
>
> Without a version, `pip` takes the newest one that fits. That may behave differently from the one with which you tested.

**Next:** now install something useful: [Work with Tables in Python](/en/data-engineering/pandas-and-polars/).

**Read more:** the Python tutorial on [virtual environments and packages](https://docs.python.org/3/tutorial/venv.html), and the [uv documentation](https://docs.astral.sh/uv/).
