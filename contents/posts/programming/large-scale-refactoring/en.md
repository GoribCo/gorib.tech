---
title: "Large-Scale Refactoring in Small Steps"
description: "One line has to change in 800 files, and 12 teams keep working there. Why the one huge pull request never gets in, how a tool rewrites code by its structure, and how nobody brings the old form back."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [programming, refactoring, automation, maintenance]
draft: true
---

The function `log(level, text, data)` should take an object in future. It is called in 800 places. Somebody makes a branch, changes everything in two weeks, and opens a pull request with 800 files.

Nobody can review it. While they wait, others change 60 of these files. Every morning, there are new conflicts. After four weeks, it is closed. The old form stays for ever, and now there are three places with the new one.

The mistake was not the goal. It was wanting to do it **in one go**. The basics are in [Refactoring](/en/programming/refactoring/). Here, it is about size.

## The pattern: old and new side by side

Everything that is too large for one step gets a time in which **both** forms work:

```mermaid title="Every step can be released, and you can stop after each one"
flowchart LR
  A["1. New form<br/>works alongside<br/>the old one"] --> B["2. Nobody can<br/>add new uses of<br/>the old form"] --> C["3. Move the<br/>places over,<br/>in small groups"] --> D["4. Old form<br/>is gone"]
```

Step 2 is the one that is most often forgotten. Without it, new old places come in at the back while you are clearing up at the front.

## Step 1: Let both work

```ts title="log.ts"
type Entry = { level: Level; text: string; [key: string]: unknown };

/** @deprecated use log({ level, text, … }) */
export function log(level: Level, text: string, data?: object): void;
export function log(entry: Entry): void;
export function log(first: Level | Entry, text?: string, data?: object) {
  const entry = typeof first === 'string' ? { ...data, level: first, text } : first;
  write(entry);
}
```

This is a small pull request with tests. It changes nothing for anybody.

## Step 2: Close the door

A rule in the linter forbids the old form, but only for **new** code. The 800 existing places are in a list of exceptions, that may only become **shorter**:

```bash title="check-old-log.sh"
# The number may only go down. Whoever lowers it, enters the new value.
allowed=800
now=$(ast-grep run --lang ts --pattern 'log($LEVEL, $TEXT, $DATA)' --json=stream src | wc -l)
if [ "$now" -gt "$allowed" ]; then
  echo "New use of the old log() form. Please use log({ level, text }). See docs/log.md"
  exit 1
fi
```

This is called a *ratchet*: it only turns in one direction. The idea works for many things: warnings, `any` in TypeScript, files without tests, imports across [module borders](/en/system-design/modular-monolith-or-microservices/). You do not have to repair anything today, and it still never gets worse.

## Step 3: Let a machine rewrite it

800 places by hand means 800 chances to make a typing mistake. Search and replace with text does not know what is code. So take a tool that understands the **structure** (the tree from [Compilers](/en/programming/compilers-interpreters-and-jits/)). Such a program is called a *codemod*:

```yaml title="log-object.yml"
id: log-object
language: TypeScript
rule:
  pattern: log($LEVEL, $TEXT, $DATA)
fix: |-
  log({ level: $LEVEL, text: $TEXT, ...$DATA })
```

```bash
ast-grep scan --rule log-object.yml src --update-all
```

Before and after:

```diff
-  log('info', 'paid', { id: order.id });
+  log({ level: 'info', text: 'paid', ...{ id: order.id } });
   try { charge(order); } catch (error) {
-    log('error', `charge failed for ${order.id}`, { error });
+    log({ level: 'error', text: `charge failed for ${order.id}`, ...{ error } });
   }
   console.log('done'); // log('info', 'not code')
```

Look at the last line. `console.log` and the text in the comment stayed as they were. A search with text would have hit both.

And look at `...{ id: order.id }`. That is right, but ugly. A second rule can turn it into `id: order.id`. Or you leave it. Often a tool manages 90 % well, and a person does the rest. That is still a great success: 80 places instead of 800.

Useful tools: *ast-grep* (many languages, rules like above), *jscodeshift* and *ts-morph* (JavaScript and TypeScript, as a program), *OpenRewrite* (Java), *LibCST* (Python), `gofmt -r` and `go fix` (Go). Many linters can also repair by themselves.

### And AI assistants?

They are good for the rest that follows no fixed pattern: "If the third argument is a variable, look at what is in it." They are also good at **writing the codemod**. For the 800 even places, the codemod is better: it does the same thing 800 times, and you only have to check **the rule** instead of 800 changes. An assistant can make a mistake in number 517 that nobody reads any more.

## In groups that somebody can review

Even with a machine: not everything in one pull request. Divide by **team** or folder, so that each one goes to people who know the code. Good groups are 20 to 50 files.

What makes the review easy:

- **Only mechanical changes** in such a pull request. No other improvement along the way, no matter how small.
- In the description: the rule, the command and two examples. The reviewers check the rule and samples.
- What was done by hand is in a **separate** commit, marked.
- If there are conflicts: do not repair them. Throw the branch away, take the newest version, let the tool run again. This takes a minute, and is the greatest advantage of a tool.

And one after another, not all at once. The first group goes into production, and waits for a day. If something is wrong with the rule, it hits 30 files, and not 800.

## Prove that nothing has changed

Good tests are the best answer. If they are missing:

- **The compiler.** With strict types, it finds a lot. So change types first and the calls afterwards.
- **Compare results:** the same input into the old and the new version, and compare the output ([running both](/en/system-design/replace-a-legacy-system/)).
- **Compare what is built.** If only names change, the built program should be practically the same before and after.
- **Watch after the release:** errors and response times, for each group.

## Step 4: Really finish

When the counter is at zero: remove the old form, the rule and the counter. It takes ten minutes, and it is **the actual goal**.

Many never arrive here. At 85 %, the rest gets tedious: strange special cases, a team without time, generated code. Then two ways exist for ever, and each new person asks which one is right. That is worse than before you began.

So before you begin:

- **Who** sees it through to the end? One name.
- What happens with the last 5 %? Usually: you do them yourself, for the other teams.
- A visible number: "214 of 800 left", where everybody sees it.
- And if you notice after a third that it is not worth it: **go back**. One old way is better than two half ones.

## Whose work is it?

There are two models. "Every team please changes their places by June" sounds fair, and almost never works. For each of the 12 teams, it is something annoying without a benefit, and each has to understand it anew.

Better: **whoever wants the change makes it**, in all the code. They know the rule, have the tool, and get faster with every group. The other teams only have to look at it. At Google, this is an established principle, with a small group of people who do such changes in the whole codebase.

For this, you need permission to change foreign code, and a [common repository](/en/programming/monorepo-or-many-repositories/) makes it far easier.

## Common mistakes

- **One pull request with everything.**
- **Beginning without closing the door.**
- **Text search instead of structure.**
- **Mixing mechanical and manual changes.**
- **"Just quickly" improving something else along the way.**
- **Stopping at 85 %.**

## Summary

- Old and new work side by side for a while. Then every step is small and can be released.
- A counter that may only fall prevents new old places.
- A codemod changes by structure. The rule is reviewed, not 800 places.
- Groups by team, mechanical changes separate, in case of conflicts run it again.
- It is finished when the old form has been deleted.

## Check yourself

> [!QUESTION] What do you do **before** you move the 800 places over?
>
> - [ ] Inform everybody by email that the old form is forbidden
> - [x] Let a check in the CI prevent new uses of the old form
> - [ ] Delete the old form
>
> Otherwise, new ones come in while you are working. An email is forgotten after a week, and the check is not.

> [!QUESTION] Why a codemod and not search and replace?
>
> - [x] It knows what is a call, and leaves comments, texts and similar names alone
> - [ ] It is always faster
> - [ ] It needs no review
>
> It works with the structure of the code. `console.log` and `log` inside a comment are something different for it.

> [!QUESTION] Your branch with 40 files changed by the codemod has conflicts. What now?
>
> - [ ] Resolve all of them by hand
> - [ ] Ask the others not to work for a week
> - [x] Take the newest version, and let the codemod run again
>
> The result can be created again at any time. This is why manual changes should be in a commit of their own.

> [!QUESTION] 90 % have been moved over, and the rest is tedious. What is right?
>
> - [ ] Leave it, 90 % is good
> - [x] Do the rest as well and delete the old form, or else go back completely
> - [ ] Introduce a third form for the rest
>
> Two ways for ever are the worst result. Everybody has to know both, and new code follows sometimes one and sometimes the other.

**Next:** all of this is easier or harder depending on how the code is stored. [Monorepo or Many Repositories](/en/programming/monorepo-or-many-repositories/).

**Read more:** the chapter [Large-Scale Changes](https://abseil.io/resources/swe-book/html/ch22.html) from the free book about software engineering at Google, and the [ast-grep](https://ast-grep.github.io/) documentation.
