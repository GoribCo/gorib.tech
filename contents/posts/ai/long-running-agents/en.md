---
title: "Long-Running Agents: State, Recovery and Limits"
description: "After three hours of work, the server restarts, and the agent begins again, including the 40 emails it had already sent. A journal of 20 lines prevents this, and a few rules prevent the rest."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, agents, reliability, architecture]
draft: true
---

An agent is checking 300 contracts. After three hours, it is at number 212. Then a new version of your program is deployed, and the server restarts. The agent has forgotten everything, and begins again at contract 1. Including the 40 emails that it had already sent.

An agent that answers for 20 seconds may live in memory. One that works for hours needs what every long process in software needs: **stored state, resuming, limits**. In addition comes something new: its own memory fills up, and it loses sight of the goal.

## Two kinds of memory

```mermaid title="Keep the important outside the model"
flowchart LR
  subgraph M["In the context"]
    A["Conversation, results of tools<br/><i>limited, gets summarised,<br/>gone at a restart</i>"]
  end
  subgraph D["Outside: database, files"]
    B["Goal and limits"]
    C["Journal: which steps<br/>are finished"]
    E["Progress and<br/>open points"]
    F["Results"]
  end
  A <--> D
```

The rule: **what must survive a restart must not be only in the context.** Ask after every step: if everything were gone now, could a fresh agent continue with what is written down?

## The journal

Every step that has an effect is written down **after** it is finished. When starting again, the journal is read, and finished steps are skipped. In small:

```python title="resume.py"
import json, os, sys

class Crash(Exception): pass

class Journal:
    """Every finished step is written down before the next one begins."""
    def __init__(self, path):
        self.path = path
        self.done = {}
        if os.path.exists(path):
            self.done = {e["step"]: e["result"] for e in map(json.loads, open(path))}

    def step(self, name, work):
        if name in self.done:
            print(f"  {name:18} from the journal"); return self.done[name]
        result = work(key=f"job-7/{name}")                           # the same key when repeating
        with open(self.path, "a") as f:
            f.write(json.dumps({"step": name, "result": result}) + "\n"); f.flush(); os.fsync(f.fileno())
        print(f"  {name:18} done"); self.done[name] = result; return result

mails = {}
def read(key): return ["a.pdf", "b.pdf"]
def summarise(key): return "Two contracts, both end in June."
def send(key):
    mails.setdefault(key, "sent")                                    # the mail server knows the key
    if len(sys.argv) == 1 and not send.crashed: send.crashed = True; raise Crash
    return "ok"
send.crashed = False

def job(path):
    j = Journal(path); j.step("read documents", read); j.step("summarise", summarise); j.step("send mail", send)

path = "job-7.jsonl"
if os.path.exists(path): os.remove(path)
for attempt in (1, 2):
    print("attempt", attempt)
    try: job(path); break
    except Crash: print("  send mail          CRASH, after the mail had gone out")
print("mails sent:", len(mails))
```

```text
attempt 1
  read documents     done
  summarise          done
  send mail          CRASH, after the mail had gone out
attempt 2
  read documents     from the journal
  summarise          from the journal
  send mail          done
mails sent: 1
```

Look at the crash. It happens at the worst moment: the mail is **out**, but it is not yet in the journal. In the second attempt, the step is repeated, and still only one mail was sent. The reason is the `key`: it is the same on repeating, and the mail server recognises it.

This gap between "done" and "written down" cannot be closed by any journal. So every step with an effect needs a key (*idempotency key*), or a look beforehand: "Has this already been sent?"

You do not have to build this yourself. *Durable execution* is the name of the category: tools such as Temporal, Restate, DBOS or the workflow services of the cloud providers write down every step, and continue after a crash. Your code looks almost normal. From several steps with effects on, it is worth it.

### Which steps does one write down?

- Calls to the **model**: yes. They cost money, and would turn out differently the second time.
- **Effects** outside: yes, with a key.
- Pure reading: only if it is slow, or if the result must not change in between.

## When the context gets full

Every model has a limit, and well before it, attention declines. Three techniques, usually together:

1. **Throw away** what is no longer needed: old, long tool results. "Read contract 14, 9 pages" can be replaced by one line, as the result is in the table.
2. **Summarise** (*compaction*). The history becomes a page. Danger: details that seem unimportant are lost, above all **prohibitions**. "Never write to customers directly" was said three hours ago, and is not in the summary.
3. **Begin fresh**, with notes. A new agent reads the file with the goal, progress and open points, and continues.

The third is often the most robust for very long work, since it forces you to keep the notes in order. And what must always apply (goal, prohibitions, limits) does not belong in the history, but at the **front**, in the fixed instruction, every time.

```markdown title="progress.md, written by the agent, readable for people"
# Contract check, job 7
Goal: find contracts with automatic renewal before 1 July.
Never: write to customers. Never: change files in /original.

Done: 001–212 (results in results.csv)
Open questions: 045 and 131 are scans, unreadable → for a person
Learned: the renewal clause is usually called "tacit extension"
Next: 213
```

## In small steps

"Check 300 contracts" as **one** task has two typical ends: the agent tries everything at once and gets lost, or it stops at 60 and reports "Done!".

- Let **code** go through the list, and not the model: `for contract in contracts`. The agent gets one contract, with a fresh context. This is the most effective trick in this whole post.
- A list with a status for each item: open, done, failed. "Finished" is decided by the list, not by the agent.
- After every item, a clean state: saved, checked, noted.
- At the end, a check by code: 300 lines? Every one with a source?

An agent for hours is thus often a **workflow** with many small agent calls. ([Workflow or Agent?](/en/ai/workflow-or-agent/)) That is not a disadvantage.

## Limits

Something that runs alone needs edges, in the code and not in the prompt:

| Limit | Example | What happens then |
|---|---|---|
| Money | 20 per job | Stop, save, ask |
| Steps | 60 per contract | Set aside as "failed" |
| Time | 6 hours | Save, report |
| No progress | The same call three times, or 10 steps without a new result | Stop |
| Effects | At most 20 mails per hour | Wait |

The fourth is the most important for agents: they can walk in circles in a friendly manner for a long time. Recognise it by code: the same tool with the same input.

And an **off switch** that works at once, for one job and for all. Test it. ([Security for AI Agents](/en/security/ai-agent-security/))

## Waiting for people

"Should I send these 40 letters?" The answer may come in five minutes, or on Monday. So the agent must not wait in memory. It saves its state, and **ends**. When the answer comes, it is continued.

With approvals, consider:

- What exactly is approved? Store the **exact** content. If the agent changes something afterwards, the approval no longer applies.
- When does it expire? On Monday, the world may be different.
- Collect questions. Forty individual ones will be clicked away. One list with 40 lines will be read.
- What happens if nobody answers? The answer must never be "then I'll do it".

## The world changes in the meantime

After six hours, what the agent read at the beginning is old. Before every effect, look again: is the order still open? Somebody else may have worked on it. Work with a version number: "Change only if still version 7". ([Transactions](/en/databases/transactions-and-isolation/))

And **your software** changes. A job began with version 12 of the prompt, and continues with 13. Usually, the simplest way is: running jobs finish with their old version, and new ones get the new one. Write the version in the journal.

## Being able to see

A person must be able to see at any time: what is it doing now, how far is it, what has it cost, is it waiting for something? Four fields on a page are enough:

```text
job 7   212 of 300   3 h 10 min   cost 8.40 of 20   last progress: 40 seconds ago   2 for a person
```

The most useful alarm is not "error", but **"no progress for 15 minutes"**.

And at the end an honest report: what was done, what not, why not? "298 checked, 2 unreadable" is good. An agent that always reports 300 of 300 should make you suspicious.

## Try it out: pull the plug

Before you leave it alone:

1. Kill the process at a random moment, 20 times. Is the result the same each time as without? No double mail?
2. Let a tool fail for 10 minutes.
3. Give it a task that cannot be solved. Does it stop, and does it say so?
4. Set the budget to 10 %. Does it end cleanly?

One afternoon. It almost always finds something.

## Common mistakes

- **State only in the context or in memory.**
- **Effects without a key.**
- **The model counts** how far it is.
- **Limits only in the prompt.**
- **Prohibitions that get lost in summarising.**
- **Waiting for approval while the process keeps running.**

## Summary

- What must survive a restart belongs in a journal or a file, not only in the context.
- After a crash, finished steps are skipped. Because of the gap in between, every effect needs a fixed key.
- Let code go through the list, and give each item a fresh, small context.
- Limits for money, steps, time and lack of progress are in code, with an off switch that has been tested.
- Before each effect, check whether the world is still as it was, and ask people in a way that they really read.

## Check yourself

> [!QUESTION] The crash happens after sending the mail, but before the entry in the journal. What prevents a second mail?
>
> - [ ] Writing the journal faster
> - [x] A fixed key by which the mail server recognises the repetition
> - [ ] An instruction in the prompt: "Send only once"
>
> There is always a gap between the effect and the entry. Only the recipient can recognise that it is the same mail.

> [!QUESTION] An agent should check 300 contracts. Who goes through the list?
>
> - [ ] The agent, it plans best by itself
> - [ ] Three agents that agree among themselves
> - [x] Normal code that starts the agent for each contract with a fresh context
>
> Code never miscounts and never forgets one. The model does what only it can do: understand the individual contract.

> [!QUESTION] After four hours, the history was summarised. Then the agent writes to a customer, although this was forbidden at the start. What was wrong?
>
> - [x] The prohibition was only in the history, and got lost. It belongs in the fixed instruction and in code
> - [ ] The summary was too long
> - [ ] The model was too small
>
> Summaries leave things out. And what must really never happen is prevented by a missing right, not by a sentence.

> [!QUESTION] The agent needs an approval that will perhaps only come on Monday. What does it do?
>
> - [ ] It waits in a loop
> - [ ] It carries on after an hour without an answer
> - [x] It saves its state, ends, and is continued when the answer comes
>
> A waiting process does not survive the weekend, and costs something. A stored state can wait as long as you like.

**Next:** such an agent has rights, and reads untrusted things. What can go wrong there? [Security for AI Agents and Tools](/en/security/ai-agent-security/).

**Read more:** Anthropic on [harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), with progress files and small steps, and [Temporal](https://temporal.io/) as an example of durable execution.
