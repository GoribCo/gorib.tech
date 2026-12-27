---
title: "Should This Be AI? Choose Problems That Fit"
description: "'We need something with AI.' Five questions that show within an hour whether a language model fits, whether three lines of code are enough, or whether the form simply has one field too many."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [ai, product, decisions, architecture]
draft: true
---

A company gets 400 requests for leave a month by email. Somebody proposes an AI agent that reads the emails, understands the dates and enters them. Two weeks later, a demo runs. It is impressive. Then a new employee asks: "Why don't people enter it in a form with two dates?"

The agent was good. The problem was not one for AI. Such projects do not fail because of the model, but in the first meeting, in which nobody asked: **what is the real difficulty here?**

As an architect, this question is your most valuable contribution. Every wrong project that you prevent saves more than any optimisation of tokens.

## What language models are good at

They are good where **rules run out**:

- **Understanding unclear input**: free text, photos of receipts, spoken language
- **Transforming**: summarising, translating, turning text into fields
- **Sorting by meaning**: "Is this a complaint?"
- **Creating drafts** that somebody looks at
- **Steps that depend on what was found**, with tools

And they are the wrong choice where a **right answer can be calculated**: adding, looking up, checking rules, sorting by date. Normal code does this faster, for almost nothing, and gives the same answer every time.

## Five questions

```mermaid title="An early no is a good result"
flowchart TB
  A["1. Can a rule,<br/>a form or a search do it?"] -->|"yes"| X["Build this"]
  A -->|"no"| B["2. What happens if the<br/>answer is wrong?"]
  B -->|"great harm,<br/>nobody notices"| Y["Not like this"]
  B -->|"tolerable, or somebody<br/>notices"| C["3. Can we recognise<br/>a good answer?"]
  C -->|"no"| Z["First clarify<br/>what 'good' is"]
  C -->|"yes"| D["4. Is it worth it?"]
  D --> E["5. Do we have and may we<br/>use the data?"]
  E --> F["Try it for one week"]
```

### 1. Can something simpler do it?

Go through the ladder from below, and stop at the first step that is enough:

1. **Leave out the step.** Does anybody need this report?
2. **Change the input.** A field to choose from instead of free text.
3. **A rule** or an SQL query.
4. **Search.**
5. **Classical machine learning** for predictions from tables: will this customer cancel? Here, small models are often better, cheaper and easier to explain than a language model. ([How a Model Learns](/en/ai/how-a-model-learns/))
6. **One call** to a language model.
7. **A workflow** with several calls.
8. **An agent.** ([Workflow or Agent?](/en/ai/workflow-or-agent/))

Mixtures are usual and good: rules take care of 80 % of cases, and the model sees the rest.

### 2. What happens if it is wrong?

It **will** be wrong, in one case in fifty, or one in five hundred. The question is not whether, but what happens then:

| | Mistake is noticed | Mistake is not noticed |
|---|---|---|
| **Small harm** | Ideal: suggestion for a title | Acceptable: labels for internal search |
| **Great harm** | With a person who really checks: draft of a contract | **Stay away**, or completely different design |

Two things can move a project from bottom right to somewhere better: a check by code ("Does the total match?"), or a step that can be undone.

And caution with "a person checks it". If somebody sees 300 right suggestions a day, they will not notice the 301st, which is wrong. A person helps only if checking is **much easier** than doing it yourself, and if they have time for it.

### 3. Can we recognise a good answer?

Take 20 real cases and have two people who know the subject write down the right answer, separately. If they do not agree in a third of cases, then the problem is not solved yet, **for people either**. A model will not decide it for you.

This hour is the best investment in the whole project. The 20 cases are at the same time the beginning of your [evaluation set](/en/ai/evaluation-set/).

### 4. Is it worth it?

An honest calculation has more lines than the model:

```text
Benefit per month
  4,000 cases × 3 minutes saved × 0.50 per minute          6,000
  minus: 15 % have to be corrected, 6 minutes each        −1,800
                                                         = 4,200
Costs per month
  model:   4,000 × 0.02                                       80
  operation, checking, improving: 4 days a month           2,000
                                                         = 2,080
Building it: 40 days, so about 20,000. Pays off after about 9 to 10 months.
```

(Made-up numbers. Put in your own.)

Look at two lines: the **correcting** costs more than the model many times over. And the operation never ends. In this example, better quality would bring much more than a cheaper model. With 300 cases instead of 4,000, it would never pay off.

And "3 minutes saved" is only worth something if something useful happens in those 3 minutes.

### 5. Do we have the data, and may we?

Is the knowledge that the model needs written down anywhere? Often it is in the head of one person. And may this data go to a provider? Are there [laws](/en/ai/ai-laws/) for this area, for example for applications, credit or health? If a decision about people is made, the effort rises considerably. Better to find that out today.

## Signs

| Good sign | Warning sign |
|---|---|
| People do it today, and it bores them | Nobody does it today, "but it would be nice" |
| It needs language, and tolerates small mistakes | It has to be exactly right |
| One can see at a glance whether it is right | Checking takes as long as doing |
| Many cases, similar | Ten cases a year |
| Somebody will use it on Monday | "The management wants something with AI" |
| Without AI, there really is no way | "We'll find a use for the agent" |

The last one is the most frequent: a solution looking for a problem. Ask for the **last three real cases**. If nobody can name one, you know enough.

## Four examples

**"A chatbot for our website."** What do people ask? A look at 200 enquiries: 60 % want to know where their parcel is. A link "Where is my parcel?" with a number solves that. For the rest, a bot with good sources can be worthwhile. *Result: first the link, then look again.*

**"Read invoices from 300 suppliers."** Every one looks different, rules fail. The total can be checked by code (items + tax = total), and somebody releases payments anyway. *A very good case.*

**"Decide who is invited to an interview."** Great harm, mistakes that nobody sees (rejected people do not come back), strict laws. *No. But: summarise long documents in the same form for each, with the source, and people decide.*

**"Predict how many loaves we will sell tomorrow."** Table, weekday, weather, history. *Not a language model. Classical forecasting, or simply: the same day last week.*

## Try it for a week

If the five questions are answered well, do not build for three months:

1. **Day 1:** 30 real cases with right answers.
2. **Day 2:** The simplest prompt with a strong model. No framework, no database.
3. **Day 3:** Read **every** answer. What kinds of mistakes are there?
4. **Day 4:** Improve the two most frequent. Compare with the simplest solution without AI.
5. **Day 5:** Show it to a person who would use it. Decide: go on, change it, or stop.

Write down **beforehand** when you stop: "If fewer than 24 of the 30 are usable, we leave it." Afterwards, one always finds a reason to continue.

A strong model first is important: if even the best cannot do it, you know in a week. Making it cheaper comes later.

## Say no without being the brake

"No, that isn't a case for AI" ends the conversation. Better:

> "The goal is that leave requests no longer eat up time, right? With a form, we have that next week, and it is always right. And I have looked at where people really have trouble: in the 900 free-text messages from customers. That is where I would try AI. Shall I bring 30 examples by Friday?"

So: take the **goal** seriously, offer a faster way, and show a better place. After two or three times, people will come to you **before** they decide. That is what this role is about.

## Common mistakes

- **Beginning with the technology.** "Where can we use agents?"
- **Impressed by the demo.** It shows the best case. You need the 30th.
- **Forgetting the costs of checking and operating.**
- **"A person looks over it"** without thinking about whether they can.
- **No comparison** with the solution without AI.
- **No agreed end.**

## Summary

- Language models fit where rules run out: unclear input, meaning, drafts. Not where one can calculate.
- Go up the ladder from below: leave out, form, rule, search, classical learning, one call, workflow, agent.
- What matters is what a mistake costs and whether somebody notices it.
- If two experts do not agree on the right answer, clarify that first.
- A week with 30 real cases and a limit agreed beforehand tells you more than any discussion.

## Check yourself

> [!QUESTION] 400 leave requests a month come as emails in free text. What do you examine first?
>
> - [ ] Which model understands dates best
> - [x] Whether a form with two date fields makes the problem disappear
> - [ ] Whether an agent needs access to the calendar
>
> The difficulty was created by the free text. If you change the input, nothing is left that needs a model.

> [!QUESTION] Which case fits best?
>
> - [ ] Calculating taxes
> - [ ] Deciding alone about loans
> - [x] Reading fields out of very different invoices, with a check of the total and a release
>
> The input is irregular, so rules fail. And mistakes are noticed by the check and by a person before anything happens.

> [!QUESTION] Two experts judge 20 cases, and disagree in 8. What does this mean?
>
> - [x] It is not clear what a good answer is. That has to be settled first
> - [ ] You need a larger model
> - [ ] You need a third expert who is stricter
>
> Without a common idea of "right", you can neither test nor improve. A model would only add a third opinion.

> [!QUESTION] Why do you write down the limit for stopping before the trial?
>
> - [ ] So that the contract is valid
> - [x] Afterwards, one is attached to it and always finds a reason to go on
> - [ ] Because the model needs it
>
> A number agreed in advance protects against the best of intentions. It also makes it easier to say no without anybody losing face.

**Next:** the case fits. What does the system around the model look like? [Architecture for AI Features](/en/ai/architecture-for-ai-features/).

**Read more:** [Workflow or Agent?](/en/ai/workflow-or-agent/) looks at the upper end of the ladder: when a fixed sequence is enough, and when an agent is worth it.
