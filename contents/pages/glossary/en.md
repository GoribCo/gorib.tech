---
# /glossary/. Terms (##) are the same English words, in the same order, in every language: a link to /glossary/#cache works in all of them.
title: "Glossary"
description: "Common tech words, explained in one or two sentences."
read:   # "Read more" under a term: its address on this page, then the post. Only here, for all languages
  agent: ai/agent-loop
  api: backend/rest-api-design
  authentication: security/login-sessions-tokens
  backup: cloud-devops/backups
  bug: programming/errors-and-debugging
  cache: system-design/caching
  cdn: system-design/cdn
  certificate: networking/https-and-tls
  ci-cd: cloud-devops/ci-basics
  container: cloud-devops/docker-basics
  cookie: security/csrf-and-cookies
  cpu: programming/how-a-computer-runs-your-program
  database: databases/sql-basics
  dependency: security/dependencies
  deploy: cloud-devops/deploy-your-first-api
  dns: networking/dns
  embedding: ai/embeddings
  encryption: security/encryption-hashing-signing
  firewall: networking/ip-addresses-ports-firewalls
  git: cloud-devops/git-and-github
  hash: security/encryption-hashing-signing
  http: networking/how-the-web-works
  idempotent: backend/idempotency
  index: databases/database-indexing
  ip-address: networking/ip-addresses-ports-firewalls
  join: databases/sql-joins-and-grouping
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
  replication: databases/replication
  rest: backend/rest-api-design
  rollback: cloud-devops/zero-downtime-deployments
  schema: databases/data-modelling
  session: security/login-sessions-tokens
  sharding: system-design/sharding
  sql-injection: security/sql-injection
  thread: operating-systems/processes-and-threads
  timeout: backend/timeouts-retries-backoff
  token: ai/tokens-and-context-windows
  transaction: databases/transactions-and-isolation
  webhook: backend/webhooks
  xss: security/cross-site-scripting
---

## Agent

A program in which a language model decides the next step itself: it uses tools, looks at the results and goes on until the task is done.

## Algorithm

A set of clear steps that solves a problem or does a task, such as sorting a list.

## API

The rules by which one program asks another for something. A weather app uses a weather service's API to get today's forecast.

## Authentication

Checking who somebody is, for example with a password or a passkey. What this person may then do is a separate question: authorization.

## Backend

The part of an app that runs on servers, out of the user's sight. It stores data and applies the rules.

## Backup

A copy of data in another place, for the day when the original is lost. It counts only once you have tried to restore it.

## Binary

Writing numbers with only two digits, 0 and 1. Computers store everything this way.

## Bug

A mistake in a program that makes it do something wrong.

## Cache

A copy of data kept in a faster or closer place, so that it does not have to be fetched or calculated again.

## CDN

Content Delivery Network: servers in many places that keep copies of files, so that each visitor gets them from nearby.

## Certificate

A file that proves that a server really belongs to the name in the address bar. Browsers need it for HTTPS.

## CI/CD

Continuous integration and delivery: after every change, machines build and test the program and prepare it for release, or release it.

## Client

The program that asks for something, such as your browser. The server answers it.

## Container

A program packed together with everything it needs, so that it runs the same on every computer. Docker is the best-known tool for it.

## Cookie

A small piece of text that a website stores in your browser. The browser sends it back with every request, for example so that you stay logged in.

## CPU

The main chip of a computer. It carries out the instructions of programs.

## Database

A program that stores data in an organised way and finds it again quickly.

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

## Firewall

A filter that decides which network connections may pass and which are blocked.

## Frontend

The part of a website or app that people see and use: text, buttons and forms.

## Git

A tool that keeps the history of your files, so that you can see each change and go back to an earlier version.

## Hash

A value of fixed length calculated from data. The same data always gives the same hash. With a cryptographic hash, nobody can practically calculate the data back from it.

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

## Thread

One line of work inside a process. Several threads in a process share its memory.

## Timeout

The longest time a program waits for an answer before it gives up.

## Token

Two meanings: a piece of text, often part of a word, that a language model works with; or a string that proves who you are to an API.

## Transaction

Several changes to a database that count as one: either all of them happen, or none.

## Webhook

A request that another service sends to your server when something happens, so that you do not have to keep asking.

## XSS

Cross-site scripting: an attack that puts somebody else's script into a web page, where it runs in the browsers of the visitors.
