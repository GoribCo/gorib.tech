---
title: "Design a Notification System"
description: "Email, push and SMS from one place: the right message, once, not at three in the morning, and never so many that people switch everything off."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, notifications, queues, interview]
draft: true
---

At first, there is one line: `sendEmail(user, 'Your parcel is on its way')`. Then come push messages. Then SMS for the login. Then marketing. After a year, 14 places in the code send something, a customer gets three messages about the same parcel, one of them at 3 in the morning, and nobody knows why.

A **notification system** brings this together in one place. The technical difficulty is moderate. The actual question is a different one: **how do you not annoy people?**

We use the [method in seven steps](/en/system-design/system-design-method/).

## 1. What must it do?

- Other parts say: "This happened, for this person."
- The system decides **whether, how and when** it is delivered: email, push, SMS, and a list in the app.
- People choose what they want.

**Not included:** writing the marketing texts, and answers to messages.

## 2. How well?

There are two very different kinds, and this decides everything else:

| | Login code, "New login to your account" | "Weekly news" |
|---|---|---|
| Must arrive | Within seconds | Some time today |
| At night | Yes | No |
| Can be switched off | No | Always |
| How many at once | Few | Millions |

They must **never** stand in the same queue. Otherwise, somebody waits 40 minutes for their login code, because the newsletter is being sent.

And in general: rather a rare double than a lost one for the first kind, and rather none than a double for the second.

## 3. How much?

- 5 million people, on average 4 messages a day: 20 million a day, 230 per second. Harmless.
- The newsletter: 3 million at once. If the email provider allows 500 per second, it takes 100 minutes. So the **provider** is the limit, and not we.
- SMS costs several cents each, depending on the country. 100,000 a day by mistake are a serious bill.

## 4. Interface and data

The others say **what happened**, and not "send an email":

```json title="POST /notifications"
{
  "userId": 42,
  "kind": "order.sent",
  "dedupeKey": "order.sent:7",
  "data": { "orderId": 7, "trackingUrl": "https://shop.example/t/7" }
}
```

Or they simply report an [event](/en/system-design/event-driven-architecture/), and we listen.

```sql title="notify.sql"
CREATE TABLE notification (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    bigint NOT NULL,
  kind       text NOT NULL,          -- 'order.sent', 'security.new_login'
  dedupe_key text NOT NULL,          -- 'order.sent:7'
  data       jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at    timestamptz,
  UNIQUE (user_id, dedupe_key)
);
CREATE TABLE delivery (
  notification_id bigint NOT NULL REFERENCES notification,
  channel         text NOT NULL,     -- 'email', 'push', 'sms'
  status          text NOT NULL DEFAULT 'waiting',
  attempts        int NOT NULL DEFAULT 0,
  send_after      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (notification_id, channel)
);
```

One notification, several deliveries. `dedupe_key` prevents doubles: three identical requests at the same time led to exactly one row in the test. The table `notification` is at the same time the list behind the bell in the app.

## 5. The way of a message

```mermaid title="Decide first, then send, each channel for itself"
flowchart LR
  E["Something happened"] --> S["Save<br/>(once)"]
  S --> D{"Decide:<br/>whether, how, when"}
  D --> QU[["Urgent"]]
  D --> QN[["Normal"]]
  D --> QM[["Many"]]
  QU --> W["Workers<br/>per channel"]
  QN --> W
  QM --> W
  W --> P["Push services"]
  W --> M["Email provider"]
  W --> X["SMS provider"]
```

The heart is the decision. It is a pure function, and therefore easy to test:

```js title="plan.mjs"
const kinds = {
  'security.new_login': { urgent: true, channels: ['push', 'email'], canSwitchOff: false },
  'order.sent': { urgent: false, channels: ['push', 'email'], canSwitchOff: true },
  'news.weekly': { urgent: false, channels: ['email'], canSwitchOff: true },
}

export function plan(kind, user, now = new Date()) {
  const { urgent, channels, canSwitchOff } = kinds[kind]
  const hour = Number(new Intl.DateTimeFormat('en', {
    hour: 'numeric', hourCycle: 'h23', timeZone: user.timeZone }).format(now))
  const night = hour >= 22 || hour < 8

  return channels
    .filter(channel => !(canSwitchOff && user.off?.includes(`${kind}:${channel}`)))
    .map(channel => ({ channel, wait: night && !urgent && channel !== 'email' }))
}
```

At 17:30 UTC, the parcel is on its way. For Amina in Dhaka, it is 23:30, and she does not want emails about parcels. For Tom in Lisbon, it is 17:30:

```text
Amina, order.sent:          [ { channel: 'push', wait: true } ]
Tom, order.sent:            [ { channel: 'push', wait: false }, { channel: 'email', wait: false } ]
Amina, security.new_login:  [ { channel: 'push', wait: false }, { channel: 'email', wait: false } ]
```

Her push message waits until 8 in the morning **her** time. The warning about the login comes at once. An email may be sent at night, because it does not ring.

> [!IMPORTANT]
> Save the time zone of the person (`Asia/Dhaka`), and not the difference in hours. Many countries change their clocks twice a year.

### Sending

One worker per channel, because each has its own limits and failures:

- **Email:** through a provider. For it to arrive, your domain needs SPF, DKIM and DMARC. Large mailboxes also require for bulk mail that one can unsubscribe with [one click](https://www.rfc-editor.org/rfc/rfc8058.html).
- **Push:** through the services of Apple and Google, and for browsers through the [Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API). Each device has a token. If the service says "unknown", **delete** it. Otherwise you will soon be sending half into the void.
- **SMS:** only if it is really necessary. Expensive, and not safe for [login codes](/en/security/passkeys-and-mfa/) if there is something better.

With errors, [try again with growing pauses](/en/backend/timeouts-retries-backoff/). But every message needs an **expiry**: a login code after 10 minutes and "Your driver is here" after 5 are worse than nothing.

## 6. Where does it break?

**The worker crashes after sending, before noting it.** After the restart, it sends again. You cannot prevent this completely, but you can make it rare: give the provider an [idempotency key](/en/backend/idempotency/) if it accepts one, such as the id of the delivery.

**A provider fails.** For the login code, a second provider. For the newsletter, wait. A [circuit breaker](/en/system-design/circuit-breaker/) saves you from piling up millions of attempts.

**A bug in another part** creates 50 messages per person and minute. This **will** happen. So there must be an upper limit per person ("at most 5 push messages an hour, except for security"), and one for everything, with an alarm. And a switch that stops one kind at once.

**Millions at the same time.** The newsletter fills only its own queue. And the click on the link in it brings hundreds of thousands to your site in five minutes. Send it in portions.

## 7. Not annoying people

This is where the design is decided. If somebody switches everything off, you cannot reach them at all any more, not even in an important case.

**Combine.** Instead of 14 times "Somebody likes your picture": wait five minutes, then "Tom and 13 others like your picture". Technically: save it with a common key, and send when the time is up.

**Do not tell what is already known.** If the chat is open on the screen, no push message for it. If the message has been read on the computer, take it back on the phone.

**One channel first.** Push, and only if it has not been read after an hour, an email.

**Fine settings.** Not only "all or nothing", but per kind. And whoever clicks on "unsubscribe" must not have to sign in first.

**Nothing private in the text.** "Your test result is here" on a lock screen can be read by everybody at the table. Better: "You have a new message."

**Permission.** For advertising, many countries require prior consent, in the EU for example. Save when and for what somebody agreed. And keep advertising and necessary messages separate, also in the sender address, so that complaints about one do not harm the other.

## What do you measure?

- Time from the event to the delivery, per kind, p95
- Delivered, opened, and above all **switched off after** each kind
- Errors per provider
- Age of the oldest message in each queue

If 3 % switch off after a certain kind, this kind is the mistake, and not the people.

## Common mistakes

- **One queue for everything.**
- **"Send email" in the code of 14 services.**
- **Calculating at night by the time of the server.**
- **No upper limit.**
- **Keeping dead device tokens.**

## Summary

- Others report what happened. One place decides whether, how and when.
- Urgent and many need separate queues.
- A key prevents doubles, and an expiry prevents messages that are too late.
- Every channel has its own workers, limits and failures.
- Combine, respect the night, and let people choose.

## Check yourself

> [!QUESTION] Why do login codes and newsletters need separate queues?
>
> - [ ] Because their texts have different lengths
> - [x] So that a million newsletters do not hold up a code that is needed at once
> - [ ] Because of data protection
>
> In a common queue, the code stands at the end. With separate ones and workers of their own, one does not notice the other.

> [!QUESTION] A login code could not be sent for 15 minutes, because the provider was down. Now it is back. What do you do with the code?
>
> - [x] Do not send it any more, it has expired
> - [ ] Send it quickly
> - [ ] Send it three times, to be safe
>
> The person has given up long ago or requested a new one. An old code is only confusing. Therefore every message has an expiry.

> [!QUESTION] What is the danger if every push token is kept for ever?
>
> - [ ] The table gets too wide
> - [ ] The tokens can be guessed
> - [x] You send more and more messages to devices that no longer exist
>
> People change their phones and delete apps. The push service tells you which tokens are invalid. React to it.

> [!QUESTION] What do you save so that a message does not come at 3 in the morning?
>
> - [ ] The difference to UTC in hours
> - [x] The time zone, such as `America/Sao_Paulo`
> - [ ] The country
>
> The difference changes with summer time, and large countries have several zones. From the name of the zone, the right local time can always be calculated.

**Next:** every letter a request, and an answer in a few milliseconds: [Design a Search Autocomplete](/en/system-design/design-a-search-autocomplete/).

**Read more:** MDN on the [Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) for messages from websites.
