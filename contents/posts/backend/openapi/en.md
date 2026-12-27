---
title: "OpenAPI: Describe Your API Once"
description: "One file from which you get documentation, types, test requests and a warning when a change breaks somebody. Write it, check it, and keep it true."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [api, openapi, documentation, typescript]
draft: true
---

The frontend team asks: "What is the field called, `pages` or `pageCount`? Can it be empty?" You look into the code. Two weeks later, the same question comes from the app team. The page in the wiki has been wrong since spring.

**OpenAPI** is a fixed form in which you describe an HTTP API so that **people and programs** can read it. From one file, you get documentation, types, tests, and a check of whether a change breaks something.

You need [REST API Design](/en/backend/rest-api-design/).

## A small description

It is written in YAML. Here is one address of a library:

```yaml title="openapi.yaml"
openapi: 3.1.1
info:
  title: Library
  version: 1.4.0
paths:
  /books/{id}:
    get:
      operationId: getBook
      summary: One book
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: integer, minimum: 1 }
      responses:
        '200':
          description: The book
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Book' }
        '404':
          description: There is no such book
          content:
            application/problem+json:
              schema: { $ref: '#/components/schemas/Problem' }
components:
  schemas:
    Book:
      type: object
      required: [id, title, pages]
      properties:
        id: { type: integer }
        title: { type: string, examples: [Dune] }
        pages: { type: [integer, 'null'], description: null if it is unknown }
    Problem:
      type: object
      required: [title]
      properties:
        title: { type: string }
```

Read it from the outside to the inside:

- **`paths`**: each address, and below it each method.
- **`parameters`**: what comes in, with a type and limits.
- **`responses`**: each status that you should expect. The errors too! They are what people ask about most.
- **`components`**: parts with a name, which you use with `$ref` in several places.

The types come from **JSON Schema**, which you may know from other places. `[integer, 'null']` means: a number, or nothing. And errors have the media type `application/problem+json`, a [standard form](https://www.rfc-editor.org/rfc/rfc9457.html) for error answers.

The current version of the standard is 3.2. Many tools understand 3.1 completely and 3.2 only partly, so 3.1 is a safe choice at the moment.

## What do you get from it?

```mermaid title="One file, many uses"
flowchart LR
  A["openapi.yaml"] --> B["Documentation<br/>that one can try out"]
  A --> C["Types for<br/>the frontend"]
  A --> D["A false server,<br/>before the real one<br/>is ready"]
  A --> E["Check: does the<br/>server keep to it?"]
  A --> F["Check: does this<br/>change break anybody?"]
```

**Documentation.** [Swagger UI](https://swagger.io/tools/swagger-ui/) and similar tools turn it into a page on which one can also send requests.

**Types.** One command, and the editor of the frontend team knows every field:

```bash
npx openapi-typescript openapi.yaml -o api.d.ts
```

```ts title="api.d.ts (part)"
Book: {
    id: number;
    /** @example Dune */
    title: string;
    /** @description null if it is unknown */
    pages: number | null;
};
```

If somebody writes `book.pages.toFixed()` without thinking of `null`, TypeScript complains. Before, users would have found the error.

**Check the description itself:**

```bash
npx @redocly/cli lint openapi.yaml
```

For our file, it reports among other things that the server and the security are missing: must one be signed in? A good question. Whoever reads your documentation will ask it too.

## Notice when something breaks

A colleague renames `pages` to `pageCount`. The tests are green, because they were changed too. But there is an app on 5,000 phones that reads `pages`.

A tool such as **oasdiff** compares the old and the new file:

```text
$ oasdiff breaking openapi.yaml openapi-new.yaml
1 changes: 1 error, 0 warning, 0 info
error	[response-required-property-removed] at openapi.yaml
	in API GET /books/{id}
		removed the required property `pages` from the response with the `200` status
```

Let this run in your [CI](/en/cloud-devops/ci-basics/) with each change. It is probably the most useful thing that you can do with the file. How to make such a change nevertheless is explained in [API Versioning](/en/backend/api-versioning/).

## Code first or description first?

| | Description first | Code first |
|---|---|---|
| How | Write the file, agree on it, then build | The framework makes the file from the code |
| Good for | Several teams, public APIs | One team, quick changes |
| Danger | File and code drift apart | You design with the database in mind instead of the user |

With the first way, the frontend can start on the same day. With a **false server** made from the examples in the file, it does not have to wait:

```bash
npx @stoplight/prism-cli mock openapi.yaml
```

With the second, the file is always up to date. FastAPI in Python does it by itself, and for Node.js there are extensions for Fastify and others. Both ways are good. What does not work is a third one: writing the file **after** the code by hand, and maintaining it separately. In a few weeks, it is wrong.

## Keep it true

A description that lies is worse than none. Therefore a machine has to compare it with reality:

1. **Check requests with it.** A middleware such as `express-openapi-validator` refuses everything that does not fit. This replaces a part of your [input checks](/en/backend/validating-input/).
2. **Check answers with it in tests.** Each test that calls the API also compares the answer with the schema.
3. **Lint and compare** with each change.

What the file cannot say are rules such as "Sent orders cannot be cancelled". Describe them in words, and show the error for it.

## Write it for people

A list of fields is not documentation yet. Whoever wants to use your API asks:

- How do I get a key, and what does the first successful request look like?
- What does this field **mean**? Is `date` the order or the delivery? In which time zone?
- What do I do with this error?
- How many requests may I send?

Therefore: put a `description` to everything whose name does not explain it. Give real `examples`, and not `string`. And give each operation a good `operationId`, such as `getBook`. Tools turn it into the names of functions, and AI assistants also read it in order to decide what they call.

## Other descriptions

- **GraphQL** and **gRPC** bring their own, and require it. More in [REST, GraphQL or gRPC](/en/backend/rest-graphql-grpc/).
- **AsyncAPI** is the relative for messages and events.

## Common mistakes

- **Describing only the good case.** Everybody needs `400`, `401`, `404` and `429`.
- **All fields optional**, to be on the safe side. Then every program has to check each one.
- **A file that nobody checks automatically.**
- **Copying the names of the database columns.** Then you can never change them again.
- **Private addresses in the public file.**

## Summary

- OpenAPI describes addresses, inputs and answers in one file, for people and programs.
- Documentation, types and false servers are made from it.
- A comparison of two versions finds changes that would break others.
- Decide: description first, or made from the code. Never both by hand.
- Only what a machine checks stays true.

## Check yourself

> [!QUESTION] What does `type: [integer, 'null']` tell the reader?
>
> - [ ] The field can be missing
> - [x] The field is there, but its value can be `null`
> - [ ] The field contains the text "null"
>
> Whether a field can be missing is decided by `required`. The two are different, and programs have to deal with both.

> [!QUESTION] Your documentation is made by hand after each change. What will probably happen?
>
> - [ ] It gets better and better
> - [x] It soon no longer matches the code
> - [ ] The API becomes slower
>
> Under time pressure, this step is left out. Make the file from the code, or let a machine compare both with each change.

> [!QUESTION] You rename a field in the answer. Which tool warns you that an old app will break?
>
> - [ ] The page with the documentation
> - [ ] The false server
> - [x] A comparison of the old and new description
>
> It knows both versions and reports what was removed. The others show only the present state.

> [!QUESTION] The frontend team wants to start, but the API is not ready. What helps?
>
> - [x] Agree on the file first, and use a false server made from it
> - [ ] Wait until the API is finished
> - [ ] Let the frontend read the database directly
>
> Both sides work with the same agreement. In the end, only the address has to be changed.

**Next:** the comparison says "this breaks somebody". What now? [API Versioning](/en/backend/api-versioning/).

**Read more:** the [introduction](https://learn.openapis.org/) by the OpenAPI Initiative, and the [specification](https://spec.openapis.org/oas/latest.html).
