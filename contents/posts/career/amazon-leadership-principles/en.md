---
title: "Amazon's 16 Leadership Principles, Explained for Engineers"
description: "What each principle means in simple words, how it looks in everyday software work, where it goes wrong, and how to prepare honest stories for an Amazon or AWS interview."
author: gorib-tech
date: 2027-01-01
level: intermediate
tags: [career, interview, amazon, leadership]
draft: true
---

You have an interview at AWS. You have practised algorithms and system design for weeks. Then somebody asks: "Tell me about a time when you disagreed with your manager." And the next person asks: "When did you last do more than your job required?"

These questions are not small talk. Amazon writes that **all** candidates are [evaluated through its Leadership Principles](https://atoz.amazon/en-us/jobs/hiring-process/interview-loop). There are 16 of them, and they are public, so you can prepare.

They are also worth reading if you never want to work there. Many of them describe, in a few words, what makes working in a team good or bad.

> [!NOTE]
> AWS is a part of Amazon and uses [the same 16 principles](https://aws.amazon.com/executive-insights/content/leading-and-innovating-with-leadership-principles/). So "AWS leadership principles" and "Amazon leadership principles" are the same list. This post explains them in our own words. Read the [official text](https://atoz.amazon/en-us/discover/leadership-principles) as well, because the list changes from time to time. Gorib.tech has no connection with Amazon.

## What they are

They are short rules for making decisions. "Leader" does not mean "manager" here. It is meant for everybody, also for somebody in the first job.

The official list has no groups. We have made five, because 16 loose sentences are hard to remember:

```mermaid title="Our grouping, not Amazon's"
flowchart TD
  A["16 principles"] --> B["Whom it is for<br/>1, 2"]
  A --> C["How to think<br/>3, 4, 5, 8"]
  A --> D["How to work<br/>7, 9, 10, 12, 14"]
  A --> E["How to treat people<br/>6, 11, 13, 15"]
  A --> F["The world outside<br/>16"]
```

The numbers follow the official order. For each one, you find the meaning, an example from software work, and the trap: what happens if you take it too far or misunderstand it.

## Whom it is for

### 1. Customer Obsession

**Meaning:** Start with what the customer needs, and work backwards from there to the solution. Watch competitors, but do not let them decide what you build.

**At work:** The team wants to rewrite the search in a new technology. You first read 50 support messages. Most people do not complain about speed. They find nothing when they make a typing mistake. So you build tolerance for typing mistakes, and the rewrite can wait.

**The trap:** Doing everything that a customer asks for. The wish is "a button for export". The need behind it may be "my boss wants a report every Monday".

### 2. Ownership

**Meaning:** Act as if the thing belonged to you. Think of the long term, and of the whole company, and not only of your own team. "That is not my job" is not an answer.

**At work:** You notice that another team's service is missing an alarm. You do not repair it secretly, and you do not ignore it. You tell them, offer a change, and check a week later whether it was solved.

**The trap:** Doing everything yourself. Ownership means making sure that it gets solved, and not working every night.

## How to think

### 3. Invent and Simplify

**Meaning:** Look for new ideas everywhere, also outside your own company, and always look for the simpler way. Accept that others may not understand something new for a long time.

**At work:** Before each release, somebody fills in a form with 20 fields. You find out that 17 of them can be read from the code. Now there are three questions left.

**The trap:** Only hearing "invent". Removing something is often worth more than a new system.

### 4. Are Right, A Lot

**Meaning:** Have good judgement. The second half is the important one: look for other opinions, and try to **prove yourself wrong**.

**At work:** You are sure that the database is the bottleneck. Before you change anything, you ask: "What would I have to see if I were wrong?" You measure, and it is the network.

**The trap:** Reading it as "always win the argument". Somebody who changes their mind when there are new facts is right more often in the end.

### 5. Learn and Be Curious

**Meaning:** You are never finished with learning. And curiosity leads to action: try it out.

**At work:** You have used containers for two years without knowing what they are. You spend some evenings on building a tiny one yourself, and then explain it to the team.

**The trap:** Collecting courses. What counts is what you did with it.

### 8. Think Big

**Meaning:** If you only plan small, only small things can come of it. Show a bold direction that others want to follow.

**At work:** You are asked to speed up one slow report. You do it, and also show what it would take for **no** report to need a night any more, with a first step that fits into two weeks.

**The trap:** Big words without a first step.

## How to work

### 7. Insist on the Highest Standards

**Meaning:** Keep raising the bar for quality. Do not pass faults on to the next person. And repair a problem so that it **stays** repaired.

**At work:** A bug comes back for the third time. You do not fix only the line, but add a [test](/en/programming/testing-your-code/) and remove the reason why it could happen.

**The trap:** Treating everything as equally important. A page that is used twice a year does not need the same care as the payment.

### 9. Bias for Action

**Meaning:** Speed counts. Many decisions can be reversed, and these do not need a long study. Taking a risk that you have thought through is wanted.

**At work:** The team has been discussing the colour and text of a button for two weeks. You suggest trying one version for 5% of the visitors, behind a [feature flag](/en/cloud-devops/canary-and-feature-flags/). If it is worse, it is switched off in a minute.

**The trap:** Using it as an excuse. Deleting customer data or changing a public API **cannot** simply be reversed. Ask first: what does it cost to go back?

### 10. Frugality

**Meaning:** Do more with less. Limits make people inventive. A large team or a large budget is not an achievement in itself.

**At work:** Instead of ordering larger servers, you look at the most expensive queries. One missing [index](/en/databases/database-indexing/) was the reason.

**The trap:** Saving in the wrong place. If five developers wait for slow computers every day, this is not frugal.

### 12. Dive Deep

**Meaning:** Know the details, and check them regularly. If the numbers and what people tell you do not agree, become suspicious. No task is beneath you.

**At work:** The dashboard shows 99.9% success. But a customer says that she can never pay. You look at single requests, and find that one type of card always fails. In the average, it disappears.

**The trap:** Controlling everybody. Knowing the details does not mean deciding every detail for others.

### 14. Deliver Results

**Meaning:** Concentrate on the few things that really bring about the result, and finish them in good quality and on time, also when something goes wrong.

**At work:** Two weeks before the date, it is clear that not everything will be ready. You cut two parts that hardly anybody needs, say so early, and deliver the core.

**The trap:** Results at any price. If the team is exhausted afterwards, the next result will not come.

## How to treat people

### 6. Hire and Develop the Best

**Meaning:** With each new person and each promotion, the level should rise. Recognise talent, let people move on inside the company, and take coaching seriously.

**At work:** You do not simply solve the problem for a new colleague. You show how you search, and next time, they do it while you watch. More on this is in [Mentoring](/en/career/mentoring/).

**The trap:** Believing that it is only for managers. Every [code review](/en/career/code-review/) can develop somebody.

### 11. Earn Trust

**Meaning:** Listen well, speak openly, and treat others with respect. Name your own mistakes, also when it is embarrassing. Do not think that your own team is better than it is.

**At work:** "The failure yesterday came from my change. I had not tested the way back. This is what I am changing."

**The trap:** Openness without respect. "I am just honest" is no reason for hurting somebody.

### 13. Have Backbone; Disagree and Commit

**Meaning:** If you think that a decision is wrong, you **have to** say so, respectfully, even if it is unpleasant. Do not agree only to keep the peace. But once it has been decided, support it fully.

**At work:** You are against a new message broker and explain why, with numbers. The team decides in favour of it. From now on, you help to make it a success, and do not say "I told you so" at every problem.

**The trap:** There are two: staying silent and complaining later, or never stopping to discuss. It is also not meant for things that are illegal or dangerous. There, you do not commit.

### 15. Strive to be Earth's Best Employer

**Meaning:** Make work safer, more productive and fairer, lead with empathy, and let it be fun. Ask whether people are growing and are ready for their next step, even if that step is in another company.

**At work:** The [on-call duty](/en/cloud-devops/healthy-on-call/) wakes somebody up four times a week. You collect the reasons and remove the three most frequent ones, before you ask for more people.

**The trap:** Talking about it only in terms of parties and fruit baskets.

## The world outside

### 16. Success and Scale Bring Broad Responsibility

**Meaning:** Whoever is large has a large effect, including effects that nobody intended. So be humble, think about the consequences for society and the environment, and leave things better than you found them.

**At work:** Before you store the location of users, you ask what could happen to them if this data gets into the wrong hands. And whether you need it at all. See [Privacy by Design](/en/security/privacy-by-design/).

**The trap:** Believing that it only concerns large companies. A small app with health data also carries this responsibility.

## They contradict each other, and that is intended

Act quickly, but dive deep. Save money, but insist on the highest standards. Think big, but deliver on time. All at once is not possible.

So the principles do not replace thinking. They give a team **words** for weighing things up:

| On one side | On the other | A question that helps |
|---|---|---|
| Bias for Action | Dive Deep | Can we go back if it is wrong? |
| Frugality | Highest Standards | What does a fault cost here? |
| Think Big | Deliver Results | What is the first small step? |
| Backbone | Earn Trust | Have I understood the other side? |
| Customer Obsession | Ownership | Is it still good for the customer in three years? |

In an interview, this is a strong place. A story in which two principles pulled in different directions, and you had to choose, says more than one in which everything fitted.

## In the interview

What Amazon itself [says about it](https://atoz.amazon/en-us/jobs/hiring-process/interview-loop) (as of January 2027):

- In the final round, the **interview loop**, you probably meet two to seven people one by one, for about 45 minutes to an hour each.
- One of them may be a **Bar Raiser**: somebody from another team who looks after the quality of hiring.
- The questions are about **real examples** from your past. There are no brain teasers.
- A story about a failure is welcome, if you can say what you learned from it.
- "Why Amazon?" is a common question.

At AWS, the principles already count **before** this round. AWS describes [four steps](https://aws.amazon.com/careers/how-we-hire/): application, online assessments, phone interview and the interview loop. The assessments can contain questions about your way of working that are built around the principles, and the phone interview already asks about situations from your past. So have your stories ready before the first call.

For technical roles, technical questions are added. For those, see [The Coding Interview](/en/career/coding-interview/) and [The System Design Interview](/en/career/system-design-interview/).

### How to tell a story: STAR

Amazon suggests the **STAR** method as one possible way, not as a duty:

| Letter | Question | How much |
|---|---|---|
| **S**ituation | What was going on? | Two sentences |
| **T**ask | What were **you** responsible for? | One sentence |
| **A**ction | What did **you** do, and why like that? | The largest part |
| **R**esult | What came of it, and what did you learn? | Two or three sentences, with a number if you have one |

An invented example, for the question "Tell me about a mistake":

> **S:** "Our online shop sent the invoices at night. One morning, 300 customers had received two."
>
> **T:** "I had written this job, so it was mine to clear up."
>
> **A:** "First I stopped the job, and wrote to the customers on the same day, together with support. Then I looked for the cause: after a timeout, the job started again from the beginning. I had never tested that case. I gave each invoice a fixed key, so that sending it twice has no effect, and wrote a test that interrupts the job in the middle."
>
> **R:** "It has not happened since. And I learned to ask about every job: what happens if it stops halfway? This question is now in our review list."

It contains Ownership, Earn Trust, Highest Standards and Dive Deep, without naming any of them. You do not have to say the names. The interviewers recognise them.

### Prepare stories, not answers

You do not need 16 stories. Six to eight good ones are enough, because each fits several principles. Make a table with your own:

| My story | Fits |
|---|---|
| Invoices sent twice | 2, 7, 11, 12 |
| Against the new broker, then helped | 4, 11, 13 |
| Form with 20 fields | 1, 3, 10 |
| Shortened the project to meet the date | 1, 9, 14 |
| Helped a new colleague to get started | 6, 15 |

Then look for the gaps. If you have nothing for a principle, search your memory again, also in studies, volunteering or projects of your own. Amazon explicitly counts these as well.

Write each story down in key points, and tell it **aloud** in about two to three minutes. Then practise the follow-up questions, because there will be some:

- What exactly did **you** do, and what did the others do?
- Which other way was there, and why did you not take it?
- How do you know that it worked?
- What would you do differently today?

> [!WARNING]
> Never invent a story. Follow-up questions go deep, and a made-up one falls apart at the third. And do not give away anything confidential about your employer. "A large customer" is enough.

### If you have little experience

Small stories are fine. A group project in which somebody stopped working. A mistake in a part-time job. A bug in an open source project that you reported properly. What counts is how you thought and acted, and not how large the company was.

## Look at them critically

A list on a website does not prove that every team lives by it. That is true of every company. Experiences at Amazon differ widely, from team to team as well. So use your own questions at the end of the interview:

- "When did your team last decide against speed, and in favour of quality?"
- "Tell me about a decision that somebody disagreed with. How did it go on?"
- "How often was somebody woken up by on-call last month?"

Concrete answers are a good sign. And you do not have to agree with every principle. Ask yourself honestly whether you want to work like this.

## Common mistakes

- **Learning the 16 names by heart**, and dropping them into every sentence.
- **Saying "we" all the time.** Then nobody knows what you did.
- **The same story for every interviewer.** They compare their notes afterwards.
- **A mistake that is not one**: "I am too much of a perfectionist".
- **Long background, short action.** After 30 seconds, the action should begin.
- **Only preparing for the technical part.**

## Summary

- There are 16 principles, the same for Amazon and AWS, and they are meant for everybody and not only for managers.
- Each has a trap if you take it too far, and some pull against each other on purpose.
- Interviews ask for real examples from your past. STAR helps to order them.
- Six to eight true stories, told aloud, cover most questions.
- Say "I", name the result, and say what you learned.

## Check yourself

> [!QUESTION] What does "Disagree and Commit" ask of you?
>
> - [ ] To agree quickly, so that the team can go on
> - [ ] To keep fighting until your idea wins
> - [x] To say openly that you disagree, and to support the decision once it has been made
>
> Both halves are needed. Staying silent keeps important information from the team. Working against a decision that has been made harms it.

> [!QUESTION] When does "Bias for Action" **not** mean deciding quickly?
>
> - [x] When the decision can hardly be reversed
> - [ ] When others have a different opinion
> - [ ] When you do not have all the information yet
>
> You almost never have all the information. What matters is the way back. A feature flag is switched off in a minute, but deleted data is gone.

> [!QUESTION] "Tell me about a project that you are proud of." Which answer helps you most?
>
> - [ ] "We rebuilt the whole platform, and we were very successful"
> - [x] "My part was the import. I did this, because …, and it then took 10 minutes instead of 2 hours"
> - [ ] "I always show Ownership and Customer Obsession"
>
> The interviewer wants to know what **you** did, why, and what came of it. A "we" hides your part, and names of principles prove nothing.

> [!QUESTION] The dashboard says that everything is fine, but two customers report the same error. What does "Dive Deep" suggest?
>
> - [ ] Trust the dashboard, because it measures all customers
> - [ ] Trust the customers, and switch off the dashboard
> - [x] Look at single cases, until you understand why the two do not agree
>
> If numbers and reports contradict each other, one of them is not measuring what you think. Often, an average hides a small group for which nothing works.

**Next:** the other parts of the day: [The System Design Interview](/en/career/system-design-interview/), or for experienced people [The Senior Engineer Interview](/en/career/senior-engineer-interview/).

**Read more:** the [official Leadership Principles](https://atoz.amazon/en-us/discover/leadership-principles), each with a short video, and Amazon's own page on [how the interview loop works](https://atoz.amazon/en-us/jobs/hiring-process/interview-loop). For AWS, see [Here's how we hire at AWS](https://aws.amazon.com/careers/how-we-hire/).
