---
title: "System Design in Practice"
description: "Design systems that grow, stay correct and survive failures, and explain your choices."
level: intermediate
goal: design
stages:
  - title: "A method"
    parts:
      - post: system-design/system-design-method
      - post: system-design/capacity-planning
  - title: "Data that grows"
    parts:
      - post: system-design/sharding
      - post: system-design/consistent-hashing
      - post: system-design/cap-and-pacelc
      - post: system-design/consistency-models
      - post: system-design/cache-problems
  - title: "Communication"
    parts:
      - post: system-design/api-gateway
      - post: backend/message-brokers
      - post: system-design/event-driven-architecture
      - post: system-design/polling-sse-websockets
  - title: "When things fail"
    parts:
      - post: backend/timeouts-retries-backoff
      - post: system-design/circuit-breaker
      - post: system-design/graceful-degradation
      - post: backend/idempotency
      - post: backend/observability
  - title: "Worked designs"
    parts:
      - post: system-design/design-a-chat-app
      - post: system-design/design-a-news-feed
      - post: system-design/design-a-notification-system
      - post: system-design/design-a-search-autocomplete
      - post: system-design/design-a-payment-system
      - post: system-design/design-a-ride-hailing-app
  - title: "The interview"
    parts:
      - post: career/system-design-interview
---

**Who it is for:** developers who know the building blocks and want to combine them well, at work or in an interview.

**What you need:** you know load balancing, caching, replication and queues. If not, start with System Design from Zero.

**What you can do at the end:** take an unclear request, ask the right questions, propose a design, and defend its trade-offs with numbers.

**How to use it:** go in order, because each part builds on the ones before. Do the examples yourself instead of only reading them, and mark each part as read when you are done. Your progress is saved in this browser.
