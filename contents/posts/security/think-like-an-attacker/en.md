---
title: "Think Like an Attacker, Work Like a Defender"
description: "Before you protect anything, ask what somebody could want from you. A simple method with four questions that finds the weak points of your app on one page."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [security, threat-modeling, beginners]
draft: true
---

You have built a small shop. Is it secure? You have heard of encryption, firewalls and strange attacks with three letters. Where do you begin?

Not with technology. Begin with a question: **what could somebody want from you, and how would they get it?** In this post you learn to look at your own app with these eyes, and to turn what you find into a short list of work.

## "Nobody is interested in my little site"

This is the most common mistake. Most attacks are not aimed at you. Programs go through the whole internet and try every address: is there an old version of something? An open database? A login with `admin` and `password`? They do not know who you are, and they do not care.

What do they want?

| What | Why |
|---|---|
| Your users' passwords | Many people use the same one for their email |
| Your computing power | To calculate cryptocurrency, or to attack others |
| Your good name | To send spam, or to host false pages |
| Your data | To sell them, or to demand money for them |

And besides strangers, there are others: a curious customer who changes a number in the address, a former colleague whose account still works, and simply **mistakes**, without any bad intention.

## Three things to protect

- **Confidentiality:** only those who should can read it.
- **Integrity:** nobody can change it unnoticed.
- **Availability:** it is there when it is needed.

Different apps have different priorities. For a health app, the first is the most important, for a page with bus times the last one.

## Four questions

People call this **threat modelling**. It sounds like a big thing, but one hour and a piece of paper are enough. The four questions come from the [Threat Modeling](https://owasp.org/www-community/Threat_Modeling) community:

1. **What are we building?**
2. **What can go wrong?**
3. **What do we do about it?**
4. **Did we do a good job?**

### 1. What are we building?

Draw it, with the ways of the data:

```mermaid title="The shop, and where trust ends"
flowchart LR
  subgraph O["Outside: trust nothing"]
    U["Browser"]
  end
  subgraph I["Our server"]
    A["App"]
  end
  subgraph D["Inside"]
    DB[("Database")]
  end
  P["Payment service"]
  U -->|orders, passwords| A
  A --> DB
  P -->|"paid!"| A
```

Now look for the places where data goes from an area that you do **not** control into one that you do. They are called **trust boundaries**. Here there are two: from the browser to the app, and from the payment service to the app. Most problems happen exactly at these places.

> [!IMPORTANT]
> The browser belongs to the user. Everything that comes from it can have been changed: hidden fields, prices, cookies, the order of the steps. A check in JavaScript is friendly, but it is not protection.

### 2. What can go wrong?

Go through each arrow and each box, and ask these six questions. They are known as **STRIDE**:

| | Question | In the shop |
|---|---|---|
| **S**poofing | Can somebody pretend to be another person? | Guess passwords |
| **T**ampering | Can somebody change something? | Send `price: 1` with the order |
| **R**epudiation | Can somebody deny having done it? | "I never ordered that", and there is no log |
| **I**nformation disclosure | Can somebody see too much? | `/invoices/102` belongs to somebody else |
| **D**enial of service | Can somebody make it stop? | A thousand searches per second |
| **E**levation of privilege | Can somebody get more rights? | Send `role: "admin"` when signing up |

You do not need special knowledge for this. Ask like a curious child: "And what if I do it twice? Backwards? With minus one? As somebody else?"

Look at the arrow from the payment service too. "Paid!" is only a request to your server. Who says that it really comes from there? Anybody can send one. (The answer is a [signature](/en/security/encryption-hashing-signing/).)

### 3. What do we do about it?

You cannot solve everything at once. Ask for each point: how **bad** would it be, and how **easy** is it?

| What | Bad? | Easy? | Do |
|---|---|---|---|
| See other people's invoices | Very | Very | **Today** |
| Change the price | Very | Easy | **Today** |
| Guess passwords | Very | Medium | This week |
| Too many searches | Medium | Easy | This month |
| Somebody steals the server from the data centre | Very | Very hard | The provider's task |

There are four possible answers: **repair** it, **leave out** the function, **hand it over** to somebody (for example, let a payment service store the card numbers), or **accept** it. The last one is allowed, if you write down why.

The second is underrated. What you do not store cannot be stolen. Do you really need the date of birth?

### 4. Did we do a good job?

Try it: can you still see the invoice of somebody else? Write a [test](/en/programming/testing-your-code/) for it, so that it stays that way. And look at the page again when something new is added.

## Several walls, not one

Suppose one protection fails. What is behind it? Good security has **layers**:

- The app checks what comes in.
- The query uses parameters, if the check has overlooked something.
- The user of the database may not delete tables, if there is a hole in a query.
- There is a [backup](/en/cloud-devops/backups/), if everything else fails.
- A log shows what happened.

Each has gaps. Together, they are strong. This is called **defence in depth**.

Another principle belongs to it: everybody and everything gets **only the rights that they need**.

## Where beginners should begin

If you only have a day, do this. These points stop the greatest part of what programs try automatically:

1. Update everything, and let updates come by themselves.
2. Use a second factor for your email, GitHub, the domain and the hosting.
3. No secrets in Git.
4. Check on the server for each request whether this person may see this thing.
5. Parameters in every SQL query.
6. Backups that you have tested.

The following parts of [this series](/series/web-security-basics/) explain them.

## Common mistakes

- **Starting with the most exciting attack** and overlooking that the password is `admin`.
- **Hiding instead of protecting.** An address that nobody knows is not protected. It will be found.
- **Trusting the browser.**
- **"We will do security at the end."** At the end, it is expensive.
- **Only thinking of strangers**, and not of mistakes and old accounts.

## Summary

- Most attacks are automatic and hit everybody.
- Draw your app, and look for the places where foreign data comes in.
- Ask with STRIDE what can go wrong there.
- Repair first what is bad **and** easy.
- Rely on several layers, and give as few rights as possible.

## Check yourself

> [!QUESTION] Your page is small and unknown. Will somebody attack it?
>
> - [ ] No, there is nothing to get
> - [x] Yes, because programs try every address
> - [ ] Only if you have made enemies
>
> The searches run automatically and do not choose. They look for known holes and simple passwords, anywhere.

> [!QUESTION] In the order form, the price is in a hidden field. What is the problem?
>
> - [x] The user can change it before sending
> - [ ] Hidden fields are not sent
> - [ ] Search engines can read it
>
> Everything in the browser belongs to the user. The server must look up the price itself, and take only the number of the product from the form.

> [!QUESTION] Which risk do you deal with first?
>
> - [ ] A very hard attack with great damage
> - [ ] An easy attack that only annoys a little
> - [x] An easy attack with great damage
>
> Because it is easy, somebody will do it, and then it hurts. The others come later, or you accept them on purpose.

> [!QUESTION] What does "defence in depth" mean?
>
> - [ ] A very long password
> - [x] Several protections, so that one can fail
> - [ ] A server that is deep in the network
>
> Every single one has gaps. If the first is overcome, the next one should stop the attack or limit the damage.

**Next:** you now think of attacks. Where may you try them? [Security Practice and the Law](/en/security/security-practice-and-the-law/).

**Read more:** OWASP's [cheat sheet on threat modelling](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html).
