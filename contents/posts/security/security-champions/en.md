---
title: "Security Champions: Grow Security in Every Team"
description: "Two security people, 90 developers. Nobody can look at everything. How volunteers in each team take over a part of it, what they need for that, and why most programmes fall asleep after half a year."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, teamwork, leadership, culture]
draft: true
---

Two people are responsible for security. There are 90 developers in twelve teams. Every week, 200 pull requests. The two become what they never wanted to be: a department that says no at the end, and that people avoid. "Better don't ask, otherwise it takes three weeks."

More security people? In many industries, there is one for every hundred developers, and this will hardly change. So the knowledge has to go to where the decisions are made: into the teams.

A *security champion* is a person **in the team**, a developer, tester or designer, who has a special eye on security. Not a police officer, not a second job title, but the one who asks at the planning: "And what if somebody sends a different number here?"

## What do they do?

```mermaid title="In both directions"
flowchart LR
  S["Security team<br/>2 people"] -->|"knowledge, tools,<br/>warnings"| C["Champion<br/>one per team"]
  C -->|"knows the code<br/>and the people"| T["Team<br/>8 people"]
  T -->|"questions,<br/>worries"| C
  C -->|"what is really<br/>going on"| S
```

- Ask the four questions when planning ([Secure Development Lifecycle](/en/security/secure-development-lifecycle/))
- Take a look at sensitive pull requests
- Sort findings from scanners: real or not?
- Know when to fetch the security team
- Bring back what does **not** work: "The rule blocks us five times a day without a reason"

The last point is almost the most valuable one. Security people without this feedback build rules for a world that does not exist.

What they are **not**: responsible for everything. If something goes wrong, it is not "the champion's fault". The team is responsible for its code, and the champion helps. If this is not clear, nobody volunteers a second time.

## Whom do you ask?

Volunteers. Somebody who has been appointed because they were just free will do nothing.

- **Interest** matters more than knowledge. Knowledge can be taught.
- They must be **respected** in the team, but do not have to be the most senior. Often it is somebody who is curious and asks a lot.
- Not only backend. A designer notices misleading dialogs. A tester already thinks like an attacker.
- If nobody wants to: leave the team out, and begin with others. After three months, some will come by themselves.

And talk to their **boss** first. This is the point at which most programmes die: the person wants to, and has no time. Agree on **about 10 to 20 % of the time**, half a day to a day a week, in writing. It is taken into account when planning, and appears in the annual review. Without this, it is a hobby, and the first deadline ends it.

## The first three months

**Beginning (2 hours together).** Get to know each other. What annoys you about security? Listen to this first. Then break into something together: an exercise app such as OWASP Juice Shop. Whoever has read other people's orders **themselves** never again forgets the permission check.

**Every two weeks (45 minutes):**

- One real hole, from your own company or from the news. How did it come about? Would we have it?
- What is going on in the teams?
- A tool or trick to take back

**One task per person**, small and real: "Look at how your team checks file uploads. Tell us what you found." Learning by something of your own.

**After three months:** each has led one threat modelling in their own team, with somebody from security beside them.

What does **not** work: a compulsory online course with 40 slides and a test at the end. People click through it, and remember afterwards that security is boring.

## What the security team has to give

It is not a way of getting rid of work. You have to give something for it:

- **A fast channel.** Questions from champions are answered on the same day. This is the greatest reward.
- **Early information.** They hear about a new danger before everybody else.
- **A say.** New rules are discussed with them **first**. If they say "that won't work", it won't.
- **Tools and texts** that they can use straight away: a checklist for logins, a template for a drawing.
- **Learning:** a book, a course, a conference, an internal "capture the flag" afternoon.
- **Being seen.** If Leila's question at the planning prevented a leak, tell the story, with her name, in front of the management.

T-shirts are nice. But people stay because they learn something and because it makes a difference.

## Why it falls asleep

Always at the same place, after about half a year. The reasons:

| Sign | Reason | What helps |
|---|---|---|
| Fewer and fewer come to the meeting | It has become a lecture | They bring the topics |
| "No time" | The boss does not know about it any more | Talk again, with results |
| Always the same three speak | The others feel stupid | Smaller groups, exercises in pairs |
| Champions are asked for everything | They have become the new bottleneck | Bring the knowledge into the team, rotate |
| Nobody sees any use | Nobody measures and tells | See below |
| The person who built it has left | It hung on one person | Two people lead it from the beginning |

And plan for **change**. After a year, everybody may pass on the role, with thanks. Those who have done it remain an ally, and after three years a third of the developers has been a champion once. That is the real goal: not twelve specialists, but a company in which this thinking is normal.

## Does it work?

Compare teams with and without, and before and after:

- How many holes are found **before** the release by the team itself?
- How long does a repair take?
- How often does somebody ask the security team **early**, at the planning?
- Do the same kinds come back?
- And ask the teams: "Does security help you or slow you down?" Once a year, one question, an honest answer.

Do not count: number of courses, attendance at meetings. That measures obedience.

Expect that the number of **findings goes up** at first. People now look. Tell the management beforehand, so that nobody gets a fright.

## Small companies

With ten people and no security team? The idea works as well, with **one** person who has an afternoon a week for it, and an outside expert who can be asked once a quarter. The four questions and the exercises stay the same. Exchange with champions from other companies helps. The local OWASP group is a good place.

## A culture in which people say something

The best programme is no use if somebody is afraid. The test: a developer notices on a Friday evening that they published a key **themselves**. Do they report it at once, or do they quietly delete the commit and hope?

This is decided by how the last person was treated. So, very consistently:

- Whoever reports something is thanked. **First.** Then it is repaired.
- No jokes about people who clicked on a phishing email.
- Tell about your own mistakes, especially as the head of security.

If you only achieve this one thing, you have already won more than with every tool.

## Common mistakes

- **Appointing somebody instead of asking.**
- **No time agreed** with the boss.
- **Champions as a control** of their colleagues.
- **Lectures** instead of trying things out.
- **Handing over work** without giving anything back.
- **Everything hangs on one person.**

## Summary

- A few security people cannot check everything. Champions bring the knowledge into the teams, and the truth back.
- Volunteers with interest, and with time agreed in writing.
- Learn through real holes and exercises, in short, regular meetings.
- The security team gives quick answers, early information and a say.
- Rotate, measure the effect, and make sure that nobody is afraid of reporting something.

## Check yourself

> [!QUESTION] What does a programme like this need most, so that it survives the first year?
>
> - [ ] Certificates for all champions
> - [x] Time agreed with their bosses
> - [ ] A tool of its own
>
> Interest is usually there. Without time in the plan, the next deadline wins, and after that nobody comes any more.

> [!QUESTION] There was a hole in the code of a team with a champion. Who is responsible?
>
> - [ ] The champion
> - [ ] The security team
> - [x] The team, as with every other mistake
>
> The champion helps to see, but does not take over the responsibility. Otherwise, nobody does this voluntarily.

> [!QUESTION] After three months, the teams report **more** holes than before. What does this probably mean?
>
> - [x] People are now looking, so the programme is working
> - [ ] The code has become worse
> - [ ] The champions are making it up
>
> The holes were there before as well. Only later does the number fall, when the same kinds no longer come into being.

> [!QUESTION] A developer reports that they published a key by mistake. What is the first reaction?
>
> - [ ] A warning, so that it does not happen again
> - [x] "Thank you for saying so immediately", and then lock the key
> - [ ] Asking why they did not pay attention
>
> The next person will remember how this one was treated. Quick reports are worth more than any monitoring.

**Next:** a new kind of colleague has arrived in the teams, one that can be persuaded. [Security for AI Agents and Tools](/en/security/ai-agent-security/).

**Read more:** the [Security Champions Guidebook](https://owasp.org/www-project-security-champions-guidebook/) by OWASP, with ten principles.
