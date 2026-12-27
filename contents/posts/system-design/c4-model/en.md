---
title: "The C4 Model: Draw Architecture That People Understand"
description: "Boxes and arrows that everybody reads differently. How four levels of zoom make diagrams understandable, what belongs on each arrow, and why the diagram should be text in the repository."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [architecture, documentation, diagrams, communication]
draft: true
---

On the whiteboard, there are eleven boxes, some of them dashed. One is called "Kafka", another "Business logic", and a third "Customer". Between them are arrows without a label. The person who drew it explains it for 20 minutes, and everybody understands. A week later, somebody shows a photo of it to a new colleague. It says nothing to them any more.

The problem is not a lack of artistic talent. In one picture, things of quite **different kinds** are mixed: a person, a program, an idea and a server. It is like a map on which continents and house numbers are drawn at the same time.

## Four levels, like zooming on a map

The C4 model by Simon Brown brings order into it. *C4* stands for four levels:

| Level | Question | For whom? |
|---|---|---|
| **1. Context** | Who uses the system, and what is it connected to? | Everybody, also without technology |
| **2. Container** | Which programs and databases does it consist of? | Developers, operation |
| **3. Component** | What is inside **one** of these programs? | The team that works on it |
| **4. Code** | Classes and functions | Hardly ever needed, let the editor create it |

Beware: a "container" here does **not** mean Docker. It means anything that runs on its own or stores data: a web app, an API, a database, a mobile app, a scheduled job.

You usually need the first two. With them, a new person understands a system in ten minutes.

## Level 1: Context

The whole system is **one** box. Around it are people and other systems.

```mermaid title="Level 1: the booking system and its surroundings"
flowchart TB
  P(["Patient<br/><i>person</i>"])
  R(["Reception<br/><i>person</i>"])
  B["<b>Booking system</b><br/><i>our system</i><br/>Finds and books appointments"]
  S["SMS service<br/><i>external system</i>"]
  K["Practice software<br/><i>external system</i><br/>Patient records"]
  P -- "books and cancels<br/>appointments" --> B
  R -- "sees the list for today" --> B
  B -- "sends reminders<br/>(HTTPS)" --> S
  B -- "reads opening hours,<br/>writes appointments (HTTPS)" --> K
```

This sounds trivial, and it is the most useful diagram of all. Here you see what you **depend** on. And the best arguments begin here: "Wait, does the insurance company also get data?"

## Level 2: Containers

Now you open the box:

```mermaid title="Level 2: what the booking system consists of"
flowchart TB
  P(["Patient"])
  R(["Reception"])
  subgraph B["Booking system"]
    W["<b>Website</b><br/><i>Next.js</i><br/>Search and book"]
    T["<b>List for today</b><br/><i>Web app, works offline</i>"]
    A["<b>API</b><br/><i>Node.js</i><br/>Rules for appointments, rights"]
    J["<b>Reminders</b><br/><i>Node.js, every 5 minutes</i>"]
    D[("<b>Database</b><br/><i>PostgreSQL</i><br/>Appointments, access log")]
  end
  S["SMS service"]
  P -- "uses" --> W
  R -- "uses" --> T
  W -- "JSON over HTTPS" --> A
  T -- "loads the list<br/>JSON over HTTPS" --> A
  A -- "reads and writes<br/>SQL" --> D
  J -- "reads upcoming ones<br/>SQL" --> D
  J -- "sends<br/>HTTPS" --> S
```

Now you can ask real questions with the diagram: what happens if the database fails? (The list for today still works.) What if the reminders run twice? Who has access to the health data?

## The rules that make the difference

It is not the shapes. These five points turn a picture into one that can be understood without an explanation:

1. **Each box** has a name, a **kind** (person, system, container), the technology, and **one sentence** about its task. "Service X" says nothing.
2. **Each arrow** has a label with a verb: "reads opening hours", and not "uses" or nothing. And how: HTTPS, SQL, message.
3. **An arrow goes in one direction**: from the one who begins. If data flows back, that is in the label.
4. **One level per diagram.** A class does not stand next to a company.
5. **A title and a legend.** "Containers of the booking system, March 2027". Colours and dashed lines are explained, or they do not mean anything.

The test: give it to somebody who does not know the system, and **say nothing**. What do they ask? Every question is missing in the picture.

> [!TIP]
> More than about 15 boxes, and nobody reads it any more. Then divide it: one diagram for each important process or part, and leave out what is not needed for the question.

## Show how it runs

C4 shows the **structure**. How something happens in order is better shown by a sequence diagram:

```mermaid title="One booking, step by step"
sequenceDiagram
  participant P as Patient
  participant W as Website
  participant A as API
  participant D as Database
  P->>W: chooses 9:20
  W->>A: POST /appointments
  A->>D: INSERT
  alt free
    D-->>A: saved
    A-->>P: confirmed
  else somebody was faster
    D-->>A: no_double_booking
    A-->>P: 9:20 is gone, here are three others
  end
```

And **where** it runs (servers, zones, clusters) belongs in its own diagram as well. Do not try to pack everything into one. Three small ones are understood faster than one large one.

## Diagrams as text

A picture from a drawing program is out of date after three months, because nobody can find the original file. So write diagrams as **text**, next to the code. The ones in this post are written in Mermaid:

````text title="docs/architecture.md"
```mermaid
flowchart LR
  W["Website"] -- "JSON over HTTPS" --> A["API"]
  A -- "SQL" --> D[("Database")]
```
````

GitHub, GitLab and many editors show this directly as a picture. The advantages: a change to the architecture and the diagram are in the **same pull request**. In the review, you see what is different. And anybody can correct it, without a special program.

If you have many systems, look at tools that have **one** model and create all the diagrams from it (Structurizr by the inventor of C4, or LikeC4). Then a renamed service changes everywhere. For one system, Mermaid is enough.

## Keep it alive

- **Draw only what changes seldom.** Levels 1 and 2 change a few times a year. Level 3 changes every week, so better leave it out or have it created.
- **A question in the review:** "Does the diagram still fit?"
- **Once a year**, compare it with reality. Traces show who really talks to whom. There is always an arrow that nobody knew about.
- **Delete what is out of date.** A wrong diagram is worse than none, because somebody believes it.

And for thinking, everything is allowed: whiteboard, paper, chaos. Throw it away afterwards. What **stays** needs the rules.

## Common mistakes

- **Arrows without words.**
- **Several levels in one picture.**
- **Logos instead of explanations.** Not everybody recognises the 47th symbol of a cloud.
- **Everything on one page.** It looks impressive, and helps nobody.
- **"Uses" on every arrow.**
- **An image file without its source.**

## Summary

- Four levels: context, containers, components, code. The first two are usually enough.
- Every box: name, kind, technology, one sentence. Every arrow: a verb, and how.
- One level per diagram, a title, and few boxes.
- Processes belong in a sequence diagram.
- Write diagrams as text in the repository, and delete what is no longer true.

## Check yourself

> [!QUESTION] What does "container" mean in the C4 model?
>
> - [ ] A Docker container
> - [ ] A folder in the code
> - [x] Something that runs by itself or stores data, such as an app, an API or a database
>
> The word is a little unfortunate. A mobile app and a database are containers in this sense too.

> [!QUESTION] You want to explain to the management what the system depends on. Which level do you take?
>
> - [x] Context
> - [ ] Component
> - [ ] Code
>
> It shows people and other systems, and no technology. That is exactly their question.

> [!QUESTION] What is missing most often in architecture diagrams?
>
> - [ ] Colours
> - [x] Words on the arrows
> - [ ] More boxes
>
> A line only says "has something to do with it". "Reads opening hours over HTTPS" can be checked and discussed.

> [!QUESTION] Why should diagrams be text in the repository?
>
> - [ ] Text looks nicer
> - [ ] Because pictures are forbidden in Git
> - [x] They are changed and reviewed together with the code
>
> A diagram in a foreign program becomes out of date, because changing it is an extra errand. This way, it is part of the change.

**Next:** with this tool, you can draw the first large question: one program or many? [Modular Monolith or Microservices](/en/system-design/modular-monolith-or-microservices/).

**Read more:** [c4model.com](https://c4model.com/), by the inventor himself, with many examples.
