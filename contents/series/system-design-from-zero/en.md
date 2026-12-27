---
title: "System Design from Zero"
description: "How big apps are built from a few simple parts, explained from the beginning."
level: beginner
goal: design
draft: true
stages:
  - title: "How an app is put together"
    parts:
      - post: networking/how-the-web-works
      - post: system-design/parts-of-an-app
      - post: system-design/what-is-system-design
      - post: system-design/latency-and-throughput
  - title: "The building blocks"
    parts:
      - post: networking/dns
      - post: system-design/load-balancing
      - post: system-design/caching
      - post: system-design/cdn
      - post: system-design/object-storage
  - title: "Data"
    parts:
      - post: databases/sql-or-nosql
      - post: databases/database-indexing
      - post: databases/replication
  - title: "Work that can wait"
    parts:
      - post: backend/background-jobs-and-queues
  - title: "Staying up"
    parts:
      - post: system-design/availability
      - post: backend/rate-limiting
      - post: system-design/single-points-of-failure
  - title: "Your first designs"
    parts:
      - post: system-design/back-of-the-envelope
      - post: system-design/design-a-url-shortener
      - post: system-design/design-an-image-sharing-app
---

**Who it is for:** developers and students who can write a small program and want to understand how large apps work.

**What you need:** you have built or used a simple web app. No experience with large systems is needed.

**What you can do at the end:** name the common parts of a system, explain what each one is for, draw a simple design, and estimate how much traffic and storage it needs.

**How to use it:** go in order, because each part builds on the ones before. Do the examples yourself instead of only reading them, and mark each part as read when you are done. Your progress is saved in this browser.
