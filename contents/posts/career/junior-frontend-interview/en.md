---
title: "The Junior Frontend Interview: What to Expect"
description: "How interviews for a first frontend job usually go, with typical questions and good answers, a small coding task solved aloud, and the questions that you should ask."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [career, interview, javascript, beginners]
draft: true
---

The message says: "We would like to get to know you." For a moment you are happy. Then you open a list with 300 interview questions, and you feel as if you know nothing.

You do not need 300 answers. For a first job, the people on the other side know that you are a beginner. They want to find out three things: **Do you understand the basics? How do you think when you do not know something? Would we like to work with you?** You can prepare for all three.

## How it usually goes

Every company does it differently. Often it is some of these steps:

| Step | What it is about | How to prepare |
|---|---|---|
| A first call | Who you are, what you are looking for, when you can start | Two minutes about yourself, aloud |
| A technical talk | The basics, and your projects | The questions below, and your own code |
| A coding task | Solving something small, together or at home | Practise while you speak |
| Meeting the team | Whether you fit together, in both directions | Your own questions |

Ask beforehand what will happen, how long it takes, and whether you may look things up. That is a normal question. If you need something to take part, such as more time or an interpreter, say so early.

## Questions about the basics

Nobody expects a lecture. A good answer has two or three sentences, and an example from something that you have built. These come up again and again:

**What is the difference between `==` and `===`?**
`==` converts the types first, so `5 == '5'` is true. `===` compares without converting. I use `===`.

**What is the difference between `let`, `const` and `var`?**
A `const` cannot get a new value, and a `let` can. Both exist only inside their braces. `var` is older and ignores braces, so I do not use it. The content of a `const` object can still change.

**How do you centre something with CSS?**
With `display: flex`, `justify-content: center` and `align-items: center` on the parent, if the parent is high enough.

**What does semantic HTML mean, and why does it matter?**
Using the element that says what something is, for example `<button>` and not `<div>`. It then works with the keyboard and with screen readers.

**What happens when you type an address into the browser?**
The browser finds the server through DNS, opens a safe connection, asks for the page, and builds it from the HTML. Then it loads CSS, scripts and pictures. ([Here is the long version](/en/networking/how-the-web-works/).)

**What is a promise?**
An object for a result that comes later. With `await` I wait for it without blocking the page.

**What is state in React?**
Data that a component remembers. When I set it, React runs the component again and updates the page.

**A page is slow. What do you do?**
I measure first, with Lighthouse and the Network panel. Often it is pictures that are too large, or too much JavaScript.

Explain these aloud to somebody, or to a wall. What sounds clear in your head often falls apart when you say it.

## Talking about your project

This is where you can shine, because nobody knows your project better than you. Prepare [the two minutes](/en/career/build-a-portfolio-project/): what it is, one problem, one decision, and what you would do next.

Open your own code the day before and read it. Typical questions are:

- Why did you use React here?
- What was the hardest bug, and how did you find it?
- What would break if a thousand people used it?
- What would you do differently today?

"I chose it because I wanted to learn it" is an honest and good reason.

## A coding task, solved aloud

Such tasks are usually small. How you work is more important than the perfect solution. Here is an example:

> Write a function that gets a text and returns the word that appears most often.

**1. Ask before you write.** Do big and small letters count as different? What about commas and full stops? What if two words appear equally often, or the text is empty? Suppose the answers are: the same, ignore them, take the first, return `null`.

**2. Say your plan.** "I make a list of words, count them in a map, and then look for the highest number."

**3. Write something simple that works:**

```js
function mostFrequentWord(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{M}\p{N}']+/gu) ?? []
  const counts = new Map()

  for (const word of words) {
    counts.set(word, (counts.get(word) ?? 0) + 1)
  }

  let best = null
  for (const [word, count] of counts) {
    if (best === null || count > counts.get(best)) best = word
  }
  return best
}

console.log(mostFrequentWord('Tea, rice and tea.')) // tea
console.log(mostFrequentWord('one two')) // one
console.log(mostFrequentWord('')) // null
console.log(mostFrequentWord('চা ভাত চা')) // চা
```

**4. Test it yourself,** with a normal case and with the edges. Do this before anybody asks.

**5. Say what could be better.** "The pattern takes letters of every language, not only a to z. I would look that up again, because I do not know it by heart. And the function goes through the words only once, so a long text is no problem."

Nobody minds that you look up the pattern. Saying it openly is better than pretending.

### When you are stuck

Silence is hard to judge. Say what you are thinking: "I know how to count them. I am not sure yet how to find the highest. I would go through the map once more." Very often you then get a small hint. Taking a hint well is a good sign, not a bad one.

## When you do not know the answer

It will happen, and it is often on purpose: they want to see what you do. A good answer has three parts:

> "I have not used that yet. From the name, I would guess that it has to do with caching. I would look into MDN first and then try it in a small example."

Say it honestly, think aloud, and show how you would find out. Invented answers are noticed quickly, and then the true ones are doubted too.

## Tasks to do at home

Some companies send a task. Before you begin, ask how much time they expect. A few hours are common. If it would take several days of unpaid work, or if it looks like a real order for their product, you may say no or ask for a smaller one.

Keep to the time. Better small and clean, with a README that says what you would do with more time. And check what you run on your computer, if the code comes from people whom you do not know.

## Your questions

"Do you have any questions?" always comes. You are also deciding whether **you** want this. Choose three:

- How does a new colleague spend the first month here?
- Who would help me when I am stuck?
- Are changes reviewed by somebody before they go online?
- What is the team working on right now?
- What do you like here, and what would you change?

If nobody can say who would help you, think twice. In a first job, good support is worth a lot.

Also ask when you will hear from them. And if the salary has not been mentioned by the end, you may ask for the range. Look up beforehand what is usual for juniors in your area.

## The day itself

- **Online:** test the camera, the microphone and the program the day before. Close everything private before you share your screen.
- **On site:** plan more time for the way than you need.
- Have water, paper and a pen there.
- Being nervous is fine. You can say it. Most people are then friendlier.

Afterwards, write down which questions came. You have the best list for the next time. If they refuse, thank them and ask for one thing that you could improve. Not everybody answers, but when they do, it is valuable.

## Common mistakes

- **Learning answers by heart.** The first follow-up question shows it. Understand ten things well.
- **Writing code at once.** Ask first. The unclear parts are often there on purpose.
- **Speaking badly about former colleagues or teachers.** It falls back on you.
- **No questions of your own.** It sounds as if you did not care.
- **Taking a refusal as a judgement about you.** Sometimes another person had more experience, or the position was cancelled.

## Summary

- They want to see whether you know the basics, how you think, and whether you work well together.
- Short answers with an example from your own work are the strongest.
- In a coding task: ask, plan aloud, write it simply, test it, and say what could be better.
- If you do not know something, say so, and say how you would find out.
- Ask questions too. You are choosing as well.

## Check yourself

> [!QUESTION] You get a coding task and the description is not quite clear. What do you do first?
>
> - [ ] Begin at once, to save time
> - [x] Ask questions about the unclear cases
> - [ ] Say that the task is badly written
>
> Asking shows how you would work in a team. Without it you may solve the wrong problem very quickly.

> [!QUESTION] You are asked about something that you have never heard of. What is the best answer?
>
> - [ ] Change the subject to something that you know
> - [ ] Guess, and sound certain
> - [x] Say so, think aloud, and explain how you would find out
>
> Every developer meets unknown things all the time. How you deal with them is exactly what the question should show.

> [!QUESTION] What is the best preparation for questions about your project?
>
> - [x] Read your own code again, and practise explaining one decision
> - [ ] Learn the documentation of React by heart
> - [ ] Add three more features the night before
>
> People ask about your reasons. Features that you add in a hurry bring bugs, and questions that you cannot answer.

> [!QUESTION] A company sends a task that would take about five full days, without payment. What is sensible?
>
> - [ ] Do it, because otherwise you are out
> - [x] Ask for a smaller task, or say no in a friendly way
> - [ ] Hand in somebody else's solution
>
> Your time is worth something. Good companies understand the question, and how they react tells you something about working there.

**Next:** it worked, and you have the job. Congratulations! [Your First Weeks at Work](/en/career/first-weeks-at-work/) helps you with the beginning.

**Read more:** the open [Front-end Developer Interview Questions](https://github.com/h5bp/Front-end-Developer-Interview-Questions) for practice, and the [Front End Interview Handbook](https://github.com/yangshun/front-end-interview-handbook).
