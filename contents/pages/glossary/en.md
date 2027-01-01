---
# /glossary/. Terms (##) are the same English words, in the same order, in every language: a link to /glossary/#cache works in all of them.
title: "Glossary"
description: "Common tech words, explained in one or two sentences."
read:   # "Read more" under a term: its address on this page, then the post. Only here, for all languages
  agent: ai/agent-loop
  api: backend/rest-api-design
  api-gateway: system-design/api-gateway
  authentication: security/login-sessions-tokens
  autoscaling: cloud-devops/requests-limits-autoscaling
  backup: cloud-devops/backups
  bug: programming/errors-and-debugging
  bulkhead: system-design/graceful-degradation
  cache: system-design/caching
  cdn: system-design/cdn
  certificate: networking/https-and-tls
  ci-cd: cloud-devops/ci-basics
  circuit-breaker: system-design/circuit-breaker
  connection-pool: databases/connection-pools
  container: cloud-devops/docker-basics
  cookie: security/csrf-and-cookies
  cpu: programming/how-a-computer-runs-your-program
  database: databases/sql-basics
  dead-letter-queue: backend/message-brokers
  dependency: security/dependencies
  deploy: cloud-devops/deploy-your-first-api
  dns: networking/dns
  embedding: ai/embeddings
  encryption: security/encryption-hashing-signing
  eventual-consistency: system-design/consistency-models
  fallback: system-design/circuit-breaker
  firewall: networking/ip-addresses-ports-firewalls
  git: cloud-devops/git-and-github
  hash: security/encryption-hashing-signing
  health-check: system-design/load-balancing
  http: networking/how-the-web-works
  idempotent: backend/idempotency
  index: databases/database-indexing
  ip-address: networking/ip-addresses-ports-firewalls
  join: databases/sql-joins-and-grouping
  jwt: security/login-sessions-tokens
  kafka: data-engineering/kafka-basics
  kubernetes: cloud-devops/kubernetes-basics
  latency: system-design/latency-and-throughput
  library: programming/modules-and-npm
  llm: ai/how-language-models-work
  load-balancer: system-design/load-balancing
  lock: databases/locks-and-deadlocks
  log: backend/logging
  microservice: system-design/modular-monolith-or-microservices
  migration: databases/database-migrations
  nat: networking/ip-addresses-ports-firewalls
  observability: backend/observability
  port: networking/ip-addresses-ports-firewalls
  primary-key: databases/data-modelling
  process: operating-systems/processes-and-threads
  prompt: ai/prompts-that-work
  proxy: security/use-a-proxy
  pull-request: cloud-devops/git-and-github
  query: databases/sql-basics
  queue: backend/background-jobs-and-queues
  rag: ai/rag-basics
  ram: programming/memory-stack-heap-gc
  rate-limiting: backend/rate-limiting
  replication: databases/replication
  rest: backend/rest-api-design
  rollback: cloud-devops/zero-downtime-deployments
  schema: databases/data-modelling
  session: security/login-sessions-tokens
  sharding: system-design/sharding
  sql-injection: security/sql-injection
  subnet: networking/subnets-routing-nat
  tcp: networking/tcp-and-udp
  thread: operating-systems/processes-and-threads
  timeout: backend/timeouts-retries-backoff
  token: ai/tokens-and-context-windows
  transaction: databases/transactions-and-isolation
  udp: networking/tcp-and-udp
  vpn: networking/subnets-routing-nat
  webhook: backend/webhooks
  xss: security/cross-site-scripting
---

## Agent

A program in which a language model decides the next step itself: it uses tools, looks at the results and goes on until the task is done.

## Algorithm

A set of clear steps that solves a problem or does a task, such as sorting a list.

## API

The rules by which one program asks another for something. A weather app uses a weather service's API to get today's forecast.

## API gateway

One entrance in front of several services. It checks who is asking, limits how often, and passes each request on to the right service.

## Authentication

Checking who somebody is, for example with a password or a passkey. What this person may then do is a separate question: authorization.

## Autoscaling

Adding servers automatically when there is more work, and removing them when there is less.

## Backend

The part of an app that runs on servers, out of the user's sight. It stores data and applies the rules.

## Backup

A copy of data in another place, for the day when the original is lost. It counts only once you have tried to restore it.

## Binary

Writing numbers with only two digits, 0 and 1. Computers store everything this way.

## Bug

A mistake in a program that makes it do something wrong.

## Bulkhead

A limit on how much one part of a system may use, so that a slow part cannot take everything from the others. Named after the walls inside a ship.

## Cache

A copy of data kept in a faster or closer place, so that it does not have to be fetched or calculated again.

## CDN

Content Delivery Network: servers in many places that keep copies of files, so that each visitor gets them from nearby.

## Certificate

A file that proves that a server really belongs to the name in the address bar. Browsers need it for HTTPS.

## CI/CD

Continuous integration and delivery: after every change, machines build and test the program and prepare it for release, or release it.

## Circuit breaker

A switch in the code that stops calling a service after many failures, and carefully tries again after a while.

## Client

The program that asks for something, such as your browser. The server answers it.

## Connection pool

A set of open database connections that a program keeps and shares, because opening a new one each time is slow.

## Container

A program packed together with everything it needs, so that it runs the same on every computer. Docker is the best-known tool for it.

## Cookie

A small piece of text that a website stores in your browser. The browser sends it back with every request, for example so that you stay logged in.

## CPU

The main chip of a computer. It carries out the instructions of programs.

## Database

A program that stores data in an organised way and finds it again quickly.

## Dead letter queue

A separate place for messages that failed again and again, so that they do not block the others and somebody can look at them.

## Dependency

Code by somebody else that your program needs in order to work, such as a package from npm or PyPI.

## Deploy

To put a new version of a program where people can use it, for example on a server.

## DNS

The system that turns a name such as `example.com` into the IP address of a server.

## Embedding

A list of numbers that stands for the meaning of a text or picture. Similar meanings give similar numbers, so a program can search by meaning.

## Encryption

Changing data so that only someone with the right key can read it.

## Eventual consistency

Copies of data may differ for a short time after a change, but agree in the end if nothing more is changed.

## Fallback

What a program does or shows instead when the first choice does not work, such as an older copy.

## Firewall

A filter that decides which network connections may pass and which are blocked.

## Frontend

The part of a website or app that people see and use: text, buttons and forms.

## Git

A tool that keeps the history of your files, so that you can see each change and go back to an earlier version.

## Hash

A value of fixed length calculated from data. The same data always gives the same hash. With a cryptographic hash, nobody can practically calculate the data back from it.

## Health check

A short question that is sent to a server regularly to find out whether it can work. If it does not answer, it gets no more requests.

## HTTP

The rules that browsers and servers use to exchange web pages. HTTPS is the same with encryption.

## Idempotent

Doing it twice has the same effect as doing it once. This makes it safe to send a request again when no answer came.

## Index

Extra data that helps a database find rows without reading the whole table, like the index at the back of a book.

## IP address

The number that identifies a device on a network, such as `192.0.2.1`.

## JOIN

The part of an SQL query that puts together rows from two tables, such as each order with the name of its customer.

## JSON

A text format for data that people and programs can both read, such as `{"name": "Asha"}`. Most web APIs use it.

## JWT

JSON Web Token: a signed piece of text that says who you are. A server can check it without asking a database, but everybody who has it can read it.

## Kafka

A system that keeps a long log of events. Many programs write to it, and many read from it, each at its own speed.

## Kubernetes

A system that runs containers on many computers. You describe what should run, and it starts, replaces and moves containers to keep it that way.

## Latency

The time between asking for something and the moment the answer starts to arrive.

## Library

Finished code for a certain job that you use in your own program instead of writing it yourself.

## LLM

Large language model: a program that has learned from huge amounts of text to predict the next word. Chatbots are built on it.

## Load balancer

A program or device in front of several servers that spreads the requests among them.

## Lock

A way to make sure that only one thread or transaction changes something at a time. The others wait.

## Log

A record of what a program did and when, line by line. It is the first place to look when something goes wrong.

## Microservice

A small, independent part of a larger system with its own job and usually its own database. The parts talk over the network.

## Migration

A planned change to the structure of a database, such as a new column, written as a file so that it runs the same everywhere.

## NAT

Network Address Translation: the router replaces private addresses with its own public one, so that many devices can share it.

## Observability

How well you can see from outside what is happening inside a system, with the help of metrics, logs and traces.

## Port

A number that says which program on a computer a network connection is for. Websites normally use 443.

## Primary key

The column (or columns) that identifies each row of a table, such as an order number. No two rows can have the same one.

## Process

A running program, with its own memory. Two processes cannot normally read each other's memory.

## Prompt

The text you give to a language model: the task, the rules and the information it needs.

## Proxy

A program between two others that passes on their messages. It can check, change or store them on the way.

## Pull request

A proposal to take your changes into a project. Others read and discuss them before they become part of the code.

## Query

A question you ask a database, often written in SQL: for example, all orders from last week.

## Queue

A line of waiting tasks or messages: what came first is handled first. Slow work can wait there while the user goes on.

## RAG

Retrieval-augmented generation: the program first looks for matching texts and gives them to the language model with the question.

## RAM

The fast memory where a computer keeps the data it is working with. It is empty after the power goes off.

## Rate limiting

A limit on how many requests each client may send in a certain time.

## Replication

Keeping the same data on several servers, so that reading is faster and nothing is lost when one fails.

## REST

A common style for web APIs: each thing has an address, and HTTP methods such as `GET` and `POST` say what to do with it.

## Rollback

Going back to the state before a change: an older version of a program, or a database before an unfinished transaction.

## Schema

The description of how data is built: which tables and fields there are, and what kind of value each one holds.

## Server

A program, or the computer it runs on, that answers requests from other programs.

## Session

The time between login and logout. The server remembers who you are, usually with the help of a cookie.

## Sharding

Splitting a large database into parts on different servers, for example by customer, because one server is no longer enough.

## SQL injection

An attack in which somebody types a piece of SQL into a form and the database runs it. Queries with parameters prevent it.

## Subnet

A range of IP addresses that belong together, such as `192.168.1.0/24`. Devices in it reach each other without a router.

## TCP

The rules by which two programs exchange data so that everything arrives, and in the right order. Websites and databases use it.

## Thread

One line of work inside a process. Several threads in a process share its memory.

## Timeout

The longest time a program waits for an answer before it gives up.

## Token

Two meanings: a piece of text, often part of a word, that a language model works with; or a string that proves who you are to an API.

## Transaction

Several changes to a database that count as one: either all of them happen, or none.

## UDP

A simple way to send single messages without checking whether they arrive. Calls, games and DNS use it because it does not wait.

## VPN

Virtual Private Network: an encrypted tunnel through the internet into another network, for example that of your company.

## Webhook

A request that another service sends to your server when something happens, so that you do not have to keep asking.

## XSS

Cross-site scripting: an attack that puts somebody else's script into a web page, where it runs in the browsers of the visitors.
