---
name: write-post
description: Write a new Gorib.tech post (or a roadmap) in all five site languages, as a draft, following contents/WRITING-GUIDE.md. Use when the user asks for a new post, article, series or roadmap, for example "write a post on database indexing".
---

# Write a Gorib.tech post

The user asks in one line, for example "write a post on rate limiting" or "post about Git rebase, beginner". Everything else follows from this file and `contents/WRITING-GUIDE.md`.

## 1. Read first

- `contents/WRITING-GUIDE.md`: the rules. Follow every one.
- `contents/topics.json`: pick the topic key. If none fits, propose a new topic (key, names in all five languages, shape and colour from `src/lib/shapes.ts`).
- `ls contents/posts/*/`: avoid a duplicate, and find posts to link to and a "next post".
- One existing post in `contents/posts/` as an example of the format.

## 2. Outline, then wait

Show the user, and wait for their OK before writing:

- Title, slug (`{topic}/{slug}`, English, lowercase, hyphens), level, tags.
- The reader's problem in one sentence.
- The sections, with one line each on what they explain.
- Which diagrams, code examples and official sources you plan to use.
- The next post to suggest, and any roadmap it belongs in.

If the user's request already says to skip the outline, go on.

## 3. Write English first

`contents/posts/{topic}/{slug}/en.md`, with `draft: true` and today's date. Frontmatter and Markdown features are in `README.md` ("Add a post"): code blocks always name a language (` ```js title="file.js" `, ` ```text `), diagrams are ` ```mermaid `, callouts are `> [!NOTE]` and friends.

- Run every code example that can be run (in a scratch folder, not in the repository) and keep the output in the post exactly as it printed.
- Look up version-specific facts, limits and prices in official documentation and link to it. Never invent numbers, sources or stories.

## 4. Write the other four languages

`bn.md`, `es.md`, `pt.md`, `hi.md` in the same folder: same frontmatter except `title` and `description`, same sections, same code and diagrams. Follow the "Every language" section of the writing guide (natural language, English tech terms kept, documentation links in that language where they exist, checked to open).

## 5. Check

- `npm run check`: no errors, and no warnings for the new post.
- Open the post in `npm run dev` (drafts are visible there) in English and one other language. If a dev server is already running, use it rather than starting another.

## 6. Report

Tell the user, briefly:

- Where the files are, and that they are drafts.
- Which code examples were run, and which were not and why.
- The sources used.
- Anything uncertain that needs their review, and that native speakers should review the translations.

Do not remove `draft: true`, commit or push: the user reviews and publishes.

## A roadmap instead of a post

For "write the roadmap for X": create `contents/roadmaps/{id}/{en,bn,es,pt,hi}.md` with `draft: true`, stages and parts (`post: topic/slug` for existing posts, `planned: "Title"` for the rest), in the format in `README.md` ("Add a roadmap"). Show the roadmap as an outline first, as in step 2.
