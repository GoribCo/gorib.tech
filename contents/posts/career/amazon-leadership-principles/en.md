---
title: "Amazon's 16 Leadership Principles, Explained for Engineers"
description: "What each principle really asks of you, the stories Amazon's own leaders tell about it, how people misread it, and how to prepare honest answers for an Amazon or AWS interview."
author: gorib-tech
date: 2027-01-01
level: intermediate
tags: [career, interview, amazon, leadership]
draft: true
---

You have an interview at AWS. You have practised algorithms and system design for weeks. Then somebody asks: "Tell me about a time when you disagreed with your manager." And the next person: "When did you last solve a problem that was not yours?"

This is not small talk. Amazon writes that **all** candidates are [evaluated through its Leadership Principles](https://atoz.amazon/en-us/jobs/hiring-process/interview-loop). There are 16, and they are public.

The problem is that they look easy. "Customer Obsession", "Ownership", "Think Big": everybody nods, and nobody has learned anything. They become interesting when you ask two questions. What does this principle forbid? And what do people usually get wrong about it?

Amazon answers both itself. Next to each principle on its [official page](https://atoz.amazon/en-us/discover/leadership-principles), there is a video in which CEO Andy Jassy explains it, with a transcript. We have read all 16. The stories from Amazon below come from there, unless another source is linked. The explanations and the software examples are ours.

> [!NOTE]
> AWS is a part of Amazon and uses [the same 16 principles](https://aws.amazon.com/executive-insights/content/leading-and-innovating-with-leadership-principles/). This post was compared with the official list in January 2027. The list changes from time to time, so read the original before an interview. Gorib.tech has no connection with Amazon.

## Before you read the list

**"Leader" means you.** The principles are not for managers only. They apply to everybody, also to somebody in their first job.

**They are tools for decisions.** A good principle helps when two sensible people want different things. "Be good" does not help anybody. "If the numbers and the customer disagree, do not simply trust the numbers" does.

**They pull against each other.** Jassy says openly that there is tension in them, and that finding the balance is part of the work. We come back to this after the list.

## The 16 principles

### 1. Customer Obsession

Most companies start with what they have: a technology, a team, an idea. This principle turns the direction round. You start with the customer's problem and **work backwards** to what has to be built.

At Amazon, this is a fixed step and not only an attitude. Before the first line of code, the team writes a [press release for the finished product](https://aws.amazon.com/executive-insights/content/product-management-at-amazon/), one page long, and a list of questions and answers. If the press release is boring, the product would be as well, and finding that out has cost only a few pages.

**A story from Amazon.** In the early years, when it sold only books, Amazon argued about customer reviews. Publishers did not want them, because some would be negative. Amazon introduced them, since honest reviews help people to decide.

**In software work.** The team wants to rewrite the search, because the code is old. You first read 50 support messages. Hardly anybody complains about speed, but many find nothing after a small typing mistake. So you build tolerance for typing mistakes. The rewrite was the team's wish, and not the customer's.

**Often misread as:** "do whatever the customer asks". Somebody who asks for an export button may really need a report for the boss every Monday. It also does not mean ignoring money. A service that customers love and that closes after a year has not helped them.

**Practise with:** "Tell me about a time when what the customer asked for was not what they needed."

### 2. Ownership

Jassy explains it with tenants and owners. There are tenants who nail their Christmas tree to the wooden floor. Nobody would do that to their own floor. An owner asks: what would I do if this were mine, and I still had to live with it in five years?

Two things follow from this. You do not buy a quick result with long-term damage. And you look beyond your own team: if you see a problem and do not know who is responsible for it, you find out. You do not assume that somebody else surely has it.

**In software work.** You notice that another team's service has no alarm for failed payments. The weak reactions are to say nothing, or to write "somebody should look at this" in a chat with 200 people. An owner finds the responsible person, explains the risk, offers help, and looks again a week later. Only then is it finished.

**Often misread as:** "do everything yourself". The task is to make sure that the problem **has** an owner and a way to a solution. Somebody who quietly repairs everything at night hides the problem, and is exhausted after three months.

**Practise with:** "Tell me about a problem that you solved although it was not your job."

### 3. Invent and Simplify

There are two verbs here, and the second is easily forgotten. An invention that makes life more complicated is only half of the work.

The principle also names two uncomfortable things. Good ideas may come from outside, even from a competitor. And whoever does something new may be misunderstood for a long time.

**A story from Amazon.** Amazon wanted other sellers on its website. The first attempt, auctions, failed. The second, a separate area for these sellers, was visited by hardly anybody. The third idea was the simplest: show their offers on **the same product page** as Amazon's own. Only then did it work. Looking back, Jassy calls it blindingly obvious.

**In software work.** Before every release, somebody fills in a form with 20 fields. You could build a beautiful new form. Instead, you find that 17 answers are already in the code and in the build system. Three questions are left.

**Often misread as:** "build something new and clever". Ask first what you can **remove**. A step that no longer exists has no bugs, and needs no documentation.

**Practise with:** "Tell me about something complicated that you made simple."

### 4. Are Right, A Lot

This sounds arrogant, and is the principle that is most easily turned into its opposite. Jassy says that when it was introduced, people thought: if I am to be right a lot, my idea has to win the discussion.

What is meant is **judgement**: coming to good decisions although information is missing. The official text says how to get there. Look for views that differ from yours, and try to disprove what you believe. Whose idea wins does not matter. This is also why leaders at Amazon often speak last: once the boss has given an opinion, the others hold back.

**In software work.** You are sure that the database is slowing everything down. Before you order a larger one, you ask: "If I were wrong, what would I see?" The database would then be bored while the requests wait. You measure, and that is exactly what you see. The time is lost in calls to another service.

**Often misread as:** "never be wrong". Somebody who changes their mind because of new facts does not lose. They are right one step earlier than the others.

**Practise with:** "Tell me about a time when you were convinced of something and turned out to be wrong."

### 5. Learn and Be Curious

Jassy says that this principle, more than almost any other, separates people who kept growing over the years from those who stopped. Some find it threatening, at a certain point, that there is still so much they do not know.

He also describes a type that everybody has met: people who talk wonderfully about what they are going to learn, and then change nothing. So learning has three parts here: see honestly what you lack, make a plan, and **really do something differently**.

**In software work.** You have used containers for two years and cannot say what one is. You spend a few evenings building a tiny one yourself. A week later, a container is stopped for using too much memory, and you know where to look, because you have set such a limit with your own hands.

**Often misread as:** "collect courses and certificates". In an interview, "I completed a course on Kubernetes" is a weak answer. "Since then, I do this differently" is a strong one.

**Practise with:** "What have you learned in the last six months, and what has it changed?"

### 6. Hire and Develop the Best

The first half is about **hiring**. Each new person should raise the level of the team. Jassy is strict here: even if a project is waiting, do not lower the bar. An empty chair hurts for months, and a wrong decision can hurt for years.

The second half is about **developing** people, and it concerns everybody who works with others. Jassy says that the managers who helped him most were not always the nicest. They saw what he could do well, and told him clearly where he still had to grow. Praise alone is pleasant and leaves people alone with their weaknesses.

**In software work.** A new colleague is stuck. You could find the bug in five minutes. Instead, you think aloud: "I first look at what changed last." Next time, the colleague looks and you only ask questions. It takes an hour longer today, and saves you every later call. There is more in [Mentoring](/en/career/mentoring/).

**Often misread as:** "only for managers". Every [code review](/en/career/code-review/) is a chance to help somebody grow, or to make them feel small.

**Practise with:** "Tell me about somebody who became better because of you. How did you notice?"

### 7. Insist on the Highest Standards

The best explanation is in Jeff Bezos's [letter to shareholders for 2017](https://www.aboutamazon.com/news/company-news/2017-letter-to-shareholders). It contains three ideas that help in any job:

- **High standards can be learned.** People pick them up by seeing good work around them.
- **They apply to one field at a time.** You can write excellent code and terrible documentation, and not notice the second.
- **You have to know how much work good is.** He tells of a friend who wanted to learn a perfect handstand. Most people expect two weeks. Her coach said that it takes about six months of daily practice. Whoever expects two weeks ends up quitting.

The official text adds a sentence that could hang in every software team: problems are repaired so that they **stay** repaired.

**In software work.** The same bug comes back for the third time. Correcting the line is the repair. Adding a [test](/en/programming/testing-your-code/) is better. Best of all is to ask why the mistake was possible at all, and to remove that reason. Amazon uses the [Five Whys](https://aws.amazon.com/blogs/mt/why-you-should-develop-a-correction-of-error-coe/) for this: keep asking "why?", and look for the cause and not for somebody to blame.

**Often misread as:** "everything must be perfect". A page that two colleagues open twice a year does not need the care of a payment. Deciding **where** the high bar is needed is part of the standard.

**Practise with:** "Tell me about a time when you were not satisfied with something that others thought was good enough."

### 8. Think Big

Thinking small is described as a prophecy that fulfils itself: whoever plans for 5% more will hardly find the way to ten times more, because nobody looks for it.

**A story from Amazon.** Parcels used to take many days. The aim became two days, then one, then the same day. You cannot get there by asking the old process to hurry. At some point, you have to ask where the goods should be stored in the first place.

**In software work.** A report takes six hours, and you are to make it faster. With a better query, it takes four. A bigger question is: "Why do we calculate everything again each night?" If each sale updates the totals immediately, there is no nightly report any more. You present both: the small improvement for this week, and the large one with a first step of two weeks.

**Often misread as:** "make big promises". A large goal without a next step is a wish. The reverse also counts: you can think big in a small job, by solving the cause for everybody instead of the one case on your desk.

**Practise with:** "Tell me about a time when you suggested something much larger than what you had been asked for."

### 9. Bias for Action

This principle contains the most useful picture of the whole list: **doors**.

- **A two-way door:** you go through, do not like it, and come back. Most decisions are like this. Make them quickly, in the team.
- **A one-way door:** there is no way back, or only a very expensive one. These are rare. Take your time.

Slow organisations treat every door as a one-way door. Careless ones treat every door as a two-way door.

```mermaid title="Ask about the way back first"
flowchart TD
  A["A decision"] --> B{"Can we go back<br/>cheaply?"}
  B -->|Yes| C["Decide in the team, now.<br/>Watch what happens"]
  B -->|No| D{"Can we make it<br/>reversible?"}
  D -->|Yes| E["Small step, copy,<br/>feature flag"]
  E --> C
  D -->|No| F["Take time, ask others,<br/>write it down"]
```

How much do you have to know? In his [letter for 2016](https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders), Bezos gives a rule of thumb: for most decisions, about 70% of the information that you would like to have. Waiting for 90% is usually too slow.

**In software work.** The team has been discussing a button for two weeks. Put the new version behind a [feature flag](/en/cloud-devops/canary-and-feature-flags/), show it to 5% of the visitors, and look at the result on Friday. Deleting a column with customer data is the other kind of door. But you can often turn it into a two-way door: stop using the column first, keep a copy, and delete it a month later.

**Often misread as:** "launch it half-finished". Jassy contradicts this directly: speed is no excuse for a poor experience for customers.

**Practise with:** "Tell me about a decision that you made without having all the information."

### 10. Frugality

Being frugal is not the goal. The idea behind it is that **limits make people inventive**. Whoever can buy a solution does not have to look for a better one.

**A story from Amazon.** The first versions of S3 (storage) and EC2 (rented servers), on which a large part of AWS is built, came from teams of 13 people each. Many said that this could not work, because competitors had ten times as many. Jassy also says clearly that a large team does not count as an achievement and is not the way to a career.

**In software work.** The website is slow, and a server of twice the size would cost a click. You first look at the slowest queries. One [index](/en/databases/database-indexing/) is missing. The larger server would have hidden the problem until the next increase in traffic, and you would have paid for it every month.

**Often misread as:** "always take the cheapest". If five developers wait 20 minutes a day for slow computers, this costs more than new ones. Frugal means: spend money where the customer notices it.

**Practise with:** "Tell me about a time when you had too little time, money or people. What did you do?"

### 11. Earn Trust

Many people think that this means being nice. Jassy calls that wrong: keeping quiet in the meeting so that everybody gets on does not earn trust. For him, it consists of honesty, listening, respectful contradiction, and **doing what you said you would do**.

**A story from Amazon.** In the early 2000s, Jassy presented a plan with 220 slides. After about ten, Bezos interrupted: all the numbers on this slide were wrong. He was right. Jassy admitted it, carried on, and prepared better the next time. He says that this is how he earned trust, because he neither made excuses nor was offended.

The official text has a strange sentence about teams that think their body odour is perfume. It means: do not believe that your own work is better than it is, just because it is yours. Compare it with the best.

**In software work.** Compare two messages after a failure. "There were problems with the deployment." And: "My change caused the failure. I had not tested the way back. Today I am adding that test, and by Thursday it will run automatically." The second one is uncomfortable for a minute, and afterwards people believe you.

**Often misread as:** "I am just being honest". Openness without respect destroys trust as well. And self-criticism without a repair is only an apology.

**Practise with:** "Tell me about a mistake that you made. Who found out about it, and how?"

### 12. Dive Deep

Leaders should know the details themselves, and check them. Above all, they should become suspicious when **the numbers and the stories disagree**.

Why this is so important is shown by a small calculation. Out of 1,000,000 payments, 1,000 were made with one rare type of card, and every single one of them failed. The dashboard shows 99.9% success, and it is green. For these 1,000 people, nothing works at all. An average cannot show that. The complaint of one customer can.

This is also why Amazon writes [six-page memos](https://www.aboutamazon.com/news/company-news/2017-letter-to-shareholders) instead of showing slides. On a slide, a gap in your thinking can hide behind three words. In a full sentence, it is hard to hide.

**In software work.** A customer writes that she can never pay. Do not answer "everything is normal on our side". Take her one request and follow it through the logs, step by step. Then split the success rate by card type, country and app version, so that the next case shows itself.

**Often misread as:** "control everybody". Knowing the details helps you to ask good questions. It does not mean making every decision for others.

**Practise with:** "Tell me about a time when you found a cause that others had overlooked."

### 13. Have Backbone; Disagree and Commit

This principle has two halves, and both are hard.

**Before the decision:** if you think that it is wrong, you have to say so. Not "you may". Silence is a failure here. Jassy explains why a compromise is not always good. One person says that the ceiling is 10 feet high, another says 14, and so they agree on 12. Everybody is content, and the number is probably wrong. They should have measured.

**After the decision:** you support it completely, even if you were against it. Jassy calls "I told you so" useless. Either you did not speak up when you should have, or you did not really support the decision.

**A story from Amazon.** In the [letter for 2016](https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders), Bezos tells of an Amazon Studios production that he had doubts about. His team had none. He gave his reasons, and then wrote that he disagreed, committed, and hoped it would become the most watched thing they had ever made. So it also works from the top down: the boss can give way.

**In software work.** You are against a new message broker, and you show with numbers that the database is enough for the next two years. The team decides for the broker. From now on, you help: you write the alarm for full queues, because you know the weak points best.

**Often misread as:** "argue until you win", or "say yes and complain in the kitchen". And there is a limit, which we add ourselves: with something illegal or dangerous, you do not commit. You take it further up.

**Practise with:** "Tell me about a decision that you were against. What did you do before it, and what after it?"

### 14. Deliver Results

The important word in the official text is **inputs**. You cannot turn a wheel marked "revenue". Jassy tells of a manager who sat in a dark office watching the daily sales, and suffered with each movement of the number. Watching changed nothing.

| Output: you see it | Input: you can do it |
|---|---|
| More completed orders | Payment page loads in under 2 seconds |
| Fewer failures | Every release can be undone in 5 minutes |
| Fewer support messages | The five most common questions are answered in the app |

Good goals are in the right-hand column. The left-hand one tells you whether you chose the right inputs.

His second point: **the launch is the start and not the finish**. Very few things were a great success at once. Most became good after many rounds of feedback from customers and improvement.

**In software work.** Two weeks before the date, it is clear that not everything will be ready. You say so the same day, and not on the last evening. You cut two parts that hardly anybody needs, and deliver the core in good quality. Afterwards, you look at how it is used, before you build the other two.

**Often misread as:** "results at any price". If the team is exhausted afterwards, or the quality was the price, the next result will not come.

**Practise with:** "Tell me about a project that was about to fail. What did you do?"

### 15. Strive to be Earth's Best Employer

This is one of the two newest principles. It asks for work that is safer, more productive and fairer, for empathy, and for fun. And it asks three questions about the people around you: are they growing? Can they decide things themselves? Are they ready for what comes next, even if that is **in another company**?

The word "strive" is important. Jassy says himself that much still has to become better, from safety in the warehouses to the training of managers. He also says that no company can fulfil every wish of its employees.

**In software work.** The [on-call duty](/en/cloud-devops/healthy-on-call/) wakes somebody up four times a week. You write down the causes for a month. Three of them are responsible for most of the calls, and one alarm has never led to any action. You delete that one, and repair the other two. Nobody had asked you to. Everybody sleeps better.

**Often misread as:** "parties and fruit baskets". Or as a task for the HR department. Whether a colleague can ask a question without being laughed at is decided in your team, every day.

**Practise with:** "What have you done so that others could work better?"

### 16. Success and Scale Bring Broad Responsibility

The official text begins with the garage in which Amazon started, and says that those days are over. Whoever is large has effects that nobody planned. The text calls them **secondary effects**, and asks for humility: we are far from perfect.

Jassy's test is a simple question: are the places where we work better off because we are there? If not, we have to do something.

**In software work.** A feature is to show users which friends are nearby. The first effect is pleasant. Now ask about the second: what if somebody uses it to follow a former partner? So location is off by default, is shown only roughly, and is deleted after a day. Or you find that you do not need it at all. See [Privacy by Design](/en/security/privacy-by-design/).

**Often misread as:** "only for giants". A health app with 500 users also holds 500 people's secrets. Responsibility begins with the first user.

**Practise with:** "Tell me about a time when you thought about the consequences of your work for people who were not your customers."

## When two principles pull in different directions

The real work begins where two principles contradict each other. An example:

> It is Thursday. A large customer needs an export by Monday. You can build it by then, but only without the automatic tests. What do you do?

**Bias for Action** and **Customer Obsession** say: build it. **Highest Standards** says: not like this. Whoever simply picks one side has an easy answer and probably a bad one. Better questions are:

1. **Is it a two-way door?** An export only reads data. If it is wrong, you can switch it off and repair it. If it changed data, the answer would be different.
2. **What does the customer really need on Monday?** Perhaps one file, and not a feature. You can create that by hand and check it.
3. **What do we promise, and to whom?** You say openly that this is a temporary solution, and the tests get a date and a name.

So: the file by hand on Monday, and the tested feature a week later. This is not half of each side, as with the 12-foot ceiling. It is an answer that became visible only through the questions.

| On one side | On the other | The question that helps |
|---|---|---|
| Bias for Action | Dive Deep | Can we go back if it is wrong? |
| Frugality | Highest Standards | What does a fault cost here, and whom? |
| Think Big | Deliver Results | What is the first step that is useful on its own? |
| Backbone | Earn Trust | Could I explain the other side's view so that they agree with it? |
| Customer Obsession | Ownership | Will it still be good for the customer in three years? |

In an interview, such a story is worth more than one in which everything fitted together. It shows how you weigh things up.

## In the interview

What Amazon itself [says about it](https://atoz.amazon/en-us/jobs/hiring-process/interview-loop) (as of January 2027):

- In the final round, the **interview loop**, you probably meet two to seven people one by one, for about 45 minutes to an hour each.
- One of them may be a **Bar Raiser**: somebody from another team who looks after the quality of hiring.
- The interviewers **share out the principles**.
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

Now the follow-up questions begin, and they decide whether the story convinces:

- **"Why did you not notice it earlier?"** A weak answer: "We had a lot to do." A better one: "I had only tested that the job finishes, and not what happens when it is interrupted."
- **"What would you do differently today?"** A weak answer: "Nothing, it turned out well." A better one: "I would write the fixed key into the first version. It is ten lines."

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

- **Learning the 16 names by heart**, and dropping them into every sentence. Show the behaviour, and leave the name to the interviewer.
- **Saying "we" all the time.** Then nobody knows what you did.
- **The same story for every interviewer.** They decide together afterwards, and one story then has to carry everything.
- **A mistake that is not one**: "I am too much of a perfectionist".
- **Long background, short action.** After 30 seconds, the action should begin.
- **Only preparing for the technical part.**

## Summary

- There are 16 principles, the same for Amazon and AWS, and they are meant for everybody and not only for managers.
- Each one is easily misread: being right a lot is not winning arguments, and earning trust is not being nice.
- Ask of every decision first whether there is a way back. Be quick if there is, and careful if not.
- Some pull against each other. Weighing them up is the real work.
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
> You almost never have all the information. What matters is the way back: is it a two-way or a one-way door? A feature flag is switched off in a minute, but deleted data is gone.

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

**Read more:** the [official Leadership Principles](https://atoz.amazon/en-us/discover/leadership-principles), each with a video and its transcript, and Amazon's own page on [how the interview loop works](https://atoz.amazon/en-us/jobs/hiring-process/interview-loop). For AWS, see [Here's how we hire at AWS](https://aws.amazon.com/careers/how-we-hire/). Two letters to shareholders are also worth your time, even if you never apply: [2016](https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders) about fast decisions, and [2017](https://www.aboutamazon.com/news/company-news/2017-letter-to-shareholders) about high standards.
