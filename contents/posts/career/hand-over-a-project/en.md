---
title: "Hand Over a Project So It Works Without You"
description: "Two months after you left, you get a call at 7 in the morning: 'It doesn't work any more.' How to begin the handover on the first day, which five pages are needed, and how to test whether it worked."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, fde, documentation, operations]
draft: true
---

The project was a success. Applause, a cake, the next customer. Eight weeks later, 7:10: "It's been down since last night. Nobody knows anything about it. Could you …?" It was an expired certificate. It would have taken ten minutes, if anybody had known where it is.

You were proud of having built something that works. But it only worked **with you**.

A handover is not a meeting in the last week. It is a property of the project, which you build in from the first day.

## To whom, really?

First clarify: who will own it? Not "the IT", but a name. And three questions:

1. **Do they want to?** Or were they assigned to it without being asked?
2. **Can they?** If nobody there knows Python, and you build in Python, you have planned a problem.
3. **Do they have time?** "Maria will do it as well" means: nobody will.

This belongs in the [scope of work](/en/career/scope-of-work/), with a date. And it affects your technology: a boring solution that the customer's team understands is better than an elegant one that only you can repair. If they use SQL and Excel every day, then an SQL view is worth more than a microservice.

If there is no owner, say so **early** to the person who pays: "At the moment, nobody would look after this from August. We need a name by June, or a contract for the operation."

## Together from the beginning

```mermaid title="You do less and less, the other person more and more"
flowchart LR
  A["You build,<br/>they watch"] --> B["You build<br/>together"] --> C["They build,<br/>you help"] --> D["They operate it,<br/>you are reachable"] --> E["They operate it"]
```

If the future owner sits with you from the second week on, for half a day a week, then in the end, there is hardly anything to hand over. They already know why the strange line is there. They were present when it was created.

If this does not work out, at least let them do these before you leave: a small change, from beginning to end. A new version put into operation. An old one restored. A fault found.

**They type. You sit beside them, with your hands in your pockets.** It takes three times as long, and is the only thing that works.

## Five pages

Nobody reads a manual of 60 pages. These five will be used:

**1. Overview.** What is it, for whom, what does it cost, who is who? One picture with all the parts and connections.

**2. If something is wrong.** The most important page. By **symptom**, not by component:

```markdown title="runbook.md"
## "The page doesn't load"
1. Open https://status.internal. Red? → that system, call Mr Sato
2. `systemctl status order-entry` → "failed"? → step 3, otherwise step 5
3. `journalctl -u order-entry -n 50` → last line with ERROR
   - "certificate has expired" → page "Certificate", 10 min
   - "could not connect to database" → the database is down, call 4411
4. `systemctl restart order-entry`. Better after 1 min? Note it down, done.
5. Nothing helps: switch to the paper form (cupboard, room 114), call …

## "Yesterday's orders are missing"
…
```

**3. What has to be done regularly.** With a date: certificate expires on 14 March. Account svc_export every 90 days. Restore a backup in January. Put these into **their** calendar while you are still there.

**4. Why it is like this.** The ten decisions that somebody will otherwise "improve" in half a year. "Why don't we delete orders with status 7? Because accounting needs them until the end of the year."

**5. How one changes something.** From the code to operation, step by step, tried out on an empty computer.

Documents belong **there** where the customer looks: in their wiki, in the repository, and page 2 also printed. And no "as you know" and "simply".

A language model can create a good first version of page 1 and 5 from the code. Pages 2, 3 and 4 it cannot, since that is in no code. That is your part.

## Everything belongs to them

A list that you go through before the last day:

- [ ] Code in **their** repository, with the complete history
- [ ] Cloud account, domain, certificates in their name, paid by them
- [ ] API keys: theirs, not yours. Your old ones are switched off
- [ ] No step that runs on your laptop
- [ ] Alarms go to their number
- [ ] Contracts and licences: transferred, with end dates
- [ ] Test cases and data for them
- [ ] Your own access: removed on day X. **Ask for it yourself**

The last one is a relief for both. What you can no longer reach, you can no longer be responsible for.

With AI, there is more: who watches whether answers get worse? Who reacts if the provider switches off the model? It **will** happen within a year or so. The test cases, and the instructions for comparing a new model with them, are therefore a part of the handover. ([Evaluation Sets](/en/ai/evaluation-set/))

## The test: go away

The only real test is your absence. Two weeks before the end:

1. **Week without you.** You are not there. Questions are only allowed by message, and each one is written down.
2. Every question is a gap in the five pages. Fill it. Better: the person who asked fills it.
3. **A practised fault.** On an agreed afternoon, you switch something off (in the test system). They find it, with page 2. You watch, and say nothing. It is hard.
4. **The new one.** Somebody who has never seen the project makes a small change according to page 5.

If this works, you may go. If not, it is good that you still have two weeks.

## The last day, and after

A meeting of 45 minutes, with the person who pays, the owner and the users:

- What was the goal, what has been achieved, with numbers?
- What does **not** work, what is known? Say it yourself. A list of known weaknesses is a gift.
- What would be next?
- Who is responsible from tomorrow? They say it aloud: "I am."
- What help is there still from us, how long, how quickly, at what price?

The last point prevents the call at 7:10. "Until 31 August, questions by email, answer within two days. After that, through support." A clear end is friendlier than an eternal "Just call me".

And after four weeks, you call **them**: "How's it going?" Ten minutes. You learn whether it works, what is missing, and often what the next project is.

## Handing over within your own company

The same applies if a colleague takes over the customer. In addition, what is in no document: "Mr Sato likes a call beforehand." "The managing director says yes and means perhaps." "We still owe them an answer about faxes." Introduce the new person **personally**, and leave the first meeting to them.

But write only what the customer could read too. Notes on people are found.

## Common mistakes

- **Handover in the last week.**
- **"IT" as the owner.**
- **A technology that nobody there knows.**
- **Documentation by component** instead of by symptom.
- **You show, they watch.** The other way round.
- **Being proud of being indispensable.** For an FDE, this is a mistake in the work.

## Summary

- Name an owner at the beginning, with time and the necessary knowledge, and build so that they can understand it.
- Let them take part, more each week. They type, you sit beside them.
- Five pages: overview, faults by symptom, regular tasks, reasons, changing.
- Accounts, keys, alarms and contracts belong to the customer. Your access ends.
- Test it by going away for a week, and by practising a fault.

## Check yourself

> [!QUESTION] When does the handover begin?
>
> - [x] In the first weeks, with a named owner who takes part
> - [ ] In the last week, when everything is finished
> - [ ] As soon as the documentation is written
>
> Somebody who was there while it was being built does not need to have the reasons explained. The last week is for testing whether it works.

> [!QUESTION] How should the page for faults be arranged?
>
> - [ ] By components of the system
> - [ ] Alphabetically
> - [x] By what somebody sees: "The page doesn't load"
>
> At night, nobody knows which component is to blame. They only know the symptom, and need the next step.

> [!QUESTION] What is the best test of whether the handover worked?
>
> - [ ] The owner says that everything is clear
> - [x] You are away for a week, and collect the questions
> - [ ] The documents are complete
>
> Only when somebody has to do it without you do the gaps show. While you are still there, they can be filled.

> [!QUESTION] The customer's team knows SQL well, but no Rust. You would like to build the evaluation in Rust. What speaks against it?
>
> - [ ] Rust is too slow
> - [ ] Nothing, quality is quality
> - [x] After your departure, nobody could change or repair it
>
> A solution lasts as long as somebody understands it. SQL is perhaps less elegant, but it will still be alive in two years.

**Next:** what you built for one customer, three others need too. [Turn One Customer's Solution into a Product Feature](/en/programming/one-customer-to-product-feature/).

**Read more:** [Diátaxis](https://diataxis.fr/), a simple system for documentation: instructions, explanations, reference and learning are four different things. And Google's [launch checklist](https://sre.google/sre-book/launch-checklist/) as a source for your own list.
