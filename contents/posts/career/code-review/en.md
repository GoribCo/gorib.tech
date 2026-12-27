---
title: "Code Review: Give and Receive Useful Feedback"
description: "A review is not an exam. What to look at first, how to write a comment that helps, how to ask for a review that comes quickly, and what to do when you disagree."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [career, code-review, teamwork, communication]
draft: true
---

You open a pull request with 40 lines. Two days later, there are eleven comments: about spaces, about the name of a variable, and "why like this?". Nobody has noticed that everybody can see the invoices of others.

Reviews can be the best thing in a team: mistakes are found early, knowledge spreads, and nobody is alone with their code. Or they are a gate at which one waits and defends oneself. The difference is made by habits. They can be learned.

You need [Git and GitHub](/en/cloud-devops/git-and-github/).

## What is it for?

1. **Find mistakes** that tests do not find.
2. **Spread knowledge.** After that, two people know the place.
3. **Keep the code understandable** for those who come later.

It is **not** for: showing how clever one is, enforcing one's own taste, or checking the person.

The [guide by Google](https://google.github.io/eng-practices/review/) puts the standard well: approve a change as soon as it makes the code **clearly better**, even if it is not perfect. There is no perfect code.

## If you ask for a review

Half of a good review is made by the author.

**Small.** The most important rule. Up to about 200 lines, people read carefully. With 1,000 lines, they write "looks good". If the task is large, divide it: first the [refactoring](/en/programming/refactoring/) without a change in behaviour, and then the new function.

**Explain.** The reader does not know what you have been thinking for three days:

```markdown title="Pull request"
## What and why
Customers can cancel an order themselves until it is sent.
So far they have to write an email (about 30 a week). Closes #214.

## How
The rule is in `orders.mjs`. The route only translates.

## Please look closely at
Whether the check of the owner is complete. I am not sure about
orders that belong to a company account.

## Tested
Unit tests, and by hand with an open and a sent order. Screenshot below.

## Not included
The refund. Comes in #221.
```

"Please look closely at" is the most valuable line. You get help where you need it.

**Read it yourself first.** Open the pull request and go through it as if it came from somebody else. You will find the forgotten `console.log`.

**Let machines do the small things.** Format, simple rules, types, tests: all of that runs [automatically](/en/cloud-devops/ci-basics/) before. Nobody should ever write a comment about spaces.

## If you review

### In this order

```mermaid title="From the large to the small"
flowchart TD
  A["1. Does it solve<br/>the right problem?"] --> B["2. Is the way sensible,<br/>and in the right place?"]
  B --> C["3. Is it right?<br/>Edge cases, errors, rights,<br/>two at the same time"]
  C --> D["4. Are there tests that<br/>would turn red?"]
  D --> E["5. Will one understand it<br/>in a year?"]
  E --> F["6. Small things"]
```

If something is wrong at step 1, stop, and talk to each other. Twenty comments on details in code that has to go anyway help nobody.

For step 3, these questions often help:

- What happens with nothing, with one, with very many?
- What if the other service does not answer?
- Who may call this? Is it [checked](/en/security/broken-access-control/)?
- What if it happens twice, or two at the same time?
- Does it suit the version that is [still running](/en/cloud-devops/zero-downtime-deployments/)?

Start the code yourself if it is about something visible. Reading alone does not show everything.

### How to write a comment

Compare:

| Rather not | Better |
|---|---|
| "This is wrong." | "If `items` is empty, `items[0].price` fails here. Should we return 0 in this case?" |
| "Why don't you use a map?" | "With a `Map`, we would save the loop inside the loop. With 1,000 products, that would be noticeable." |
| "Ugly." | "I had to read this three times. Would a name like `daysUntilExpiry` help?" |
| "You always forget the tests." | "Could you add a test for a sent order?" |

The pattern: **what you see, why it matters, and a suggestion.** Write about the code and not about the person. Ask if you do not understand something. Often there is a reason, and then it belongs in a comment in the code.

**Say how important it is.** Otherwise the author does not know what has to be done:

```text
blocking: Without this check, everybody can cancel the orders of others.
suggestion: This could be shorter with `flatMap`. Take it or leave it.
question: Is there a reason why we do not use the existing function?
praise: The test with the two times is great, I am going to copy that.
```

Such prefixes are called [conventional comments](https://conventionalcomments.org/). The last one is not decoration: whoever only ever hears what is wrong learns only half of it.

**Fast.** An answer on the same working day is worth more than a perfect one in a week. If you have no time, say when. A waiting pull request gets old, and the author begins something else.

### When do you approve?

If only small things are left, approve and write "with the two suggestions, as you like". This shows trust and saves a round.

## If you receive comments

It stings. Even after ten years. That is normal.

- **They mean the code.** Breathe, and first read all of them.
- **Take the best interpretation.** "Why like this?" is usually really a question.
- **Answer every one:** done, or "I left it because …".
- **If somebody does not understand it, the code is not clear enough.** Do not explain it only in the comment. Improve the code.
- **Say thank you** when somebody finds a real mistake. They have saved you a bad night.

You do not have to accept everything. "I see the advantage, but would rather do it later, because … All right?" is a good answer.

## If you do not agree

1. Two rounds in writing. If you are not closer then, **talk**, for ten minutes.
2. Look for facts: measure, try it, look at how it is done elsewhere in the project.
3. Is it taste? Then the existing style of the project wins, and otherwise the author.
4. Still open? A third person decides. Write down the result, so that you do not have the same discussion next month.

## Review of code by an assistant

More and more code is written with AI help. For the review, this changes something:

- **The author is responsible**, no matter who typed it. "The AI wrote that" is not an answer. Whoever cannot explain it should not submit it.
- **It looks good, even when it is wrong.** So look more closely at step 1 and 3: does it solve the right problem? Are there functions in it that do not exist? Do the tests only check what the code does anyway?
- **The amounts grow.** The rule "small" applies all the more.

An automatic reviewer can find slips beforehand, and that is useful. But it does not know why your company does something in a certain way, and it does not learn the code in your place.

## For beginners in the team

You think you cannot say anything about the code of an experienced colleague? You can. **"I don't understand this part"** is one of the most useful comments of all. If you do not understand it, the next one will not either. And reading reviews by others is one of the quickest ways to learn a project.

## Common mistakes

- **Pull requests with 2,000 lines.**
- **Only commenting on small things**, because they are easy to see.
- **"LGTM" after ten seconds.**
- **New wishes in each round.** Say everything the first time.
- **Turning a review into a discussion about the whole architecture.** That belongs in a [design document](/en/career/technical-design-document/), beforehand.

## Summary

- A review finds mistakes, spreads knowledge and keeps code understandable.
- As an author: small, explained, read through yourself, format done by machines.
- As a reviewer: first the purpose and correctness, and small things last.
- Say what you see, why it matters and what you suggest, and how important it is.
- Better is good enough. If you cannot agree, talk.

## Check yourself

> [!QUESTION] What helps most to get a good review quickly?
>
> - [ ] Ask three people at the same time
> - [x] A small change with a clear description
> - [ ] Write "urgent" in the title
>
> 100 lines with an explanation are read in ten minutes. With 1,000 lines, everybody puts it off, and then only skims it.

> [!QUESTION] What do you look at first?
>
> - [ ] Names and formatting
> - [ ] The number of lines
> - [x] Whether the change solves the right problem in a sensible way
>
> If the direction is wrong, all the details are wasted work. Formatting should already have been checked by a machine.

> [!QUESTION] You would have done it differently, but the solution is right and understandable. What do you do?
>
> - [x] Approve, perhaps with a voluntary suggestion
> - [ ] Refuse it until it looks like yours
> - [ ] Rewrite it yourself
>
> There are several good solutions. What counts is whether the code becomes better, and not whether it matches your taste.

> [!QUESTION] An experienced colleague has written something that you do not understand. What do you write?
>
> - [ ] Nothing, it is surely my fault
> - [x] "I do not understand this part, what happens here if …?"
> - [ ] "This is too complicated"
>
> This question helps everybody. Either you learn something, or the place becomes clearer. The third one judges, but does not say what is meant.

**Next:** large questions belong **before** the code: [Write a Technical Design Document](/en/career/technical-design-document/).

**Read more:** the [guide to code review](https://google.github.io/eng-practices/review/) by Google.
