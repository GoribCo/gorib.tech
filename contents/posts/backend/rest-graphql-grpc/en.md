---
title: "REST, GraphQL or gRPC: How to Choose"
description: "Three ways in which programs talk to each other, the same question in each of them, and a few honest questions that lead to a decision."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [api, graphql, grpc, rest]
draft: true
---

In every team, somebody says at some point: "We should use GraphQL." Somebody else has read that gRPC is ten times faster. And the API that you have works quite well.

The three are not three generations, of which the newest is the best. They were made for **different situations**. In this post you see the same question in all three, and get a way to decide.

You need [REST API Design](/en/backend/rest-api-design/).

## The question

A page should show books with the name of the author.

### REST: addresses for things

```text
GET /books              →  [{ "id": 1, "title": "Dune", "authorId": 1, "pages": 412, … }]
GET /authors/1          →  { "id": 1, "name": "Frank Herbert", "born": 1920, … }
```

The server decides what is in an answer. That leads to two known problems:

- **Too much:** you get `pages` and `born`, although you need only the name.
- **Too little:** you need a second request for the author, and with 20 books perhaps 20.

But both can be solved in REST as well: `GET /books?include=author`, or an address made for exactly this page.

### GraphQL: say what you need

There is **one** address. The client sends a question in which exactly the fields are listed that it wants:

```graphql
{
  books {
    title
    author { name }
  }
}
```

```json
{ "data": { "books": [
  { "title": "Dune", "author": { "name": "Frank Herbert" } },
  { "title": "Emma", "author": { "name": "Jane Austen" } }
] } }
```

One request, no field too many. The frontend team can build a new page without waiting for a new address. And a **schema** describes everything with types.

### gRPC: call a function on another computer

You describe functions in a `.proto` file:

```protobuf
service Library {
  rpc ListBooks (ListBooksRequest) returns (stream Book);
}

message Book {
  int64 id = 1;
  string title = 2;
  string author_name = 3;
}
```

A tool makes code for both sides out of it, in many languages. For the client, it looks like a normal function: `client.listBooks({ limit: 20 })`. The data travel in a compact binary form over HTTP/2, and both sides can send a stream.

The numbers `= 1`, `= 2` are the names on the way. That is why you may rename a field, but **never** give its number to another one.

## Side by side

| | REST | GraphQL | gRPC |
|---|---|---|---|
| Thinks in | Things | Connected data | Functions |
| Who decides what comes? | The server | The client | The server |
| Form | Usually JSON | JSON | Binary |
| Description | OpenAPI, voluntary | Schema, required | `.proto`, required |
| In the browser | Directly | Directly | Only with an extra layer |
| HTTP cache, CDN | Simple | Difficult | Hardly |
| Try it out by hand | `curl` | A special page | A special tool |
| Typical | Public APIs, websites | Apps with many different views | Services among each other |

## The price of GraphQL

What the client gains, the server has to pay for.

**Many queries.** For each book, the server looks for the author. With three books, that is one query for the list and three for the authors: four. With 100 books, it is 101. This is called the **N+1 problem**. The solution is a **data loader**, which collects the ids and asks once for all of them. But you have to think of it for each connection.

**Questions without a limit.** A client can ask: books → author → books → author → … Each step multiplies the work. So you need limits for depth and effort. If only your own apps use the API, allow only questions that you know beforehand.

**Rights for each field.** The path to an email address can lead through ten different questions. The check belongs to the data, and not to the entrance.

**Errors with status `200`.** The answer can contain data **and** errors at the same time. Your monitoring sees only green.

**Caching.** Each question is different and is usually sent with `POST`. The simple caches of HTTP do not work without additional effort.

GraphQL is good if **many different views** need **many connected data**, and if a team takes care of it. For five pages and one frontend, it is usually too much.

## The price of gRPC

- Browsers cannot speak it directly. You need gRPC-Web or something similar.
- You cannot read along. `curl` shows only bytes.
- Load balancers have to understand HTTP/2, because one connection stays open for a long time. Otherwise all the requests land on the same server.
- Both sides need the tool for creating code.

In return: small messages, strict types, time limits that are passed on from service to service, and streams. Inside a system with many services and much traffic, that is worth a lot.

"Ten times faster" is usually only true for packing and unpacking. If your request waits 50 ms for the database, a binary form saves you one of them.

## A way to decide

```mermaid title="A first direction"
flowchart TD
  A{"Who calls it?"} -->|"Strangers, or<br/>anybody"| R["REST"]
  A -->|"Our own services,<br/>much traffic"| G["gRPC"]
  A -->|"Our own frontends"| B{"Many very different<br/>views of connected data?"}
  B -->|no| R
  B -->|"yes, and a team<br/>for it"| Q["GraphQL"]
```

When in doubt: **REST with a good description**. Everybody can use it, every tool knows it, and you can add something else later. The three can also live side by side: REST towards the outside, gRPC between the services, and GraphQL for the app. They should all use the same [rules](/en/backend/organise-a-backend/) inside.

If the frontend and backend are in the same TypeScript project, there is a fourth way: tools such as tRPC pass the types on directly, without a description in between. That is very comfortable, as long as nobody else uses the API.

And if the server wants to report something by itself, none of the three is the first choice. For that there are [webhooks](/en/backend/webhooks/), Server-Sent Events and WebSockets.

## News from REST

A search with many filters did not fit well into REST for a long time: `GET` has no body, and `POST` says "I am changing something". Since 2026, there is the method **`QUERY`** ([RFC 10008](https://www.rfc-editor.org/rfc/rfc10008.html)): a request with a body that only reads and may be repeated. Support in servers and proxies is only just growing, so test the whole way before you rely on it.

## Common mistakes

- **Choosing by popularity.** Large companies have problems that you do not have.
- **GraphQL directly on top of the tables.** Then your database is your public API.
- **Changing everything at once.** Try it with one new function.
- **A `POST /doEverything`** and calling it REST.
- **Blaming the form** when the database is slow. Measure first.

## Summary

- REST: things with addresses, simple and usable for everybody.
- GraphQL: the client chooses the fields. Flexible outside, more work inside.
- gRPC: functions between services, compact and strict, but not for browsers.
- First ask who calls it. When in doubt, take REST.
- The rules inside stay the same, whichever form is outside.

## Check yourself

> [!QUESTION] You offer an API to unknown developers around the world. What suits it best?
>
> - [ ] gRPC, because it is fast
> - [x] REST with a good description
> - [ ] GraphQL, because it is modern
>
> Everybody can use it with any language and with `curl`, without special tools. This counts more here than a few milliseconds.

> [!QUESTION] What is the N+1 problem?
>
> - [x] One query for the list, and then one more for each entry
> - [ ] A list that contains one entry too many
> - [ ] A page number that begins at one
>
> With 100 books, 101 queries are made. The solution is to collect the ids and to ask once for all of them. It also occurs with REST and ORMs.

> [!QUESTION] What becomes more difficult with GraphQL than with REST?
>
> - [ ] Asking for several things in one request
> - [ ] Describing types
> - [x] Storing answers in a normal HTTP cache
>
> With REST, the address says what it is, and every cache understands that. With GraphQL, each question is different and has the same address.

> [!QUESTION] Two of your services exchange 5,000 messages per second. The team knows only REST. What is a good start?
>
> - [ ] Change everything to gRPC this week
> - [x] Measure whether the form is really the bottleneck
> - [ ] Put GraphQL in between
>
> Often the time is lost in the database or in too many small requests. Only when packing and size really count is the change worth it.

**Next:** below every API there is a database, and there strange things happen when two people come at the same time: [Transactions and Isolation](/en/databases/transactions-and-isolation/).

**Read more:** the introductions to [GraphQL](https://graphql.org/learn/) and [gRPC](https://grpc.io/docs/what-is-grpc/introduction/).
