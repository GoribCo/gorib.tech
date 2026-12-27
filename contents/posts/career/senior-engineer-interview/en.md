---
title: "The Senior Engineer Interview"
description: "At this level, hardly anybody asks whether you can reverse a list. They ask what you decided, what went wrong, and what others can do because of you. The rounds, the stories you need, and the questions you should ask."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [career, interview, senior, preparation]
draft: true
---

You have ten years of experience, and in the interview somebody asks: "Tell me about a difficult decision." You talk for eight minutes about Kafka. At the end, the other person writes: "Technically strong. **What did they do themselves?**"

A senior interview does not fail because of missing knowledge, usually. It fails because the other side cannot see **your** share, your reasons and your judgement. You have to prepare for this, like for everything else.

The basics of preparing are in [Junior Backend Interview](/en/career/junior-backend-interview/), and designing in [The System Design Interview](/en/career/system-design-interview/). Here comes what is different at the top.

## What they really want to know

Everything that you are asked serves four questions:

1. **Do you solve unclear problems?** Not "implement X", but "customers are leaving, find out why".
2. **Do you decide well, and do you know the price?**
3. **Do others get better through you?**
4. **What do you do when something goes wrong?**

If you are not sure what a question aims at, it is one of these four.

## The rounds

The names differ, but most companies have something of this:

| Round | Shows | Prepare |
|---|---|---|
| Conversation about your past | Your share, your judgement | Six stories |
| Designing a system | Asking, weighing up, going deep | Three designs, aloud |
| Code | That you still do it, cleanly | A few evenings |
| Going through code or a design | How you read and give feedback | Practise with real pull requests |
| Working with others | Conflict, influence, mistakes | The same six stories |

Ask **beforehand** which rounds there are, what is judged, and whether AI tools are allowed. This is a normal question, and the answer saves you a week of wrong preparation.

## Six stories

You do not need 40 prepared answers. You need six real experiences that you know so well that you can tell them from different sides:

1. A **large, unclear** thing that you brought to an end.
2. A **technical decision** with a real price. Better still if you would decide differently today.
3. A **failure** or a serious mistake, with your part in it.
4. A **disagreement**, and how it ended.
5. Somebody who **became better** through you.
6. Something that you **stopped**, simplified or did not build.

For each, on half a page:

```markdown title="story-prices.md"
Situation (2 sentences):  Prices were calculated in 3 places. 14 changes per quarter, 6 days each.
What was at stake:        New payment methods in May. Two wrong invoices in February.
What I did:               Measured the changes. Suggested 4 steps. Convinced Finance. Did steps 1 and 2 myself.
What others did:          Amina took steps 3 and 4. I only reviewed them.
What I rejected:          Rewriting it as a service of its own, because …
Result:                   6 → 2.5 days per change. No wrong invoices since.
What I would do differently: Speak to Finance 3 weeks earlier.
```

The numbers have to be **true**, and you have to be able to say how you know them. "About a third, measured by our tickets" is better than an invented 34.7 %. If you never measured it, say so.

> [!IMPORTANT]
> Say "I" when it was you, and "we" when it was the team, and **separate them clearly**. Whoever only says "we" remains invisible. Whoever only says "I" sounds as if they could not work with others. Both are noticed.

And watch the length: two minutes, then stop. Let them ask. The first version is almost always too long, so tell it aloud to somebody beforehand.

## Show judgement, not knowledge

The difference between the levels is in how you answer the same question. "Would you use microservices here?"

- **Junior:** "Yes, they scale better."
- **Mid-level:** "They have advantages and disadvantages …" (a list)
- **Senior:** "With eight people and one product, no. I would build modules with clear borders in one program. If the video processing grows, I would take that out first, because it needs different machines. I would change my mind if there were a second team."

A clear answer, a reason from **this** situation, and what would change it. This pattern works for almost everything.

And if you do not know something: "I have never run that myself. I would assume … and check it like this." At this level, bluffing is the surest way to a rejection, because the person opposite knows the subject, and will ask three times more.

## Designing: what is different at the top

- **You lead.** Nobody tells you what comes next. Suggest a plan for the time: "Five minutes for questions, then a sketch, then I would go deep into the payment, since that is the hard part."
- Find the **one** hard part by yourself. In a shop, it is not the product list, but the last item that two people buy at once.
- Talk about **operation**: how do you notice that it is broken? How do you get it live without stopping? What does it cost?
- Begin **small**, and say when you would extend it. Whoever begins with five regions for 1,000 users shows no experience, but the opposite.
- Say what you leave out, and why.

## Code

Yes, it still comes up. Usually not puzzles, but something close to reality: extend a small program, find a mistake, tidy something up. What is looked at:

- Do you ask before you begin? Clarify borders?
- Are the names good, and are the steps small?
- Do you test it by yourself?
- Can you talk while doing it?

If you have mostly been in meetings for the last two years, practise for a few evenings. It comes back quickly, but not during the interview.

If an AI assistant is allowed, they look at **how** you use it: do you give it a clear task? Do you read what comes out? Do you find the mistake that is in there? Whoever takes over everything unread has shown exactly what they wanted to know.

## Difficult questions

**"Tell me about a failure."** Take a real one. "I work too much" is an insult to the person who is asking. What counts: your share, without excuses and without blaming others, and what is **different** today because of it.

**"A colleague disagrees. What do you do?"** Not "I convinced them". Good stories contain a moment in which you listened, and perhaps they were right.

**"Why are you leaving?"** Forward, not backward: what you are looking for. Never talk badly about your old team.

**"What do you expect to earn?"** Find out beforehand what is usual there, and give a range, whose lower end you would really accept. Or ask what range is planned. In some countries and states, the company has to tell you.

## You are choosing too

A good senior engineer asks questions that hurt a little, and listens for how they are answered:

- "What was the last failure, and what did you change after it?"
- "How does a decision come about when two teams disagree?"
- "What would I have achieved after a year, for you to say: that was a good choice?"
- "What is the oldest part of the system, and who understands it?"
- "How long does it take from a finished change until customers have it?"
- "Why is the position free?"
- To somebody from the team, alone: "What would you change tomorrow, if you could?"

If the answers are vague, or everybody says something different, that is information too.

## Two weeks of preparation

| Days | What |
|---|---|
| 1–3 | Write down six stories. Look up the numbers |
| 4–5 | Tell them aloud to somebody. Shorten them to two minutes |
| 6–8 | Three designs, 40 minutes each, talking aloud |
| 9–10 | Code: two or three small tasks close to reality |
| 11 | Look at the company: product, blog, public failures |
| 12 | Write your questions |
| 13 | One complete run-through with a friend |
| 14 | Nothing. Sleep |

If you do not get it: ask for a reason. Often you get none, and often it was not because of you: a budget, an internal candidate, chance. Write down the questions that surprised you on the same evening. The next time, they will no longer surprise you.

## Common mistakes

- **Talking for eight minutes** without a break.
- **"We did …"**, and nobody knows what your part was.
- **Listing technologies** instead of reasons.
- **No price:** decisions that only had advantages.
- **Telling a failure that was the fault of others.**
- **Not having any questions.**
- **Revealing secrets of your last company.** They wonder what you will later tell about them.

## Summary

- They are looking for judgement, responsibility and effect on others, and not for knowledge from memory.
- Prepare six true stories: with your part, rejected ways, results and what you learned.
- Answer clearly, with a reason from the situation, and say what would change your mind.
- When designing, lead it yourself, find the hard part, and think of the operation.
- Ask real questions. You are choosing too.

## Check yourself

> [!QUESTION] What is missing in: "We moved the system to events, and it became much faster"?
>
> - [ ] The name of the message broker
> - [x] Your own part, the price of the decision, and a number that shows the result
> - [ ] The number of services
>
> The sentence could come from anybody in the team. In the conversation, it is about what **you** saw, decided and learned.

> [!QUESTION] You are asked about something that you have never run. What is best?
>
> - [x] Say so, and explain how you would approach it and check it
> - [ ] Give an answer that sounds confident
> - [ ] Change the subject
>
> Experienced interviewers notice bluffing at the second question. An honest limit with a good way of thinking counts in your favour.

> [!QUESTION] How do you begin a system design at this level?
>
> - [ ] By drawing all the services that you know
> - [ ] By waiting until somebody tells you what comes next
> - [x] By clarifying the goal, suggesting a plan for the time, and naming the hard part
>
> You are expected to lead the conversation. The hard part is where the difference between good and very good shows.

> [!QUESTION] Which story about a failure is convincing?
>
> - [ ] "The other team delivered too late"
> - [x] "I underestimated the migration. Since then, I first try it with a copy, and this has saved us twice"
> - [ ] "I am too much of a perfectionist"
>
> Your own part, a consequence, and a proof that it worked. This is exactly how people work whom you want beside you in a failure.

**Next:** the next role looks at data for the whole company. [Become a Senior Data Engineer or Data Architect](/series/senior-data-engineer/).

**Read more:** [StaffEng](https://staffeng.com/), with honest stories from people at and above this level.
