---
title: "Check Your Own App: A Security Checklist"
description: "Forty minutes, one app, 24 points: go through them in order, note what is missing, and repair the most important things first."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [security, checklist, practice, beginners]
draft: true
---

You have read about a dozen attacks. Now comes the part that really makes your app safer: you go through **your own** project and look.

This list is made for a normal web app with a login and a database. Take about forty minutes for the first round. **Repair nothing** in this time. Only note what is missing, otherwise you will get stuck at the third point.

Do it only with an app that belongs to you, best of all on your own computer. [Why](/en/security/security-practice-and-the-law/).

## Prepare

Make two normal users, Amina and Tom, and open each in a browser of its own (or use a private window for the second). Put some data into both. Then draw a table:

| Point | Good? | What is missing | How bad? |
|---|---|---|---|

## 1. Accounts of your own

The easiest way into your app is often your own email.

- [ ] Email, GitHub, domain, hosting: each has a [second factor or a passkey](/en/security/passkeys-and-mfa/)
- [ ] No [secrets in Git](/en/cloud-devops/settings-and-secrets/), also not in the history
- [ ] Nobody has access who no longer needs it

For the history, a quick look with `git log -p | grep -iE 'password|secret|api_key'` finds the crudest things. Tools such as [Gitleaks](https://github.com/gitleaks/gitleaks) search more thoroughly.

## 2. Who may do what?

- [ ] As Amina, copy the address of something private. As Tom, open it. **Tom must not see it**
- [ ] The same for changing and deleting, with `curl` or in the DevTools
- [ ] The same for files, exports and the API
- [ ] Without signing in: open every private address
- [ ] When signing up or changing the profile, send `"role": "admin"` as well. Nothing happens

These are the most important five minutes. [More about it](/en/security/broken-access-control/).

## 3. What comes in

- [ ] Write `<b>test</b>` into **every** field, and look at all the places where it is shown. It must appear exactly like that, and not in bold ([XSS](/en/security/cross-site-scripting/))
- [ ] Write `'` into every field and every search. No error of the database ([SQL injection](/en/security/sql-injection/))
- [ ] Send nonsense: empty, very long, negative, text instead of a number. The answer is a clear `4xx`, and not `500` ([validation](/en/backend/validating-input/))
- [ ] Upload a text file with the ending `.jpg`. It is refused ([uploads](/en/security/file-uploads/))

And in the code, search for the dangerous places:

```bash
grep -rnE 'innerHTML|dangerouslySetInnerHTML|v-html|eval\(|exec\(' src/
grep -rnE '(SELECT|INSERT|UPDATE|DELETE).*\$\{' src/
```

Each result is a question, and not automatically a mistake.

## 4. Login and session

- [ ] Passwords are stored with Argon2id, scrypt or bcrypt ([how](/en/security/storing-passwords/))
- [ ] After many wrong attempts, it gets slower or stops ([rate limiting](/en/backend/rate-limiting/))
- [ ] "Wrong password" and "unknown email" give **the same** answer
- [ ] The cookie has `HttpOnly`, `Secure` and `SameSite` ([cookies](/en/security/csrf-and-cookies/))
- [ ] After signing out, the old cookie no longer works. Copy it before, and try it
- [ ] A link for a new password works only once and only for a short time

## 5. The way and the headers

- [ ] `http://` leads to `https://`, also for `www`
- [ ] The [HTTP Observatory](https://developer.mozilla.org/en-US/observatory) shows nothing serious ([headers](/en/security/security-headers-and-csp/))
- [ ] An error page shows no paths, no versions and no parts of the code

## 6. What runs below it

- [ ] `npm audit --omit=dev` shows nothing high or critical ([dependencies](/en/security/dependencies/))
- [ ] The database cannot be reached from the internet ([ports](/en/networking/ip-addresses-ports-firewalls/))

## 7. When it does happen

- [ ] There is a [backup](/en/cloud-devops/backups/), and you have restored it once

That makes 24 points. You will not have a tick at all of them. Nobody has that the first time.

## What first?

Sort your list. Two questions are enough: how **bad** would it be, and how **easy** is it for an attacker?

```mermaid title="In which order?"
flowchart TD
  A["Something is missing"] --> B{"Can a stranger use it<br/>without special knowledge?"}
  B -->|yes| C{"Other people's data<br/>or rights?"}
  C -->|yes| D["Today. If need be,<br/>switch the function off"]
  C -->|no| E["This week"]
  B -->|no| F["Put it on the list,<br/>with a date"]
```

"Tom sees Amina's data" is a case for today. "A header is missing" can wait until next week. If you cannot repair something at once, switch the function off. That is not a shame. It is what professionals do.

## Make it stay that way

Every point that you repair can break again. So:

- **Write a test for each serious one:** Amina must not see Tom's invoice. It runs with every change.
- **Let machines do what they can:** updates with Dependabot, the search for secrets on GitHub, and `npm audit` in the pipeline.
- **Go through the list again** when something large is added, and otherwise twice a year. Put a date into your calendar now.
- **Write a `security.txt`**, so that others can tell you something.

## If you find that somebody was already there

Strange accounts, unknown files, sign-ins from places where nobody lives:

1. **Stay calm, and write down** everything with the time.
2. **Stop the way in**, if you know it. If not, take the app offline.
3. **Do not delete the traces.** Save the logs and a copy of the server first.
4. **Make all secrets invalid**, and end all sessions.
5. **Build it again from clean sources**, instead of cleaning the infected server.
6. **Tell those affected.** For personal data, there are often legal duties with short deadlines. In the European Union, the authority must normally be informed [within 72 hours](https://www.edpb.europa.eu/sme-data-protection-guide/data-breaches_en). Get help early.

Print this list. On such a day, nobody can think clearly.

## Go on from here

You now know the basics that many finished apps lack. What next?

- **Practise attacks:** the free [Web Security Academy](https://portswigger.net/web-security).
- **Go deeper into checking:** the [ASVS](https://owasp.org/www-project-application-security-verification-standard/) by OWASP. Level 1 is a good next goal for your app.
- **Help others:** offer to go through this list with a friend's project. With somebody else's code, one learns the most.

## Common mistakes

- **Repairing while checking.** You will not get to the end.
- **Only looking at the page**, and not at the requests behind it.
- **Testing with only one user.**
- **Doing it once.**
- **Being proud of the headers**, while the invoices are open.

## Summary

- Go through your own app with two users, and first only take notes.
- The check of rights comes first.
- Repair what is easy to misuse and hits others, today.
- For each serious point, write a test.
- Have a plan for the bad day.

## Check yourself

> [!QUESTION] Why do you need two users for the check?
>
> - [ ] So that it goes twice as fast
> - [x] Only then do you see whether one can get at the data of the other
> - [ ] Because one user could be blocked
>
> With one account, everything that you see belongs to you, and looks right. The most frequent serious mistake stays invisible.

> [!QUESTION] You find: Tom can delete Amina's posts. The repair takes two days. What do you do until then?
>
> - [ ] Wait, probably nobody will notice
> - [ ] Hide the button for deleting
> - [x] Switch off deleting on the server
>
> A missing function annoys people a little. Deleted posts of others are worse. Hiding the button does not help, because the address still works.

> [!QUESTION] You have repaired a hole. What makes sure that it does not come back?
>
> - [x] A test that tries exactly this
> - [ ] A comment in the code
> - [ ] A note in your list
>
> The test runs with each change and turns red when somebody opens the hole again. A comment can be overlooked.

> [!QUESTION] You notice that somebody was on your server. What should you not do first?
>
> - [ ] Write down what you see
> - [ ] Make the keys invalid
> - [x] Delete the server and all logs at once
>
> Then nobody can find out how they got in and what was taken. Save the traces, and after that build everything again from clean sources.

**Next:** you have finished [Web Security Basics](/series/web-security-basics/). If you want to protect what runs below your app, go on with [Become a Junior DevOps Engineer](/series/junior-devops-engineer/).

**Read more:** the [cheat sheets](https://cheatsheetseries.owasp.org/) by OWASP. They have a short, practical page for nearly every point in this list.
